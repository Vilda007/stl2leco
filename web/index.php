<?php header("X-Powered-By:"); header("Cache-Control: no-cache, must-revalidate"); header("Pragma: no-cache"); ?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>STL2LEČO — 3D STL / OBJ / 3MF to LEČO Brick Converter &amp; Slicer</title>
<meta name="description" content="Nahrajte libovolný 3D model (STL, OBJ, 3MF) a převeďte jej na 100 % vodotěsnou stavebnici LEČO — skutečné kostičky i přesný řez se zacvakávacími spoji. Upload any 3D model and convert it to LEČO bricks or interlocking parts.">
<meta name="keywords" content="STL2LEČO, STL to LEGO, STL na LEGO, stavebnice LEČO, 3D tisk, 3MF, OBJ, voxelizace, kalibrační sada LEČO">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<meta name="author" content="STL2LEČO · Klepeto">
<link rel="canonical" href="https://klepeto.kuzelovi.cz/leco/">
<link rel="sitemap" type="application/xml" title="Sitemap" href="https://klepeto.kuzelovi.cz/leco/sitemap.xml">
<meta property="og:type" content="website">
<meta property="og:locale" content="en_US">
<meta property="og:site_name" content="STL2LEČO">
<meta property="og:url" content="https://klepeto.kuzelovi.cz/leco/">
<meta property="og:title" content="STL2LEČO — 3D STL / OBJ / 3MF to LEČO Brick Converter">
<meta property="og:description" content="Upload any 3D model and convert it into real LEČO bricks or exact interlocking sliced parts with 3D layer & exploded preview.">
<meta property="og:image" content="https://klepeto.kuzelovi.cz/leco/og-preview.png?v=202612141650">
<meta property="og:image:width" content="1563">
<meta property="og:image:height" content="602">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="STL2LEČO — 3D to LEČO Brick Converter">
<meta name="twitter:description" content="Online STL/OBJ/3MF to LEČO brickifier & exact interlocking slicer with shrinkage calibration.">
<meta name="twitter:image" content="https://klepeto.kuzelovi.cz/leco/og-preview.png?v=202612141650">
<meta name="theme-color" content="#11151b">
<link rel="stylesheet" href="style.css?v=202612141355">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="icon" href="favicon.ico" sizes="any">
<link rel="icon" href="favicon-32x32.png" type="image/png" sizes="32x32">
<link rel="apple-touch-icon" href="apple-touch-icon.png" sizes="180x180">
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "WebApplication",
  "name": "STL2LEČO",
  "url": "https://klepeto.kuzelovi.cz/leco/",
  "applicationCategory": "DesignApplication",
  "operatingSystem": "Web",
  "isAccessibleForFree": true,
  "offers": { "@type": "Offer", "price": "0", "priceCurrency": "EUR" }
}
</script>
<script type="importmap">
{
  "imports": {
    "three": "https://cdn.jsdelivr.net/npm/three@0.187.0/build/three.module.js",
    "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/"
  }
}
</script>
</head>
<body>
<header class="site-header">
  <div class="wrap">
    <a href="index.php" class="brand">STL2<span>LEČO</span></a>
    <nav class="main-nav">
      <a href="index.php" class="active" data-i18n="navConverter">3D → LEČO Converter</a>
      <a href="#jak-to-funguje" data-i18n="navHow">How it works</a>
      <a href="statistiky.php" data-i18n="navStats">📊 Statistics</a>
      <a href="https://klepeto.kuzelovi.cz/rop/">ŘOP2STL ↗</a>
      <a href="https://github.com/Vilda007/stl2leco" target="_blank" rel="noopener">GitHub ↗</a>
      <span class="lang-switcher" aria-label="Language">
        <button type="button" class="lang-btn" data-lang="cs" title="Čeština">🇨🇿 CZ</button>
        <button type="button" class="lang-btn active" data-lang="en" title="English">🇬🇧 EN</button>
      </span>
    </nav>
  </div>
</header>

<main>
<section class="hero" style="padding:24px 0 16px">
  <div class="wrap">
    <h1 data-i18n-html="heroTitle">Convert any 3D model into <em>LEČO bricks</em></h1>
    <p class="lead" data-i18n-html="heroLead"></p>
    <div class="hero-badges">
      <span class="badge" data-i18n="badgeMode1"></span>
      <span class="badge badge-blue" data-i18n="badgeMode2"></span>
      <span class="badge badge-dim" data-i18n="badgeInfo"></span>
    </div>
  </div>
