// Shared shapes for the orb: flat plates, discs, bands, screws, gears and turned parts, all collected into Bags of triangles.
// +z faces the viewer. Angles are measured clockwise from twelve o'clock.
import * as THREE from '../../vendor/three.module.min.js';
import { Bag, PAL, solid, stud, circle, stroke, cut, join, off, pieces, BOLT, rng } from '../machines/panel.js';
import { tube, turned } from '../machines/solid.js';
export { pieces, Bag, PAL, solid, circle, stroke, cut, join, off, tube, rng, THREE };
export const TAU = Math.PI * 2;
export const none = () => [0, 0, 0];
// angles are measured clockwise from twelve o'clock, like the drawing
export const pol = (r, a) => [r * Math.sin(a), r * Math.cos(a)];
export const flat = (z) => (u, v, h) => [u, v, z + h];
export const put = (g, loops, z, T, slot, c = Math.min(0.02, T * 0.35), L = 0.09) => {
  for (const pc of pieces(loops)) solid(g, pc, { P: flat(z), bind: none, T, c, slot, L, floor: false });
};
export const disc = (g, x, y, z, r, T, slot, seg = 24) =>
  stud(
    g,
    flat(z),
    x,
    y,
    0,
    [
      [r, 0],
      [r, T * 0.7],
      [r * 0.82, T],
      [0.0001, T],
    ],
    seg,
    slot,
    none,
  );
export const ringStud = (g, x, y, z, r0, r1, T, slot, seg = 40) =>
  stud(
    g,
    flat(z),
    x,
    y,
    0,
    [
      [r1, 0],
      [r1, T * 0.7],
      [r1 - (r1 - r0) * 0.2, T],
      [r0 + (r1 - r0) * 0.2, T],
      [r0, T * 0.7],
      [r0, 0],
    ],
    seg,
    slot,
    none,
  );
export const band = (g, r0, r1, z, T, slot, seg = 180) => ringStud(g, 0, 0, z, r0, r1, T, slot, seg);
export const screw = (g, x, y, z, r, slot = PAL.brass) => {
  stud(g, flat(z), x, y, 0, BOLT(r), 14, slot, none);
  put(
    g,
    [
      [
        [x - r * 0.45, y - r * 0.09],
        [x + r * 0.45, y - r * 0.09],
        [x + r * 0.45, y + r * 0.09],
        [x - r * 0.45, y + r * 0.09],
      ],
    ],
    z + r * 0.45,
    0.004,
    PAL.rubber,
    0.001,
    0.3,
  );
};
// a local frame at angle a, radius r: x across, y outward
export const at = (r, a) => {
  const [cx, cy] = pol(r, a),
    c = Math.cos(a),
    s = Math.sin(a);
  return (x, y) => [cx + x * c + y * s, cy - x * s + y * c];
};
export const poly = (F, pts) => pts.map(([x, y]) => F(x, y));
export const rrect = (x0, y0, x1, y1, r) => {
  const p = [];
  for (const [cx, cy, a] of [
    [x1 - r, y1 - r, 0],
    [x0 + r, y1 - r, 1],
    [x0 + r, y0 + r, 2],
    [x1 - r, y0 + r, 3],
  ])
    for (let i = 0; i <= 4; i++) {
      const t = ((a + i / 4) * Math.PI) / 2;
      p.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]);
    }
  return p;
};
export function gear(r, teeth, depth, rim, spokes, hub, ph = 0) {
  const out = [];
  for (let i = 0; i < teeth; i++) {
    const a = ph + (i / teeth) * TAU,
      w = TAU / teeth;
    for (const [t, q] of [
      [0, r - depth],
      [0.16, r],
      [0.46, r],
      [0.62, r - depth],
    ])
      out.push(pol(q, a + t * w));
  }
  let holes = [];
  const inner = r - depth - rim;
  if (spokes && inner > hub + 0.02)
    for (let i = 0; i < spokes; i++) {
      const a = ph + (i / spokes) * TAU,
        da = TAU / spokes,
        g0 = 0.028 / inner,
        g1 = 0.028 / hub,
        loop = [];
      for (let k = 0; k <= 10; k++) loop.push(pol(inner, a + g0 + ((da - 2 * g0) * k) / 10));
      for (let k = 10; k >= 0; k--)
        loop.push(pol(hub, a + Math.min(g1, da * 0.3) + ((da - 2 * Math.min(g1, da * 0.3)) * k) / 10));
      holes.push(loop);
    }
  return holes.length ? cut([out], holes) : [out];
}
// a turned part (profile [[radius, along], ...]) or any three.js geometry, painted with one slot
export const lathe = (g, prof, slot, o = {}) => plain(g, turned(prof, o), slot);
export function plain(g, geo, slot) {
  const q = geo.index ? geo.toNonIndexed() : geo;
  q.deleteAttribute('aE');
  g.add(q, slot, none);
}
export const rod = (g, a, b, r, slot, sides = 14) =>
  g.add(tube([a, a.map((v, i) => (v + b[i]) / 2), b], r, { seg: 2, sides }), slot, none);
