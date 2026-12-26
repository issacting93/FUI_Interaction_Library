/* The deep rotor: a well of eighteen three-lobed frames, each turned a little further than the one behind it, so their corners run up
   the walls in three long spirals. Light climbs the frames from the bottom. All real mesh.
   A frame is sized by the radius it has on screen from straight ahead, then scaled for its depth. */
import * as THREE from '../../vendor/three.module.min.js';
export const TAU = Math.PI * 2,
  EYE = 5.54, // how far away the front view stands
  COUNT = 18,
  TWIST = 0.115;
const LOBE = 0.115,
  FIRST = 0.36,
  GROW = 1.158,
  DEEP = -3.4,
  NEAR = 2.5;

const rng = (a) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** Point and outward normal of the lobed outline, for radius 1. The corners sit at 0, 120 and 240 degrees. */
const outline = (t) => {
  const r = 1 + LOBE * Math.cos(3 * t),
    d = -3 * LOBE * Math.sin(3 * t),
    c = Math.cos(t),
    s = Math.sin(t),
    x = d * s + r * c,
    y = -(d * c - r * s),
    l = Math.hypot(x, y);
  return [r * c, r * s, x / l, y / l];
};

/* ---------- mat = [how light, how much it glows, how glossy, 1 for copper] ---------- */
const STEEL = [0.34, 0, 0.95, 0],
  LAND = [0.2, 0, 0.7, 0],
  DARK = [0.05, 0, 0.35, 0],
  BRIGHT = [0.7, 0, 1.1, 0],
  COPPER = [0.5, 0, 1.1, 1],
  LIT = [0.2, 1, 0.4, 0];

class Sweep {
  constructor() {
    this.p = [];
    this.n = [];
    this.m = [];
  }
  /** Carry a section along the outline. Section points are [out, z, mat of the face to the next point]. */
  add(R, section, t0 = 0, t1 = TAU) {
    const whole = t1 - t0 > TAU - 1e-6,
      n = Math.max(3, Math.ceil((t1 - t0) * 26)),
      at = (t, [u, z]) => {
        const [x, y, nx, ny] = outline(t);
        return [x * R + nx * u, y * R + ny * u, z];
      },
      m = section.length;
    for (let k = 0; k < m; k++) {
      const a = section[k],
        b = section[(k + 1) % m],
        mat = a[2],
        du = b[0] - a[0],
        dz = b[1] - a[1],
        l = Math.hypot(du, dz) || 1,
        nu = dz / l,
        nz = -du / l;
      for (let i = 0; i < n; i++) {
        const p = t0 + ((t1 - t0) * i) / n,
          q = t0 + ((t1 - t0) * (i + 1)) / n,
          N = (t) => {
            const [, , nx, ny] = outline(t);
            return [nx * nu, ny * nu, nz];
          },
          A = at(p, a),
          B = at(p, b),
          C = at(q, a),
          D = at(q, b),
          np = N(p),
          nq = N(q);
        this.tri(A, C, D, np, nq, nq, mat);
        this.tri(A, D, B, np, nq, np, mat);
      }
    }
    if (!whole)
      for (const [t, s] of [
        [t0, -1],
        [t1, 1],
      ]) {
        const [, , nx, ny] = outline(t),
          e = [-ny * s, nx * s, 0],
          P = section.map((q) => at(t, q));
        for (let i = 1; i < m - 1; i++) this.tri(P[0], P[i], P[i + 1], e, e, e, section[0][2]);
      }
  }
  tri(a, b, c, na, nb, nc, m) {
    this.p.push(...a, ...b, ...c);
    this.n.push(...na, ...nb, ...nc);
    for (let i = 0; i < 3; i++) this.m.push(...m);
  }
  geometry(s = 1) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(s === 1 ? this.p : this.p.map((v) => v * s), 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('mat', new THREE.Float32BufferAttribute(this.m, 4));
    return g;
  }
}
/** A block section from u0 to u1 and z0 to z1 with its corners taken off. */
const block = (u0, u1, z0, z1, m, c = Math.min(u1 - u0, z1 - z0) * 0.2) => [
  [u1, z0 + c, m],
  [u1, z1 - c, m],
  [u1 - c, z1, m],
  [u0 + c, z1, m],
  [u0, z1 - c, m],
  [u0, z0 + c, m],
  [u0 + c, z0, m],
  [u1 - c, z0, m],
];