</section>

<div class="wrap" style="margin-top:14px">
  <section class="workbench" id="main-workbench">

    <!-- LEVÁ ČÁST: INTERAKTIVNÍ 3D SCÉNA + LEČO PANEL -->
    <div class="panel">
      <h2><span data-i18n="viewerTitle">Interactive 3D Preview</span> <span class="hint" id="model-status-hint" data-i18n="viewerHint"></span></h2>

      <div class="viewer-toolbar">
        <div class="btn-row" id="view-mode-row" style="margin:0">
          <button type="button" data-viewmode="leco" class="active" data-i18n="viewLeco" title="[2]/[3]"></button>
          <button type="button" data-viewmode="original" data-i18n="viewOriginal" title="[1]"></button>
        </div>
        <span class="sep"></span>
        <button type="button" data-cam="3d" class="active" data-i18n="cam3d" title="[D]">3D</button>
        <button type="button" data-cam="top" data-i18n="camTop" title="[T]"></button>
        <button type="button" data-cam="front" data-i18n="camFront" title="[F]"></button>
        <button type="button" data-cam="rear" data-i18n="camRear" title="[R]"></button>
        <button type="button" data-cam="side" data-i18n="camSide" title="[S]"></button>
        <span class="sep"></span>
        <button type="button" id="btn-fullwidth" data-i18n="btnFullwidth" title="[W]"></button>
      </div>

      <div id="scene-3d"></div>
      <div class="shortcut-bar" id="shortcuts-hint" data-i18n="shortcutsHint"></div>

      <div id="legalize-panel" class="legalize-panel" style="margin-top:12px">
        <div class="legalize-head">
          <div>
            <strong data-i18n="panelHead"></strong>
            <div id="legalize-stats" class="legalize-stats">…</div>
          </div>
          <button type="button" id="btn-rebuild" class="btn-primary" style="padding:6px 12px;font-size:.82rem" data-i18n="btnRebuild"></button>
        </div>

        <div class="btn-row" id="legalize-mode-row" style="margin-bottom:10px">
          <button type="button" data-legmode="slice" class="active" data-i18n="modeSlice" title="[2]"></button>
          <button type="button" data-legmode="bricks" data-i18n="modeBricks" title="[3]"></button>
        </div>

        <div class="legalize-controls">
          <div class="legalize-row">
            <span style="min-width:118px;font-weight:600" data-i18n="lblLayers"></span>
            <button type="button" id="leg-layer-prev" style="padding:3px 9px">◀</button>
            <input type="range" id="leg-layer-slider" min="1" max="1" step="1" value="1">
            <button type="button" id="leg-layer-next" style="padding:3px 9px">▶</button>
            <strong id="leg-layer-val" style="min-width:84px;text-align:right;font-family:var(--mono)">1 / 1</strong>
          </div>
          <div id="leg-layer-info" class="legalize-layer-info"></div>

          <div class="legalize-row">
            <span style="min-width:118px;font-weight:600" data-i18n="lblExplode"></span>
            <input type="range" id="leg-explode-slider" min="0" max="100" step="2" value="34">
            <strong id="leg-explode-val" style="min-width:44px;text-align:right;font-family:var(--mono)">34 %</strong>
            <button type="button" id="leg-explode-toggle" style="padding:4px 10px;font-size:.8rem" data-i18n="btnExplode"></button>
            <label style="display:inline-flex;align-items:center;gap:5px;font-size:.8rem;color:var(--text-dim);cursor:pointer;margin-left:auto">
              <input type="checkbox" id="leg-distinct-colors" checked> <span data-i18n="lblDistinct"></span>
            </label>
          </div>

          <div class="legalize-row" style="flex-wrap:wrap;gap:14px">
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:.84rem;cursor:pointer">
              <input type="checkbox" id="leg-roof-studs">
              <strong data-i18n="lblRoofStuds"></strong>
            </label>
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:.84rem;cursor:pointer">
              <input type="checkbox" id="leg-bottom-antistuds">
              <strong data-i18n="lblBottomAntistuds"></strong>
            </label>
            <label id="solid-wrap" style="display:inline-flex;align-items:center;gap:6px;font-size:.84rem;cursor:pointer">
              <input type="checkbox" id="leg-solid">
              <span data-i18n="lblSolid"></span>
            </label>
            <label id="hollow-wrap" style="display:none;align-items:center;gap:6px;font-size:.84rem;cursor:pointer">
              <input type="checkbox" id="leg-hollow" checked>
              <span data-i18n="lblHollow"></span>
            </label>
          </div>

          <div class="legalize-row" style="border-top:1px dashed rgba(217,164,65,.28);padding-top:8px;margin-top:4px">
            <span style="min-width:162px;font-weight:600" data-i18n="lblStudDiam"></span>
            <input type="range" id="leg-stud-slider" min="4.50" max="5.50" step="0.05" value="5.00">
            <strong id="leg-stud-val" style="min-width:64px;text-align:right;font-family:var(--mono)">5.00 mm</strong>
          </div>
          <div class="legalize-row">
            <span style="min-width:162px;font-weight:600" data-i18n="lblSockDiam"></span>
            <input type="range" id="leg-sock-slider" min="4.50" max="5.50" step="0.05" value="5.20">
            <strong id="leg-sock-val" style="min-width:64px;text-align:right;font-family:var(--mono)">5.20 mm</strong>
          </div>
          <div class="legalize-row" style="justify-content:space-between;flex-wrap:wrap;gap:6px">
            <span id="leg-tol-hint" style="font-size:.78rem;color:var(--text-dim)"></span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
              <button type="button" id="leg-tol-reset" style="padding:4px 9px;font-size:.78rem" data-i18n="btnTolReset"></button>
              <button type="button" id="btn-leg-calib" class="btn-secondary" style="padding:4px 10px;font-size:.8rem" data-i18n="btnCalib"></button>
            </div>
          </div>
        </div>

        <div id="legalize-bom" class="legalize-bom"></div>
        <div id="legalize-downloads" class="dl-actions"></div>
        <div id="leco-warnings" class="leco-warnings" style="display:none"></div>
      </div>
    </div>

    <!-- PRAVÁ ČÁST: NAHRÁNÍ MODELU, ORIENTACE, MĚŘÍTKO A PODPORA -->
    <div class="panel">
      <h2><span data-i18n="uploadTitle"></span> <span class="hint" data-i18n="uploadHint"></span></h2>

      <div class="upload-dropzone" id="upload-dropzone" tabindex="0" role="button">
        <strong data-i18n="dropStrong"></strong>
        <span data-i18n-html="dropSpan"></span>
        <input type="file" id="file-input" accept=".stl,.obj,.3mf" hidden>
      </div>

      <div class="cfg-group" style="margin-top:10px">
        <span class="cfg-label" data-i18n="lblSamples"></span>
        <div class="sample-row" id="sample-buttons">
          <button type="button" data-sample="cone" class="active" data-i18n="sampleCone"></button>
          <button type="button" data-sample="pyramid" data-i18n="samplePyramid"></button>
          <button type="button" data-sample="house" data-i18n="sampleHouse"></button>
          <button type="button" data-sample="cube" data-i18n="sampleCube"></button>
        </div>
      </div>

      <div class="cfg-group">
        <span class="cfg-label" data-i18n="lblUnitsScale"></span>
        <div class="btn-row" id="unit-row" style="margin-bottom:8px">
          <button type="button" data-unit="1" class="active" data-i18n="unitMm"></button>
          <button type="button" data-unit="10" data-i18n="unitCm"></button>
          <button type="button" data-unit="1000" data-i18n="unitM"></button>
          <button type="button" data-unit="25.4" data-i18n="unitInch"></button>
        </div>
        <div class="custom-scale-row">
          <label for="scale-pct" data-i18n="lblScalePct"></label>
          <input type="number" id="scale-pct" min="1" max="5000" step="5" value="100" style="width:76px">
          <label for="target-width-mm" style="margin-left:8px" data-i18n="lblTargetWidth"></label>
          <input type="number" id="target-width-mm" min="8" max="600" step="1" value="48" style="width:76px">
        </div>
        <div id="model-dims-info" class="dim-note" style="margin-top:6px"></div>
      </div>

      <div class="cfg-group">
        <span class="cfg-label" data-i18n="lblOrient"></span>
        <div class="btn-row">
          <button type="button" id="rot-x">↻ X +90°</button>
          <button type="button" id="rot-y">↻ Y +90°</button>
          <button type="button" id="rot-z">↻ Z +90°</button>
          <button type="button" id="rot-reset" data-i18n="btnRotReset"></button>
        </div>
      </div>

      <div class="cfg-group">
        <span class="cfg-label" data-i18n="lblColor"></span>
        <div class="color-swatches" id="color-swatches">
          <button type="button" class="color-swatch" data-color="0x9aa3ad" style="background:#9aa3ad"></button>
          <button type="button" class="color-swatch" data-color="0x4b545e" style="background:#4b545e"></button>
          <button type="button" class="color-swatch" data-color="0xd1493f" style="background:#d1493f"></button>
          <button type="button" class="color-swatch" data-color="0x2f6fb5" style="background:#2f6fb5"></button>
          <button type="button" class="color-swatch active" data-color="0xe3b22b" style="background:#e3b22b"></button>
          <button type="button" class="color-swatch" data-color="0x5ea046" style="background:#5ea046"></button>
          <button type="button" class="color-swatch" data-color="0xe8732a" style="background:#e8732a"></button>
          <button type="button" class="color-swatch" data-color="0xe8ecef" style="background:#e8ecef"></button>
        </div>
      </div>

      <div class="cfg-group">
        <span class="cfg-label" data-i18n="lblSupport"></span>
        <div class="podpora">
          <img src="podpora-qr.jpg" alt="QR payment — STL2LEČO" width="140" height="165" loading="lazy">
          <div id="sidebar-support-body"></div>
        </div>
      </div>
    </div>

  </section>

  <section id="jak-to-funguje" class="panel" style="margin-top:20px;margin-bottom:36px">
    <h2 data-i18n="howTitle"></h2>
    <div class="about">
      <div>
        <h3 data-i18n="how1Title"></h3>
        <p data-i18n-html="how1Desc"></p>
      </div>
      <div>
        <h3 data-i18n="how2Title"></h3>
        <p data-i18n-html="how2Desc"></p>
      </div>
      <div>
        <h3 data-i18n="how3Title"></h3>
        <p data-i18n-html="how3Desc"></p>
      </div>
    </div>

    <h2 data-i18n="constraintsTitle" style="margin-top:26px"></h2>
    <div class="about" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">
      <div>
        <h3 data-i18n="c1Title"></h3>
        <p data-i18n-html="c1Desc"></p>
      </div>
      <div>
        <h3 data-i18n="c2Title"></h3>
        <p data-i18n-html="c2Desc"></p>
      </div>
      <div>
        <h3 data-i18n="c3Title"></h3>
        <p data-i18n-html="c3Desc"></p>
      </div>
      <div>
        <h3 data-i18n="c4Title"></h3>
        <p data-i18n-html="c4Desc"></p>
      </div>
    </div>
  </section>
