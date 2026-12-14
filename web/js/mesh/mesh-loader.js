// mesh-loader.js — Pure-JS 3D mesh parser (Binary/ASCII STL, OBJ, 3MF) + sample models & normalization.
// Works in Browser and Node.js (3MF DEFLATE uses DecompressionStream in browser or node:zlib in Node).

import { MeshBuilder } from '../geometry/polygon-ops.js';

/**
 * Parse a Binary or ASCII STL ArrayBuffer into { verts: [[x,y,z],...], faces: [[i0,i1,i2],...], format }.
 * Welds duplicate vertices using MeshBuilder's spatial hash for clean topology.
 */
export function parseSTL(arrayBuffer, weldEps = 1e-4) {
  const bytes = new Uint8Array(arrayBuffer);
  if (bytes.byteLength < 84) {
    throw new Error('Soubor STL je příliš krátký.');
  }
  const view = new DataView(arrayBuffer);
  const triCount = view.getUint32(80, true);
  const expectedBinaryLen = 84 + triCount * 50;

  // Binary STL check (handles files whose 80-byte header happens to begin with "solid")
  if (expectedBinaryLen === bytes.byteLength || (triCount > 0 && Math.abs(expectedBinaryLen - bytes.byteLength) <= 4 && bytes[0] !== 115)) {
    const mb = new MeshBuilder(weldEps);
    let off = 84;
    for (let t = 0; t < triCount; t++) {
      const ax = view.getFloat32(off + 12, true);
      const ay = view.getFloat32(off + 16, true);
      const az = view.getFloat32(off + 20, true);
      const bx = view.getFloat32(off + 24, true);
      const by = view.getFloat32(off + 28, true);
      const bz = view.getFloat32(off + 32, true);
      const cx = view.getFloat32(off + 36, true);
      const cy = view.getFloat32(off + 40, true);
      const cz = view.getFloat32(off + 44, true);
      off += 50;
      const ia = mb.addVertex(ax, ay, az);
      const ib = mb.addVertex(bx, by, bz);
      const ic = mb.addVertex(cx, cy, cz);
      if (ia !== ib && ib !== ic && ic !== ia) {
        mb.addTri(ia, ib, ic);
      }
    }
    return { mesh: mb, format: 'STL (binární)', rawTriangles: triCount };
  }

  // ASCII STL
  const text = new TextDecoder('utf-8').decode(bytes);
  const mb = new MeshBuilder(weldEps);
  const lines = text.split(/\r?\n/);
  let loopVerts = [];
  let rawTris = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (line.startsWith('vertex ') || line.startsWith('vertex\t')) {
      const parts = line.split(/\s+/);
      if (parts.length >= 4) {
        const x = parseFloat(parts[1]);
        const y = parseFloat(parts[2]);
        const z = parseFloat(parts[3]);
        if (Number.isFinite(x) && Number.isFinite(y) && Number.isFinite(z)) {
          loopVerts.push([x, y, z]);
        }
      }
    } else if (line.startsWith('endloop')) {
      if (loopVerts.length >= 3) {
        const ia = mb.addVertex(loopVerts[0][0], loopVerts[0][1], loopVerts[0][2]);
        for (let k = 1; k + 1 < loopVerts.length; k++) {
          const ib = mb.addVertex(loopVerts[k][0], loopVerts[k][1], loopVerts[k][2]);
          const ic = mb.addVertex(loopVerts[k + 1][0], loopVerts[k + 1][1], loopVerts[k + 1][2]);
          if (ia !== ib && ib !== ic && ic !== ia) {
            mb.addTri(ia, ib, ic);
            rawTris++;
          }
        }
      }
      loopVerts = [];
    }
  }
  if (!mb.faces.length) {
    throw new Error('V souboru STL nebyly nalezeny žádné platné trojúhelníky.');
  }
  return { mesh: mb, format: 'STL (ASCII)', rawTriangles: rawTris };
}

/**
 * Parse a Wavefront OBJ file into MeshBuilder.
 */