export const pipe = (g, pts, r, slot, seg = 60, sides = 12) => g.add(tube(pts, r, { seg, sides }), slot, none);
// lay a finished bag somewhere else
export function lay(into, bag, M) {
  const p = new THREE.Vector3(),
    n = new THREE.Vector3(),
    N = new THREE.Matrix3().getNormalMatrix(M);
  for (let i = 0; i < bag.p.length; i += 3) {
    p.set(bag.p[i], bag.p[i + 1], bag.p[i + 2]).applyMatrix4(M);
    n.set(bag.n[i], bag.n[i + 1], bag.n[i + 2])
      .applyMatrix3(N)
      .normalize();
    into.p.push(p.x, p.y, p.z);
    into.n.push(n.x, n.y, n.z);
    into.t.push(bag.t[i], bag.t[i + 1], bag.t[i + 2]);
    into.b.push(0, 0, 0);
  }
  return into;
}
export function mirrored(a) {
  const g = new Bag();
  for (let i = 0; i < a.p.length; i += 9)
    for (const q of [0, 6, 3]) {
      const k = i + q;
      g.p.push(-a.p[k], a.p[k + 1], a.p[k + 2]);
      g.n.push(-a.n[k], a.n[k + 1], a.n[k + 2]);
      g.t.push(a.t[k], a.t[k + 1], a.t[k + 2]);
      g.b.push(0, 0, 0);
    }
  return g;
}
// a faceted blade: a centre line with a width along it, raised to a ridge in front and (less) behind
export function ridge(g, C, w, z, slot, rise = 0.55, back = 0.35) {
  const n = C.length,
    P = C.map((p, i) => {
      const a = C[Math.max(0, i - 1)],
        b = C[Math.min(n - 1, i + 1)],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    });
  const pt = (i, s, f) => [C[i][0] + P[i][0] * w[i] * s, C[i][1] + P[i][1] * w[i] * s, z + (s ? 0 : f * w[i])];
  for (const [f, d] of [
    [rise, 1],
    [-back, -1],
  ])
    for (const s of [-1, 1])
      for (let i = 0; i < n - 1; i++) {
        const N = (k) => {
            const q = Math.hypot(f, 1);
            return [(P[k][0] * s * Math.abs(f)) / q, (P[k][1] * s * Math.abs(f)) / q, d / q];
          },
          a = pt(i, 0, f),
          b = pt(i + 1, 0, f),
          c = pt(i, s, f),
          e = pt(i + 1, s, f),
          na = N(i),
          nb = N(i + 1);
        g.tri(a, b, e, na, nb, nb, [slot, 0.5, 0], none);
        g.tri(a, e, c, na, nb, na, [slot, 0.5, 0], none);
      }
}
// a closed outline from cubic curves: start point, then [c1, c2, end] triples (or a single point for a straight line)
export const path = (s, ...segs) => {
  const o = [s];
  let p = s;
  for (const q of segs) {
    if (typeof q[0] === 'number') {
      o.push(q);
      p = q;
      continue;
    }
    const [a, b, c] = q;
    for (let i = 1; i <= 9; i++) {
      const t = i / 9,
        u = 1 - t;
      o.push([0, 1].map((k) => u * u * u * p[k] + 3 * u * u * t * a[k] + 3 * u * t * t * b[k] + t * t * t * c[k]));
    }
    p = c;
  }
  return o;
};
