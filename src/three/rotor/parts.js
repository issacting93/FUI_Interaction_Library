/* Geometry for the rotor. Everything is real, solid mesh: no pictures on planes.
   Each stage is drawn in "seen" units (the radius it has in the reference picture, px / 100) and then scaled by its
   depth, so that from straight ahead the stack lines up with the picture although every stage sits at its own depth. */
import * as THREE from '../../vendor/three.module.min.js';
export const TAU = Math.PI * 2,
  EYE = 5.54; // EYE: camera distance at which the front view matches the picture

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- numerals: single-stroke glyphs on a 4 x 6 grid, corners cut ---------- */
const RAW = {
  0: '00 40 46 06 00',
  1: '10 20 26;06 46',
  2: '00 40 43 03 06 46',
  3: '00 40 46 06;13 43',
  4: '00 03 43;40 46',
  5: '40 00 0,.01 03 43 46 06',
  6: '40 00 06 46 43 03',
  7: '00 40 42 24 26',
  8: '00 40 46 06 00;03 43',
  9: '43 03 00 40 46 06',
  A: '06 00 40 46;03 43',
  E: '40 00 06 46;03 33',
  F: '40 00 06;03 33',
  '-': '13 33',
};
function cut(P, c) {
  const n = P.length,
    closed = P[0][0] === P[n - 1][0] && P[0][1] === P[n - 1][1],
    out = [],
    m = closed ? n - 1 : n;
  for (let i = 0; i < m; i++) {
    if (!closed && (i === 0 || i === m - 1)) {
      out.push(P[i]);
      continue;
    }
    const p = P[i],
      a = P[(i - 1 + m) % m],
      b = P[(i + 1) % m],
      la = Math.hypot(a[0] - p[0], a[1] - p[1]),
      lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    if (Math.min(la, lb) < 0.1) {
      out.push(p);
      continue;
    } // a square corner, as on the 5
    out.push(
      [p[0] + ((a[0] - p[0]) / la) * c, p[1] + ((a[1] - p[1]) / la) * c],
      [p[0] + ((b[0] - p[0]) / lb) * c, p[1] + ((b[1] - p[1]) / lb) * c],
    );
  }
  if (closed) out.push(out[0]);
  return out;
}
const GLYPH = Object.fromEntries(
  Object.entries(RAW).map(([k, v]) => [
    k,
    v.split(';').map((s) =>
      cut(
        s.split(' ').map((t) => (t.includes(',') ? t.split(',').map(Number) : [+t[0], +t[1]])),
        0.85,
      ),
    ),
  ]),
);

