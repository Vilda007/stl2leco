<?php
// api/stats.php — počítadlo návštěv a použití STL2LEČO.
// PHP 4.3.8 kompatibilní hosting (klepeto.kuzelovi.cz) — žádné ??/?:/type hints/json_*/__DIR__.
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Content-Type: application/json; charset=utf-8');

$dataDir = getenv('LECO_STATS_DIR');
if ($dataDir === false || $dataDir === '') $dataDir = dirname(__FILE__) . '/../../leco-stats';
$DATA_PATH = $dataDir . '/.ht-stats.pstore';
$VIEW_WINDOW = 30;
$DL_WINDOW = 5;
$MARK_KEEP = 86400;

if (!is_dir($dataDir)) { @mkdir($dataDir, 0777); }

function jt_esc($s) {
    $s = str_replace('\\', '\\\\', $s);
    $s = str_replace('"', '\\"', $s);
    $s = str_replace("\r", '\\r', $s);
    $s = str_replace("\n", '\\n', $s);
    $s = str_replace('</', '<\\/', $s);
    $out = ''; $len = strlen($s);
    for ($i = 0; $i < $len; $i++) {
        $c = ord($s[$i]);
        if ($c < 32) $out .= sprintf('\\u%04x', $c); else $out .= $s[$i];
    }
    return $out;
}
function jt_json($v) {
    if (is_null($v)) return 'null';
    if (is_bool($v)) return $v ? 'true' : 'false';
    if (is_int($v) || is_float($v)) return strval($v);
    if (is_string($v)) return '"' . jt_esc($v) . '"';
    if (is_array($v)) {
        $isList = true; $i = 0;
        foreach (array_keys($v) as $k) { if ($k !== $i) { $isList = false; break; } $i++; }
        $parts = array();
        if ($isList) {
            foreach ($v as $item) $parts[] = jt_json($item);
            return '[' . implode(',', $parts) . ']';
        }
        foreach ($v as $k => $item) $parts[] = '"' . jt_esc(strval($k)) . '":' . jt_json($item);
        return '{' . implode(',', $parts) . '}';
    }
    return 'null';
}
function jresp($j) { echo jt_json($j); exit; }
function jbad($why) {
    header('HTTP/1.0 400 Bad Request');
    $err = array('ok' => 0, 'err' => $why);
    echo jt_json($err);
    exit;
}

function leco_client_ip() {
    if (!empty($_SERVER['HTTP_X_REAL_IP']) && trim($_SERVER['HTTP_X_REAL_IP']) !== '') return trim($_SERVER['HTTP_X_REAL_IP']);
    if (!empty($_SERVER['HTTP_X_FORWARDED_FOR'])) {
        $parts = explode(',', $_SERVER['HTTP_X_FORWARDED_FOR']);
        $ip = trim($parts[0]);
        if ($ip !== '') return $ip;
    }
    if (isset($_SERVER['REMOTE_ADDR']) && $_SERVER['REMOTE_ADDR'] !== '') return $_SERVER['REMOTE_ADDR'];
    return '0.0.0.0';
}
$ipv = leco_client_ip();
$ua = isset($_SERVER['HTTP_USER_AGENT']) ? $_SERVER['HTTP_USER_AGENT'] : '';
$visitKey = sha1($ipv . '|' . $ua);

$act = isset($_GET['act']) ? strval($_GET['act']) : '';
if ($act === 'v' || $act === 'view') $act = 'v';
if ($act === 'd' || $act === 'dl' || $act === 'download') $act = 'd';
if ($act === 's' || $act === 'summary' || $act === 'stats') $act = 's';
if ($act !== 'v' && $act !== 'd' && $act !== 's') {
    jbad('act in {v=view, d=download, s=summary}');
}

function clampKey($v, $re, $def) {
    if (preg_match('/^(' . $re . ')$/', $v)) return $v;
    if (strlen($v) > 200) return 'x';
    $s = preg_replace('/[^' . str_replace('/', '', $re) . ']/', '', $v);
    if (empty($s)) $s = $def;
    return substr($s, 0, 120);
}

