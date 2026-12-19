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
import { loadManifold } from '../web/js/mesh/csg-manifold.js';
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

function assertValidMode2Kit(kit2, label) {
  assert.ok(kit2 && kit2.totalPieces > 0, `Mode 2 failed on ${label}`);
  assert.equal(kit2.coneLogosPlaced, kit2.totalPieces, `Mode 2 missing cone logo on ${label}: ${kit2.coneLogosPlaced}/${kit2.totalPieces}`);
  assert.equal(kit2.interlockAudit.zeroConn, 0, `Mode 2 zeroConn=${kit2.interlockAudit.zeroConn} on ${label}`);
  assert.equal(kit2.interlockAudit.unmatedCovered, 0, `Mode 2 unmatedCovered=${kit2.interlockAudit.unmatedCovered} on ${label}`);
  assert.equal(kit2.interlockAudit.outsideStuds, 0, `Mode 2 outsideStuds=${kit2.interlockAudit.outsideStuds} on ${label}`);
  assert.equal(kit2.interlockAudit.exposedSockets, 0, `Mode 2 exposedSockets=${kit2.interlockAudit.exposedSockets} on ${label}`);
  if (label.startsWith('cone ')) {
    const p1 = kit2.pieces.find(p => p.iz === 1);
    assert.ok(p1, 'Expected layer 1 piece on cone');
    const pts = p1.botJointPts || [];
    assert.ok(pts.length >= 4, `Expected >=4 symmetric sockets on cone layer 1, got ${pts.length}`);
    const allLayer1Pts = kit2.pieces.filter(p => p.iz === 1).flatMap(p => p.botJointPts || []);
    for (const [bx, by] of allLayer1Pts) {
      assert.ok(allLayer1Pts.some(([ox, oy]) => Math.abs(ox + bx) < 0.05 && Math.abs(oy - by) < 0.05), `Asymmetric cone X joint at (${bx}, ${by})`);
      assert.ok(allLayer1Pts.some(([ox, oy]) => Math.abs(ox - bx) < 0.05 && Math.abs(oy + by) < 0.05), `Asymmetric cone Y joint at (${bx}, ${by})`);
    }
  }
  for (const p of kit2.pieces) {
    assertWatertight(p.mesh, `Mode 2 piece ${p.code} (${label})`);
    assert.equal(p.coneLogo, true, `Mode 2 piece ${p.code} missing coneLogo (${label})`);
    assert.ok((p.botSockets + p.topStuds) >= 1, `Mode 2 piece ${p.code} has 0 connectors (${label})`);
    assert.equal((p.components || []).length, 1, `Mode 2 piece ${p.code} is multi-body (${(p.components || []).length}) (${label})`);
    assert.ok(Math.min(p.wMm, p.dMm) >= 5.8 && Math.max(p.wMm, p.dMm) >= 7.5 && p.hMm >= 3.0,
      `Mode 2 piece ${p.code} too thin (${p.wMm}x${p.dMm}x${p.hMm} mm) (${label})`);
  }
}

await loadManifold();
console.log('5. Testing Mode 1 (bricks) & Mode 2 (slice + 100% cone logo + 1:1 interlock) on sample models...');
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

  let kit2Default = null;
  let layer0BotSockets = 0;
  for (const roofStuds of [false, true]) {
    for (const bottomAntistuds of [false, true]) {
      const kit2 = legalizeSliceMesh(s.mesh, { name: s.name, roofStuds, bottomAntistuds });
      assertValidMode2Kit(kit2, `${id} roof=${roofStuds} bot=${bottomAntistuds}`);
      if (!roofStuds && !bottomAntistuds) kit2Default = kit2;
      if (!roofStuds && bottomAntistuds) {
        layer0BotSockets = kit2.pieces.filter(p => p.iz === 0).reduce((acc, p) => acc + p.botSockets, 0);
        assert.ok(layer0BotSockets > 0, `Mode 2 bottomAntistuds produced 0 bottom sockets on ${id}`);
      }
    }
  }
  const plate2 = buildSlicedPrintPlate(kit2Default.pieces);
  assertWatertight(plate2.mesh, `Mode 2 plate (${id})`);
  const layer2 = buildSlicedLayerMesh(kit2Default, 0);
  assertWatertight(layer2.mesh, `Mode 2 layer 0 (${id})`);
  const zip2 = buildSlicedZip(kit2Default, id);
  assert.ok(zip2.byteLength > 500);

  console.log(`   OK [${id}]: Mode1=${kit1.totalBricks} bricks (0 unconnected), Mode2=${kit2Default.totalPieces} pieces (${kit2Default.coneLogosPlaced}/${kit2Default.totalPieces} cone logos, 0 unmated, ${layer0BotSockets} bottom anti-studs when enabled)`);
}

