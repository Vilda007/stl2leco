// cone-logo.js — Watertight negative-deboss Traffic Cone logo (0.2 mm recess, constant size).
// Used on the underside of every Mode 2 ("Přesný tvar na LEČO dílky") piece.
// Narrowest feature >= 0.45 mm (> 0.4 mm nozzle extrusion width); total footprint 5.60 x 6.40 mm.

import { ensureCCW, ensureCW } from './polygon-ops.js';

export const CONE_LOGO_W = 5.60;
export const CONE_LOGO_H = 6.40;
export const CONE_LOGO_DEPTH = 0.20;

function roundedRectRing(cx, y0, w, h, r, segs = 3) {
  const hw = w / 2;
  const rr = Math.min(r, hw * 0.45, h * 0.45);
  const pts = [];
  const corners = [
    [cx + hw - rr, y0 + rr, -Math.PI / 2, 0],
    [cx + hw - rr, y0 + h - rr, 0, Math.PI / 2],
    [cx - hw + rr, y0 + h - rr, Math.PI / 2, Math.PI],
    [cx - hw + rr, y0 + rr, Math.PI, 1.5 * Math.PI],
  ];
  for (const [kx, ky, a0, a1] of corners) {
    for (let s = 0; s <= segs; s++) {
      const a = a0 + ((a1 - a0) * s) / segs;
      pts.push([kx + rr * Math.cos(a), ky + rr * Math.sin(a)]);
    }
  }
  return pts;
}

/**
 * Return the 4 CCW/CW polygon rings for the traffic cone logo centered at (cx, cy).
 * Each black region in the reference image becomes a 0.2 mm upward recess into the bottom face.
 */
export function getConeLogoShapes(cx, cy, rotated90 = false) {
  const yBase = -CONE_LOGO_H / 2;
  // Cone body trapezoid: y = 1.05..6.40, hw(1.05) = 2.15, hw(6.40) = 0.45
  const hwAt = (y) => 2.15 - ((y - 1.05) * (2.15 - 0.45)) / (6.40 - 1.05);

  const rawShapes = [
    // 1. Bottom base bar (y: 0.00..0.60, w: 5.60)
    roundedRectRing(0, yBase + 0.00, 5.60, 0.60, 0.22, 3),
    // 2. Bottom black band (y: 1.05..2.05)
    [
      [-hwAt(1.05), yBase + 1.05],
      [ hwAt(1.05), yBase + 1.05],
      [ hwAt(2.05), yBase + 2.05],
      [-hwAt(2.05), yBase + 2.05],
    ],
    // 3. Middle black band (y: 2.85..3.95)
    [
      [-hwAt(2.85), yBase + 2.85],
      [ hwAt(2.85), yBase + 2.85],
      [ hwAt(3.95), yBase + 3.95],
      [-hwAt(3.95), yBase + 3.95],
    ],
    // 4. Top black band with rounded top cap (y: 4.75..6.40)
    (() => {
      const yb = yBase + 4.75;
      const yt = yBase + 6.40;
      const rTop = 0.20;
      const hwB = hwAt(4.75);
      const hwT = hwAt(6.40) - rTop;
      const pts = [
        [-hwB, yb],
        [ hwB, yb],
      ];
      // Right top rounded corner
      for (let s = 0; s <= 3; s++) {
        const a = (Math.PI / 2) * (s / 3);
        pts.push([hwT + rTop * Math.cos(a), yt - rTop + rTop * Math.sin(a)]);
      }
      // Left top rounded corner
      for (let s = 0; s <= 3; s++) {
        const a = Math.PI / 2 + (Math.PI / 2) * (s / 3);
        pts.push([-hwT + rTop * Math.cos(a), yt - rTop + rTop * Math.sin(a)]);
      }
      return pts;
    })(),
  ];

  return rawShapes.map((ring) => {
    const mapped = ring.map(([lx, ly]) => {
      // Bottom-face view (looking from -Z toward +Z with +Y up): negate X so it reads upright & unmirrored
      const px = rotated90 ? -ly : -lx;
      const py = rotated90 ? lx : ly;
      return [cx + px, cy + py];
    });
    return {
      ccw: ensureCCW(mapped),
      cw: ensureCW(mapped),
    };
  });
}

/**
 * Extrude the 0.2 mm negative recesses of the cone logo upward from zBot into the solid.
 * Caller must include `shapes.map(s => s.cw)` in the bottom cap holes at z = zBot!
 */
