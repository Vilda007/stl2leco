# STL2LEČO

> [Česká verze (README.md)](README.md)

Online converter of arbitrary 3D models (**STL**, **OBJ**, **3MF**) into 100% watertight **LEČO** interlocking brick kits (compatible with the 8.0 mm pitch system), running completely in the browser.

Live application: **https://klepeto.kuzelovi.cz/leco/**

[![License: CC BY-NC-SA 4.0](https://img.shields.io/badge/License-CC%20BY--NC--SA%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by-nc-sa/4.0/) [![DEUSPROOF: v1.0.0 notarized](https://deusproof.com/api/verify/5004dba3-3280-4ed5-9c5c-016b40a3faaf/badge.svg)](https://deusproof.com/verify/5004dba3-3280-4ed5-9c5c-016b40a3faaf)

![STL2LEČO preview — original model, Mode 2 (exact sliced shape), and Mode 1 (real bricks)](preview.jpg)

## Architecture & Shared `leco-core`

Since Dec 19, 2026, the core geometry engine is shared with [ŘOP2STL](https://github.com/Vilda007/rop2stl) via the standalone repository **[`Vilda007/leco-core`](https://github.com/Vilda007/leco-core)**:

- `web/js/leco-core/` — shared generic LEČO core (8 modules synced via `tools/sync-leco-core.py`).
- `web/js/mesh/legalize.js` & `legalize-slice.js` — thin `STL2LEČO` adapters (`hollowBottoms: true`, `legalizeMesh`, `legalizeSliceMesh`, `treatAsSolid`, `bottomAntistuds`).
- `web/js/vendor/manifold/` + `web/js/mesh/csg-manifold.js` — lazy-loaded **Manifold 3D WASM** (accelerated hole triangulation & 3D CSG repairs in Mode 2 with a seamless pure-JS fallback).

## Key Features

1. **Mode 1 — Real LEČO Bricks** (`legalize.js` → `leco-core/legalize-core.js`)
   - Voxelizes any 3D model onto a fine `8.0 × 8.0 × 3.2 mm` plate grid (3× finer vertical resolution than a full brick).
   - Packs bricks (`9.6 mm`), plates (`3.2 mm`), smooth tiles, 45° slopes, low slopes, and 12° wedges.
   - Optional *Treat object as solid* (`treatAsSolid`) to fill enclosed internal cavities, optional deep-core hollowing to save filament, and top stud / bottom anti-stud toggles.
   - **Realistic hollow undersides** with perimeter skirt walls, central tubes on `>= 2×2` parts, and central pins on `1×N` parts.

2. **Mode 2 — Exact Shape Sliced Into LEČO Pieces** (`legalize-slice.js` → `leco-core/legalize-slice-core.js`)
   - Analytical watertight half-space slicing into staggered layers and blocks with interlocking **studs** and **anti-studs** (including optional cavity stripping via `treatAsSolid` and baseplate `bottomAntistuds`).
   - Accelerated with **Manifold 3D WASM** (with pure-JS fallback).
   - Every structural piece carries a `0.20 mm` negative debossed Traffic Cone logo on its underside.

3. **3D Viewer, Calibration & Export**
   - Interactive Three.js viewer: exploded view, layer-by-layer inspection, distinct neighbor colors, camera presets.
   - Shrinkage compensation sliders for stud (`4.50–5.50 mm`) and anti-stud (`4.50–5.50 mm`) diameters.
   - **LEČO Calibration Kit**: 22 test 2×2 tiles (`Ø 4.5–5.5 mm`, bottom-labeled).
   - Instant pure-JS `.zip` archive download (`desky/`, `vrstvy/`, `dily/`, `soupiska-a-navod-BOM.txt`), full print plate `.stl`, or individual layer `.stl`.

## Local Development, Sync & QA

```bash
# Run QA suite (watertightness, parsers, Mode 1 & 2, treatAsSolid, WASM)
node tools/qa-stl2leco.mjs

# Check / pull updates from shared leco-core
python tools/sync-leco-core.py --check
python tools/sync-leco-core.py --pull

# Local preview server
node tools/serve-web.mjs

# FTP deployment (dry-run / live)
python tools/deploy-ftp.py --dry-run
python tools/deploy-ftp.py
```

## License

CC BY-NC-SA 4.0 · shares [`Vilda007/leco-core`](https://github.com/Vilda007/leco-core) with [ŘOP2STL](https://github.com/Vilda007/rop2stl).