/* ---------- mesh builder ---------- */
export class Mesher {
  constructor() {
    this.p = [];
    this.n = [];
    this.m = [];
    this.u = [];
    this.i = [];
  }
  v(M, x, y, z, nx, ny, nz, m, u = 0, w = 0) {
    const e = M.elements,
      k = this.p.length / 3;
    this.p.push(
      e[0] * x + e[4] * y + e[8] * z + e[12],
      e[1] * x + e[5] * y + e[9] * z + e[13],
      e[2] * x + e[6] * y + e[10] * z + e[14],
    );
    const a = e[0] * nx + e[4] * ny + e[8] * nz,
      b = e[1] * nx + e[5] * ny + e[9] * nz,
      c = e[2] * nx + e[6] * ny + e[10] * nz,
      l = Math.hypot(a, b, c) || 1;
    this.n.push(a / l, b / l, c / l);
    this.m.push(m[0], m[1], m[2], m[3] || 0);
    this.u.push(u, w);
    return k;
  }
  q(a, b, c, d) {
    this.i.push(a, b, c, a, c, d);
  }
  /** A plate cut from an outline (counter-clockwise), with bevelled edges on both faces. */
  prism(M, O, z0, z1, bev, m, me = m, uv) {
    const n = O.length,
      tri = THREE.ShapeUtils.triangulateShape(
        O.map((p) => new THREE.Vector2(p[0], p[1])),
        [],
      ),
      N = [],
      I = [];
    for (let i = 0; i < n; i++) {
      const a = O[i],
        b = O[(i + 1) % n],
        l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      N.push([(b[1] - a[1]) / l, -(b[0] - a[0]) / l]);
    }
    for (let i = 0; i < n; i++) {
      const a = N[(i - 1 + n) % n],
        b = N[i],
        d = 1 + a[0] * b[0] + a[1] * b[1],
        k = Math.min(2.5, 1 / Math.max(0.3, d));
      I.push([O[i][0] - (a[0] + b[0]) * k * bev, O[i][1] - (a[1] + b[1]) * k * bev]);
    }
    const U = uv || (() => [0, 0]);
    for (const [z, s] of [
      [z1, 1],
      [z0, -1],
    ]) {
      const k = I.map((p) => this.v(M, p[0], p[1], z, 0, 0, s, m, ...U(p)));
      for (const t of tri) s > 0 ? this.i.push(k[t[0]], k[t[1]], k[t[2]]) : this.i.push(k[t[0]], k[t[2]], k[t[1]]);
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        [x, y] = N[i],
        a = O[i],
        b = O[j],
        c = I[i],
        d = I[j],
        f = (p, z, nz) => this.v(M, p[0], p[1], z, x, y, nz, me, ...U(p));
      this.q(f(a, z0 + bev, 0), f(b, z0 + bev, 0), f(b, z1 - bev, 0), f(a, z1 - bev, 0));
      if (bev) {
        this.q(f(a, z1 - bev, 1), f(b, z1 - bev, 1), f(d, z1, 1), f(c, z1, 1));
        this.q(f(b, z0 + bev, -1), f(a, z0 + bev, -1), f(c, z0, -1), f(d, z0, -1));
      }
    }
  }
  box(M, x0, x1, y0, y1, z0, z1, m, bev = Math.min(x1 - x0, y1 - y0, z1 - z0) * 0.18) {
    this.prism(
      M,
      [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
      ],
      z0,
      z1,
      bev,
      m,
    );
  }
  /** A ring, or part of one, with a bevelled rectangular section. */
  ring(r0, r1, z0, z1, m, a0 = 0, a1 = TAU, bev = Math.min(r1 - r0, z1 - z0) * 0.22) {
    const M = ID,
      S = [
        [r1, z0 + bev],
        [r1, z1 - bev],
        [r1 - bev, z1],
        [r0 + bev, z1],
        [r0, z1 - bev],
        [r0, z0 + bev],
        [r0 + bev, z0],
        [r1 - bev, z0],
      ],
      n = Math.max(3, Math.ceil(((a1 - a0) / TAU) * (60 + r1 * 60)));
    for (let k = 0; k < 8; k++) {
      const a = S[k],
        b = S[(k + 1) % 8],
        nr = b[1] - a[1],
        nz = a[0] - b[0];
      let prev;
      for (let i = 0; i <= n; i++) {
        const t = a0 + ((a1 - a0) * i) / n,
          c = Math.cos(t),
          s = Math.sin(t),
          A = this.v(M, a[0] * c, a[0] * s, a[1], nr * c, nr * s, nz, m),
          B = this.v(M, b[0] * c, b[0] * s, b[1], nr * c, nr * s, nz, m);
        if (prev) this.q(prev[0], A, B, prev[1]);
        prev = [A, B];
      }
    }
    if (a1 - a0 < TAU - 1e-3)
      for (const [t, s] of [
        [a0, -1],
        [a1, 1],
      ]) {
        const c = Math.cos(t),
          d = Math.sin(t),
          k = S.map((p) => this.v(M, p[0] * c, p[0] * d, p[1], -d * s, c * s, 0, m));
        for (let i = 1; i < 7; i++) this.i.push(k[0], k[i], k[i + 1]);
      }
  }
  /** Dashes on a circle, each a small solid block. */
  dashes(r, w, len, z0, z1, n, m, pick = () => true) {
    for (let i = 0; i < n; i++)
      if (pick(i)) this.box(polar((i / n) * TAU, r), -w / 2, w / 2, -len / 2, len / 2, z0, z1, m);
  }
  /** Wire through points, corners rounded. */
  wire(M, P, rad, m, round = 0.03, sides = 5) {
    const Q = [];
    P.forEach((p, i) => {
      if (!i || i === P.length - 1) {
        Q.push(p);
        return;
      }
      const a = P[i - 1],
        b = P[i + 1],
        d = (u) => Math.hypot(u[0] - p[0], u[1] - p[1], u[2] - p[2]),
        la = d(a),
        lb = d(b),
        k = Math.min(round, la / 2, lb / 2),
        s = p.map((v, j) => v + ((a[j] - v) / la) * k),
        e = p.map((v, j) => v + ((b[j] - v) / lb) * k);
      for (let j = 0; j <= 4; j++) {
        const t = j / 4;
        Q.push(p.map((v, h) => (1 - t) ** 2 * s[h] + 2 * t * (1 - t) * v + t * t * e[h]));
      }
    });
    let prev;
    const T = new THREE.Vector3(),
      X = new THREE.Vector3(),
      Y = new THREE.Vector3();
    Q.forEach((p, i) => {
      const a = Q[Math.max(0, i - 1)],
        b = Q[Math.min(Q.length - 1, i + 1)];
      T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      X.set(0, 0, 1);
      if (Math.abs(T.z) > 0.9) X.set(1, 0, 0);
      X.cross(T).normalize();
      Y.crossVectors(T, X);
      const row = [];
      for (let k = 0; k < sides; k++) {
        const t = (k / sides) * TAU,
          c = Math.cos(t),
          s = Math.sin(t),
          x = X.x * c + Y.x * s,
          y = X.y * c + Y.y * s,
          z = X.z * c + Y.z * s;
        row.push(this.v(M, p[0] + x * rad, p[1] + y * rad, p[2] + z * rad, x, y, z, m));
      }
      if (prev)
        for (let k = 0; k < sides; k++) {
          const j = (k + 1) % sides;
          this.q(prev[k], prev[j], row[j], row[k]);
        }
      prev = row;
    });
  }
  /** One raised numeral. M puts +x along the line of text, +y up, +z out of the surface. */
  glyph(M, ch, size, m, weight = 0.15) {
    const s = size / 6,
      w = (size * weight) / 2,
      h = size * 0.1;
    for (const L of GLYPH[ch] || []) {
      const P = L.map(([x, y]) => [(x - 2) * s, (3 - y) * s]),
        n = P.length,
        closed = n > 2 && Math.hypot(P[0][0] - P[n - 1][0], P[0][1] - P[n - 1][1]) < 1e-6,
        D = [];
      let prev;
      for (let i = 0; i < n - 1; i++) {
        const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]);
        D.push([(P[i + 1][0] - P[i][0]) / l, (P[i + 1][1] - P[i][1]) / l]);
      }
      for (let i = 0; i < n; i++) {
        const a = D[i - 1] || (closed ? D[n - 2] : D[0]),
          b = D[i] || (closed ? D[0] : D[n - 2]),
          k = 1 / Math.max(0.4, 1 + a[0] * b[0] + a[1] * b[1]),
          x = -(a[1] + b[1]) * k * w,
          y = (a[0] + b[0]) * k * w,
          p = P[i];
        const r = [
          this.v(M, p[0] + x, p[1] + y, h, 0, 0, 1, m),
          this.v(M, p[0] - x, p[1] - y, h, 0, 0, 1, m),
          this.v(M, p[0] + x, p[1] + y, h, x, y, 0, m),
          this.v(M, p[0] + x, p[1] + y, 0, x, y, 0, m),
          this.v(M, p[0] - x, p[1] - y, h, -x, -y, 0, m),
          this.v(M, p[0] - x, p[1] - y, 0, -x, -y, 0, m),
        ];
        if (prev) {
          this.q(prev[1], r[1], r[0], prev[0]);
          this.q(prev[2], r[2], r[3], prev[3]);
          this.q(prev[5], r[5], r[4], prev[4]);
        }
        prev = r;
      }
    }
  }
  /** Numerals round a circle, readable from the front. gap(t) leaves some out; dim(t) sets how lit each one is. */
  digits(r, z, size, R, m, { pitch = 0.92, from = 0, to = TAU, gap, level } = {}) {
    const n = Math.floor(((to - from) * r) / (size * pitch));
    let run = '6';
    for (let i = 0; i < n; i++) {
      const t = from + ((i + 0.5) / n) * (to - from);
      if (R() > 0.2) run = '0123456789'[Math.floor(R() * 10)];
      if (gap && gap(t, i)) continue;
      const k = level ? level(t) : 1;
      this.glyph(polar(t, r, z, 1), run, size, [m[0] * k, m[1] * k, m[2], R()]);
    }
  }
  /** Numerals on the outside of a drum. */
  drumDigits(r, z, size, R, m, gap) {
    const n = Math.floor((TAU * r) / (size * 0.95));
    for (let i = 0; i < n; i++) {
      if (gap && gap(i)) continue;
      const t = (i / n) * TAU,
        c = Math.cos(t),
        s = Math.sin(t);
      this.glyph(
        new THREE.Matrix4()
          .set(0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1)
          .set(-s, 0, c, r * c, c, 0, s, r * s, 0, 1, 0, z, 0, 0, 0, 1),
        '0123456789'[Math.floor(R() * 10)],
        size,
        m,
      );
    }
  }
  geometry(s = 1) {
    // wind every triangle to agree with its normals, so front and back are never confused
    const { p, n, i: I } = this;
    for (let k = 0; k < I.length; k += 3) {
      const a = I[k] * 3,
        b = I[k + 1] * 3,
        c = I[k + 2] * 3,
        ux = p[b] - p[a],
        uy = p[b + 1] - p[a + 1],
        uz = p[b + 2] - p[a + 2],
        vx = p[c] - p[a],
        vy = p[c + 1] - p[a + 1],
        vz = p[c + 2] - p[a + 2];
      if (
        (uy * vz - uz * vy) * (n[a] + n[b] + n[c]) +
          (uz * vx - ux * vz) * (n[a + 1] + n[b + 1] + n[c + 1]) +
          (ux * vy - uy * vx) * (n[a + 2] + n[b + 2] + n[c + 2]) <
        0
      ) {
        const t = I[k + 1];
        I[k + 1] = I[k + 2];
        I[k + 2] = t;
      }
    }
    const g = new THREE.BufferGeometry();
    if (s !== 1) for (let i = 0; i < this.p.length; i++) this.p[i] *= s;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('mat', new THREE.Float32BufferAttribute(this.m, 4));
    g.setIndex(this.i);
    return g;
  }
}
const ID = new THREE.Matrix4();
/** Frame at an angle and radius: x runs outward, y round the circle. With text: x round the circle (clockwise), y outward. */
export function polar(t, r, z = 0, text = 0) {
  const c = Math.cos(t),
    s = Math.sin(t);
  return text
    ? new THREE.Matrix4().set(s, c, 0, r * c, -c, s, 0, r * s, 0, 0, 1, z, 0, 0, 0, 1)
    : new THREE.Matrix4().set(c, -s, 0, r * c, s, c, 0, r * s, 0, 0, 1, z, 0, 0, 0, 1);
}
const tilt = (M, a, y = 0, z = 0) =>
  M.clone()
    .multiply(new THREE.Matrix4().makeTranslation(0, y, z))
    .multiply(new THREE.Matrix4().makeRotationX(a));

