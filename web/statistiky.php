<?php
// statistiky.php — Statistiky návštěvnosti a použití STL2LEČO (PHP 4.3.8 kompatibilní).
header("X-Powered-By:");
$dataDir = getenv('LECO_STATS_DIR');
if ($dataDir === false || $dataDir === '') $dataDir = dirname(__FILE__) . '/../leco-stats';
$DATA_PATH = $dataDir . '/.ht-stats.pstore';

function loadStoreS() {
    global $DATA_PATH;
    $st = array('views' => array(), 'dls' => array(), 'started' => 0);
    if (!is_file($DATA_PATH)) return $st;
    $fh = @fopen($DATA_PATH, 'rb');
    if (!$fh) return $st;
    while (($line = fgets($fh)) !== false) {
        $line = rtrim($line, "\r\n");
        if ($line === '') continue;
        $p = explode("\t", $line);
        if ($p[0] === 'V' && count($p) >= 3) $st['views'][$p[1]] = (int)$p[2];
        else if ($p[0] === 'D' && count($p) >= 3) $st['dls'][$p[1]] = (int)$p[2];
        else if ($p[0] === 'S' && count($p) >= 2) $st['started'] = (int)$p[1];
    }
    fclose($fh);
    return $st;
}
$st = loadStoreS();
$views = $st['views'];
$dls = $st['dls'];
arsort($views);
arsort($dls);
$totViews = array_sum($views);
$totDls = array_sum($dls);
$started = (int)$st['started'];
?>
<!DOCTYPE html>
<html lang="cs">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Statistiky použití | STL2LEČO</title>
<meta name="robots" content="noindex, follow">
<link rel="stylesheet" href="style.css">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
</head>
<body>
<header class="site-header">
  <div class="wrap">
    <a href="index.php" class="brand">STL2<span>LEČO</span></a>
    <nav class="main-nav">
      <a href="index.php">Převodník 3D → LEČO</a>
      <a href="statistiky.php" class="active">📊 Statistiky</a>
      <a href="https://klepeto.kuzelovi.cz/rop/">ŘOP2STL ↗</a>
      <a href="https://github.com/Vilda007/stl2leco" target="_blank" rel="noopener">GitHub ↗</a>
    </nav>
  </div>
</header>

<main class="wrap" style="margin-top:24px;margin-bottom:48px">
  <h1>📊 Statistiky STL2LEČO</h1>
  <p class="dim-note">Anonymní počítadlo návštěv a použitých akcí (nahrání modelů, režimy lečalizace, stažení STL/ZIP a kalibrační sady).<?php if ($started > 0) echo ' Měřeno od ' . date('j. n. Y', $started) . '.'; ?></p>

  <div class="stat-kpis" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:14px;margin:20px 0">
    <div class="panel"><div class="cfg-label">Celkem zobrazení</div><strong style="font-size:1.8rem"><?php echo (int)$totViews; ?></strong></div>
    <div class="panel"><div class="cfg-label">Celkem akcí &amp; stažení</div><strong style="font-size:1.8rem"><?php echo (int)$totDls; ?></strong></div>
    <div class="panel"><div class="cfg-label">Výzva: „Určitě přispěju“</div><strong style="font-size:1.8rem;color:#5ea046"><?php echo isset($dls['support:yes']) ? (int)$dls['support:yes'] : 0; ?></strong></div>
    <div class="panel"><div class="cfg-label">Výzva: „Kašlu na to“</div><strong style="font-size:1.8rem;color:#d1493f"><?php echo isset($dls['support:no']) ? (int)$dls['support:no'] : 0; ?></strong></div>
  </div>

  <div class="panel" style="margin-top:18px">
    <h2>Události a stažení</h2>
    <?php if (count($dls) === 0): ?>
      <p class="dim-note">Zatím nebyly zaznamenány žádné události.</p>
    <?php else: ?>
      <table class="dims" style="width:100%">
        <thead><tr><th style="text-align:left">Akce / režim</th><th style="text-align:right">Počet</th></tr></thead>
        <tbody>
        <?php foreach ($dls as $k => $n): ?>
          <tr><td><code><?php echo htmlspecialchars($k); ?></code></td><td style="text-align:right"><strong><?php echo (int)$n; ?></strong></td></tr>
        <?php endforeach; ?>
        </tbody>
      </table>
    <?php endif; ?>
  </div>
</main>

<footer class="site-footer">
  <div class="wrap">
    <p>STL2LEČO · <a href="index.php">Zpět do převodníku</a> · <a href="https://klepeto.kuzelovi.cz/rop/">ŘOP2STL</a> · <a href="mailto:vilem@kuzelovi.cz">✉️ vilem@kuzelovi.cz</a> · <a href="https://github.com/Vilda007/stl2leco" target="_blank" rel="noopener">GitHub</a></p>
    <p class="fine build-info">__LECO_BUILD_INFO__</p>
  </div>
</footer>
</body>
</html>
