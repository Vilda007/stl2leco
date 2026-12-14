// app.js — STL2LEČO interactive 3D converter & viewer (Three.js + LEČO Mode 1 & Mode 2)

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { parse3DFile, computeMeshBBox, transformMeshToMm, buildSampleModel } from './mesh/mesh-loader.js';
import { meshToBinarySTL, triggerDownload } from './mesh/stl-exporter.js';
import {
  LEGO_STUD_DIAM_DEFAULT, LEGO_SOCK_DIAM_DEFAULT,
  normalizeLegoFit, buildLegoPartTemplateMm, buildLegoCalibrationPlateMm,
  formatPartLabel, sortTypeKeys, legalizeMesh,
  buildBrickPrintPlate, buildBrickLayerMesh, buildLegalizeZip,
} from './mesh/legalize.js';
import {
  legalizeSliceMesh, buildSlicedPrintPlate, buildSlicedLayerMesh, buildSlicedZip,
} from './mesh/legalize-slice.js';

const STATS_API = 'api/stats.php';

function pingStat(act, key) {
  try {
    const param = act === 'v' ? `page=${encodeURIComponent(key)}` : `ev=${encodeURIComponent(key)}`;
    fetch(`${STATS_API}?act=${act}&${param}`, { keepalive: true }).catch(() => {});
  } catch (_) {}
}