</div>
</main>

<dialog id="support-modal" class="support-modal">
  <h3 id="support-modal-title" style="margin:0 0 6px;color:#d9a441"></h3>
  <p id="support-modal-text" style="margin:0;color:var(--text-dim);font-size:.92rem"></p>
  <div class="support-modal-body">
    <img src="podpora-qr.jpg" alt="QR payment" width="140" height="165" style="border-radius:8px;flex-shrink:0">
    <div id="support-modal-accounts" style="font-size:.86rem;line-height:1.5"></div>
  </div>
  <div class="modal-actions" style="display:flex;gap:10px;justify-content:flex-end;margin-top:12px">
    <button type="button" id="support-no"></button>
    <button type="button" id="support-yes" class="btn-primary"></button>
  </div>
</dialog>

<?php
  $faSaltFile = dirname(__FILE__) . '/data/.ht-form-salt';
  $faSalt = '';
  if (is_file($faSaltFile)) $faSalt = trim(@file_get_contents($faSaltFile));
  if (strlen($faSalt) < 20) {
    $faSalt = substr(md5(uniqid(mt_rand())), 0, 32);
    $fpSalt = @fopen($faSaltFile, 'w');
    if ($fpSalt) { fwrite($fpSalt, $faSalt); fclose($fpSalt); @chmod($faSaltFile, 0644); }
  }
  $faTok = substr(md5($faSalt . '|chyba|aplikace|' . date('Ymd')), 0, 12);
