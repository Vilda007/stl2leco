# Changelog — stl2leco

Formát: jeden záznam na vydání / zásadní změnu.

## 19. 12. 2026 — v1.1.0 — Sdílené jádro `leco-core` & Manifold 3D WASM (#1)
- **Přechod na [`Vilda007/leco-core`](https://github.com/Vilda007/leco-core):** 8 generických modulů v `web/js/leco-core/` synchronizovaných skriptem `tools/sync-leco-core.py`.
- **Odstranění mrtvého kódu:** z `web/js/mesh/legalize.js` a `legalize-slice.js` odstraněn nevyužívaný opevňovací kód (~1 800+ řádků); soubory nyní slouží jako tenké adaptéry pro `STL2LEČO` (`hollowBottoms: true`, `treatAsSolid`, `bottomAntistuds`).
- **Manifold 3D WASM:** doplněn `web/js/vendor/manifold/manifold.wasm` + `csg-manifold.js` s neblokujícím přednačítáním v `web/js/app.js` (pure-JS fallback zachován).
- **Notarizace DeusProof** (proof of existence, hash-only): certifikát [`803ff1ac-f358-4469-bf82-d1d211cc1dcf`](https://deusproof.com/verify/803ff1ac-f358-4469-bf82-d1d211cc1dcf) (handle Klepeto), SHA-256 assetu `d013f37542f877067a89f8d32cafe8558de2b90a4875904f809a6d0e7edf5709`.
- **Deploy & QA:** `tools/deploy-ftp.py` aktualizován o `js/leco-core/*` a `js/vendor/manifold/*`; `node tools/qa-stl2leco.mjs` rozšířen o WASM ověření.

## 15. 12. 2026 — v1.0.0 — první veřejné vydání
- Git tag **v1.0.0** a GitHub Release s assetem `stl2leco-1.0.0.tar.gz` — SHA-256 `f671534f2f5987920dd1ef151696eef80fc793c7739cd8a862d883b16ac00858`.
- Explicitní licence CC BY-NC-SA 4.0 (soubor `LICENSE` + pole `license` v `package.json`); obsah staví na jádru [ŘOP2STL](https://github.com/Vilda007/rop2stl) pod týmiž podmínkami.
- Notarizace **DeusProof** (proof of existence, hash-only — obsah nikdy neodešel z počítače): certifikát [`5004dba3-3280-4ed5-9c5c-016b40a3faaf`](https://deusproof.com/verify/5004dba3-3280-4ed5-9c5c-016b40a3faaf) (handle Klepeto; RFC 3161 podpis, Bitcoin anchor usadí v horách hodin).