console.log('6. Testing Mode 2 edge-case geometries (sharp spire, stepped twin-turret L-building, flat single-layer tile)...');
{
  // 6a. Sharp spire tapering to r=1.0 mm (verifies top Z-cut merges instead of severing unconnectable tip!)
  const spire = new MeshBuilder(1e-4);
  spire.addBox(-20, -20, 0, 20, 20, 5.0);
  spire.addLimb([0, 0, 4.9], [0, 0, 52.0], 16.0, 1.0, 24);
  const kSpire = legalizeSliceMesh(spire, { name: 'Spire', roofStuds: false, bottomAntistuds: false });
  assertValidMode2Kit(kSpire, 'sharp-spire');

  // 6b. Stepped L-shape with twin turrets (verifies multi-body layer splitting + stepped roofStuds safety)
  const castle = new MeshBuilder(1e-4);
  castle.addBox(-32, -24, 0, 32, 0, 19.2);
  castle.addBox(-32, -1.0, 0, -8, 24, 19.2);
  castle.addBox(-28, -20, 19.0, -12, -4, 36.0);
  castle.addBox(12, -20, 19.0, 28, -4, 36.0);
  for (const roofStuds of [false, true]) {
    const kCastle = legalizeSliceMesh(castle, { name: 'Castle', roofStuds, bottomAntistuds: true });
    assertValidMode2Kit(kCastle, `castle roof=${roofStuds}`);
  }

  // 6c. Flat 1-layer plaque (24x24x4.8 mm) with bottomAntistuds=false, roofStuds=false -> must still get >=1 connector + cone logo!
  const flatTile = new MeshBuilder(1e-4);
  flatTile.addBox(-12, -12, 0, 12, 12, 4.8);
  const kFlat = legalizeSliceMesh(flatTile, { name: 'FlatTile', roofStuds: false, bottomAntistuds: false });
  assertValidMode2Kit(kFlat, 'flat-1layer-tile');

  // 6d. Larger 2x scaled models (96x96x88 mm cone & 96x80x76.8 mm house) exercising multi-column staggered X+Y+Z cuts!
  for (const id of ['cone', 'house', 'pyramid']) {
    const base = buildSampleModel(id).mesh;
    const big = new MeshBuilder(1e-4);
    for (const [x, y, z] of base.verts) big.verts.push([x * 2, y * 2, z * 2]);
    for (const [a, b, c] of base.faces) big.faces.push([a, b, c]);
    for (const bottomAntistuds of [false, true]) {
      const kBig = legalizeSliceMesh(big, { name: `Big-${id}`, roofStuds: true, bottomAntistuds });
      assert.ok(kBig.totalPieces >= 8, `Expected multi-column X/Y/Z slicing on 2x ${id}, got ${kBig.totalPieces}`);
      assertValidMode2Kit(kBig, `2x-${id} bot=${bottomAntistuds}`);
    }
  }

  // 6e. Hollow room with 14.3 mm floor + 4.0 mm thin interior fin (<5.2 mm anti-stud) -> verifies NO thin floor wafer & sub-patch hole weld!
  const hollowRoom = new MeshBuilder(1e-4);
  hollowRoom.addBox(-32, -24, 0, 32, 24, 14.3); // solid base + room floor at Z=14.3
  hollowRoom.addBox(-32, -24, 14.2, -22, 24, 38.0); // left thick wall
  hollowRoom.addBox(22, -24, 14.2, 32, 24, 38.0);   // right thick wall
  hollowRoom.addBox(-2, -10, 14.2, 2, 10, 38.0);    // 4.0 mm thin freestanding central column (narrower than anti-stud -> must weld, 0 orphans!)
  const kRoom = legalizeSliceMesh(hollowRoom, { name: 'HollowRoom', roofStuds: false, bottomAntistuds: false });
  assertValidMode2Kit(kRoom, 'hollow-room-thin-fin');
  // Ensure Z-cut did NOT land within 4.0 mm below room floor Z=14.3
  for (const p of kRoom.pieces) {
    if (p.zBotCut !== null) {
      assert.ok(p.zBotCut <= 9.8 || p.zBotCut >= 18.0, `Expected Z-cut clear of Z=14.3 room floor, got zBotCut=${p.zBotCut}`);
    }
  }

  console.log(`   OK: Spire (${kSpire.totalPieces} pcs), Twin-turret L-castle, Flat 1-layer tile (${kFlat.totalPieces} pc), 2x multi-column models, and Hollow-room thin-fin weld (${kRoom.totalPieces} pcs) all 100% watertight, mated, and cone-stamped.`);
}