?>
<section id="hlaseni-section" class="panel" style="margin:26px auto 8px;max-width:860px">
  <h2 style="color:#d9a441;margin:4px 0 2px">🐞 Nahlásit chybu v aplikaci</h2>
  <p style="font-size:.9rem;color:var(--text-dim);line-height:1.55;margin:8px 0 0">
    Našli jste chybu v převodu, stavebnici nebo webu? Napište co nejpřesnější slovní popis: <strong>(1) co je špatně</strong> (kde, v jakém kroku, s jakým modelem/parametry), <strong>(2) jak by to mělo být správně</strong> (ideálně s ukázkou/odkazem na STL/OBJ/3MF vstup). Čím přesnější popis, tím rychlejší oprava.
  </p>
  <form id="hlaseni-form" action="api/formular-api.php" method="post" novalidate style="margin-top:12px">
    <input type="hidden" name="web" value="" style="position:absolute;left:-9999px" tabindex="-1" autocomplete="off" aria-hidden="true">
    <input type="hidden" name="ts0" value='<?php echo time(); ?>'>
    <input type="hidden" name="token" value='<?php echo htmlspecialchars($faTok, ENT_QUOTES); ?>'>
    <input type="hidden" name="build" value="__LECO_BUILD_INFO_PLAIN__">
    <label style="display:block;font-size:.9rem;margin-top:8px"><strong>Typ hlášeného problému</strong>
      <select name="typ" style="width:100%;max-width:420px">
        <option value="prevod-geometrie">Převod / geometrie modelu</option>
        <option value="leco-dily">Stavebnice LEČO (dílce, spoje, rozklad)</option>
        <option value="export">Export STL / tisk</option>
        <option value="web">Web / používání aplikace</option>
        <option value="jina">Jiná chyba</option>
      </select>
    </label>
    <label style="display:block;font-size:.9rem;margin-top:10px"><strong>Co je špatně (přesný popis, kde a v čem) *</strong>
      <textarea name="co" rows="4" maxlength="3000" required style="width:100%" placeholder="např.: při převodu modelu X v měřítku 1:87 se v 5. vrstvě vylámou 3 dílce a nezůstávají spojené; parametry: …"></textarea>
    </label>
    <label style="display:block;font-size:.9rem;margin-top:10px"><strong>Jak by to mělo být správně *</strong>
      <textarea name="jak" rows="3" maxlength="3000" required style="width:100%" placeholder="např.: spoj má být pevný jako v LEČO; podle…"></textarea>
    </label>
    <label style="display:block;font-size:.9rem;margin-top:10px">Kontakt (nepovinné — e-mail, jen pokud si přejete odpověď)
      <input type="text" name="kontakt" maxlength="120" style="width:100%;max-width:420px">
    </label>
    <div style="margin-top:12px;display:flex;gap:12px;align-items:center;flex-wrap:wrap">
      <button type="submit" class="btn-primary">Odeslat hlášení</button>
      <span id="hlaseni-status" style="font-size:.9rem;color:var(--text-dim)"></span>
    </div>
    <p style="font-size:.78rem;color:#8ea3b5;margin:10px 0 0">Přehled hlášení a stavů oprav: <a href="chyby.php" style="color:#7fb2e0">chyby.php</a>. Hlášení obsahující spam, reklamy nebo nebezpečný kód budou vymazána.</p>
  </form>