export function parseOBJ(arrayBuffer, weldEps = 1e-4) {
  const text = new TextDecoder('utf-8').decode(new Uint8Array(arrayBuffer));
  const rawVerts = [];
  const mb = new MeshBuilder(weldEps);
  const lines = text.split(/\r?\n/);
  let rawTris = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line || line.startsWith('#')) continue;
    const parts = line.split(/\s+/);
    if (parts[0] === 'v' && parts.length >= 4) {
      rawVerts.push([parseFloat(parts[1]), parseFloat(parts[2]), parseFloat(parts[3])]);
    } else if (parts[0] === 'f' && parts.length >= 4) {
      const idxs = [];
      for (let k = 1; k < parts.length; k++) {
        const tok = parts[k].split('/')[0];
        let vi = parseInt(tok, 10);
        if (!Number.isFinite(vi)) continue;
        if (vi < 0) vi = rawVerts.length + vi;
        else vi = vi - 1;
        if (vi >= 0 && vi < rawVerts.length) {
          const p = rawVerts[vi];
          idxs.push(mb.addVertex(p[0], p[1], p[2]));
        }
      }
      for (let k = 1; k + 1 < idxs.length; k++) {
        const a = idxs[0], b = idxs[k], c = idxs[k + 1];
        if (a !== b && b !== c && c !== a) {
          mb.addTri(a, b, c);
          rawTris++;
        }
      }
    }
  }
  if (!mb.faces.length) {
    throw new Error('V souboru OBJ nebyly nalezeny žádné platné plochy.');
  }
  return { mesh: mb, format: 'OBJ', rawTriangles: rawTris };
}

async function inflateRaw(compressedBytes) {
  if (typeof DecompressionStream !== 'undefined') {
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    writer.write(compressedBytes);
    writer.close();
    const outBuf = await new Response(ds.readable).arrayBuffer();
    return new Uint8Array(outBuf);
  }
  // Node.js fallback
  const zlib = await import('node:zlib');
  return new Uint8Array(zlib.inflateRawSync(compressedBytes));
}

/**
 * Parse a 3MF archive (ZIP with 3D/3dmodel.model XML) into MeshBuilder.
 */
export async function parse3MF(arrayBuffer, weldEps = 1e-4) {
  const bytes = new Uint8Array(arrayBuffer);
  const view = new DataView(arrayBuffer);
  let off = 0;
  let modelXmlBytes = null;

  // Walk ZIP local file headers
  while (off + 30 <= bytes.length) {
    const sig = view.getUint32(off, true);
    if (sig !== 0x04034b50) break;
    const flags = view.getUint16(off + 6, true);
    const method = view.getUint16(off + 8, true);
    let compSize = view.getUint32(off + 18, true);
    const nameLen = view.getUint16(off + 26, true);
    const extraLen = view.getUint16(off + 28, true);
    const name = new TextDecoder('utf-8').decode(bytes.subarray(off + 30, off + 30 + nameLen));
    const dataStart = off + 30 + nameLen + extraLen;

    // Handle data descriptor if compSize is 0 and bit 3 is set
    if ((flags & 0x08) && compSize === 0) {
      // Fall back to Central Directory scan
      modelXmlBytes = await extract3mfFromCD(bytes, view);
      break;
    }

    const payload = bytes.subarray(dataStart, dataStart + compSize);
    if (name.toLowerCase().endsWith('.model')) {
      if (method === 0) modelXmlBytes = payload;
      else if (method === 8) modelXmlBytes = await inflateRaw(payload);
      else throw new Error(`Nepodporovaná komprese v 3MF (metoda ${method}).`);
      break;
    }
    off = dataStart + compSize;
  }

  if (!modelXmlBytes) {
    modelXmlBytes = await extract3mfFromCD(bytes, view);
  }
  if (!modelXmlBytes) {
    throw new Error('V archivu 3MF nebyl nalezen soubor 3D/3dmodel.model.');
  }

  const xml = new TextDecoder('utf-8').decode(modelXmlBytes);
  const mb = new MeshBuilder(weldEps);

  // Extract <object ...><mesh><vertices>...</vertices><triangles>...</triangles></mesh></object>
  const objRe = /<object\b[^>]*>([\s\S]*?)<\/object>/gi;
  let objMatch;
  let rawTris = 0;
  while ((objMatch = objRe.exec(xml)) !== null) {
    const block = objMatch[1];
    const verts = [];
    const vRe = /<vertex\b[^>]*\bx="([^"]+)"[^>]*\by="([^"]+)"[^>]*\bz="([^"]+)"/gi;
    let vm;
    while ((vm = vRe.exec(block)) !== null) {
      verts.push([parseFloat(vm[1]), parseFloat(vm[2]), parseFloat(vm[3])]);
    }
    if (!verts.length) continue;

    const tRe = /<triangle\b[^>]*\bv1="(\d+)"[^>]*\bv2="(\d+)"[^>]*\bv3="(\d+)"/gi;
    let tm;
    while ((tm = tRe.exec(block)) !== null) {
      const i1 = parseInt(tm[1], 10);
      const i2 = parseInt(tm[2], 10);
      const i3 = parseInt(tm[3], 10);
      if (i1 < verts.length && i2 < verts.length && i3 < verts.length) {
        const a = mb.addVertex(verts[i1][0], verts[i1][1], verts[i1][2]);
        const b = mb.addVertex(verts[i2][0], verts[i2][1], verts[i2][2]);
        const c = mb.addVertex(verts[i3][0], verts[i3][1], verts[i3][2]);
        if (a !== b && b !== c && c !== a) {
          mb.addTri(a, b, c);
          rawTris++;
        }
      }
    }
  }

  if (!mb.faces.length) {
    throw new Error('V 3MF modelu nebyly nalezeny žádné trojúhelníky.');
  }
  return { mesh: mb, format: '3MF', rawTriangles: rawTris };
}

