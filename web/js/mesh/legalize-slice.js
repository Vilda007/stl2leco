// legalize-slice.js — STL2LEČO adapter for shared leco-core Mode 2 (exact slicer + WASM CSG).
export * from '../leco-core/legalize-slice-core.js?v=LATEST';
import {
  legalizeSliceMesh as _coreSliceMesh,
  buildSlicedPartsOnlyZip as _corePartsZip,
  buildSlicedZip as _coreZip,
} from '../leco-core/legalize-slice-core.js?v=LATEST';

export function legalizeSliceMesh(mb, opts = {}) {
  return _coreSliceMesh(mb, {
    meta: {
      appTitle: 'STL2LEČO',
      scaleLabel: '',
      objectLabel: opts.objectLabel || '3D model',
      webUrl: 'https://klepeto.kuzelovi.cz/leco/',
    },
    ...opts,
  });
}

export function buildSlicedPartsOnlyZip(kit, tag = 'stl2leco-leco-rez') {
  return _corePartsZip(kit, tag);
}

export function buildSlicedZip(kit, tag = 'stl2leco-leco-rez') {
  return _coreZip(kit, tag);
}
