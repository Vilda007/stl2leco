#!/usr/bin/env python3
"""
deploy-ftp.py — bezpečný rekurzivní FTP deploy web/ na produkční hosting (/leco/).
Vždy nejprve zálohuje existující soubory, poté nahraje a ověří velikost.
Nahrazuje ?v=LATEST deterministickým razítkem a __LECO_BUILD_INFO__ informací o releasu,
buildu, použitém leco-core a čase nasazení.
"""
import ftplib
import html
import io
import json
import os
import re
import subprocess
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
LECO_CORE_DIR = os.path.expanduser(
    env('LECO_CORE_DIR', os.path.join(os.path.dirname(BASE), 'leco-core'))
)
DRY = '--dry-run' in sys.argv
TEXT_EXTS = ('.php', '.js', '.html', '.css')
GITHUB_REPO_URL = 'https://github.com/Vilda007/stl2leco'
LECO_CORE_URL = 'https://github.com/Vilda007/leco-core'
LECO_CORE_VERSION_FILE = os.path.join(BASE, 'web', 'js', 'leco-core', 'VERSION.json')
BUILD_INFO_TOKEN = '__LECO_BUILD_INFO__'
BUILD_INFO_PLAIN_TOKEN = '__LECO_BUILD_INFO_PLAIN__'


def _git_out(repo_dir, args):
    try:
        res = subprocess.run(
            ['git'] + args,
            cwd=repo_dir, capture_output=True, text=True, timeout=10,
        )
        if res.returncode == 0:
            return res.stdout.strip()
    except Exception:
        pass
    return ''


def deploy_stamp():
    override = os.environ.get('LECO_STAMP')
    if override:
        return override
    out = _git_out(BASE, ['log', '-1', '--format=%cd', '--date=format:%Y%m%d%H%M', '--', 'web'])
    if len(out) == 12 and out.isdigit():
        return out
    return datetime.now().strftime('%Y%m%d%H%M')


def _format_repo_ref(repo_dir, repo_url, label_override=None):
    desc = _git_out(repo_dir, ['describe', '--tags', '--long', '--always'])
    short_sha = _git_out(repo_dir, ['rev-parse', '--short', 'HEAD']) or 'unknown'
    full_sha = _git_out(repo_dir, ['rev-parse', 'HEAD'])
    dirty = bool(_git_out(repo_dir, ['status', '--porcelain']))

    tag = ''
    ahead = 0
    m = re.match(r'^(.+)-(\d+)-g([0-9a-f]+)$', desc)
    if m:
        tag = m.group(1)
        ahead = int(m.group(2))
        short_sha = m.group(3)
    elif desc and desc != short_sha:
        tag = desc

    if label_override:
        tag = label_override
        ahead = 0

    dirty_suffix = '-dirty' if dirty else ''
    if tag:
        rel_plain = f'{tag}+{ahead}' if ahead > 0 else tag
        rel_html = (
            f'<a href="{repo_url}/releases/tag/{html.escape(tag, True)}" '
            f'target="_blank" rel="noopener">{html.escape(tag)}</a>'
            + (f'+{ahead}' if ahead > 0 else '')
        )
    else:
        rel_plain = 'dev'
        rel_html = 'dev'

    sha_label = short_sha + dirty_suffix
    if full_sha and not dirty:
        sha_html = (
            f'<a href="{repo_url}/commit/{html.escape(full_sha, True)}" '
            f'target="_blank" rel="noopener"><code>{html.escape(sha_label)}</code></a>'
        )
    else:
        sha_html = f'<code>{html.escape(sha_label)}</code>'

    return rel_plain, rel_html, sha_label, sha_html


def build_info_meta(stamp):
    rel_plain, rel_html, sha_label, sha_html = _format_repo_ref(
        BASE, GITHUB_REPO_URL, os.environ.get('LECO_RELEASE')
    )
    now = datetime.now()
    deployed_at = os.environ.get('LECO_DEPLOY_TIME') or (
        f'{now.day}. {now.month}. {now.year} {now:%H:%M}'
    )

    core_plain = ''
    core_html = ''
    meta = {}
    if os.path.isfile(LECO_CORE_VERSION_FILE):
        try:
            with open(LECO_CORE_VERSION_FILE, encoding='utf-8') as fp:
                meta = json.load(fp)
        except Exception:
            meta = {}
    if meta.get('release') or meta.get('commit') or meta.get('shortCommit'):
        c_repo = meta.get('repo') or LECO_CORE_URL
        c_rel = os.environ.get('LECO_CORE_RELEASE') or meta.get('release') or 'dev'
        c_ahead = int(meta.get('ahead') or 0)
        c_full = meta.get('commit') or ''
        c_short = meta.get('shortCommit') or (c_full[:7] if c_full else 'unknown')
        if c_rel != 'dev':
            c_rel_p = f'{c_rel}+{c_ahead}' if c_ahead > 0 else c_rel
            c_rel_h = (
                f'<a href="{c_repo}/releases/tag/{html.escape(c_rel, True)}" '
                f'target="_blank" rel="noopener">{html.escape(c_rel)}</a>'
                + (f'+{c_ahead}' if c_ahead > 0 else '')
            )
        else:
            c_rel_p = 'dev'
            c_rel_h = 'dev'
        if c_full:
            c_sha_h = (
                f'<a href="{c_repo}/commit/{html.escape(c_full, True)}" '
                f'target="_blank" rel="noopener"><code>{html.escape(c_short)}</code></a>'
            )
        else:
            c_sha_h = f'<code>{html.escape(c_short)}</code>'
        core_plain = f' · leco-core {c_rel_p} ({c_short})'
        core_html = f' · leco-core {c_rel_h} ({c_sha_h})'
    elif os.path.isdir(LECO_CORE_DIR):
        c_rel_p, c_rel_h, c_sha_p, c_sha_h = _format_repo_ref(LECO_CORE_DIR, LECO_CORE_URL)
        core_plain = f' · leco-core {c_rel_p} ({c_sha_p})'
        core_html = f' · leco-core {c_rel_h} ({c_sha_h})'

    plain = f'Release {rel_plain} · build {sha_label} ({stamp}){core_plain} · nasazeno {deployed_at}'
    rendered = (
        f'Release {rel_html} · build {sha_html} ({html.escape(stamp)}){core_html}'
        f' · nasazeno {html.escape(deployed_at)}'
    )
    return plain, rendered


