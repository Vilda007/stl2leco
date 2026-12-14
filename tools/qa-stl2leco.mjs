import assert from 'node:assert/strict';
import { MeshBuilder, ensureCCW } from '../web/js/geometry/polygon-ops.js';
import {
  CONE_LOGO_W, CONE_LOGO_H, CONE_LOGO_DEPTH,
  getConeLogoShapes, extrudeConeLogoRecesses,
} from '../web/js/geometry/cone-logo.js';
import { parse3DFile, buildSampleModel } from '../web/js/mesh/mesh-loader.js';
import { meshToBinarySTL } from '../web/js/mesh/stl-exporter.js';
import {
  buildLegoPartTemplateMm, buildLegoCalibrationPlateMm,
  legalizeMesh, buildBrickPrintPlate, buildBrickLayerMesh, buildLegalizeZip, buildZipArchive,
} from '../web/js/mesh/legalize.js';
import {
  legalizeSliceMesh, buildSlicedPrintPlate, buildSlicedLayerMesh, buildSlicedZip,
} from '../web/js/mesh/legalize-slice.js';

function assertWatertight(mb, label) {
  const m = mb.verifyManifold();
  assert.equal(m.watertight, true, `${label} not watertight: ${JSON.stringify(m)}`);
  assert.equal(m.boundaryEdges, 0, `${label} has boundary edges: ${m.boundaryEdges}`);
  assert.equal(m.nonManifoldEdges, 0, `${label} has non-manifold edges: ${m.nonManifoldEdges}`);
}

console.log('1. Testing improved real-LEGO underside templates...');
for (const kind of ['brick', 'brick_smooth', 'plate', 'tile']) {
  for (const [sx, sy] of [[1, 1], [1, 2], [2, 1], [1, 4], [2, 2], [2, 4], [4, 6]]) {
    const mb = buildLegoPartTemplateMm(kind, sx, sy, '+y', { studDiamMm: 5.0, sockDiamMm: 5.2 });
    assertWatertight(mb, `${kind} ${sx}x${sy}`);
  }
}
for (const kind of ['slope45', 'slope45_smooth', 'slope2', 'slope1']) {
  for (const w of [1, 2, 4]) {
    const mb = buildLegoPartTemplateMm(kind, w, 2, '+y', { studDiamMm: 5.0, sockDiamMm: 5.2 });
    assertWatertight(mb, `${kind} w=${w}`);
  }
}
console.log('   OK: All brick/plate/tile/slope templates 100% watertight 2-manifold.');

console.log('2. Testing calibration plate...');
const calib = buildLegoCalibrationPlateMm();
assert.equal(calib.count, 22);
assertWatertight(calib.mesh, 'calibration plate');
console.log(`   OK: Calibration plate (${calib.widthMm}x${calib.depthMm} mm, 22 pcs) watertight.`);

console.log('3. Testing negative Traffic Cone logo (0.2 mm recess)...');
{
  const mb = new MeshBuilder(1e-5);
  const outer = ensureCCW([[-10, -10], [10, -10], [10, 10], [-10, 10]]);
  for (let i = 0; i < 4; i++) mb.addVerticalWall(outer[i], outer[(i + 1) % 4], 0, 5);
  mb.addHorizontalCap(outer, [], 5, true);
  const shapes = getConeLogoShapes(0, 0, false);
  assert.equal(shapes.length, 4);
  mb.addHorizontalCap(outer, shapes.map(s => s.cw), 0, false);
  extrudeConeLogoRecesses(mb, shapes, 0, CONE_LOGO_DEPTH);
  assertWatertight(mb, 'cone logo test box');
  console.log(`   OK: Cone logo (${CONE_LOGO_W}x${CONE_LOGO_H} mm, -${CONE_LOGO_DEPTH} mm) watertight.`);
}