</section>

<footer class="site-footer">
  <div class="wrap">
    <p>STL2LEČO · <a href="https://klepeto.kuzelovi.cz/leco/">klepeto.kuzelovi.cz/leco</a> · <a href="statistiky.php" data-i18n="navStats">📊 Statistiky</a> · <a href="chyby.php">🐞 Hlášení chyb</a> · <a href="https://klepeto.kuzelovi.cz/rop/">ŘOP2STL</a> · <a href="mailto:vilem@kuzelovi.cz">✉️ vilem@kuzelovi.cz</a> · <a href="https://github.com/Vilda007/stl2leco" target="_blank" rel="noopener">GitHub</a> · <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a></p>
    <p class="fine build-info">__LECO_BUILD_INFO__</p>
  </div>
</footer>

<script type="module">
  import('./js/chyby-form.js?v=LATEST').catch(err => console.error('chyby form:', err));
  import('./js/app.js?v=LATEST')
    .then(m => m.initApp())
    .catch(err => {
      console.error('STL2LEČO init error:', err);
      const box = document.getElementById('scene-3d');
      if (box) {
        box.innerHTML = '<div style="padding:24px;color:#f4a261;font-family:monospace">3D init error: ' + String(err && err.message || err).replace(/</g, '&lt;') + '</div>';
      }
    });
</script>
</body>
</html>
