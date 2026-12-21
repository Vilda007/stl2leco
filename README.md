# STL2LEČO

> [English version (README.en.md)](README.en.md)

Online převodník libovolných 3D modelů (**STL**, **OBJ**, **3MF**) na 100 % vodotěsnou stavebnici **LEČO** (kompatibilní s roztečí 8,0 mm), běžící kompletně v prohlížeči.

Živá aplikace: **https://klepeto.kuzelovi.cz/leco/**

[![License: CC BY-NC-SA 4.0](https://img.shields.io/badge/License-CC%20BY--NC--SA%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by-nc-sa/4.0/) [![DEUSPROOF: v1.1.0 notarized](https://deusproof.com/api/verify/803ff1ac-f358-4469-bf82-d1d211cc1dcf/badge.svg)](https://deusproof.com/verify/803ff1ac-f358-4469-bf82-d1d211cc1dcf)

![Náhled STL2LEČO — původní model, režim 2 (přesný tvar) a režim 1 (skutečné kostičky)](preview.jpg)

## Architektura & sdílené jádro `leco-core`

Geometrický engine je od 19. 12. 2026 sdílen s projektem [ŘOP2STL](https://github.com/Vilda007/rop2stl) přes samostatný repozitář **[`Vilda007/leco-core`](https://github.com/Vilda007/leco-core)**:

- `web/js/leco-core/` — sdílené generické LEČO jádro (8 modulů synchronizovaných pomocí `tools/sync-leco-core.py`).
- `web/js/mesh/legalize.js` & `legalize-slice.js` — tenké adaptéry pro `STL2LEČO` (duté spodky `hollowBottoms: true`, `legalizeMesh`, `legalizeSliceMesh`, `treatAsSolid`, `bottomAntistuds`).
- `web/js/vendor/manifold/` + `web/js/mesh/csg-manifold.js` — lazy-loadovaný **Manifold 3D WASM** (zrychlení a 3D CSG opravy v Režimu 2 s plynulým pure-JS fallbackem).

## Hlavní funkce

1. **Režim 1 — Skutečné LEČO kostičky** (`legalize.js` → `leco-core/legalize-core.js`)
   - Voxelizace libovolného 3D modelu na jemnou mřížku `8,0 × 8,0 × 3,2 mm` (3× jemnější svislé rozlišení než celá kostka).
   - Automatické skládání ze skutečných dílků: kostky (`9,6 mm`), destičky (`3,2 mm`), hladké dlaždice, 45° šikminy, nízké šikminy a 12° klíny.
   - Volitelné vyplnění uzavřených vnitřních dutin (*Brát objekt jako plný* — `treatAsSolid`), volitelné vydlabání hlubokého jádra pro úsporu filamentu a volba studů/anti-studů.
   - **Vylepšená spodní strana (anti-study)** odpovídající reálné stavebnici: dutý spodek s obvodovou stěnou, středovými trubičkami u kostek `>= 2×2` a středovými čepy u kostek `1×N`.

2. **Režim 2 — Přesný tvar rozřezaný na LEČO dílky** (`legalize-slice.js` → `leco-core/legalize-slice-core.js`)
   - Analytické vodotěsné řezání 3D objektu na vrstvy a dílky na vazbu se zacvakávacími **study** a **anti-study** (včetně volitelného odstranění uzavřených vnitřních dutin při zapnutí `treatAsSolid` a spodních anti-studů `bottomAntistuds`).
   - Akcelerace přes **Manifold 3D WASM** (triangulace děr, předřazené sjednocení složitých uživatelských sítí, 3D CSG fúze/řezy) s čistě JS fallbackem.
   - Na spodní straně každého dílku je negativně vytlačené malé logo dopravního kuželu (`0,2 mm` do hloubky).

3. **3D prohlížeč, kalibrace a export**
   - Interaktivní 3D prohlížeč (Three.js): rozstřel dílků, prohlížení po vrstvách, odlišení sousedních kostek, kamery.
   - Nastavení tolerancí studů (`4,50–5,50 mm`) a anti-studů (`4,50–5,50 mm`) pro kompenzaci smršťování materiálu.
   - **Kalibrační LEČO sada**: 22 zkušebních kostiček 2×2 (Ø `4,5–5,5 mm`, zespodu značené).
   - Okamžité stažení kompletní `.zip` sady (`desky/`, `vrstvy/`, `dily/`, `soupiska-a-navod-BOM.txt`), celé tiskové desky `.stl` nebo jednotlivé vrstvy `.stl`.

## Lokální spuštění, synchronizace a testy

```bash
# Spuštění QA testů (vodotěsnost, parsery, režim 1 i 2, treatAsSolid, WASM)
node tools/qa-stl2leco.mjs

# Kontrola / stažení aktualizací sdíleného jádra leco-core
python tools/sync-leco-core.py --check
python tools/sync-leco-core.py --pull

# Lokální náhledový server
node tools/serve-web.mjs

# FTP nasazení (dry-run / ostré)
python tools/deploy-ftp.py --dry-run
python tools/deploy-ftp.py
```

## Licence

CC BY-NC-SA 4.0 · sdílí jádro [`Vilda007/leco-core`](https://github.com/Vilda007/leco-core) s projektem [ŘOP2STL](https://github.com/Vilda007/rop2stl).