/* ---------- finishes: [base, glow, shine] ---------- */
const DARK = [0.05, 0, 0.55],
  STEEL = [0.2, 0, 0.9],
  WIRE = [0.55, 0.3, 0.7],
  WIRE_LO = [0.32, 0.12, 0.6],
  INK = [0.5, 0.34, 0.3],
  INK_LO = [0.34, 0.1, 0.3],
  HOT = [1, 2.3, 0.4],
  WARM = [0.8, 0.75, 0.5],
  GREY = [0.55, 0.16, 0.6],
  BLACK = [0.012, 0, 0.35];
const dim = (m, k) => [m[0] * k, m[1] * k, m[2] * Math.min(1, 0.4 + k * 0.6)];

/* ---------- assemblies ---------- */
/** Two translucent leaves with a dark chip between them, a white bar across the outer end and a connector at the root. */
function moduleLeaf(S, B, R, t, a0, a1, W, lum, pitch) {
  const L = a1 - a0,
    M = polar(t, a0),
    g = W * 0.3,
    id = R(),
    hot = lum > 0.55;
  for (const s of [1, -1]) {
    const O = [
        [0, 0.42 * W],
        [0.08 * L, g],
        [0.88 * L, g],
        [L, 0.46 * W],
        [L, 0.74 * W],
        [0.84 * L, W],
        [0.2 * L, W],
        [0, 0.66 * W],
      ],
      P = s > 0 ? O : O.map((p) => [p[0], -p[1]]).reverse();
    B.prism(tilt(M, s * pitch), P, -0.012, 0.012, 0.006, [lum, 0, 0, id + s * 0.01], [lum, 1, 0, id], (p) => [
      (p[0] / L) * 0.5 + (id > 0.5 ? 0.5 : 0),
      ((p[1] / W) * 0.5 + 0.5) * 0.5 + (R.k = Math.floor(id * 4) % 2) * 0.5,
    ]);
  }
  S.box(M, 0.1 * L, 0.76 * L, -g * 0.86, g * 0.86, -0.05, -0.02, BLACK);
  S.box(M, 0.16 * L, 0.44 * L, -g * 0.6, g * 0.6, -0.02, 0.004, dim(STEEL, 0.5));
  for (let i = 0; i < 6; i++)
    (S.box(
      M,
      0.12 * L + i * 0.1 * L,
      0.145 * L + i * 0.1 * L,
      -g * 1.02,
      -g * 0.82,
      -0.03,
      -0.012,
      dim(GREY, 0.3 + lum),
    ),
      S.box(
        M,
        0.12 * L + i * 0.1 * L,
        0.145 * L + i * 0.1 * L,
        g * 0.82,
        g * 1.02,
        -0.03,
        -0.012,
        dim(GREY, 0.3 + lum),
      ));
  const T = polar(t, a0 + 0.58 * L, -0.018, 1),
    sz = Math.min(g * 0.62, L * 0.13);
  for (let r = 0; r < 2; r++)
    for (let i = 0; i < 3; i++)
      S.glyph(
        T.clone().multiply(new THREE.Matrix4().makeTranslation((i - 1) * sz * 0.8, (r - 0.5) * sz * 1.35, 0)),
        '0123456789'[Math.floor(R() * 10)],
        sz,
        dim(INK, 0.35 + lum * 0.9),
      );
  S.box(M, 0.79 * L, 0.86 * L, -g * 0.95, g * 0.95, -0.02, 0.03, hot ? HOT : dim(GREY, 0.5 + lum));
  S.box(M, -0.16 * L, 0.06 * L, -g * 0.7, g * 0.7, -0.05, 0.025, BLACK);
  S.box(M, -0.2 * L, -0.13 * L, -g * 0.9, g * 0.9, -0.03, 0.012, dim(GREY, 0.25 + lum * 0.5));
  S.box(M, -0.05 * L, 0.02 * L, -g * 0.74, g * 0.74, 0.02, 0.034, dim(STEEL, 0.8));
}
/** One broad leaf held by wires, with a bright coupling at each end. */
function broadLeaf(S, B, R, t, a0, a1, W, lum, pitch, hot, flip = 1) {
  const L = a1 - a0,
    M = polar(t, a0),
    id = R(),
    O = [
      [0, -0.2 * W],
      [0.13 * L, -0.62 * W],
      [0.3 * L, -0.9 * W],
      [0.82 * L, -W],
      [L, -0.35 * W],
      [L, 0.42 * W],
      [0.86 * L, 0.92 * W],
      [0.42 * L, 0.98 * W],
      [0.16 * L, 0.5 * W],
      [0, 0.26 * W],
    ],
    P = flip > 0 ? O : O.map((p) => [p[0], -p[1]]).reverse();
  B.prism(tilt(M, pitch), P, -0.014, 0.014, 0.007, [lum, 0, 0, id], [lum, 1, 0, id], (p) => [
    (p[0] / L) * 0.5 + (id > 0.5 ? 0.5 : 0),
    ((p[1] / W) * 0.5 + 0.5) * 0.5 + (Math.floor(id * 4) % 2) * 0.5,
  ]);
  const h = hot ? HOT : dim(GREY, 0.4 + lum),
    k = (0.035 * L) / 0.5,
    w = dim(WIRE, 0.35 + lum * 0.9),
    q = (0.009 * L) / 0.5;
  S.box(M, -0.13 * L, -0.02 * L, -k, k, -0.03, 0.03, h);
  S.box(M, 1.05 * L, 1.15 * L, -k * 0.8, k * 0.8, -0.03, 0.03, h);
  for (const s of [1, -1]) {
    S.wire(
      M,
      [
        [-0.3 * L, s * k * 0.5, 0],
        [-0.18 * L, s * k * 0.5, 0],
        [-0.1 * L, s * W * 0.7, 0],
        [0.06 * L, s * W * 1.12, 0.01],
        [0.5 * L, s * W * 1.12, 0.02],
      ],
      q * 0.8,
      dim(w, 0.7),
      0.06 * L,
    );
    S.wire(
      M,
      [
        [1.1 * L, s * k * 0.6, 0],
        [1.1 * L, s * W * 0.7, 0],
        [1.02 * L, s * W * 1.1, 0],
        [0.72 * L, s * W * 1.1, 0.01],
      ],
      q,
      w,
      0.07 * L,
    );
  }
}
/** Wire hoops with a coupling on them, repeated round a circle. */
function hoops(S, R, n, a0, a1, w, rad, m, { cap, mid, skip = () => false, sway = 0 } = {}) {
  for (let i = 0; i < n; i++) {
    if (skip(i)) continue;
    const M = polar((i / n) * TAU, 0),
      top = a1 - (i % 2 ? (a1 - a0) * 0.16 : 0),
      z = sway * (i % 2 ? 1 : -1);
    S.wire(
      M,
      [
        [a0, -w * 0.5, 0],
        [a0 + (a1 - a0) * 0.2, -w * 0.5, 0],
        [a0 + (a1 - a0) * 0.32, -w, z],
        [top, -w, z],
        [top, w, z],
        [a0 + (a1 - a0) * 0.32, w, z],
        [a0 + (a1 - a0) * 0.2, w * 0.5, 0],
        [a0, w * 0.5, 0],
      ],
      rad,
      m,
      w * 0.7,
    );
    if (cap) S.box(M, top - 0.012, top + 0.028, -w * 0.34, w * 0.34, z - 0.016, z + 0.02, cap(i));
    if (mid)
      S.box(
        M,
        (a0 + top) / 2 - 0.02,
        (a0 + top) / 2 + 0.02,
        -w - rad * 2.6,
        -w + rad * 2.6,
        z - 0.014,
        z + 0.018,
        mid(i),
      );
  }
}