function frame(R, i, r) {
  const S = new Sweep(),
    w = 0.1 * R,
    d = 0.045 * R + 0.02,
    g = w * 0.2;
  // the ring: a channel down its face, and an inner edge that lights
  S.add(R, [
    [0, -d, STEEL],
    [0, d * 0.7, BRIGHT],
    [-w * 0.1, d, LAND],
    [-w * 0.34, d, DARK],
    [-w * 0.34, d - g, DARK],
    [-w * 0.66, d - g, DARK],
    [-w * 0.66, d, LAND],
    [-w * 0.9, d, LIT],
    [-w * 1.02, d * 0.55, LIT],
    [-w * 1.02, d * 0.1, STEEL],
    [-w, -d, DARK],
  ]);
  for (let k = 0; k < 3; k++) {
    const c = (k * TAU) / 3,
      side = c + TAU / 6;
    // a knuckle at each corner, with a copper pin through it
    S.add(R, block(-w * 1.16, w * 0.2, -d * 1.25, d * 1.45, STEEL), c - 0.17, c + 0.17);
    S.add(R, block(-w * 0.8, -w * 0.16, d * 1.2, d * 1.8, LAND), c - 0.105, c + 0.105);
    S.add(R, block(-w * 0.6, -w * 0.36, d * 1.6, d * 2.1, COPPER), c - 0.03, c + 0.03);
    // along each side: studs in the channel, a comb inside, and now and then a carriage
    const n = 9 + (i % 3) * 3;
    for (let j = 0; j < n; j++) {
      const t = side + (j / (n - 1) - 0.5) * 1.3;
      S.add(R, block(-w * 0.58, -w * 0.42, d - g, d * 0.98, (i + j + k) % 6 ? LAND : COPPER), t - 0.012, t + 0.012);
    }
    if (i % 3 === 1)
      for (let j = 0; j < 25; j++) {
        const t = side + (j / 24 - 0.5) * 1.25;
        S.add(R, block(-w * (j % 6 ? 1.2 : 1.4), -w * 1.0, -d * 0.4, d * 0.2, BRIGHT), t - 0.005, t + 0.005);
      }
    if (r() < 0.62) {
      const t = side + (r() - 0.5) * 0.7,
        h = 0.09 + r() * 0.1;
      S.add(R, block(-w * 1.12, w * 0.32, -d * 0.7, d * 1.35, DARK), t - h, t + h);
      S.add(R, block(-w * 0.94, w * 0.16, d * 1.1, d * 1.55, STEEL), t - h * 0.86, t + h * 0.86);
      for (let j = 0; j < 4; j++) {
        const q = t + (j - 1.5) * h * 0.38;
        S.add(R, block(-w * 0.8, w * 0.02, d * 1.5, d * 1.68, j ? DARK : COPPER), q - h * 0.09, q + h * 0.09);
      }
    }
    // a thin wire carried outside the frame, from corner to corner
    S.add(R, block(w * 0.62, w * 0.7, -d * 0.2, d * 0.1, BRIGHT), side - 0.62, side + 0.62);
    for (const e of [-0.62, 0.62])
      S.add(R, block(-w * 0.1, w * 0.7, -d * 0.2, d * 0.1, STEEL), side + e - 0.008, side + e + 0.008);
  }
  return S;
}

/** All the frames, deepest first: { geometry, z, corner } where corner is the true radius of the lobes. */
export function buildFrames() {
  const r = rng(41);
  return Array.from({ length: COUNT }, (_, i) => {
    const z = DEEP + ((NEAR - DEEP) * i) / (COUNT - 1),
      s = (EYE - z) / EYE,
      R = FIRST * GROW ** i;
    return { z, geometry: frame(R, i, r).geometry(s), corner: R * (1 + LOBE - 0.05) * s };
  });
}
/** A rod one unit long, from the origin up +z, to be stretched between two corners. */
export function rod() {
  const S = new Sweep(),
    n = 8,
    p = (k, z) => [Math.cos((k / n) * TAU), Math.sin((k / n) * TAU), z];
  for (let k = 0; k < n; k++) {
    const a = p(k, 0),
      b = p(k + 1, 0),
      na = [a[0], a[1], 0],
      nb = [b[0], b[1], 0];
    S.tri(a, b, p(k + 1, 1), na, nb, nb, STEEL);
    S.tri(a, p(k + 1, 1), p(k, 1), na, nb, na, STEEL);
  }
  return S.geometry();
}
/** What glows at the bottom: a bright bead held by three claws. */
export function ember() {
  const S = new Sweep(),
    g = new THREE.SphereGeometry(0.13, 28, 18).toNonIndexed(),
    p = g.attributes.position.array,
    n = g.attributes.normal.array;
  for (let i = 0; i < p.length; i += 9)
    S.tri(
      [...p.slice(i, i + 3)],
      [...p.slice(i + 3, i + 6)],
      [...p.slice(i + 6, i + 9)],
      [...n.slice(i, i + 3)],
      [...n.slice(i + 3, i + 6)],
      [...n.slice(i + 6, i + 9)],
      [0.4, 2.2, 0.3, 0],
    );
  for (const [R, z, h] of [
    [0.24, -0.02, 0.05],
    [0.34, -0.1, 0.05],
    [0.46, -0.2, 0.06],
  ]) {
    S.add(R, block(-0.035, 0.01, z - h, z + h, STEEL));
    for (let k = 0; k < 3; k++)
      S.add(R, block(-0.075, 0.03, z - h, z + h * 1.6, COPPER), (k * TAU) / 3 - 0.16, (k * TAU) / 3 + 0.16);
  }
  return S.geometry();
}
