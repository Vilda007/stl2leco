<?php header("X-Powered-By:"); header("Cache-Control: no-cache, must-revalidate"); header("Pragma: no-cache"); ?>
<!DOCTYPE html>
<html lang="cs">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>STL2LEČO — Převodník 3D STL / OBJ / 3MF modelů na stavebnici LEČO</title>
<meta name="description" content="Nahrajte libovolný 3D model (STL, OBJ, 3MF) a převeďte jej na 100 % vodotěsnou stavebnici LEČO (kompatibilní s kostičkami) — buď ze skutečných kostiček, destiček a klínů, nebo přesným řezem se zacvakávacími spoji a logem kuželu.">
<meta name="keywords" content="STL2LEČO, STL na LEGO, STL to LEGO, stavebnice LEČO, 3D tisk, 3MF, OBJ, voxelizace, řezání STL, kalibrační sada LEČO, anti-stud, tolerance 3D tisku">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
<meta name="author" content="STL2LEČO · Klepeto">
<meta name="language" content="cs">
<link rel="canonical" href="https://klepeto.kuzelovi.cz/leco/">
<link rel="sitemap" type="application/xml" title="Sitemap" href="https://klepeto.kuzelovi.cz/leco/sitemap.xml">
<meta property="og:type" content="website">
<meta property="og:locale" content="cs_CZ">
<meta property="og:site_name" content="STL2LEČO">
<meta property="og:url" content="https://klepeto.kuzelovi.cz/leco/">
<meta property="og:title" content="STL2LEČO — Převodník 3D STL / OBJ / 3MF modelů na stavebnici LEČO">
<meta property="og:description" content="Nahrajte 3D model a rozřežte jej na skutečné LEČO kostičky nebo na přesné zacvakávací dílky pro 3D tisk, s 3D náhledem po vrstvách, rozstřelem a kalibrační sadou.">
<meta property="og:image" content="https://klepeto.kuzelovi.cz/leco/og-preview.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="STL2LEČO — Převodník 3D modelů na stavebnici LEČO">
<meta name="twitter:description" content="Online převodník STL/OBJ/3MF na stavebnici LEČO: skutečné kostičky i přesné tvary se zacvakávacími spoji a kalibrací tolerancí.">
<meta name="twitter:image" content="https://klepeto.kuzelovi.cz/leco/og-preview.png">
<meta name="theme-color" content="#11151b">
<link rel="stylesheet" href="style.css?v=202612141300">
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
  "inLanguage": "cs",
  "isAccessibleForFree": true,
  "offers": { "@type": "Offer", "price": "0", "priceCurrency": "CZK" }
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
      <a href="index.php" class="active">Převodník 3D → LEČO</a>
      <a href="#jak-to-funguje">Jak to funguje</a>
      <a href="statistiky.php">📊 Statistiky</a>
      <a href="https://klepeto.kuzelovi.cz/rop/">ŘOP2STL ↗</a>
      <a href="https://github.com/Vilda007/stl2leco" target="_blank" rel="noopener">GitHub ↗</a>
    </nav>
  </div>
</header>

<main>
<section class="hero" style="padding:26px 0 18px">
  <div class="wrap">
    <h1>Převodník 3D modelů na <em>stavebnici LEČO</em></h1>
    <p class="lead">Nahrajte libovolný 3D objekt (<strong>STL</strong>, <strong>OBJ</strong> nebo <strong>3MF</strong>) a jedním klikem jej převeďte na 100 % vodotěsné dílky kompatibilní se systémem <strong>LEČO</strong> (rozteč 8,0 mm): buď jako <strong>skutečné kostičky, destičky a klíny</strong>, nebo jako <strong>přesný tvar rozřezaný na zacvakávací dílky</strong> (s negativním logem kuželu zespodu).</p>
    <div class="hero-badges">
      <span class="badge">🧱 Režim 1: Skutečné LEČO kostičky</span>
      <span class="badge badge-blue">✂ Režim 2: Přesný tvar se spoji LEČO</span>
      <span class="badge badge-dim">📐 Tolerance studů &amp; anti-studů · 🧪 Kalibrační sada · Vše běží v prohlížeči</span>
    </div>
  </div>
</section>