// 7. Testing treatAsSolid (Mode 1 flood-fill & Mode 2 internal-shell removal)
console.log('7. Testing treatAsSolid on hollow double-walled box...');
{
  const hollowBox = new MeshBuilder(1e-4);
  hollowBox.addBox(-24, -24, 0, 24, 24, 28.8);
  const innerRaw = new MeshBuilder(1e-4);
  innerRaw.addBox(-12, -12, 6.4, 12, 12, 22.4);
  // Flip inner box winding to create an enclosed cavity with inward-facing normals
  for (const [ia, ib, ic] of innerRaw.faces) {
    const a = innerRaw.verts[ia], b = innerRaw.verts[ib], c = innerRaw.verts[ic];
    hollowBox.addTri(
      hollowBox.addVertex(a[0], a[1], a[2]),
      hollowBox.addVertex(c[0], c[1], c[2]),
      hollowBox.addVertex(b[0], b[1], b[2])
    );
  }

  const m1Hollow = legalizeMesh(hollowBox, { name: 'HollowBox', hollowInterior: false, treatAsSolid: false });
  const m1Solid = legalizeMesh(hollowBox, { name: 'HollowBox', hollowInterior: false, treatAsSolid: true });
  const voxVol = (kit) => kit.bricks.reduce((s, b) => s + b.sx * b.sy * b.sh, 0);
  assert.ok(voxVol(m1Solid) > voxVol(m1Hollow), `Expected Mode 1 treatAsSolid to fill cavity (${voxVol(m1Solid)} > ${voxVol(m1Hollow)})`);
  assert.strictEqual(m1Solid.interlockAudit.zeroConn, 0, 'Expected 0 unconnected bricks in Mode 1 treatAsSolid');

  const m2Hollow = legalizeSliceMesh(hollowBox, { name: 'HollowBox', roofStuds: false, bottomAntistuds: false, treatAsSolid: false });
  const m2Solid = legalizeSliceMesh(hollowBox, { name: 'HollowBox', roofStuds: false, bottomAntistuds: false, treatAsSolid: true });
  assertValidMode2Kit(m2Solid, 'hollow-box-treatAsSolid');
  const meshVol = (kit) => kit.pieces.reduce((tot, p) => {
    let v6 = 0;
    for (const [ia, ib, ic] of p.mesh.faces) {
      const a = p.mesh.verts[ia], b = p.mesh.verts[ib], c = p.mesh.verts[ic];
      v6 += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
    }
    return tot + v6 / 6;
  }, 0);
  assert.ok(meshVol(m2Solid) > meshVol(m2Hollow) + 5000, `Expected Mode 2 treatAsSolid volume (${meshVol(m2Solid).toFixed(0)}) > hollow (${meshVol(m2Hollow).toFixed(0)})`);
  console.log(`   OK: Mode 1 voxel units ${voxVol(m1Hollow)} -> ${voxVol(m1Solid)}, Mode 2 volume ${meshVol(m2Hollow).toFixed(0)} -> ${meshVol(m2Solid).toFixed(0)} mm³.`);
}

console.log('\nALL QA CHECKS PASSED!');