async function extract3mfFromCD(bytes, view) {
  // Find End of Central Directory (0x06054b50)
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      const cdOffset = view.getUint32(i + 16, true);
      const totalEntries = view.getUint16(i + 10, true);
      let off = cdOffset;
      for (let e = 0; e < totalEntries && off + 46 <= bytes.length; e++) {
        if (view.getUint32(off, true) !== 0x02014b50) break;
        const method = view.getUint16(off + 10, true);
        const compSize = view.getUint32(off + 20, true);
        const nameLen = view.getUint16(off + 28, true);
        const extraLen = view.getUint16(off + 30, true);
        const commentLen = view.getUint16(off + 32, true);
        const localOff = view.getUint32(off + 42, true);
        const name = new TextDecoder('utf-8').decode(bytes.subarray(off + 46, off + 46 + nameLen));
        if (name.toLowerCase().endsWith('.model')) {
          const lNameLen = view.getUint16(localOff + 26, true);
          const lExtraLen = view.getUint16(localOff + 28, true);
          const dataStart = localOff + 30 + lNameLen + lExtraLen;
          const payload = bytes.subarray(dataStart, dataStart + compSize);
          if (method === 0) return payload;
          if (method === 8) return await inflateRaw(payload);
        }
        off += 46 + nameLen + extraLen + commentLen;
      }
      break;
    }
  }
  return null;
}

/**
 * Auto-detect and parse STL, OBJ, or 3MF file.
 */
export async function parse3DFile(arrayBuffer, filename = 'model.stl') {
  const lower = String(filename).toLowerCase();
  if (lower.endsWith('.obj')) return parseOBJ(arrayBuffer);
  if (lower.endsWith('.3mf')) return await parse3MF(arrayBuffer);
  if (lower.endsWith('.stl')) return parseSTL(arrayBuffer);

  // Magic-byte fallback
  const u8 = new Uint8Array(arrayBuffer);
  if (u8.length >= 4 && u8[0] === 0x50 && u8[1] === 0x4b && u8[2] === 0x03 && u8[3] === 0x04) {
    return await parse3MF(arrayBuffer);
  }
  return parseSTL(arrayBuffer);
}

/**
 * Compute bounding box of a MeshBuilder.
 */