console.log('4. Testing 3D parsers (Binary STL, ASCII STL, OBJ, 3MF)...');
{
  const sample = buildSampleModel('pyramid');
  const binStl = meshToBinarySTL(sample.mesh, 1.0);
  const pBin = await parse3DFile(binStl.buffer, 'pyramid.stl');
  assert.equal(pBin.format, 'STL (binární)');
  assertWatertight(pBin.mesh, 'parsed binary STL');

  const asciiStl = `solid test
  facet normal 0 0 -1
    outer loop
      vertex 0 0 0
      vertex 10 10 0
      vertex 10 0 0
    endloop
  endfacet
  endsolid test`;
  const pAscii = await parse3DFile(new TextEncoder().encode(asciiStl).buffer, 'test.stl');
  assert.equal(pAscii.format, 'STL (ASCII)');
  assert.equal(pAscii.mesh.faces.length, 1);

  const objText = `v 0 0 0\nv 10 0 0\nv 10 10 0\nv 0 10 0\nf 1 2 3 4\n`;
  const pObj = await parse3DFile(new TextEncoder().encode(objText).buffer, 'quad.obj');
  assert.equal(pObj.format, 'OBJ');
  assert.equal(pObj.mesh.faces.length, 2);

  const xml3mf = `<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter"><resources><object id="1" type="model"><mesh>
<vertices><vertex x="0" y="0" z="0"/><vertex x="10" y="0" z="0"/><vertex x="0" y="10" z="0"/><vertex x="0" y="0" z="10"/></vertices>
<triangles><triangle v1="0" v2="2" v3="1"/><triangle v1="0" v2="1" v3="3"/><triangle v1="1" v2="2" v3="3"/><triangle v1="2" v2="0" v3="3"/></triangles>
</mesh></object></resources></model>`;
  const zip3mf = buildZipArchive([{ name: '3D/3dmodel.model', data: xml3mf }]);
  const p3mf = await parse3DFile(zip3mf.buffer, 'tetra.3mf');
  assert.equal(p3mf.format, '3MF');
  assertWatertight(p3mf.mesh, 'parsed 3MF');
  console.log('   OK: Binary STL, ASCII STL, OBJ, 3MF all parsed cleanly.');
}

console.log('5. Testing Mode 1 (bricks) & Mode 2 (slice + cone logo) on sample models...');
for (const id of ['pyramid', 'house', 'cone', 'cube']) {
  const s = buildSampleModel(id);

  const kit1 = legalizeMesh(s.mesh, { name: s.name, roofStuds: true });
  assert.ok(kit1 && kit1.totalBricks > 0, `Mode 1 failed on ${id}`);
  assert.equal(kit1.interlockAudit.zeroConn, 0, `Mode 1 zeroConn > 0 on ${id}`);
  const plate1 = buildBrickPrintPlate(kit1.bricks);
  assertWatertight(plate1.mesh, `Mode 1 plate (${id})`);
  const layer1 = buildBrickLayerMesh(kit1, 0);
  assertWatertight(layer1.mesh, `Mode 1 layer 0 (${id})`);
  const zip1 = buildLegalizeZip(kit1, id);
  assert.ok(zip1.byteLength > 500);

  const kit2 = legalizeSliceMesh(s.mesh, { name: s.name, roofStuds: false, bottomAntistuds: false });
  assert.ok(kit2 && kit2.totalPieces > 0, `Mode 2 failed on ${id}`);
  assert.ok(kit2.coneLogosPlaced > 0, `Mode 2 placed 0 cone logos on ${id}`);
  for (const p of kit2.pieces) {
    assertWatertight(p.mesh, `Mode 2 piece ${p.code} (${id})`);
  }
  const kit2Bot = legalizeSliceMesh(s.mesh, { name: s.name, roofStuds: false, bottomAntistuds: true });
  const layer0BotSockets = kit2Bot.pieces.filter(p => p.iz === 0).reduce((acc, p) => acc + p.botSockets, 0);
  assert.ok(layer0BotSockets > 0, `Mode 2 bottomAntistuds produced 0 bottom sockets on ${id}`);
  for (const p of kit2Bot.pieces) {
    assertWatertight(p.mesh, `Mode 2 bottomAntistuds piece ${p.code} (${id})`);
  }
  const plate2 = buildSlicedPrintPlate(kit2.pieces);
  assertWatertight(plate2.mesh, `Mode 2 plate (${id})`);
  const layer2 = buildSlicedLayerMesh(kit2, 0);
  assertWatertight(layer2.mesh, `Mode 2 layer 0 (${id})`);
  const zip2 = buildSlicedZip(kit2, id);
  assert.ok(zip2.byteLength > 500);

  console.log(`   OK [${id}]: Mode1=${kit1.totalBricks} bricks (0 unconnected), Mode2=${kit2.totalPieces} pieces (${kit2.coneLogosPlaced} cone logos, ${layer0BotSockets} bottom anti-studs when enabled)`);
}

console.log('\nALL QA CHECKS PASSED!');