/* ---------- the stack, from the hub out toward the viewer ---------- */
export function buildStages() {
  const out = [],
    stage = (id, name, z, spin, range, fn, seed) => {
      const S = new Mesher(),
        B = new Mesher();
      fn(S, B, rng(seed));
      const s = (EYE - z) / EYE;
      out.push({
        id,
        name,
        z,
        spin,
        r0: range[0] * s,
        r1: range[1] * s,
        solid: S.geometry(s),
        leaves: B.p.length ? B.geometry(s) : null,
      });
    };
  const near = (t, c, w) => Math.max(0, 1 - Math.abs(Math.atan2(Math.sin(t - c), Math.cos(t - c))) / w);

  stage(
    'hub',
    'Hub',
    -0.62,
    0,
    [0, 0.34],
    (S) => {
      const O = [...Array(6)].map((_, i) => [Math.cos((i / 6) * TAU), Math.sin((i / 6) * TAU)]);
      S.prism(
        ID,
        O.map((p) => [p[0] * 0.135, p[1] * 0.135]),
        -0.1,
        0.02,
        0.012,
        DARK,
      );
      S.prism(
        ID,
        O.map((p) => [p[0] * 0.108, p[1] * 0.108]),
        0,
        0.06,
        0.008,
        [0.62, 0.5, 0.3, 0],
      );
      S.ring(0.02, 0.33, -0.14, -0.1, DARK);
      for (const r of [0.155, 0.172, 0.19]) S.ring(r, r + 0.004, -0.1, -0.07, dim(WIRE, 0.55));
      S.ring(0.2, 0.23, -0.1, -0.06, STEEL);
      S.dashes(0.258, 0.009, 0.034, -0.09, -0.05, 28, dim(HOT, 0.6));
      S.dashes(0.297, 0.045, 0.004, -0.1, -0.08, 56, dim(WIRE, 0.6));
    },
    1,
  );
  stage(
    'fine',
    'Fine scale',
    -0.46,
    0.05,
    [0.34, 0.53],
    (S, B, R) => {
      S.ring(0.335, 0.352, -0.03, 0.02, STEEL);
      S.ring(0.362, 0.37, -0.03, 0, dim(WIRE, 0.7));
      S.ring(0.38, 0.405, -0.05, 0.01, DARK);
      S.ring(0.41, 0.416, -0.02, 0.02, dim(WIRE, 0.9));
      S.dashes(0.392, 0.018, 0.006, 0.008, 0.018, 90, dim(WIRE, 0.8));
      S.digits(0.434, 0, 0.024, R, INK_LO);
      S.ring(0.45, 0.455, -0.02, 0.02, WIRE);
      S.dashes(0.467, 0.018, 0.005, -0.01, 0.012, 120, WIRE_LO);
      S.ring(0.48, 0.486, -0.03, 0.015, dim(WIRE, 0.9));
      S.dashes(0.503, 0.017, 0.052, -0.01, 0.02, 44, HOT, (i) => (i * 7) % 11 > 2);
      S.dashes(0.503, 0.012, 0.044, -0.01, 0.014, 44, GREY, (i) => (i * 7) % 11 <= 2);
      S.ring(0.522, 0.527, -0.02, 0.012, WIRE);
    },
    2,
  );
  stage(
    'inner',
    'Inner hoops',
    -0.28,
    -0.035,
    [0.53, 0.76],
    (S, B, R) => {
      hoops(S, R, 32, 0.535, 0.735, 0.034, 0.0042, WIRE, {
        cap: (i) => (i % 3 ? GREY : WARM),
        skip: (i) => [2, 13, 14, 21].includes(i),
        sway: 0.02,
      });
      S.dashes(0.64, 0.15, 0.003, -0.004, 0.004, 72, dim(WIRE, 0.7), (i) => i % 2);
      for (const [t, l] of [
        [0.42, 0.7],
        [1.75, 0.5],
        [2.75, 0.85],
        [4.25, 0.6],
      ])
        moduleLeaf(S, B, R, t, 0.57, 0.73, 0.07, l, 0.3);
      S.ring(0.752, 0.757, -0.02, 0.012, WIRE);
    },
    3,
  );
  stage(
    'tiles',
    'Contact ring',
    -0.12,
    0.11,
    [0.76, 0.87],
    (S) => {
      S.ring(0.768, 0.858, -0.05, -0.02, DARK);
      S.dashes(0.79, 0.032, 0.072, -0.02, 0.024, 42, HOT, (i) => i % 9 !== 4);
      S.dashes(0.79, 0.024, 0.06, -0.02, 0.01, 42, GREY, (i) => i % 9 === 4);
      for (let i = 0; i < 42; i++)
        S.box(
          polar(((i + 0.5) / 42) * TAU, 0.836),
          -0.016,
          0.016,
          -0.034,
          0.034,
          -0.02,
          0.024,
          i % 7 === 3 ? GREY : i % 5 === 1 ? WARM : HOT,
        );
      S.ring(0.812, 0.816, -0.02, 0.004, WIRE);
      S.ring(0.862, 0.867, -0.02, 0.016, WIRE);
    },
    4,
  );
  stage(
    'outerhoops',
    'Outer hoops',
    0.02,
    -0.05,
    [0.87, 1.03],
    (S, B, R) => {
      const n = 34;
      for (let i = 0; i < n; i++) {
        const M = polar((i / n) * TAU, 0),
          a = 1.0 + (i % 2) * 0.04,
          w = 0.032;
        S.wire(
          M,
          [
            [0.868, -0.012, 0],
            [0.9, -0.012, 0],
            [0.915, -w, 0.02],
            [a, -w, 0.03],
            [a, w, 0.03],
            [0.93, w, 0.02],
          ],
          0.0046,
          i % 3 ? WIRE : dim(WIRE, 1.4),
          0.02,
        );
        if (i % 3 === 0) S.box(M, 0.9, 0.945, -0.008, 0.008, -0.01, 0.02, HOT);
        S.wire(
          M,
          [
            [0.868, 0.012, 0],
            [0.9, 0.012, 0],
            [0.96, 0.012, -0.02],
          ],
          0.003,
          WIRE_LO,
          0.02,
        );
        if (i % 4 === 1) S.box(M, a - 0.012, a + 0.012, -0.02, 0.02, 0.016, 0.046, WARM);
      }
    },
    5,
  );
  stage(
    'scale1',
    'Numeral rings',
    0.14,
    0.022,
    [1.03, 1.24],
    (S, B, R) => {
      S.digits(1.085, 0, 0.064, R, INK, { level: (t) => 0.55 + 0.9 * near(t, 1.6, 1.4) + 0.7 * near(t, 4.6, 0.9) });
      S.digits(1.172, 0.02, 0.056, R, INK, {
        gap: (t) => Math.sin(t * 3 + 0.6) > 0.82,
        level: (t) => 0.5 + 0.8 * near(t, 1.4, 1.2) + 0.5 * near(t, 5.4, 1),
      });
      S.ring(1.04, 1.044, -0.02, 0.01, WIRE);
      S.ring(1.128, 1.131, -0.02, 0.006, WIRE_LO);
      S.ring(1.215, 1.221, -0.03, 0.01, WIRE);
      S.dashes(1.232, 0.012, 0.005, -0.01, 0.006, 260, WIRE_LO, (i) => i % 5);
    },
    6,
  );
  stage(
    'leaves1',
    'Inner leaves',
    0.3,
    -0.018,
    [1.1, 1.52],
    (S, B, R) => {
      const n = 20,
        lit = { 0: 0.95, 1: 0.8, 5: 0.75, 6: 0.9, 7: 0.95, 8: 0.6, 9: 0.7, 12: 0.85, 13: 0.95, 14: 0.5, 17: 0.3 };
      for (let i = 0; i < n; i++) {
        const t = (i / n) * TAU + 0.05;
        if (lit[i]) moduleLeaf(S, B, R, t, 1.12, 1.47, 0.172, lit[i], 0.16);
        else {
          const M = polar(t, 0);
          for (const y of [-0.1, 0, 0.1]) {
            S.wire(
              M,
              [
                [1.26, y - 0.03, 0],
                [1.4, y - 0.03, 0],
                [1.44, y, 0.02],
                [1.52, y, 0.02],
              ],
              0.0042,
              WIRE_LO,
              0.03,
            );
            S.box(M, 1.38, 1.45, y - 0.022, y + 0.022, -0.01, 0.04, y ? GREY : dim(GREY, 0.5));
          }
        }
      }
      S.ring(1.5, 1.506, -0.02, 0.02, WIRE);
      S.dashes(1.522, 0.01, 0.028, -0.01, 0.01, 200, dim(WIRE, 0.9), (i) => i % 7 > 1);
    },
    7,
  );
  stage(
    'arc',
    'Lit scale',
    0.5,
    0.012,
    [1.55, 1.76],
    (S, B, R) => {
      for (const [a, b, k] of [
        [2.32, 3.72, 1.5],
        [3.95, 4.55, 1.25],
        [4.75, 6.1, 0.45],
        [0.2, 1.2, 0.4],
        [1.45, 2.1, 0.7],
      ]) {
        S.ring(1.585, 1.735, -0.05, -0.02, DARK, a, b);
        S.ring(1.728, 1.74, -0.02, 0.02, dim(WIRE, k * 1.5), a, b);
        S.ring(1.75, 1.754, -0.02, 0.01, dim(WIRE, k), a + 0.03, b - 0.1);
        S.ring(1.582, 1.587, -0.02, 0.01, dim(WIRE, k), a, b);
        S.digits(1.665, -0.018, 0.088, R, dim(INK, k), {
          from: a + 0.04,
          to: b - 0.04,
          pitch: 1.05,
          gap: (t, i) => i % 9 === 5 || i % 13 === 7,
        });
        S.ring(1.6, 1.606, -0.02, -0.006, dim(WIRE, k * 0.8), a, b);
      }
      S.dashes(1.562, 0.008, 0.034, -0.02, 0.01, 180, WIRE, (i) => i % 6 > 1 && i % 31 > 6);
    },
    8,
  );
  stage(
    'heroes',
    'Bright leaves',
    0.74,
    -0.012,
    [1.8, 2.75],
    (S, B, R) => {
      for (const [t, l, f] of [
        [2.83, 1.15, 1],
        [3.05, 1.25, -1],
        [4.1, 1.15, 1],
        [4.32, 0.95, -1],
        [0.86, 0.34, 1],
        [5.5, 0.5, -1],
      ])
        broadLeaf(S, B, R, t, 1.88, 2.55, 0.2, l, f * 0.1, l > 0.8, f);
      S.ring(1.79, 1.795, -0.02, 0.01, WIRE_LO);
    },
    9,
  );
  stage(
    'leaves2',
    'Middle leaves',
    0.98,
    -0.012,
    [1.72, 2.3],
    (S, B, R) => {
      const n = 17;
      for (let i = 0; i < n; i++)
        if (![7, 8, 11].includes(i))
          moduleLeaf(
            S,
            B,
            R,
            (i / n) * TAU + 0.12,
            1.84,
            2.3,
            0.29,
            [0.3, 0.34, 0.2, 0.4, 0.3, 0.16, 0.34, 0.26][i % 8],
            0.2,
          );
      S.ring(1.735, 1.745, -0.05, 0.02, STEEL);
      S.dashes(1.76, 0.02, 0.03, -0.03, 0.01, 110, dim(GREY, 0.5), (i) => i % 4);
    },
    10,
  );
  stage(
    'scale2',
    'Outer numerals',
    1.3,
    -0.016,
    [2.3, 2.66],
    (S, B, R) => {
      S.digits(2.42, 0, 0.105, R, dim(INK, 0.8), {
        pitch: 1.06,
        gap: (t, i) => i % 11 === 4 || Math.sin(t * 2 + 1) > 0.93,
      });
      S.digits(2.565, 0.02, 0.09, R, dim(INK, 0.55), { pitch: 1.12, gap: (t) => Math.sin(t * 3) > 0.5 });
      S.ring(2.34, 2.346, -0.03, 0.01, WIRE);
      S.ring(2.488, 2.494, -0.02, 0.01, WIRE_LO);
      S.ring(2.63, 2.638, -0.03, 0.02, WIRE);
      S.dashes(2.325, 0.008, 0.06, -0.02, 0.01, 150, WIRE_LO, (i) => i % 5 > 1);
    },
    11,
  );
  stage(
    'loom',
    'Wire loom',
    1.55,
    0.02,
    [2.66, 3.05],
    (S, B, R) => {
      const n = 26;
      for (let i = 0; i < n; i++) {
        const M = polar((i / n) * TAU, 0),
          w = 0.2,
          a = 2.95 + (i % 3) * 0.05;
        S.wire(
          M,
          [
            [2.66, -0.03, 0],
            [2.72, -0.03, 0],
            [2.78, -w, 0.02],
            [a, -w, 0.04],
            [a + 0.06, -w + 0.08, 0.04],
            [a + 0.06, 0, 0.04],
          ],
          0.0085,
          dim(WIRE, 0.9),
          0.05,
        );
        if (i % 2)
          S.wire(
            M,
            [
              [2.66, 0.03, 0],
              [2.74, 0.03, 0],
              [2.8, w * 0.7, 0.02],
              [3.02, w * 0.7, 0.02],
            ],
            0.0075,
            WIRE_LO,
            0.05,
          );
        if (i % 3 !== 1) S.box(M, 2.8, 2.93, -0.045, 0.045, -0.02, 0.06, i % 6 ? GREY : WARM);
      }
      S.ring(2.66, 2.672, -0.04, 0.03, STEEL);
    },
    12,
  );
  stage(
    'leaves3',
    'Outer leaves',
    2.05,
    -0.01,
    [2.95, 3.9],
    (S, B, R) => {
      const n = 15;
      for (let i = 0; i < n; i++)
        i % 3
          ? broadLeaf(S, B, R, (i / n) * TAU + 0.1, 3.05, 3.8, 0.36, 0.2 + R() * 0.14, 0.22, false, i % 2 ? 1 : -1)
          : moduleLeaf(S, B, R, (i / n) * TAU + 0.1, 3.1, 3.85, 0.42, 0.26, 0.24);
      S.ring(2.98, 2.995, -0.05, 0.03, STEEL);
    },
    13,
  );
  stage(
    'rim',
    'Front rim',
    2.75,
    0.008,
    [3.9, 5.1],
    (S, B, R) => {
      const n = 14;
      for (let i = 0; i < n; i++)
        broadLeaf(S, B, R, (i / n) * TAU, 4.15, 4.95, 0.5, 0.2 + (i % 4 ? 0 : 0.14), 0.3, false, i % 2 ? 1 : -1);
      S.ring(3.9, 3.95, -0.1, 0.05, STEEL);
      for (const [a, b] of [
        [3.55, 4.15],
        [0.3, 0.75],
        [2.4, 2.75],
        [5.4, 5.8],
      ])
        S.ring(3.98, 4.1, -0.05, 0.06, dim(GREY, 0.75), a, b);
      S.dashes(3.925, 0.06, 0.02, 0.05, 0.07, 120, dim(GREY, 0.4), (i) => i % 5);
    },
    14,
  );
  return out;
}