<div class="wrap" style="margin-top:14px">
  <section class="workbench">

    <!-- LEVÁ ČÁST: INTERAKTIVNÍ 3D SCÉNA + LEČO PANEL -->
    <div class="panel">
      <h2>Interaktivní 3D náhled <span class="hint" id="model-status-hint">— otáčej myší, kolečkem přibližuj</span></h2>

      <div class="viewer-toolbar">
        <div class="btn-row" id="view-mode-row" style="margin:0">
          <button type="button" data-viewmode="leco" class="active">🧱 LEČO model</button>
          <button type="button" data-viewmode="original">📦 Původní 3D model</button>
        </div>
        <span class="sep"></span>
        <button type="button" data-cam="3d" class="active">3D</button>
        <button type="button" data-cam="top">Shora</button>
        <button type="button" data-cam="front">Z čela</button>
        <button type="button" data-cam="rear">Z týlu</button>
        <button type="button" data-cam="side">Z boku</button>
      </div>

      <div id="scene-3d"></div>

      <div id="legalize-panel" class="legalize-panel" style="margin-top:12px">
        <div class="legalize-head">
          <div>
            <strong>🧱 Lečalizace — nastavení &amp; prohlížení</strong>
            <div id="legalize-stats" class="legalize-stats">Načítám ukázkový model…</div>
          </div>
          <button type="button" id="btn-rebuild" class="btn-primary" style="padding:6px 12px;font-size:.82rem">↻ Přepočítat LEČO</button>
        </div>

        <div class="btn-row" id="legalize-mode-row" style="margin-bottom:10px">
          <button type="button" data-legmode="bricks" class="active">🧱 1. Skutečné LEČO kostičky (kostky, destičky, klíny)</button>
          <button type="button" data-legmode="slice">✂ 2. Přesný tvar rozřezaný na LEČO dílky</button>
        </div>

        <div class="legalize-controls">
          <div class="legalize-row">
            <span style="min-width:118px;font-weight:600">Návod po vrstvách:</span>
            <button type="button" id="leg-layer-prev" style="padding:3px 9px">◀</button>
            <input type="range" id="leg-layer-slider" min="1" max="1" step="1" value="1">
            <button type="button" id="leg-layer-next" style="padding:3px 9px">▶</button>
            <strong id="leg-layer-val" style="min-width:84px;text-align:right;font-family:var(--mono)">1 / 1</strong>
          </div>
          <div id="leg-layer-info" class="legalize-layer-info"></div>

          <div class="legalize-row">
            <span style="min-width:118px;font-weight:600">Rozstřel dílků:</span>
            <input type="range" id="leg-explode-slider" min="0" max="100" step="2" value="0">
            <strong id="leg-explode-val" style="min-width:44px;text-align:right;font-family:var(--mono)">0 %</strong>
            <button type="button" id="leg-explode-toggle" style="padding:4px 10px;font-size:.8rem">💥 Rozstřel</button>
            <label style="display:inline-flex;align-items:center;gap:5px;font-size:.8rem;color:var(--text-dim);cursor:pointer;margin-left:auto">
              <input type="checkbox" id="leg-distinct-colors" checked> Odlišit sousední kostky
            </label>
          </div>

          <div class="legalize-row" style="flex-wrap:wrap;gap:14px">
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:.84rem;cursor:pointer">
              <input type="checkbox" id="leg-roof-studs">
              <strong>Study na horní ploše</strong>
            </label>
            <label style="display:inline-flex;align-items:center;gap:6px;font-size:.84rem;cursor:pointer" title="Zapne generování anti-studů na spodních dílcích, které leží na podložce">
              <input type="checkbox" id="leg-bottom-antistuds">
              <strong>Anti-study na spodní ploše</strong>
            </label>
            <label id="hollow-wrap" style="display:inline-flex;align-items:center;gap:6px;font-size:.84rem;cursor:pointer" title="U velkých plných modelů vydlabe hluboké jádro pro úsporu filamentu">
              <input type="checkbox" id="leg-hollow" checked>
              <span>Vydlabat vnitřní jádro (úspora filamentu)</span>
            </label>
          </div>

          <div class="legalize-row" style="border-top:1px dashed rgba(217,164,65,.28);padding-top:8px;margin-top:4px">
            <span style="min-width:162px;font-weight:600">Průměr studu (čuplík):</span>
            <input type="range" id="leg-stud-slider" min="4.50" max="5.50" step="0.05" value="5.00">
            <strong id="leg-stud-val" style="min-width:64px;text-align:right;font-family:var(--mono)">5,00 mm</strong>
          </div>
          <div class="legalize-row">
            <span style="min-width:162px;font-weight:600">Průměr anti-studu (dírka):</span>
            <input type="range" id="leg-sock-slider" min="4.50" max="5.50" step="0.05" value="5.20">
            <strong id="leg-sock-val" style="min-width:64px;text-align:right;font-family:var(--mono)">5,20 mm</strong>
          </div>
          <div class="legalize-row" style="justify-content:space-between;flex-wrap:wrap;gap:6px">
            <span id="leg-tol-hint" style="font-size:.78rem;color:var(--text-dim)">Vůle spoje (dírka − čuplík): +0,20 mm</span>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
              <button type="button" id="leg-tol-reset" style="padding:4px 9px;font-size:.78rem">↺ Výchozí (5,00 / 5,20)</button>
              <button type="button" id="btn-leg-calib" class="btn-secondary" style="padding:4px 10px;font-size:.8rem" title="Stáhnout zkušební plát 22 LEČO kostiček 2×2 (Ø 4,5–5,5 mm, výška 3,2 mm, zespodu značené)">🧪 Kalibrační LEČO sada</button>
            </div>
          </div>
        </div>

        <div id="legalize-bom" class="legalize-bom"></div>
        <div id="legalize-downloads" class="dl-actions"></div>
      </div>
    </div>

    <!-- PRAVÁ ČÁST: NAHRÁNÍ MODELU, ORIENTACE, MĚŘÍTKO A PODPORA -->
    <div class="panel">
      <h2>1. Nahrát 3D model <span class="hint">— STL, OBJ nebo 3MF</span></h2>

      <div class="upload-dropzone" id="upload-dropzone" tabindex="0" role="button" aria-label="Nahrát STL, OBJ nebo 3MF soubor">
        <strong>📂 Klikněte nebo přetáhněte 3D soubor</strong>
        <span>Podporováno: binární i ASCII <code>.stl</code>, <code>.obj</code>, <code>.3mf</code> (zpracování probíhá lokálně v prohlížeči)</span>
        <input type="file" id="file-input" accept=".stl,.obj,.3mf" hidden>
      </div>

      <div class="cfg-group" style="margin-top:10px">
        <span class="cfg-label">Nebo vyzkoušejte ukázkový model:</span>
        <div class="sample-row" id="sample-buttons">
          <button type="button" data-sample="pyramid" class="active">Pyramida</button>
          <button type="button" data-sample="house">Domek</button>
          <button type="button" data-sample="cone">Dopravní kužel</button>
          <button type="button" data-sample="cube">Kostka 4×4</button>
        </div>
      </div>

      <div class="cfg-group">
        <span class="cfg-label">2. Jednotky &amp; velikost modelu</span>
        <div class="btn-row" id="unit-row" style="margin-bottom:8px">
          <button type="button" data-unit="1" class="active">mm (1×)</button>
          <button type="button" data-unit="10">cm (10×)</button>
          <button type="button" data-unit="1000">m (1000×)</button>
          <button type="button" data-unit="25.4">palce (25,4×)</button>
        </div>
        <div class="custom-scale-row">
          <label for="scale-pct">Měřítko (%):</label>
          <input type="number" id="scale-pct" min="1" max="5000" step="5" value="100" style="width:76px">
          <label for="target-width-mm" style="margin-left:8px">Cílová šířka (mm):</label>
          <input type="number" id="target-width-mm" min="8" max="600" step="1" value="48" style="width:76px">
        </div>
        <div id="model-dims-info" class="dim-note" style="margin-top:6px"></div>
      </div>

      <div class="cfg-group">
        <span class="cfg-label">3. Natočení na tiskovou podložku (Z = 0)</span>
        <div class="btn-row">
          <button type="button" id="rot-x">↻ X +90°</button>
          <button type="button" id="rot-y">↻ Y +90°</button>
          <button type="button" id="rot-z">↻ Z +90°</button>
          <button type="button" id="rot-reset">↺ Reset</button>
        </div>
      </div>

      <div class="cfg-group">
        <span class="cfg-label">4. Barva náhledu kostiček</span>
        <div class="color-swatches" id="color-swatches">
          <button type="button" class="color-swatch active" data-color="0x9aa3ad" style="background:#9aa3ad" title="Světle šedá (beton)"></button>
          <button type="button" class="color-swatch" data-color="0x4b545e" style="background:#4b545e" title="Tmavě šedá"></button>
          <button type="button" class="color-swatch" data-color="0xd1493f" style="background:#d1493f" title="Červená"></button>
          <button type="button" class="color-swatch" data-color="0x2f6fb5" style="background:#2f6fb5" title="Modrá"></button>
          <button type="button" class="color-swatch" data-color="0xe3b22b" style="background:#e3b22b" title="Žlutá"></button>
          <button type="button" class="color-swatch" data-color="0x5ea046" style="background:#5ea046" title="Zelená"></button>
          <button type="button" class="color-swatch" data-color="0xe8732a" style="background:#e8732a" title="Oranžová"></button>
          <button type="button" class="color-swatch" data-color="0xe8ecef" style="background:#e8ecef" title="Bílá"></button>
        </div>
      </div>

      <div class="cfg-group">
        <span class="cfg-label">Podpora vývoje</span>
        <div class="podpora">
          <img src="podpora-qr.jpg" alt="QR platba — podpora vývoje STL2LEČO (100 Kč, Air Bank)" width="140" height="165" loading="lazy">
          <div>
            <p>Dobrovolný příspěvek 100 Kč (nebo libovolná částka) na provoz a vývoj STL2LEČO – stačí naskenovat QR kód, nebo poslat ručně:</p>
            <p class="podpora-ucet">Air Bank&nbsp;3301332010/3030 &nbsp;·&nbsp; zpráva: <code>STL2LECO</code></p>
            <p class="hint">Děkuje Vilém Kužel · <a href="https://klepeto.kuzelovi.cz/rop/">projekt ŘOP2STL</a>.</p>
          </div>
        </div>
      </div>
    </div>

  </section>

  <section id="jak-to-funguje" class="panel" style="margin-top:20px;margin-bottom:36px">
    <h2>Jak STL2LEČO funguje?</h2>
    <div class="about">
      <div>
        <h3>1. Skutečné LEČO kostičky</h3>
        <p>3D objekt se rozloží na jemnou mřížku <strong>8,0 × 8,0 × 3,2 mm</strong> a automaticky se poskládá ze skutečných LEČO kostek (9,6 mm), destiček (3,2 mm), hladkých dlaždic a 45° / 30° / 12° šikmin. Spodní strana dílků má dutou konstrukci s trubičkami a čepy jako u originální stavebnice.</p>
      </div>
      <div>
        <h3>2. Přesný tvar se spoji LEČO</h3>
        <p>Model se analyticky rozřeže na vrstvy a dílky na vazbu se zacvakávacími <strong>study</strong> a <strong>anti-study</strong>. Každý dílek má zespodu negativně vytlačené malé logo dopravního kuželu (hloubka 0,2 mm, jednotná velikost).</p>
      </div>
      <div>
        <h3>3. Kalibrace smršťování pro váš filament</h3>
        <p>Pomocí <strong>🧪 Kalibrační LEČO sady</strong> si vytisknete zkušební plát s průměry 4,5–5,5 mm, vyzkoušíte ideální zacvaknutí a přesné hodnoty pak nastavíte posuvníky pro celý model.</p>
      </div>
    </div>
  </section>
</div>
</main>

<footer class="site-footer">
  <div class="wrap">
    <p>STL2LEČO · <a href="https://klepeto.kuzelovi.cz/leco/">klepeto.kuzelovi.cz/leco</a> · <a href="statistiky.php">📊 Statistiky</a> · <a href="https://klepeto.kuzelovi.cz/rop/">ŘOP2STL</a> · <a href="https://github.com/Vilda007/stl2leco" target="_blank" rel="noopener">GitHub</a> · <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a></p>
  </div>
</footer>

<script type="module">
  import('./js/app.js?v=202612141325')
    .then(m => m.initApp())
    .catch(err => {
      console.error('STL2LEČO init error:', err);
      const box = document.getElementById('scene-3d');
      if (box) {
        box.innerHTML = '<div style="padding:24px;color:#f4a261;font-family:monospace">Nepodařilo se spustit 3D prohlížeč: ' + String(err && err.message || err).replace(/</g, '&lt;') + '</div>';
      }
    });
</script>
</body>
</html>