export function computeMeshBBox(mb) {
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  for (const [x, y, z] of mb.verts) {
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
  return {
    minX, maxX, minY, maxY, minZ, maxZ,
    w: maxX - minX,
    d: maxY - minY,
    h: maxZ - minZ,
  };
}

/**
 * Transform a raw MeshBuilder into millimeters, rotated, scaled, centered at XY=(0,0) and resting on Z=0.
 */
export function transformMeshToMm(rawMb, {
  unitScale = 1.0,    // 1 for mm, 10 for cm, 1000 for m, 25.4 for inch
  modelScale = 1.0,   // user scale multiplier
  rotXDeg = 0,
  rotYDeg = 0,
  rotZDeg = 0,
} = {}) {
  const rx = (rotXDeg * Math.PI) / 180;
  const ry = (rotYDeg * Math.PI) / 180;
  const rz = (rotZDeg * Math.PI) / 180;
  const cx = Math.cos(rx), sx = Math.sin(rx);
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const cz = Math.cos(rz), sz = Math.sin(rz);
  const k = unitScale * modelScale;

  const xform = (v) => {
    let x = v[0] * k;
    let y = v[1] * k;
    let z = v[2] * k;
    if (rotXDeg) {
      const y1 = y * cx - z * sx;
      const z1 = y * sx + z * cx;
      y = y1; z = z1;
    }
    if (rotYDeg) {
      const x1 = x * cy + z * sy;
      const z1 = -x * sy + z * cy;
      x = x1; z = z1;
    }
    if (rotZDeg) {
      const x1 = x * cz - y * sz;
      const y1 = x * sz + y * cz;
      x = x1; y = y1;
    }
    return [x, y, z];
  };

  const transformed = rawMb.verts.map(xform);
  let minX = Infinity, maxX = -Infinity;
  let minY = Infinity, maxY = -Infinity;
  let minZ = Infinity, maxZ = -Infinity;
  for (const [x, y, z] of transformed) {
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
    if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
  }
  const ox = (minX + maxX) / 2;
  const oy = (minY + maxY) / 2;
  const oz = minZ;

  const out = new MeshBuilder(1e-4);
  for (const [x, y, z] of transformed) {
    out.verts.push([x - ox, y - oy, z - oz]);
  }
  for (const f of rawMb.faces) {
    out.faces.push([f[0], f[1], f[2]]);
  }
  return out;
}

/**
 * Built-in watertight sample 3D models (in mm) so users can test immediately without uploading.
 */
export function buildSampleModel(id = 'pyramid') {
  const mb = new MeshBuilder(1e-4);
  if (id === 'cube') {
    // 48 × 48 × 28.8 mm (6×6 studs × 3 bricks tall; 150% of 32×32×19.2)
    mb.addBox(-24, -24, 0, 24, 24, 28.8);
    return { name: 'Ukázka: Kostka 48×48×28,8 mm', mesh: mb, format: 'Ukázkový 3D model' };
  }
  if (id === 'cone') {
    // Stylized traffic cone (base 72×72×7.5 mm + tapered cone up to 66 mm; 150%)
    mb.addBox(-36, -36, 0, 36, 36, 7.5);
    mb.addLimb([0, 0, 7.35], [0, 0, 66.0], 26.25, 6.75, 24);
    return { name: 'Ukázka: Dopravní kužel (72×72×66 mm)', mesh: mb, format: 'Ukázkový 3D model' };
  }
  if (id === 'house') {
    // Little house 72×60×57.6 mm with pitched roof (150%)
    const W = 72, D = 60, wallH = 33.6, peakH = 57.6;
    const x0 = -W / 2, x1 = W / 2, y0 = -D / 2, y1 = D / 2;
    const tri = (a, b, c) => mb.addTri(mb.addVertex(...a), mb.addVertex(...b), mb.addVertex(...c));
    // Bottom
    tri([x0, y0, 0], [x1, y1, 0], [x1, y0, 0]);
    tri([x0, y0, 0], [x0, y1, 0], [x1, y1, 0]);
    // Front & back gable walls
    tri([x0, y0, 0], [x1, y0, 0], [x1, y0, wallH]);
    tri([x0, y0, 0], [x1, y0, wallH], [x0, y0, wallH]);
    tri([x0, y0, wallH], [x1, y0, wallH], [0, y0, peakH]);
    tri([x1, y1, 0], [x0, y1, 0], [x0, y1, wallH]);
    tri([x1, y1, 0], [x0, y1, wallH], [x1, y1, wallH]);
    tri([x1, y1, wallH], [x0, y1, wallH], [0, y1, peakH]);
    // Side walls
    tri([x0, y1, 0], [x0, y0, 0], [x0, y0, wallH]);
    tri([x0, y1, 0], [x0, y0, wallH], [x0, y1, wallH]);
    tri([x1, y0, 0], [x1, y1, 0], [x1, y1, wallH]);
    tri([x1, y0, 0], [x1, y1, wallH], [x1, y0, wallH]);
    // Pitched roof slopes
    tri([x0, y0, wallH], [0, y0, peakH], [0, y1, peakH]);
    tri([x0, y0, wallH], [0, y1, peakH], [x0, y1, wallH]);
    tri([0, y0, peakH], [x1, y0, wallH], [x1, y1, wallH]);
    tri([0, y0, peakH], [x1, y1, wallH], [0, y1, peakH]);
    return { name: 'Ukázka: Domek se sedlovou střechou (72×60×57,6 mm)', mesh: mb, format: 'Ukázkový 3D model' };
  }
  // Default: 'pyramid' (72 × 72 × 48 mm truncated pyramid; 150%)
  const b = 36, t = 9, h = 48;
  const tri = (a, b2, c) => mb.addTri(mb.addVertex(...a), mb.addVertex(...b2), mb.addVertex(...c));
  tri([-b, -b, 0], [b, b, 0], [b, -b, 0]);
  tri([-b, -b, 0], [-b, b, 0], [b, b, 0]);
  tri([-t, -t, h], [t, -t, h], [t, t, h]);
  tri([-t, -t, h], [t, t, h], [-t, t, h]);
  tri([-b, -b, 0], [b, -b, 0], [t, -t, h]);
  tri([-b, -b, 0], [t, -t, h], [-t, -t, h]);
  tri([b, -b, 0], [b, b, 0], [t, t, h]);
  tri([b, -b, 0], [t, t, h], [t, -t, h]);
  tri([b, b, 0], [-b, b, 0], [-t, t, h]);
  tri([b, b, 0], [-t, t, h], [t, t, h]);
  tri([-b, b, 0], [-b, -b, 0], [-t, -t, h]);
  tri([-b, b, 0], [-t, -t, h], [-t, t, h]);
  return { name: 'Ukázka: Pyramida (72×72×48 mm)', mesh: mb, format: 'Ukázkový 3D model' };
}