/** What does not turn: tie rods, carrier rings and the drive behind the hub. The rods run along the line of sight of the front view, so they show only once you leave it. Drawn at true size. */
export function buildFrame() {
  const S = new Mesher(),
    R = rng(77),
    k = (z) => (EYE - z) / EYE;
  const rods = (a, z0, z1, n, rad, off = 0) => {
    for (let i = 0; i < n; i++) {
      const t = ((i + off) / n) * TAU,
        c = Math.cos(t),
        s = Math.sin(t),
        p = (z) => [a * k(z) * c, a * k(z) * s, z];
      S.wire(ID, [p(z0), p(z1)], rad, STEEL, 0, 8);
      for (const z of [z0, z1])
        S.box(polar(t, a * k(z), z), -rad * 2, rad * 2, -rad * 2.4, rad * 2.4, -0.03, 0.03, dim(STEEL, 1.4));
    }
  };
  const hoop = (a, z, w, h, m = STEEL) => {
    const r = a * k(z);
    S.ring(r - w / 2, r + w / 2, z - h / 2, z + h / 2, m);
  };
  rods(0.56, -0.95, 0.1, 9, 0.008);
  rods(1.255, -0.3, 0.72, 12, 0.011, 0.5);
  rods(1.545, 0.1, 1.2, 12, 0.012);
  rods(2.31, 0.7, 1.8, 14, 0.015, 0.5);
  rods(2.93, 1.25, 2.85, 14, 0.018);
  for (const [a, z, w, h] of [
    [0.56, -0.95, 0.03, 0.04],
    [1.255, -0.3, 0.014, 0.05],
    [1.255, 0.72, 0.012, 0.05],
    [1.545, 0.1, 0.014, 0.05],
    [1.545, 1.2, 0.013, 0.06],
    [2.31, 0.7, 0.018, 0.06],
    [2.31, 1.8, 0.016, 0.06],
    [2.93, 1.25, 0.03, 0.06],
    [2.93, 2.85, 0.035, 0.08],
  ])
    hoop(a, z, w, h);
  // drums: numbered casing bands, edge-on and almost invisible from the front
  const drum = (a, z, h, size, arcs) => {
    const r = a * k(z),
      t0 = R() * TAU;
    for (let i = 0; i < arcs; i++)
      S.ring(r, r + 0.02, z - h / 2, z + h / 2, DARK, t0 + (i / arcs) * TAU, t0 + ((i + 0.82) / arcs) * TAU);
    for (const e of [-1, 1])
      S.ring(r - 0.004, r + 0.03, z + (e * h) / 2 - 0.008, z + (e * h) / 2 + 0.008, a > 2 ? DARK : STEEL);
    S.drumDigits(r + 0.02, z + h * 0.12, size, R, dim(INK, 0.8), (i) => i % 8 > 5);
    const n = arcs * 24;
    for (let i = 0; i < n; i++)
      S.box(
        polar((i / n) * TAU, r + 0.02),
        0,
        0.012,
        -0.004,
        0.004,
        z - h * 0.42,
        z - h * (i % 4 ? 0.32 : 0.24),
        dim(GREY, 0.8),
      );
  };
  drum(1.255, 0.2, 0.26, 0.09, 7);
  drum(1.545, 0.72, 0.3, 0.11, 9);
  drum(2.31, 1.18, 0.34, 0.13, 9);
  drum(2.93, 2.1, 0.42, 0.17, 11);
  // carrier arms, tucked behind the leaves
  for (let i = 0; i < 6; i++) {
    const t = ((i + 0.5) / 6) * TAU,
      c = Math.cos(t),
      s = Math.sin(t),
      p = (r, z) => [r * c, r * s, z];
    S.wire(
      ID,
      [p(0.5, -1), p(1.1, -0.86), p(1.32, -0.3), p(1.52, 0.1), p(2.0, 0.7), p(2.26, 1.25)],
      0.026,
      DARK,
      0.16,
      8,
    );
    S.wire(ID, [p(0.56, -1.08), p(1.16, -0.93), p(1.4, -0.32), p(1.6, 0.1), p(2.07, 0.7)], 0.008, WIRE_LO, 0.16, 6);
  }
  // the drive
  S.ring(0.3, 0.62, -1.08, -0.98, DARK);
  S.ring(0.36, 0.56, -1.16, -1.08, STEEL);
  S.ring(0.02, 0.4, -1.72, -1.16, DARK);
  for (let i = 0; i < 9; i++) S.ring(0.39, 0.47, -1.24 - i * 0.045, -1.222 - i * 0.045, i % 4 ? DARK : STEEL);
  S.ring(0.36, 0.415, -1.8, -1.64, STEEL);
  S.drumDigits(0.417, -1.72, 0.07, R, INK, (i) => i % 7 === 3);
  S.ring(0.05, 0.3, -1.9, -1.8, DARK);
  S.dashes(0.34, 0.05, 0.03, -1.83, -1.8, 24, HOT);
  S.dashes(0.6, 0.03, 0.07, -1.05, -1.01, 40, WARM, (i) => i % 5);
  S.ring(0.0801, 0.16, -2.05, -1.9, STEEL);
  S.ring(0.1, 0.2, -0.98, -0.74, STEEL);
  S.drumDigits(1.32, -0.302, 0.03, R, INK_LO, (i) => i % 6 === 1);
  for (let i = 0; i < 9; i++) {
    const t = (i / 9) * TAU + 0.2,
      p = (r, z, d = 0) => [r * Math.cos(t + d), r * Math.sin(t + d), z];
    S.wire(
      ID,
      [p(0.26, -1.9), p(0.3, -2.06), p(0.56, -2.0, 0.2), p(0.6, -1.5, 0.3), p(0.58, -1.1, 0.32)],
      0.012,
      i % 3 ? BLACK : dim(WIRE, 0.6),
      0.12,
      7,
    );
  }
  return S.geometry();
}
