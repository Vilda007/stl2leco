<?php
// STL2LEČO — chyba-reporting list (PHP 4.3.8; data: data/.ht-chyby.ndjson, \x1F-delimited)
header('Content-Type: text/html; charset=utf-8');
header('X-Robots-Tag: noindex, nofollow');

function f_esc($s) {
  return htmlspecialchars($s, ENT_QUOTES);
}
function f_render_field($s) {
  return nl2br(f_esc($s));
}
?>
<!doctype html>
<html lang="cs">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Hlášení chyb — STL2LEČO</title>

<meta name="description" content="Veřejný přehled hlášení chyb z webu STL2LEČO — stav oprav, typ hlášení.">
<meta name="robots" content="noindex, nofollow">
<link rel="icon" href="/leco/favicon.ico">
<link rel="icon" href="/leco/favicon-32x32.png" sizes="32x32" type="image/png">
<link rel="icon" href="/leco/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/leco/apple-touch-icon.png">

<style>
body{font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;margin:0;background:#0b1622;color:#e8e4d8}
.wrap{max-width:1100px;margin:0 auto;padding:24px 16px 60px}
h1{color:#d9a441;margin:0 0 6px}.fine{color:#8ea3b5;font-size:.88rem}
table{border-collapse:collapse;width:100%;margin-top:18px;font-size:.92rem}
th,td{border:1px solid #24384e;padding:7px 9px;text-align:left;vertical-align:top}
th{background:#132433;color:#d9a441;font-size:.85rem}
td small{color:#8ea3b5}
.b-wait{display:inline-block;padding:2px 8px;border-radius:10px;background:#3a3a1e;color:#e8d574;font-size:.8rem}
.b-done{display:inline-block;padding:2px 8px;border-radius:10px;background:#1e3a24;color:#8fdc9c;font-size:.8rem}
.back{color:#7fb2e0}
@media(max-width:640px){table{font-size:.82rem}td,th{padding:5px 6px}}
.site-footer{background:#101c29;border-top:1px solid #24384e;padding:18px 0;margin-top:30px}
.site-footer a{color:#7fb2e0}
</style>
</head>
<body><div class="wrap">
<h1>Hlášení chyb a oprav</h1>
<p class="fine">Přehled nahlášených chyb aplikace STL2LEČO (převod modelů na stavebnici LEČO). Zpracování řídí redakce mimo web; opravy se propisují do aplikace. Aktuální stav vždy ve sloupci „Stav“.</p>
<p><a class="back" href="index.php">← Zpět do aplikace</a></p>
<?php
$file = dirname(__FILE__) . '/data/.ht-chyby.ndjson';
$rows = array();
if (is_file($file)) {
  foreach (file($file) as $l) {
    $l = trim($l);
    if ($l === '') continue;
    $parts = explode(chr(31), $l);
    if (count($parts) >= 9) $rows[] = $parts;
  }
}
if (!count($rows)) {
  echo '<p>Zatím nejsou žádná hlášení. Našli jste chybu? Použijte formulář „Nahlásit chybu“ v aplikaci.</p>';
} else {
  echo '<table><thead><tr><th>#</th><th>Oblast</th><th>Co je špatně</th><th>Jak to má být správně</th><th>Kontakt (e-mail)?</th><th>Stav</th><th>Datum</th></tr></thead><tbody>';
  $rows = array_reverse($rows);
  foreach ($rows as $p) {
    $stav = $p[8];
    $stavCls = ($stav == 'vyřízeno' || $stav == 'opraveno') ? 'b-done' : 'b-wait';
    $stvMatch = '';
    if (preg_match('/^issue #(\\d+)$/', $stav, $mIssue)) { $stvMatch = $mIssue[1]; }
    $stavHtml = $stvMatch !== ''
      ? '<a class="back" href="https://github.com/Vilda007/stl2leco/issues/' . $stvMatch . '" target="_blank" rel="noopener">issue #' . $stvMatch . ' ↗</a>'
      : '<span class="' . $stavCls . '">' . f_esc($stav) . '</span>';
    $buildCol = (count($p) >= 10 && $p[9] !== '') ? '<br><small>' . f_esc($p[9]) . '</small>' : '';
    echo '<tr><td>' . f_esc($p[0]) . '</td>'
       . '<td>' . f_esc($p[4]) . '</td>'
       . '<td>' . f_render_field($p[5]) . '</td>'
       . '<td>' . f_render_field($p[6]) . '</td>'
       . '<td>' . ($p[7] !== '' ? '<span class="b-done">Ano</span>' : '<span class="b-wait">Ne</span>') . '</td>'
       . '<td>' . $stavHtml . '</td>'
       . '<td><small>' . f_esc($p[1]) . '</small>' . $buildCol . '</td></tr>';
  }
  echo '</tbody></table>';
  echo '<p class="fine">Celkem ' . count($rows) . ' hlášení.</p>';
}
?>
</div>
<footer class="site-footer">
  <div class="wrap">
    <p>STL2LEČO · <a href="https://klepeto.kuzelovi.cz/leco">klepeto.kuzelovi.cz/leco</a> · <a href="chyby.php">🐞 Hlášení chyb</a> · <a href="mailto:vilem@kuzelovi.cz">✉️ vilem@kuzelovi.cz</a> · <a href="https://github.com/Vilda007/stl2leco" target="_blank" rel="noopener">GitHub</a></p>
    <p class="fine">De-LEGO-izovaná stavebnice LEČO. Modely generovány z jednoho parametrického zdroje.</p>
    <p class="fine build-info">__LECO_BUILD_INFO__</p>
  </div>
</footer>
</body></html>
