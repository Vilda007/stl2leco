#!/usr/bin/env python3
"""
deploy-ftp.py — bezpečný rekurzivní FTP deploy web/ na produkční hosting (/leco/).
Vždy nejprve zálohuje existující soubory, poté nahraje a ověří velikost.
"""
import ftplib
import os
import sys
from datetime import datetime

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def env(name, default):
    return os.environ.get(name) or default


CREDS = os.path.expanduser(env('LECO_CREDENTIALS', os.path.join(BASE, '.env.local')))
REMOTE = env('LECO_REMOTEDIR', 'leco').strip('/')
LOCALDIR = os.path.expanduser(env('LECO_LOCALDIR', os.path.join(BASE, 'web')))
BACKUPROOT = os.path.expanduser(
    env('LECO_BACKUPDIR', os.path.join(os.path.dirname(BASE), 'leco-ftp-backups'))
)
DRY = '--dry-run' in sys.argv

DEFAULT_WEB_FILES = [
    'index.php',
    'statistiky.php',
    'api/stats.php',
    'robots.txt',
    'sitemap.xml',
    'style.css',
    'favicon.svg',
    'favicon.ico',
    'favicon-32x32.png',
    'apple-touch-icon.png',
    'og-preview.png',
    'podpora-qr.jpg',
    'js/app.js',
    'js/i18n.js',
    'js/leco-core/polygon-ops.js',
    'js/leco-core/font-arial-black.js',
    'js/leco-core/bottom-stamp.js',
    'js/leco-core/cone-logo.js',
    'js/leco-core/stl-exporter.js',
    'js/leco-core/csg-manifold.js',
    'js/leco-core/legalize-core.js',
    'js/leco-core/legalize-slice-core.js',
    'js/mesh/csg-manifold.js',
    'js/vendor/manifold/manifold.js',
    'js/vendor/manifold/manifold.wasm',
    'js/vendor/manifold/LICENSE',
    'js/geometry/polygon-ops.js',
    'js/geometry/font-arial-black.js',
    'js/geometry/bottom-stamp.js',
    'js/geometry/cone-logo.js',
    'js/mesh/mesh-loader.js',
    'js/mesh/stl-exporter.js',
    'js/mesh/legalize.js',
    'js/mesh/legalize-slice.js',
]

FILES = [
    f.strip().replace('\\', '/')
    for f in env('LECO_FILES', ','.join(DEFAULT_WEB_FILES)).split(',')
    if f.strip()
]


def load_creds():
    if os.environ.get('FTP_HOST') and os.environ.get('FTP_USER') and os.environ.get('FTP_PASS'):
        return {
            'FTP_HOST': os.environ['FTP_HOST'],
            'FTP_USER': os.environ['FTP_USER'],
            'FTP_PASS': os.environ['FTP_PASS'],
            'FTP_PORT': os.environ.get('FTP_PORT', '21'),
        }
    if os.path.isfile(CREDS):
        c = {}
        with open(CREDS, encoding='utf-8') as fp:
            for line in fp:
                line = line.strip()
                if '=' in line and not line.startswith('#'):
                    k, v = line.split('=', 1)
                    c[k.strip()] = v.strip().strip('"').strip("'")
        return c
    return None


def ensure_remote_dirs(ftp, home_dir, base_remote, rel_dir):
    ftp.cwd(home_dir)
    full_rel = '/'.join(p for p in [base_remote, rel_dir] if p and p != '.')
    for part in full_rel.split('/'):
        if not part:
            continue
        try:
            ftp.cwd(part)
        except ftplib.error_perm:
            ftp.mkd(part)
            ftp.cwd(part)


def main():
    print(f'=== deploy-ftp.py (STL2LEČO) | source={LOCALDIR} -> /{REMOTE}/ ===')
    missing = False
    total_bytes = 0
    for rel in FILES:
        src = os.path.join(LOCALDIR, *rel.split('/'))
        if not os.path.isfile(src):
            print(f'  ✗ {rel}: chybí lokálně ({src})')
            missing = True
            continue
        n = os.path.getsize(src)
        total_bytes += n
        if DRY:
            print(f'  [dry] {rel:34s} {n:8d} B  ->  /{REMOTE}/{rel}')

    if missing:
        print('CHYBA: Některé soubory chybí lokálně.')
        sys.exit(1)

    if DRY:
        print(f'DRY-RUN OK: {len(FILES)} souborů ({total_bytes / 1024:.1f} kB celkem). Nic se nenahrálo.')
        return

    c = load_creds()
    if not c:
        print('CHYBA: Nenalezeny FTP přihlašovací údaje.')
        sys.exit(2)

    bak = os.path.join(BACKUPROOT, 'leco-ftp-' + datetime.now().strftime('%Y%m%d-%H%M%S'))
    os.makedirs(bak, exist_ok=True)

    ftp = ftplib.FTP()
    ftp.connect(c['FTP_HOST'], int(c.get('FTP_PORT', 21)), timeout=40)
    ftp.login(c['FTP_USER'], c['FTP_PASS'])
    home_dir = ftp.pwd()

    ok = True
    for rel in FILES:
        src = os.path.join(LOCALDIR, *rel.split('/'))
        n = os.path.getsize(src)
        rel_dir, fname = os.path.split(rel)
        ensure_remote_dirs(ftp, home_dir, REMOTE, rel_dir)

        try:
            mdtm = ftp.sendcmd('MDTM ' + fname)
        except Exception:
            mdtm = 'nový-soubor'

        bak_path = os.path.join(bak, *rel.split('/'))
        os.makedirs(os.path.dirname(bak_path), exist_ok=True)
        try:
            with open(bak_path, 'wb') as fp:
                ftp.retrbinary('RETR ' + fname, fp.write)
            bakinfo = f'bak ✓ ({os.path.getsize(bak_path)} B)'
        except ftplib.error_perm:
            if os.path.exists(bak_path) and os.path.getsize(bak_path) == 0:
                os.remove(bak_path)
            bakinfo = 'bak — (nový soubor)'

        with open(src, 'rb') as fp:
            ftp.storbinary('STOR ' + fname, fp)

        sz = ftp.size(fname)
        good = (sz == n)
        ok &= good
        print(f'  {rel:34s} | {mdtm:18s} | {bakinfo:22s} | {n} vs {sz} {"OK" if good else "FAIL"}')

    ftp.quit()
    print(f'\nBackup uložen do: {bak}')
    print('DEPLOY ' + ('OK ✓' if ok else 'S CHYBOU ✗'))
    sys.exit(0 if ok else 1)


if __name__ == '__main__':
    main()
