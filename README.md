# STL2LEČO

Online převodník libovolných 3D modelů (**STL**, **OBJ**, **3MF**) na 100 % vodotěsnou stavebnici **LEČO** (kompatibilní s roztečí 8,0 mm), běžící kompletně v prohlížeči.

Živá aplikace: **https://klepeto.kuzelovi.cz/leco/**

[![License: CC BY-NC-SA 4.0](https://img.shields.io/badge/License-CC%20BY--NC--SA%204.0-lightgrey.svg)](https://creativecommons.org/licenses/by-nc-sa/4.0/) [![DEUSPROOF: v1.0.0 notarized](https://deusproof.com/api/verify/5004dba3-3280-4ed5-9c5c-016b40a3faaf/badge.svg)](https://deusproof.com/verify/5004dba3-3280-4ed5-9c5c-016b40a3faaf)

![Náhled STL2LEČO — původní model, režim 2 (přesný tvar) a režim 1 (skutečné kostičky)](preview.jpg)

## Hlavní funkce

1. **Režim 1 — Skutečné LEČO kostičky** (`legalize.js`)
   - Voxelizace libovolného 3D modelu na jemnou mřížku `8,0 × 8,0 × 3,2 mm` (3× jemnější svislé rozlišení než celá kostka).
   - Automatické skládání ze skutečných dílků: kostky (`9,6 mm`), destičky (`3,2 mm`), hladké dlaždice, 45° šikminy, nízké šikminy a 12° klíny.
   - Volitelné vyplnění uzavřených vnitřních dutin (*Brát objekt jako plný* — 3D flood-fill z vnějšího okolí), volitelné vydlabání hlubokého jádra pro úsporu filamentu a volba studů/anti-studů.
   - **Vylepšená spodní strana (anti-study)** odpovídající reálné stavebnici: dutý spodek s obvodovou stěnou, středovými trubičkami u kostek `>= 2×2` a středovými čepy u kostek `1×N`.

2. **Režim 2 — Přesný tvar rozřezaný na LEČO dílky** (`legalize-slice.js`)
   - Analytické vodotěsné řezání 3D objektu na vrstvy a dílky na vazbu se zacvakávacími **study** a **anti-study** (včetně volitelného odstranění uzavřených vnitřních dutin při zapnutí *Brát objekt jako plný*).
   - Na spodní straně každého dílku je negativně vytlačené malé logo dopravního kuželu (`0,2 mm` do hloubky, jednotná velikost `5,6 × 6,4 mm`, nejužší linka `>= 0,45 mm`).

3. **3D prohlížeč, kalibrace a export**
   - Interaktivní 3D prohlížeč (Three.js): rozstřel dílků, prohlížení po vrstvách, odlišení sousedních kostek, kamery.
   - Nastavení tolerancí studů (`4,50–5,50 mm`) a anti-studů (`4,50–5,50 mm`) pro kompenzaci smršťování materiálu.
   - **Kalibrační LEČO sada**: 22 zkušebních kostiček 2×2 (Ø `4,5–5,5 mm`, zespodu značené).
   - Okamžité stažení kompletní `.zip` sady (`desky/`, `vrstvy/`, `dily/`, `soupiska-a-navod-BOM.txt`), celé tiskové desky `.stl` nebo jednotlivé vrstvy `.stl`.

## Lokální spuštění a testy

```bash
# Spuštění QA testů (vodotěsnost, parsery, režim 1 i 2)
node tools/qa-stl2leco.mjs

# Lokální náhledový server
node tools/serve-web.mjs
```

## Licence

CC BY-NC-SA 4.0 · inspirováno a postaveno na jádru projektu [ŘOP2STL](https://github.com/Vilda007/rop2stl).