DEFAULT_WEB_FILES = [
    'index.php',
    'statistiky.php',
    'chyby.php',
    'api/stats.php',
    'api/formular-api.php',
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
    'js/chyby-form.js',
    'js/i18n.js',
    'js/leco-core/polygon-ops.js',
    'js/leco-core/font-arial-black.js',
    'js/leco-core/bottom-stamp.js',
    'js/leco-core/cone-logo.js',
    'js/leco-core/stl-exporter.js',
    'js/leco-core/csg-manifold.js',
    'js/leco-core/legalize-core.js',
    'js/leco-core/legalize-slice-core.js',
    'js/leco-core/VERSION.json',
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

FILES = list(dict.fromkeys(DEFAULT_WEB_FILES))


def load_creds():
    vals = {}
    if os.path.isfile(CREDS):
        with open(CREDS, 'r', encoding='utf-8') as f:
            for line in f:
                s = line.strip()
                if not s or s.startswith('#') or '=' not in s:
                    continue
                k, v = s.split('=', 1)
                vals[k.strip()] = v.strip().strip('"').strip("'")
    for k in ('FTP_HOST', 'FTP_USER', 'FTP_PASS', 'FTP_PORT'):
        if os.environ.get(k):
            vals[k] = os.environ[k]
    if not all(k in vals and vals[k] for k in ('FTP_HOST', 'FTP_USER', 'FTP_PASS')):
        return None
    return vals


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


def prepare_payload(src, rel, stamp, build_info_html, build_info_plain=''):
    with open(src, 'rb') as fp:
        raw = fp.read()
    ext = os.path.splitext(rel)[1].lower()
    if ext not in TEXT_EXTS:
        return raw, 0, 0
    txt = raw.decode('utf-8')
    replaced_v = txt.count('?v=LATEST')
    replaced_b = txt.count(BUILD_INFO_TOKEN)
    if replaced_v:
        txt = txt.replace('?v=LATEST', f'?v={stamp}')
    if BUILD_INFO_PLAIN_TOKEN in txt:
        txt = txt.replace(BUILD_INFO_PLAIN_TOKEN, html.escape(build_info_plain, True))
    if replaced_b:
        txt = txt.replace(BUILD_INFO_TOKEN, build_info_html)
    return txt.encode('utf-8'), replaced_v, replaced_b


def main():
    stamp = deploy_stamp()
    build_plain, build_html = build_info_meta(stamp)
    print(f'=== deploy-ftp.py (STL2LEČO) | stamp ?v={stamp} | source={LOCALDIR} -> /{REMOTE}/ ===')
    print(f'=== {build_plain} ===')

    missing = False
    total_bytes = 0
    for rel in FILES:
        src = os.path.join(LOCALDIR, *rel.split('/'))
        if not os.path.isfile(src):
            print(f'  ✗ {rel}: chybí lokálně ({src})')
            missing = True
            continue
        payload, _, _ = prepare_payload(src, rel, stamp, build_html, build_plain)
        total_bytes += len(payload)
        if DRY:
            print(f'  [dry] {rel:34s} {len(payload):8d} B  ->  /{REMOTE}/{rel}')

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
        payload, _, _ = prepare_payload(src, rel, stamp, build_html, build_plain)
        n = len(payload)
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

        ftp.storbinary('STOR ' + fname, io.BytesIO(payload))
        rsize = ftp.size(fname)
        match = (rsize == n)
        if not match:
            ok = False
        print(f'  {rel:34s} | {mdtm:18s} | {bakinfo:22s} | {n} vs {rsize} {"OK" if match else "MISMATCH!"}')

    ftp.quit()
    print(f'\nBackup uložen do: {bak}')
    if not ok:
        print('VAROVÁNÍ: Některé velikosti po uploadu nesouhlasí!')
        sys.exit(3)
    print('DEPLOY OK ✓')


if __name__ == '__main__':
    main()