function storeKey($s, $iphash, $vkey) { return $s . "\x01" . $iphash . "\x01" . $vkey; }
function loadStore() {
    global $DATA_PATH;
    $st = array('views' => array(), 'dls' => array(), 'marks' => array(), 'started' => 0);
    if (!is_file($DATA_PATH)) return $st;
    $fh = @fopen($DATA_PATH, 'rb');
    if (!$fh) return $st;
    while (($line = fgets($fh)) !== false) {
        $line = rtrim($line, "\r\n");
        if ($line === '') continue;
        $p = explode("\t", $line);
        if ($p[0] === 'V' && count($p) >= 3) $st['views'][$p[1]] = (int)$p[2];
        else if ($p[0] === 'D' && count($p) >= 3) $st['dls'][$p[1]] = (int)$p[2];
        else if ($p[0] === 'M' && count($p) >= 5) $st['marks'][storeKey($p[1], $p[2], $p[3])] = (int)$p[4];
        else if ($p[0] === 'S' && count($p) >= 2) $st['started'] = (int)$p[1];
    }
    fclose($fh);
    return $st;
}
function saveStore($st) {
    global $DATA_PATH, $MARK_KEEP;
    $now = time();
    $out = array();
    $started = isset($st['started']) && $st['started'] > 0 ? (int)$st['started'] : $now;
    $out[] = "S\t" . $started;
    foreach ($st['views'] as $k => $n) $out[] = "V\t" . $k . "\t" . ((int)$n);
    foreach ($st['dls'] as $k => $n)   $out[] = "D\t" . $k . "\t" . ((int)$n);
    foreach ($st['marks'] as $mk => $ts) {
        if ($now - ((int)$ts) > $MARK_KEEP) continue;
        $parts = explode("\x01", $mk);
        if (count($parts) === 3) $out[] = "M\t" . $parts[0] . "\t" . $parts[1] . "\t" . $parts[2] . "\t" . ((int)$ts);
    }
    $tmp = $DATA_PATH . '.tmp.' . getmypid();
    $fh = @fopen($tmp, 'wb');
    if (!$fh) return false;
    fwrite($fh, implode("\n", $out) . "\n");
    fclose($fh);
    @rename($tmp, $DATA_PATH);
    return true;
}

if ($act === 's') {
    $st = loadStore();
    jresp(array(
        'ok' => 1,
        'views' => $st['views'],
        'dls' => $st['dls'],
        'totals' => array('views' => array_sum($st['views']), 'dls' => array_sum($st['dls'])),
    ));
}

$now = time();
$st = loadStore();
if ($st['started'] <= 0) $st['started'] = $now;

if ($act === 'v') {
    $page = clampKey(isset($_GET['page']) ? strval($_GET['page']) : 'index', '[a-z0-9_-]+', 'index');
    $mk = storeKey('v', $visitKey, $page);
    $prev = isset($st['marks'][$mk]) ? (int)$st['marks'][$mk] : 0;
    $counted = 0;
    if ($now - $prev >= $VIEW_WINDOW) {
        $st['views'][$page] = (isset($st['views'][$page]) ? (int)$st['views'][$page] : 0) + 1;
        $st['marks'][$mk] = $now;
        $counted = 1;
        saveStore($st);
    }
    jresp(array('ok' => 1, 'counted' => $counted, 'views' => isset($st['views'][$page]) ? (int)$st['views'][$page] : 0));
}

if ($act === 'd') {
    $ev = clampKey(isset($_GET['ev']) ? strval($_GET['ev']) : 'dl', '[A-Za-z0-9_.:|-]+', 'dl');
    $mk = storeKey('d', $visitKey, $ev);
    $prev = isset($st['marks'][$mk]) ? (int)$st['marks'][$mk] : 0;
    $counted = 0;
    if ($now - $prev >= $DL_WINDOW) {
        $st['dls'][$ev] = (isset($st['dls'][$ev]) ? (int)$st['dls'][$ev] : 0) + 1;
        $st['marks'][$mk] = $now;
        $counted = 1;
        saveStore($st);
    }
    jresp(array('ok' => 1, 'counted' => $counted, 'dls' => isset($st['dls'][$ev]) ? (int)$st['dls'][$ev] : 0));
}
?>