function mbToThreeGeometry(mb) {
  const numTris = mb.faces.length;
  const pos = new Float32Array(numTris * 9);
  const verts = mb.verts;
  let o = 0;
  for (let i = 0; i < numTris; i++) {
    const [ia, ib, ic] = mb.faces[i];
    const a = verts[ia], b = verts[ib], c = verts[ic];
    pos[o++] = a[0]; pos[o++] = a[1]; pos[o++] = a[2];
    pos[o++] = b[0]; pos[o++] = b[1]; pos[o++] = b[2];
    pos[o++] = c[0]; pos[o++] = c[1]; pos[o++] = c[2];
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

function shadeColorHex(baseHex, idx) {
  const c = new THREE.Color(baseHex);
  const hsl = {};
  c.getHSL(hsl);
  const offsets = [-0.07, 0.0, 0.06, -0.04, 0.09, -0.09, 0.03];
  const dl = offsets[idx % offsets.length];
  c.setHSL(hsl.h, Math.min(1, Math.max(0, hsl.s * (idx % 2 === 0 ? 1.0 : 0.88))), Math.min(0.92, Math.max(0.14, hsl.l + dl)));
  return c;
}

export function initApp() {
  pingStat('v', 'index');

  const state = {
    rawName: 'Pyramida',
    rawMesh: null,
    normMesh: null,
    unitScale: 1,
    modelScale: 1,
    rotX: 0,
    rotY: 0,
    rotZ: 0,
    baseColor: 0x9aa3ad,
    viewMode: 'leco',     // 'leco' | 'original'
    legMode: 'bricks',    // 'bricks' | 'slice'
    layerMax: 1,
    explodePct: 0,
    distinctColors: true,
    roofStuds: false,
    bottomAntistuds: false,
    hollowInterior: true,
    studDiamMm: LEGO_STUD_DIAM_DEFAULT,
    sockDiamMm: LEGO_SOCK_DIAM_DEFAULT,
    kit: null,
  };

  // --- Three.js Scene ---
  const container = document.getElementById('scene-3d');
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d1117);

  const camera = new THREE.PerspectiveCamera(42, container.clientWidth / Math.max(1, container.clientHeight), 0.5, 4000);
  camera.position.set(95, 75, 110);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(container.clientWidth, Math.max(360, container.clientHeight));
  container.innerHTML = '';
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;

  const hemi = new THREE.HemisphereLight(0xeef4ff, 0x222831, 0.85);
  scene.add(hemi);
  const dir1 = new THREE.DirectionalLight(0xffffff, 1.15);
  dir1.position.set(120, 180, 140);
  scene.add(dir1);
  const dir2 = new THREE.DirectionalLight(0xaad0ff, 0.45);
  dir2.position.set(-140, 80, -100);
  scene.add(dir2);

  const grid = new THREE.GridHelper(240, 30, 0x334155, 0x1e293b);
  scene.add(grid);

  const modelRoot = new THREE.Group();
  modelRoot.rotation.x = -Math.PI / 2; // Z-up MeshBuilder -> Y-up Three.js
  scene.add(modelRoot);

  function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
  }
  animate();

  window.addEventListener('resize', () => {
    const w = container.clientWidth;
    const h = Math.max(360, container.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });

  function clearGroup(grp) {
    while (grp.children.length) {
      const ch = grp.children.pop();
      if (ch.geometry) ch.geometry.dispose();
      if (ch.material) ch.material.dispose();
    }
  }

  function fitCamera(preset = '3d') {
    const bb = state.normMesh ? computeMeshBBox(state.normMesh) : { w: 48, d: 48, h: 32 };
    const radius = Math.max(30, Math.hypot(bb.w, bb.d, bb.h));
    const cy = bb.h / 2;
    controls.target.set(0, cy, 0);
    const dist = radius * 1.65;
    if (preset === 'top') camera.position.set(0, dist * 1.25, 0.01);
    else if (preset === 'front') camera.position.set(0, cy, dist);
    else if (preset === 'rear') camera.position.set(0, cy, -dist);
    else if (preset === 'side') camera.position.set(dist, cy, 0);
    else camera.position.set(dist * 0.72, cy + dist * 0.58, dist * 0.78);
    controls.update();
  }

  function renderScene() {
    clearGroup(modelRoot);
    if (!state.normMesh) return;

    if (state.viewMode === 'original' || !state.kit) {
      const geo = mbToThreeGeometry(state.normMesh);
      const mat = new THREE.MeshStandardMaterial({ color: state.baseColor, roughness: 0.45, metalness: 0.08 });
      modelRoot.add(new THREE.Mesh(geo, mat));
      return;
    }

    const kit = state.kit;
    const exp = state.explodePct / 100;
    const fitOpts = { studDiamMm: state.studDiamMm, sockDiamMm: state.sockDiamMm };

    if (kit.mode === 'bricks') {
      const tplGeoCache = new Map();
      const maxLayer = state.layerMax;
      for (let i = 0; i < kit.bricks.length; i++) {
        const b = kit.bricks[i];
        if (b.step + 1 > maxLayer) continue;

        const gk = `${b.kind}_${b.sx}x${b.sy}_${b.dir || ''}_${b.iz > 0 || kit.bottomAntistuds ? 'bs' : 'bf'}_${fitOpts.studDiamMm}_${fitOpts.sockDiamMm}`;
        let geo = tplGeoCache.get(gk);
        if (!geo) {
          const tplMb = buildLegoPartTemplateMm(b.kind, b.sx, b.sy, b.dir || '+y', { ...fitOpts, bottomSockets: b.iz > 0 || Boolean(kit.bottomAntistuds) });
          geo = mbToThreeGeometry(tplMb);
          tplGeoCache.set(gk, geo);
        }

        const color = state.distinctColors
          ? shadeColorHex(state.baseColor, i + b.step * 3)
          : new THREE.Color(state.baseColor);
        const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.35, metalness: 0.06 });
        const mesh = new THREE.Mesh(geo, mat);

        const ex = b.cxMm * exp * 0.75;
        const ey = b.cyMm * exp * 0.75;
        const ez = b.step * exp * 11.0;
        mesh.position.set(b.xMm + ex, b.yMm + ey, b.zMm + ez);
        modelRoot.add(mesh);
      }
    } else {
      // Mode 2: exact sliced pieces
      const maxLayer = state.layerMax;
      for (let i = 0; i < kit.pieces.length; i++) {
        const p = kit.pieces[i];
        if (p.iz + 1 > maxLayer) continue;

        const geo = mbToThreeGeometry(p.mesh);
        const color = state.distinctColors
          ? shadeColorHex(state.baseColor, i + p.iz * 3)
          : new THREE.Color(state.baseColor);
        const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.08 });
        const mesh = new THREE.Mesh(geo, mat);

        const ex = p.cxMm * exp * 0.65;
        const ey = p.cyMm * exp * 0.65;
        const ez = p.iz * exp * 14.0;
        mesh.position.set(ex, ey, ez);
        modelRoot.add(mesh);
      }
    }
  }

  function updateTransformAndUI(refitCam = false) {
    if (!state.rawMesh) return;
    state.normMesh = transformMeshToMm(state.rawMesh, {
      unitScale: state.unitScale,
      modelScale: state.modelScale,
      rotXDeg: state.rotX,
      rotYDeg: state.rotY,
      rotZDeg: state.rotZ,
    });
    const bb = computeMeshBBox(state.normMesh);
    document.getElementById('target-width-mm').value = Math.round(bb.w);
    document.getElementById('model-dims-info').textContent =
      `Rozměry pro LEČO: ${bb.w.toFixed(1)} × ${bb.d.toFixed(1)} × ${bb.h.toFixed(1)} mm (${Math.round(bb.w / 8)} × ${Math.round(bb.d / 8)} studů) · ${state.normMesh.faces.length} trojúhelníků`;
    if (refitCam) fitCamera('3d');
  }

  function rebuildLeco() {
    if (!state.normMesh) return;
    const statsEl = document.getElementById('legalize-stats');
    statsEl.textContent = 'Počítám LEČO geometrii…';

    setTimeout(() => {
      const opts = {
        name: state.rawName,
        roofStuds: state.roofStuds,
        bottomAntistuds: state.bottomAntistuds,
        hollowInterior: state.hollowInterior,
        studDiamMm: state.studDiamMm,
        sockDiamMm: state.sockDiamMm,
      };
      if (state.legMode === 'bricks') {
        state.kit = legalizeMesh(state.normMesh, opts);
      } else {
        state.kit = legalizeSliceMesh(state.normMesh, opts);
      }
      pingStat('d', `mode:${state.legMode}`);

      const kit = state.kit;
      const nLayers = kit ? (kit.mode === 'bricks' ? kit.grid.nz : kit.nLayers) : 1;
      state.layerMax = nLayers;

      const slider = document.getElementById('leg-layer-slider');
      slider.max = String(Math.max(1, nLayers));
      slider.value = String(nLayers);
      updateLayerLabel();

      if (!kit) {
        statsEl.textContent = 'Model je příliš malý nebo prázdný.';
      } else if (kit.mode === 'bricks') {
        statsEl.textContent =
          `${kit.totalBricks} dílků (${kit.uniqueTypes.length} typů) · mřížka ${kit.grid.nx}×${kit.grid.ny} studů · ${nLayers} kroků · 0 nespojených`;
      } else {
        statsEl.textContent =
          `${kit.totalPieces} dílků · ${nLayers} vrstev (~${kit.dzMm} mm) · ${kit.totalStuds} LEČO spojů · logo kuželu na ${kit.coneLogosPlaced}/${kit.totalPieces} dílcích`;
      }

      renderBomAndDownloads();
      renderScene();
    }, 10);
  }

  function updateLayerLabel() {
    const kit = state.kit;
    const nLayers = kit ? (kit.mode === 'bricks' ? kit.grid.nz : kit.nLayers) : 1;
    document.getElementById('leg-layer-val').textContent = `${state.layerMax} / ${nLayers}`;
    const infoEl = document.getElementById('leg-layer-info');
    if (!kit) { infoEl.textContent = ''; return; }
    const idx = state.layerMax - 1;
    if (kit.mode === 'bricks') {
      const lm = kit.layerBom[idx];
      const summary = lm ? [...lm.keys()].sort(sortTypeKeys).map(tk => `${lm.get(tk)}× ${formatPartLabel(tk)}`).join(', ') : '';
      infoEl.textContent = `Krok ${state.layerMax}: ${kit.layerCounts[idx] || 0} ks — ${summary}`;
    } else {
      const cnt = kit.layerCounts[idx] || 0;
      infoEl.textContent = `Vrstva ${state.layerMax}: ${cnt} dílků (přesný řez se zacvakávacími spoji)`;
    }
  }

  function renderBomAndDownloads() {
    const bomEl = document.getElementById('legalize-bom');
    const dlEl = document.getElementById('legalize-downloads');
    const kit = state.kit;
    if (!kit) { bomEl.innerHTML = ''; dlEl.innerHTML = ''; return; }

    if (kit.mode === 'bricks') {
      const items = kit.uniqueTypes.slice(0, 14).map(tk =>
        `<span><strong>${kit.bomTotal.get(tk)}×</strong> ${formatPartLabel(tk)}</span>`
      ).join('');
      bomEl.innerHTML = `<div class="bom-chips">${items}${kit.uniqueTypes.length > 14 ? `<span>+${kit.uniqueTypes.length - 14} dalších typů</span>` : ''}</div>`;
    } else {
      bomEl.innerHTML = `<div class="bom-chips"><span><strong>${kit.totalPieces}×</strong> řezaných dílků</span><span><strong>${kit.totalStuds}</strong> LEČO spojů</span><span><strong>${kit.coneLogosPlaced}×</strong> logo kuželu zespodu (0,2 mm)</span></div>`;
    }

    const slug = state.rawName
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'model';
    dlEl.innerHTML = '';

    const btnZip = document.createElement('button');
    btnZip.type = 'button';
    btnZip.className = 'btn-primary';
    btnZip.textContent = '⬇ Kompletní sada (.zip — desky, vrstvy, díly, návod)';
    btnZip.onclick = () => {
      const zip = kit.mode === 'bricks' ? buildLegalizeZip(kit, `${slug}-leco`) : buildSlicedZip(kit, `${slug}-leco-rez`);
      triggerDownload(zip, `${slug}-leco-${kit.mode}.zip`, 'application/zip');
      pingStat('d', `zip:${kit.mode}`);
    };

    const btnPlate = document.createElement('button');
    btnPlate.type = 'button';
    btnPlate.className = 'btn-secondary';
    btnPlate.textContent = '⬇ Vše na jedné tiskové desce (.stl)';
    btnPlate.onclick = () => {
      const plate = kit.mode === 'bricks'
        ? buildBrickPrintPlate(kit.bricks, { studDiamMm: kit.studDiamMm, sockDiamMm: kit.sockDiamMm, bottomSockets: Boolean(kit.bottomAntistuds) })
        : buildSlicedPrintPlate(kit.pieces);
      triggerDownload(meshToBinarySTL(plate.mesh, 1.0), `${slug}-deska-vse.stl`);
      pingStat('d', `plate:${kit.mode}`);
    };

    const btnLayer = document.createElement('button');
    btnLayer.type = 'button';
    btnLayer.textContent = `⬇ Vrstva ${state.layerMax} (.stl)`;
    btnLayer.onclick = () => {
      const idx = state.layerMax - 1;
      const layer = kit.mode === 'bricks'
        ? buildBrickLayerMesh(kit, idx)
        : buildSlicedLayerMesh(kit, idx);
      triggerDownload(meshToBinarySTL(layer.mesh, 1.0), `${slug}-vrstva-${String(state.layerMax).padStart(2, '0')}.stl`);
      pingStat('d', `layer:${kit.mode}`);
    };

    dlEl.appendChild(btnZip);
    dlEl.appendChild(btnPlate);
    dlEl.appendChild(btnLayer);
  }

  function loadRawMesh(name, mb, formatLabel) {
    state.rawName = name;
    state.rawMesh = mb;
    state.rotX = 0; state.rotY = 0; state.rotZ = 0;
    state.modelScale = 1;

    const bb = computeMeshBBox(mb);
    const maxDim = Math.max(bb.w, bb.d, bb.h);
    // Auto-detect meters if model is tiny (< 2.5 units)
    state.unitScale = maxDim < 2.5 ? 1000 : 1;
    document.querySelectorAll('#unit-row button').forEach(b => {
      b.classList.toggle('active', Number(b.dataset.unit) === state.unitScale);
    });
    document.getElementById('scale-pct').value = '100';
    document.getElementById('model-status-hint').textContent = `— ${name} (${formatLabel})`;

    updateTransformAndUI(true);
    rebuildLeco();
  }

  async function handleFile(file) {
    if (!file) return;
    try {
      const buf = await file.arrayBuffer();
      const res = await parse3DFile(buf, file.name);
      pingStat('d', `upload:${res.format.split(' ')[0]}`);
      loadRawMesh(file.name.replace(/\.(stl|obj|3mf)$/i, ''), res.mesh, res.format);
    } catch (err) {
      alert('Chyba při načítání 3D souboru: ' + (err && err.message || err));
    }
  }

  // --- Wire UI ---
  const dropzone = document.getElementById('upload-dropzone');
  const fileInput = document.getElementById('file-input');
  dropzone.addEventListener('click', () => fileInput.click());
  dropzone.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') fileInput.click(); });
  fileInput.addEventListener('change', (e) => { if (e.target.files[0]) handleFile(e.target.files[0]); });
  dropzone.addEventListener('dragover', (e) => { e.preventDefault(); dropzone.classList.add('is-dragover'); });
  dropzone.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('is-dragover');
    if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
  });

  document.querySelectorAll('#sample-buttons button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#sample-buttons button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const s = buildSampleModel(btn.dataset.sample);
      loadRawMesh(s.name, s.mesh, s.format);
    });
  });

  document.querySelectorAll('#unit-row button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#unit-row button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.unitScale = Number(btn.dataset.unit);
      updateTransformAndUI(true);
      rebuildLeco();
    });
  });

  document.getElementById('scale-pct').addEventListener('change', (e) => {
    const pct = Math.max(1, Number(e.target.value) || 100);
    state.modelScale = pct / 100;
    updateTransformAndUI(true);
    rebuildLeco();
  });

  document.getElementById('target-width-mm').addEventListener('change', (e) => {
    if (!state.rawMesh) return;
    const targetW = Math.max(8, Number(e.target.value) || 48);
    const curW = computeMeshBBox(transformMeshToMm(state.rawMesh, {
      unitScale: state.unitScale, modelScale: 1, rotXDeg: state.rotX, rotYDeg: state.rotY, rotZDeg: state.rotZ,
    })).w;
    if (curW > 1e-4) {
      state.modelScale = targetW / curW;
      document.getElementById('scale-pct').value = String(Math.round(state.modelScale * 100));
      updateTransformAndUI(true);
      rebuildLeco();
    }
  });

  document.getElementById('rot-x').addEventListener('click', () => { state.rotX = (state.rotX + 90) % 360; updateTransformAndUI(true); rebuildLeco(); });
  document.getElementById('rot-y').addEventListener('click', () => { state.rotY = (state.rotY + 90) % 360; updateTransformAndUI(true); rebuildLeco(); });
  document.getElementById('rot-z').addEventListener('click', () => { state.rotZ = (state.rotZ + 90) % 360; updateTransformAndUI(true); rebuildLeco(); });
  document.getElementById('rot-reset').addEventListener('click', () => { state.rotX = 0; state.rotY = 0; state.rotZ = 0; updateTransformAndUI(true); rebuildLeco(); });

  document.querySelectorAll('#color-swatches .color-swatch').forEach(sw => {
    sw.addEventListener('click', () => {
      document.querySelectorAll('#color-swatches .color-swatch').forEach(s => s.classList.remove('active'));
      sw.classList.add('active');
      state.baseColor = Number(sw.dataset.color);
      renderScene();
    });
  });

  document.querySelectorAll('#view-mode-row button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#view-mode-row button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.viewMode = btn.dataset.viewmode;
      renderScene();
    });
  });

  document.querySelectorAll('[data-cam]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-cam]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      fitCamera(btn.dataset.cam);
    });
  });

  document.querySelectorAll('#legalize-mode-row button').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#legalize-mode-row button').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.legMode = btn.dataset.legmode;
      document.getElementById('hollow-wrap').style.display = state.legMode === 'bricks' ? 'inline-flex' : 'none';
      rebuildLeco();
    });
  });

  document.getElementById('btn-rebuild').addEventListener('click', rebuildLeco);

  const layerSlider = document.getElementById('leg-layer-slider');
  layerSlider.addEventListener('input', () => { state.layerMax = Number(layerSlider.value); updateLayerLabel(); renderScene(); });
  document.getElementById('leg-layer-prev').addEventListener('click', () => {
    if (state.layerMax > 1) { state.layerMax--; layerSlider.value = String(state.layerMax); updateLayerLabel(); renderScene(); }
  });
  document.getElementById('leg-layer-next').addEventListener('click', () => {
    const maxL = Number(layerSlider.max);
    if (state.layerMax < maxL) { state.layerMax++; layerSlider.value = String(state.layerMax); updateLayerLabel(); renderScene(); }
  });

  const expSlider = document.getElementById('leg-explode-slider');
  const expVal = document.getElementById('leg-explode-val');
  expSlider.addEventListener('input', () => {
    state.explodePct = Number(expSlider.value);
    expVal.textContent = `${state.explodePct} %`;
    renderScene();
  });
  document.getElementById('leg-explode-toggle').addEventListener('click', () => {
    state.explodePct = state.explodePct > 0 ? 0 : 40;
    expSlider.value = String(state.explodePct);
    expVal.textContent = `${state.explodePct} %`;
    renderScene();
  });

  document.getElementById('leg-distinct-colors').addEventListener('change', (e) => { state.distinctColors = e.target.checked; renderScene(); });
  document.getElementById('leg-roof-studs').addEventListener('change', (e) => { state.roofStuds = e.target.checked; rebuildLeco(); });
  document.getElementById('leg-bottom-antistuds').addEventListener('change', (e) => { state.bottomAntistuds = e.target.checked; rebuildLeco(); });
  document.getElementById('leg-hollow').addEventListener('change', (e) => { state.hollowInterior = e.target.checked; rebuildLeco(); });

  const studSlider = document.getElementById('leg-stud-slider');
  const sockSlider = document.getElementById('leg-sock-slider');
  const updateTolUI = () => {
    const fit = normalizeLegoFit({ studDiamMm: studSlider.value, sockDiamMm: sockSlider.value });
    state.studDiamMm = fit.studDiamMm;
    state.sockDiamMm = fit.sockDiamMm;
    document.getElementById('leg-stud-val').textContent = `${fit.studDiamMm.toFixed(2).replace('.', ',')} mm`;
    document.getElementById('leg-sock-val').textContent = `${fit.sockDiamMm.toFixed(2).replace('.', ',')} mm`;
    const diff = fit.sockDiamMm - fit.studDiamMm;
    document.getElementById('leg-tol-hint').textContent = `Vůle spoje (dírka − čuplík): ${diff >= 0 ? '+' : ''}${diff.toFixed(2).replace('.', ',')} mm`;
  };
  studSlider.addEventListener('input', updateTolUI);
  sockSlider.addEventListener('input', updateTolUI);
  studSlider.addEventListener('change', rebuildLeco);
  sockSlider.addEventListener('change', rebuildLeco);
  document.getElementById('leg-tol-reset').addEventListener('click', () => {
    studSlider.value = String(LEGO_STUD_DIAM_DEFAULT);
    sockSlider.value = String(LEGO_SOCK_DIAM_DEFAULT);
    updateTolUI();
    rebuildLeco();
  });

  document.getElementById('btn-leg-calib').addEventListener('click', () => {
    const plate = buildLegoCalibrationPlateMm();
    triggerDownload(meshToBinarySTL(plate.mesh, 1.0, { headerText: 'stl2leco LECO calibration plate 4.5-5.5mm' }), 'stl2leco-kalibracni-sada-4.5-5.5mm.stl');
    pingStat('d', 'calib-kit');
  });

  // Load initial sample model
  const initial = buildSampleModel('pyramid');
  loadRawMesh(initial.name, initial.mesh, initial.format);
}
