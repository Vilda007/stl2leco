// legalize.js — STL2LEČO adapter for shared leco-core Mode 1 (hollow-bottom bricks & generic mesh voxelizer).
export * from '../leco-core/legalize-core.js?v=LATEST';
import {
  LEGO_BRICK_H,
  buildLegoBrickTemplateMm as _coreBrick,
  buildLegoPartTemplateMm as _corePart,
  legalizeMesh as _coreLegalizeMesh,
  buildBrickPrintPlate as _corePlate,
  buildBrickPrintPlates as _corePlates,
  buildBrickLayerMesh as _coreLayer,
  buildPartsOnlyZip as _corePartsZip,
  buildLegalizeZip as _coreZip,
} from '../leco-core/legalize-core.js?v=LATEST';

export function buildLegoBrickTemplateMm(sx, sy, hMm = LEGO_BRICK_H, fitOpts = {}, topStuds = true) {
  return _coreBrick(sx, sy, hMm, { hollowBottoms: true, ...fitOpts }, topStuds);
}

export function buildLegoPartTemplateMm(kind, sx, sy, dir = '+y', fitOpts = {}) {
  return _corePart(kind, sx, sy, dir, { hollowBottoms: true, ...fitOpts });
}

export function legalizeMesh(positionsMm, opts = {}) {
  return _coreLegalizeMesh(positionsMm, {
    hollowBottoms: true,
    hollowCore: !opts.treatAsSolid,
    meta: {
      appTitle: 'STL2LEČO',
      scaleLabel: '',
      objectLabel: opts.objectLabel || '3D model',
      webUrl: 'https://klepeto.kuzelovi.cz/leco/',
    },
    ...opts,
  });
}

export function buildBrickPrintPlate(bricks, opts = {}) {
  return _corePlate(bricks, { hollowBottoms: true, ...opts });
}

export function buildBrickPrintPlates(bricks, opts = {}) {
  return _corePlates(bricks, { hollowBottoms: true, ...opts });
}

export function buildBrickLayerMesh(kit, stepIdx, fitOpts = null) {
  return _coreLayer(kit, stepIdx, fitOpts || {
    studDiamMm: kit.studDiamMm,
    sockDiamMm: kit.sockDiamMm,
    hollowBottoms: kit.hollowBottoms !== false,
  });
}

export function buildPartsOnlyZip(kit, tag = 'stl2leco-leco') {
  return _corePartsZip(kit, tag);
}

export function buildLegalizeZip(kit, tag = 'stl2leco-leco') {
  return _coreZip(kit, tag);
}