export function extrudeConeLogoRecesses(mb, shapes, zBot, depth = CONE_LOGO_DEPTH) {
  const zCeil = zBot + depth;
  for (const sh of shapes) {
    const cw = sh.cw;
    for (let k = 0; k < cw.length; k++) {
      mb.addVerticalWall(cw[k], cw[(k + 1) % cw.length], zBot, zCeil);
    }
    mb.addHorizontalCap(sh.ccw, [], zCeil, false);
  }
}

function pointInPoly2D(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    if (((yi > py) !== (yj > py)) && (px < ((xj - xi) * (py - yi)) / (yj - yi) + xi)) {
      inside = !inside;
    }
  }
  return inside;
}

function distToPolyEdges2D(px, py, poly) {
  let minD2 = Infinity;
  for (let i = 0, n = poly.length; i < n; i++) {
    const a = poly[i], b = poly[(i + 1) % n];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const l2 = dx * dx + dy * dy;
    let t = l2 > 1e-12 ? ((px - a[0]) * dx + (py - a[1]) * dy) / l2 : 0;
    if (t < 0) t = 0; else if (t > 1) t = 1;
    const qx = a[0] + t * dx, qy = a[1] + t * dy;
    const d2 = (px - qx) * (px - qx) + (py - qy) * (py - qy);
    if (d2 < minD2) minD2 = d2;
  }
  return Math.sqrt(minD2);
}

/**
 * Find a valid placement (cx, cy, rotated90) for the constant-size cone logo on a planar bottom cap,
 * strictly inside `outerPoly` (and outside any `existingHoles`), and clear of all `botSockets`!
 */
export function findConeLogoPlacement(outerPoly, existingHoles = [], botSockets = [], sockR = 2.60) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of outerPoly) {
    if (x < minX) minX = x; if (x > maxX) maxX = x;
    if (y < minY) minY = y; if (y > maxY) maxY = y;
  }
  const cx0 = (minX + maxX) / 2;
  const cy0 = (minY + maxY) / 2;

  const isClear = (cx, cy, rot90) => {
    const hw = (rot90 ? CONE_LOGO_H : CONE_LOGO_W) / 2 + 0.35;
    const hh = (rot90 ? CONE_LOGO_W : CONE_LOGO_H) / 2 + 0.35;
    // Sample perimeter + center of logo bounding box
    const samples = [
      [cx, cy],
      [cx - hw, cy - hh], [cx + hw, cy - hh], [cx + hw, cy + hh], [cx - hw, cy + hh],
      [cx, cy - hh], [cx, cy + hh], [cx - hw, cy], [cx + hw, cy],
    ];
    for (const [sx, sy] of samples) {
      if (!pointInPoly2D(sx, sy, outerPoly)) return false;
      if (distToPolyEdges2D(sx, sy, outerPoly) < 0.25) return false;
      for (const h of existingHoles) {
        if (pointInPoly2D(sx, sy, h) || distToPolyEdges2D(sx, sy, h) < 0.25) return false;
      }
    }
    // Check clearance from circular anti-stud sockets
    const minSocketDist = sockR + 0.35;
    for (const [bx, by] of botSockets) {
      const dx = Math.max(0, Math.abs(bx - cx) - (hw - 0.35));
      const dy = Math.max(0, Math.abs(by - cy) - (hh - 0.35));
      if (Math.hypot(dx, dy) < minSocketDist) return false;
    }
    return true;
  };

  // Try center first, then spiral/grid offsets around center
  const candidates = [[cx0, cy0]];
  const step = 1.5;
  for (let r = step; r <= Math.max(maxX - minX, maxY - minY) / 2; r += step) {
    for (let dx = -r; dx <= r; dx += step) {
      candidates.push([cx0 + dx, cy0 + r], [cx0 + dx, cy0 - r]);
    }
    for (let dy = -r + step; dy <= r - step; dy += step) {
      candidates.push([cx0 + r, cy0 + dy], [cx0 - r, cy0 + dy]);
    }
  }

  for (const rot90 of [false, true]) {
    for (const [cx, cy] of candidates) {
      if (isClear(cx, cy, rot90)) {
        return { cx, cy, rotated90: rot90, shapes: getConeLogoShapes(cx, cy, rot90) };
      }
    }
  }
  return null;
}
