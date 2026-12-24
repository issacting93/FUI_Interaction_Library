/* Geometry for the rotor. Everything is real, solid mesh: no pictures on planes.
   Each stage is drawn in "seen" units (the radius it has in the reference picture, px / 100) and then scaled by its
   depth, so that from straight ahead the stack lines up with the picture although every stage sits at its own depth. */
import * as THREE from '../../vendor/three.module.min.js';
export const TAU = Math.PI * 2, EYE = 5.54; // EYE: camera distance at which the front view matches the picture

export function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- numerals: single-stroke glyphs on a 4 x 6 grid, corners cut ---------- */
const RAW = { 0: '00 40 46 06 00', 1: '10 20 26;06 46', 2: '00 40 43 03 06 46', 3: '00 40 46 06;13 43', 4: '00 03 43;40 46', 5: '40 00 0,.01 03 43 46 06', 6: '40 00 06 46 43 03', 7: '00 40 42 24 26', 8: '00 40 46 06 00;03 43', 9: '43 03 00 40 46 06', A: '06 00 40 46;03 43', E: '40 00 06 46;03 33', F: '40 00 06;03 33', '-': '13 33' };
function cut(P, c) {
  const n = P.length, closed = P[0][0] === P[n - 1][0] && P[0][1] === P[n - 1][1], out = [], m = closed ? n - 1 : n;
  for (let i = 0; i < m; i++) {
    if (!closed && (i === 0 || i === m - 1)) { out.push(P[i]); continue; }
    const p = P[i], a = P[(i - 1 + m) % m], b = P[(i + 1) % m], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    if (Math.min(la, lb) < .1) { out.push(p); continue; } // a square corner, as on the 5
    out.push([p[0] + (a[0] - p[0]) / la * c, p[1] + (a[1] - p[1]) / la * c], [p[0] + (b[0] - p[0]) / lb * c, p[1] + (b[1] - p[1]) / lb * c]);
  }
  if (closed) out.push(out[0]);
  return out;
}
const GLYPH = Object.fromEntries(Object.entries(RAW).map(([k, v]) => [k, v.split(';').map((s) => cut(s.split(' ').map((t) => t.includes(',') ? t.split(',').map(Number) : [+t[0], +t[1]]), .85))]));

/* ---------- mesh builder ---------- */
export class Mesher {
  constructor() { this.p = []; this.n = []; this.m = []; this.u = []; this.i = []; }
  v(M, x, y, z, nx, ny, nz, m, u = 0, w = 0) {
    const e = M.elements, k = this.p.length / 3;
    this.p.push(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]);
    const a = e[0] * nx + e[4] * ny + e[8] * nz, b = e[1] * nx + e[5] * ny + e[9] * nz, c = e[2] * nx + e[6] * ny + e[10] * nz, l = Math.hypot(a, b, c) || 1;
    this.n.push(a / l, b / l, c / l); this.m.push(m[0], m[1], m[2], m[3] || 0); this.u.push(u, w); return k;
  }
  q(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  /** A plate cut from an outline (counter-clockwise), with bevelled edges on both faces. */
  prism(M, O, z0, z1, bev, m, me = m, uv) {
    const n = O.length, tri = THREE.ShapeUtils.triangulateShape(O.map((p) => new THREE.Vector2(p[0], p[1])), []), N = [], I = [];
    for (let i = 0; i < n; i++) { const a = O[i], b = O[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; N.push([(b[1] - a[1]) / l, -(b[0] - a[0]) / l]); }
    for (let i = 0; i < n; i++) { const a = N[(i - 1 + n) % n], b = N[i], d = 1 + a[0] * b[0] + a[1] * b[1], k = Math.min(2.5, 1 / Math.max(.3, d)); I.push([O[i][0] - (a[0] + b[0]) * k * bev, O[i][1] - (a[1] + b[1]) * k * bev]); }
    const U = uv || (() => [0, 0]);
    for (const [z, s] of [[z1, 1], [z0, -1]]) { const k = I.map((p) => this.v(M, p[0], p[1], z, 0, 0, s, m, ...U(p))); for (const t of tri) s > 0 ? this.i.push(k[t[0]], k[t[1]], k[t[2]]) : this.i.push(k[t[0]], k[t[2]], k[t[1]]); }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, [x, y] = N[i], a = O[i], b = O[j], c = I[i], d = I[j], f = (p, z, nz) => this.v(M, p[0], p[1], z, x, y, nz, me, ...U(p));
      this.q(f(a, z0 + bev, 0), f(b, z0 + bev, 0), f(b, z1 - bev, 0), f(a, z1 - bev, 0));
      if (bev) { this.q(f(a, z1 - bev, 1), f(b, z1 - bev, 1), f(d, z1, 1), f(c, z1, 1)); this.q(f(b, z0 + bev, -1), f(a, z0 + bev, -1), f(c, z0, -1), f(d, z0, -1)); }
    }
  }
  box(M, x0, x1, y0, y1, z0, z1, m, bev = Math.min(x1 - x0, y1 - y0, z1 - z0) * .18) { this.prism(M, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], z0, z1, bev, m); }
  /** A ring, or part of one, with a bevelled rectangular section. */
  ring(r0, r1, z0, z1, m, a0 = 0, a1 = TAU, bev = Math.min(r1 - r0, z1 - z0) * .22) {
    const M = ID, S = [[r1, z0 + bev], [r1, z1 - bev], [r1 - bev, z1], [r0 + bev, z1], [r0, z1 - bev], [r0, z0 + bev], [r0 + bev, z0], [r1 - bev, z0]], n = Math.max(3, Math.ceil((a1 - a0) / TAU * (60 + r1 * 60)));
    for (let k = 0; k < 8; k++) {
      const a = S[k], b = S[(k + 1) % 8], nr = b[1] - a[1], nz = a[0] - b[0]; let prev;
      for (let i = 0; i <= n; i++) { const t = a0 + (a1 - a0) * i / n, c = Math.cos(t), s = Math.sin(t), A = this.v(M, a[0] * c, a[0] * s, a[1], nr * c, nr * s, nz, m), B = this.v(M, b[0] * c, b[0] * s, b[1], nr * c, nr * s, nz, m); if (prev) this.q(prev[0], A, B, prev[1]); prev = [A, B]; }
    }
    if (a1 - a0 < TAU - 1e-3) for (const [t, s] of [[a0, -1], [a1, 1]]) { const c = Math.cos(t), d = Math.sin(t), k = S.map((p) => this.v(M, p[0] * c, p[0] * d, p[1], -d * s, c * s, 0, m)); for (let i = 1; i < 7; i++) this.i.push(k[0], k[i], k[i + 1]); }
  }
  /** Dashes on a circle, each a small solid block. */
  dashes(r, w, len, z0, z1, n, m, pick = () => true) { for (let i = 0; i < n; i++) if (pick(i)) this.box(polar(i / n * TAU, r), -w / 2, w / 2, -len / 2, len / 2, z0, z1, m); }
  /** Wire through points, corners rounded. */
  wire(M, P, rad, m, round = .03, sides = 5) {
    const Q = [];
    P.forEach((p, i) => {
      if (!i || i === P.length - 1) { Q.push(p); return; }
      const a = P[i - 1], b = P[i + 1], d = (u) => Math.hypot(u[0] - p[0], u[1] - p[1], u[2] - p[2]), la = d(a), lb = d(b), k = Math.min(round, la / 2, lb / 2), s = p.map((v, j) => v + (a[j] - v) / la * k), e = p.map((v, j) => v + (b[j] - v) / lb * k);
      for (let j = 0; j <= 4; j++) { const t = j / 4; Q.push(p.map((v, h) => (1 - t) ** 2 * s[h] + 2 * t * (1 - t) * v + t * t * e[h])); }
    });
    let prev; const T = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3();
    Q.forEach((p, i) => {
      const a = Q[Math.max(0, i - 1)], b = Q[Math.min(Q.length - 1, i + 1)]; T.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); X.set(0, 0, 1); if (Math.abs(T.z) > .9) X.set(1, 0, 0); X.cross(T).normalize(); Y.crossVectors(T, X);
      const row = []; for (let k = 0; k < sides; k++) { const t = k / sides * TAU, c = Math.cos(t), s = Math.sin(t), x = X.x * c + Y.x * s, y = X.y * c + Y.y * s, z = X.z * c + Y.z * s; row.push(this.v(M, p[0] + x * rad, p[1] + y * rad, p[2] + z * rad, x, y, z, m)); }
      if (prev) for (let k = 0; k < sides; k++) { const j = (k + 1) % sides; this.q(prev[k], prev[j], row[j], row[k]); } prev = row;
    });
  }
  /** One raised numeral. M puts +x along the line of text, +y up, +z out of the surface. */
  glyph(M, ch, size, m, weight = .15) {
    const s = size / 6, w = size * weight / 2, h = size * .1;
    for (const L of GLYPH[ch] || []) {
      const P = L.map(([x, y]) => [(x - 2) * s, (3 - y) * s]), n = P.length, closed = n > 2 && Math.hypot(P[0][0] - P[n - 1][0], P[0][1] - P[n - 1][1]) < 1e-6, D = []; let prev;
      for (let i = 0; i < n - 1; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); D.push([(P[i + 1][0] - P[i][0]) / l, (P[i + 1][1] - P[i][1]) / l]); }
      for (let i = 0; i < n; i++) {
        const a = D[i - 1] || (closed ? D[n - 2] : D[0]), b = D[i] || (closed ? D[0] : D[n - 2]), k = 1 / Math.max(.4, 1 + a[0] * b[0] + a[1] * b[1]), x = -(a[1] + b[1]) * k * w, y = (a[0] + b[0]) * k * w, p = P[i];
        const r = [this.v(M, p[0] + x, p[1] + y, h, 0, 0, 1, m), this.v(M, p[0] - x, p[1] - y, h, 0, 0, 1, m), this.v(M, p[0] + x, p[1] + y, h, x, y, 0, m), this.v(M, p[0] + x, p[1] + y, 0, x, y, 0, m), this.v(M, p[0] - x, p[1] - y, h, -x, -y, 0, m), this.v(M, p[0] - x, p[1] - y, 0, -x, -y, 0, m)];
        if (prev) { this.q(prev[1], r[1], r[0], prev[0]); this.q(prev[2], r[2], r[3], prev[3]); this.q(prev[5], r[5], r[4], prev[4]); } prev = r;
      }
    }
  }
  /** Numerals round a circle, readable from the front. gap(t) leaves some out; dim(t) sets how lit each one is. */
  digits(r, z, size, R, m, { pitch = .92, from = 0, to = TAU, gap, level } = {}) {
    const n = Math.floor((to - from) * r / (size * pitch)); let run = '6';
    for (let i = 0; i < n; i++) { const t = from + (i + .5) / n * (to - from); if (R() > .2) run = '0123456789'[Math.floor(R() * 10)]; if (gap && gap(t, i)) continue; const k = level ? level(t) : 1; this.glyph(polar(t, r, z, 1), run, size, [m[0] * k, m[1] * k, m[2], R()]); }
  }
  /** Numerals on the outside of a drum. */
  drumDigits(r, z, size, R, m, gap) { const n = Math.floor(TAU * r / (size * .95)); for (let i = 0; i < n; i++) { if (gap && gap(i)) continue; const t = i / n * TAU, c = Math.cos(t), s = Math.sin(t); this.glyph(new THREE.Matrix4().set(0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1).set(-s, 0, c, r * c, c, 0, s, r * s, 0, 1, 0, z, 0, 0, 0, 1), '0123456789'[Math.floor(R() * 10)], size, m); } }
  geometry(s = 1) {
    // wind every triangle to agree with its normals, so front and back are never confused
    const { p, n, i: I } = this; for (let k = 0; k < I.length; k += 3) { const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2]; if ((uy * vz - uz * vy) * (n[a] + n[b] + n[c]) + (uz * vx - ux * vz) * (n[a + 1] + n[b + 1] + n[c + 1]) + (ux * vy - uy * vx) * (n[a + 2] + n[b + 2] + n[c + 2]) < 0) { const t = I[k + 1]; I[k + 1] = I[k + 2]; I[k + 2] = t; } }
    const g = new THREE.BufferGeometry(); if (s !== 1) for (let i = 0; i < this.p.length; i++) this.p[i] *= s;
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setAttribute('mat', new THREE.Float32BufferAttribute(this.m, 4)); g.setIndex(this.i); return g;
  }
}
const ID = new THREE.Matrix4();
/** Frame at an angle and radius: x runs outward, y round the circle. With text: x round the circle (clockwise), y outward. */
export function polar(t, r, z = 0, text = 0) { const c = Math.cos(t), s = Math.sin(t); return text ? new THREE.Matrix4().set(s, c, 0, r * c, -c, s, 0, r * s, 0, 0, 1, z, 0, 0, 0, 1) : new THREE.Matrix4().set(c, -s, 0, r * c, s, c, 0, r * s, 0, 0, 1, z, 0, 0, 0, 1); }
const tilt = (M, a, y = 0, z = 0) => M.clone().multiply(new THREE.Matrix4().makeTranslation(0, y, z)).multiply(new THREE.Matrix4().makeRotationX(a));

/* ---------- finishes: [base, glow, shine] ---------- */
const DARK = [.05, 0, .55], STEEL = [.2, 0, .9], WIRE = [.55, .3, .7], WIRE_LO = [.32, .12, .6], INK = [.5, .34, .3], INK_LO = [.34, .1, .3], HOT = [1, 2.3, .4], WARM = [.8, .75, .5], GREY = [.55, .16, .6], BLACK = [.012, 0, .35];
const dim = (m, k) => [m[0] * k, m[1] * k, m[2] * Math.min(1, .4 + k * .6)];

/* ---------- assemblies ---------- */
/** Two translucent leaves with a dark chip between them, a white bar across the outer end and a connector at the root. */
function moduleLeaf(S, B, R, t, a0, a1, W, lum, pitch) {
  const L = a1 - a0, M = polar(t, a0), g = W * .3, id = R(), hot = lum > .55;
  for (const s of [1, -1]) {
    const O = [[0, .42 * W], [.08 * L, g], [.88 * L, g], [L, .46 * W], [L, .74 * W], [.84 * L, W], [.2 * L, W], [0, .66 * W]], P = s > 0 ? O : O.map((p) => [p[0], -p[1]]).reverse();
    B.prism(tilt(M, s * pitch), P, -.012, .012, .006, [lum, 0, 0, id + s * .01], [lum, 1, 0, id], (p) => [p[0] / L * .5 + (id > .5 ? .5 : 0), (p[1] / W * .5 + .5) * .5 + (R.k = Math.floor(id * 4) % 2) * .5]);
  }
  S.box(M, .1 * L, .76 * L, -g * .86, g * .86, -.05, -.02, BLACK); S.box(M, .16 * L, .44 * L, -g * .6, g * .6, -.02, .004, dim(STEEL, .5));
  for (let i = 0; i < 6; i++) S.box(M, .12 * L + i * .1 * L, .145 * L + i * .1 * L, -g * 1.02, -g * .82, -.03, -.012, dim(GREY, .3 + lum)), S.box(M, .12 * L + i * .1 * L, .145 * L + i * .1 * L, g * .82, g * 1.02, -.03, -.012, dim(GREY, .3 + lum));
  const T = polar(t, a0 + .58 * L, -.018, 1), sz = Math.min(g * .62, L * .13); for (let r = 0; r < 2; r++) for (let i = 0; i < 3; i++) S.glyph(T.clone().multiply(new THREE.Matrix4().makeTranslation((i - 1) * sz * .8, (r - .5) * sz * 1.35, 0)), '0123456789'[Math.floor(R() * 10)], sz, dim(INK, .35 + lum * .9));
  S.box(M, .79 * L, .86 * L, -g * .95, g * .95, -.02, .03, hot ? HOT : dim(GREY, .5 + lum));
  S.box(M, -.16 * L, .06 * L, -g * .7, g * .7, -.05, .025, BLACK); S.box(M, -.2 * L, -.13 * L, -g * .9, g * .9, -.03, .012, dim(GREY, .25 + lum * .5)); S.box(M, -.05 * L, .02 * L, -g * .74, g * .74, .02, .034, dim(STEEL, .8));
}
/** One broad leaf held by wires, with a bright coupling at each end. */
function broadLeaf(S, B, R, t, a0, a1, W, lum, pitch, hot, flip = 1) {
  const L = a1 - a0, M = polar(t, a0), id = R(), O = [[0, -.2 * W], [.13 * L, -.62 * W], [.3 * L, -.9 * W], [.82 * L, -W], [L, -.35 * W], [L, .42 * W], [.86 * L, .92 * W], [.42 * L, .98 * W], [.16 * L, .5 * W], [0, .26 * W]], P = flip > 0 ? O : O.map((p) => [p[0], -p[1]]).reverse();
  B.prism(tilt(M, pitch), P, -.014, .014, .007, [lum, 0, 0, id], [lum, 1, 0, id], (p) => [p[0] / L * .5 + (id > .5 ? .5 : 0), (p[1] / W * .5 + .5) * .5 + (Math.floor(id * 4) % 2) * .5]);
  const h = hot ? HOT : dim(GREY, .4 + lum), k = .035 * L / .5, w = dim(WIRE, .35 + lum * .9), q = .009 * L / .5;
  S.box(M, -.13 * L, -.02 * L, -k, k, -.03, .03, h); S.box(M, 1.05 * L, 1.15 * L, -k * .8, k * .8, -.03, .03, h);
  for (const s of [1, -1]) { S.wire(M, [[-.3 * L, s * k * .5, 0], [-.18 * L, s * k * .5, 0], [-.1 * L, s * W * .7, 0], [.06 * L, s * W * 1.12, .01], [.5 * L, s * W * 1.12, .02]], q * .8, dim(w, .7), .06 * L); S.wire(M, [[1.1 * L, s * k * .6, 0], [1.1 * L, s * W * .7, 0], [1.02 * L, s * W * 1.1, 0], [.72 * L, s * W * 1.1, .01]], q, w, .07 * L); }
}
/** Wire hoops with a coupling on them, repeated round a circle. */
function hoops(S, R, n, a0, a1, w, rad, m, { cap, mid, skip = () => false, sway = 0 } = {}) {
  for (let i = 0; i < n; i++) {
    if (skip(i)) continue; const M = polar(i / n * TAU, 0), top = a1 - (i % 2 ? (a1 - a0) * .16 : 0), z = sway * (i % 2 ? 1 : -1);
    S.wire(M, [[a0, -w * .5, 0], [a0 + (a1 - a0) * .2, -w * .5, 0], [a0 + (a1 - a0) * .32, -w, z], [top, -w, z], [top, w, z], [a0 + (a1 - a0) * .32, w, z], [a0 + (a1 - a0) * .2, w * .5, 0], [a0, w * .5, 0]], rad, m, w * .7);
    if (cap) S.box(M, top - .012, top + .028, -w * .34, w * .34, z - .016, z + .02, cap(i)); if (mid) S.box(M, (a0 + top) / 2 - .02, (a0 + top) / 2 + .02, -w - rad * 2.6, -w + rad * 2.6, z - .014, z + .018, mid(i));
  }
}

/* ---------- the stack, from the hub out toward the viewer ---------- */
export function buildStages() {
  const out = [], stage = (id, name, z, spin, range, fn, seed) => { const S = new Mesher(), B = new Mesher(); fn(S, B, rng(seed)); const s = (EYE - z) / EYE; out.push({ id, name, z, spin, r0: range[0] * s, r1: range[1] * s, solid: S.geometry(s), leaves: B.p.length ? B.geometry(s) : null }); };
  const near = (t, c, w) => Math.max(0, 1 - Math.abs(Math.atan2(Math.sin(t - c), Math.cos(t - c))) / w);

  stage('hub', 'Hub', -.62, 0, [0, .34], (S) => {
    const O = [...Array(6)].map((_, i) => [Math.cos(i / 6 * TAU), Math.sin(i / 6 * TAU)]); S.prism(ID, O.map((p) => [p[0] * .135, p[1] * .135]), -.1, .02, .012, DARK); S.prism(ID, O.map((p) => [p[0] * .108, p[1] * .108]), 0, .06, .008, [.62, .5, .3, 0]);
    S.ring(.02, .33, -.14, -.1, DARK); for (const r of [.155, .172, .19]) S.ring(r, r + .004, -.1, -.07, dim(WIRE, .55)); S.ring(.2, .23, -.1, -.06, STEEL); S.dashes(.258, .009, .034, -.09, -.05, 28, dim(HOT, .6)); S.dashes(.297, .045, .004, -.1, -.08, 56, dim(WIRE, .6));
  }, 1);
  stage('fine', 'Fine scale', -.46, .05, [.34, .53], (S, B, R) => {
    S.ring(.335, .352, -.03, .02, STEEL); S.ring(.362, .37, -.03, 0, dim(WIRE, .7)); S.ring(.38, .405, -.05, .01, DARK); S.ring(.41, .416, -.02, .02, dim(WIRE, .9)); S.dashes(.392, .018, .006, .008, .018, 90, dim(WIRE, .8)); S.digits(.434, 0, .024, R, INK_LO); S.ring(.45, .455, -.02, .02, WIRE); S.dashes(.467, .018, .005, -.01, .012, 120, WIRE_LO); S.ring(.48, .486, -.03, .015, dim(WIRE, .9));
    S.dashes(.503, .017, .052, -.01, .02, 44, HOT, (i) => (i * 7) % 11 > 2); S.dashes(.503, .012, .044, -.01, .014, 44, GREY, (i) => (i * 7) % 11 <= 2); S.ring(.522, .527, -.02, .012, WIRE);
  }, 2);
  stage('inner', 'Inner hoops', -.28, -.035, [.53, .76], (S, B, R) => {
    hoops(S, R, 32, .535, .735, .034, .0042, WIRE, { cap: (i) => (i % 3 ? GREY : WARM), skip: (i) => [2, 13, 14, 21].includes(i), sway: .02 });
    S.dashes(.64, .15, .003, -.004, .004, 72, dim(WIRE, .7), (i) => i % 2); for (const [t, l] of [[.42, .7], [1.75, .5], [2.75, .85], [4.25, .6]]) moduleLeaf(S, B, R, t, .57, .73, .07, l, .3);
    S.ring(.752, .757, -.02, .012, WIRE);
  }, 3);
  stage('tiles', 'Contact ring', -.12, .11, [.76, .87], (S) => {
    S.ring(.768, .858, -.05, -.02, DARK); S.dashes(.79, .032, .072, -.02, .024, 42, HOT, (i) => i % 9 !== 4); S.dashes(.79, .024, .06, -.02, .01, 42, GREY, (i) => i % 9 === 4);
    for (let i = 0; i < 42; i++) S.box(polar((i + .5) / 42 * TAU, .836), -.016, .016, -.034, .034, -.02, .024, i % 7 === 3 ? GREY : i % 5 === 1 ? WARM : HOT); S.ring(.812, .816, -.02, .004, WIRE); S.ring(.862, .867, -.02, .016, WIRE);
  }, 4);
  stage('outerhoops', 'Outer hoops', .02, -.05, [.87, 1.03], (S, B, R) => {
    const n = 34; for (let i = 0; i < n; i++) { const M = polar(i / n * TAU, 0), a = 1.0 + (i % 2) * .04, w = .032; S.wire(M, [[.868, -.012, 0], [.9, -.012, 0], [.915, -w, .02], [a, -w, .03], [a, w, .03], [.93, w, .02]], .0046, i % 3 ? WIRE : dim(WIRE, 1.4), .02); if (i % 3 === 0) S.box(M, .9, .945, -.008, .008, -.01, .02, HOT); S.wire(M, [[.868, .012, 0], [.9, .012, 0], [.96, .012, -.02]], .003, WIRE_LO, .02); if (i % 4 === 1) S.box(M, a - .012, a + .012, -.02, .02, .016, .046, WARM); }
  }, 5);
  stage('scale1', 'Numeral rings', .14, .022, [1.03, 1.24], (S, B, R) => {
    S.digits(1.085, 0, .064, R, INK, { level: (t) => .55 + .9 * near(t, 1.6, 1.4) + .7 * near(t, 4.6, .9) }); S.digits(1.172, .02, .056, R, INK, { gap: (t) => Math.sin(t * 3 + .6) > .82, level: (t) => .5 + .8 * near(t, 1.4, 1.2) + .5 * near(t, 5.4, 1) });
    S.ring(1.04, 1.044, -.02, .01, WIRE); S.ring(1.128, 1.131, -.02, .006, WIRE_LO); S.ring(1.215, 1.221, -.03, .01, WIRE); S.dashes(1.232, .012, .005, -.01, .006, 260, WIRE_LO, (i) => i % 5);
  }, 6);
  stage('leaves1', 'Inner leaves', .3, -.018, [1.1, 1.52], (S, B, R) => {
    const n = 20, lit = { 0: .95, 1: .8, 5: .75, 6: .9, 7: .95, 8: .6, 9: .7, 12: .85, 13: .95, 14: .5, 17: .3 };
    for (let i = 0; i < n; i++) { const t = i / n * TAU + .05; if (lit[i]) moduleLeaf(S, B, R, t, 1.12, 1.47, .172, lit[i], .16); else { const M = polar(t, 0); for (const y of [-.1, 0, .1]) { S.wire(M, [[1.26, y - .03, 0], [1.4, y - .03, 0], [1.44, y, .02], [1.52, y, .02]], .0042, WIRE_LO, .03); S.box(M, 1.38, 1.45, y - .022, y + .022, -.01, .04, y ? GREY : dim(GREY, .5)); } } }
    S.ring(1.5, 1.506, -.02, .02, WIRE); S.dashes(1.522, .01, .028, -.01, .01, 200, dim(WIRE, .9), (i) => i % 7 > 1);
  }, 7);
  stage('arc', 'Lit scale', .5, .012, [1.55, 1.76], (S, B, R) => {
    for (const [a, b, k] of [[2.32, 3.72, 1.5], [3.95, 4.55, 1.25], [4.75, 6.1, .45], [.2, 1.2, .4], [1.45, 2.1, .7]]) { S.ring(1.585, 1.735, -.05, -.02, DARK, a, b); S.ring(1.728, 1.74, -.02, .02, dim(WIRE, k * 1.5), a, b); S.ring(1.75, 1.754, -.02, .01, dim(WIRE, k), a + .03, b - .1); S.ring(1.582, 1.587, -.02, .01, dim(WIRE, k), a, b); S.digits(1.665, -.018, .088, R, dim(INK, k), { from: a + .04, to: b - .04, pitch: 1.05, gap: (t, i) => i % 9 === 5 || i % 13 === 7 }); S.ring(1.6, 1.606, -.02, -.006, dim(WIRE, k * .8), a, b); }
    S.dashes(1.562, .008, .034, -.02, .01, 180, WIRE, (i) => i % 6 > 1 && i % 31 > 6);
  }, 8);
  stage('heroes', 'Bright leaves', .74, -.012, [1.8, 2.75], (S, B, R) => {
    for (const [t, l, f] of [[2.83, 1.15, 1], [3.05, 1.25, -1], [4.1, 1.15, 1], [4.32, .95, -1], [.86, .34, 1], [5.5, .5, -1]]) broadLeaf(S, B, R, t, 1.88, 2.55, .2, l, f * .1, l > .8, f);
    S.ring(1.79, 1.795, -.02, .01, WIRE_LO);
  }, 9);
  stage('leaves2', 'Middle leaves', .98, -.012, [1.72, 2.3], (S, B, R) => {
    const n = 17; for (let i = 0; i < n; i++) if (![7, 8, 11].includes(i)) moduleLeaf(S, B, R, i / n * TAU + .12, 1.84, 2.3, .29, [.3, .34, .2, .4, .3, .16, .34, .26][i % 8], .2);
    S.ring(1.735, 1.745, -.05, .02, STEEL); S.dashes(1.76, .02, .03, -.03, .01, 110, dim(GREY, .5), (i) => i % 4);
  }, 10);
  stage('scale2', 'Outer numerals', 1.3, -.016, [2.3, 2.66], (S, B, R) => {
    S.digits(2.42, 0, .105, R, dim(INK, .8), { pitch: 1.06, gap: (t, i) => i % 11 === 4 || Math.sin(t * 2 + 1) > .93 }); S.digits(2.565, .02, .09, R, dim(INK, .55), { pitch: 1.12, gap: (t) => Math.sin(t * 3) > .5 });
    S.ring(2.34, 2.346, -.03, .01, WIRE); S.ring(2.488, 2.494, -.02, .01, WIRE_LO); S.ring(2.63, 2.638, -.03, .02, WIRE); S.dashes(2.325, .008, .06, -.02, .01, 150, WIRE_LO, (i) => i % 5 > 1);
  }, 11);
  stage('loom', 'Wire loom', 1.55, .02, [2.66, 3.05], (S, B, R) => {
    const n = 26; for (let i = 0; i < n; i++) { const M = polar(i / n * TAU, 0), w = .2, a = 2.95 + (i % 3) * .05; S.wire(M, [[2.66, -.03, 0], [2.72, -.03, 0], [2.78, -w, .02], [a, -w, .04], [a + .06, -w + .08, .04], [a + .06, 0, .04]], .0085, dim(WIRE, .9), .05); if (i % 2) S.wire(M, [[2.66, .03, 0], [2.74, .03, 0], [2.8, w * .7, .02], [3.02, w * .7, .02]], .0075, WIRE_LO, .05); if (i % 3 !== 1) S.box(M, 2.8, 2.93, -.045, .045, -.02, .06, i % 6 ? GREY : WARM); }
    S.ring(2.66, 2.672, -.04, .03, STEEL);
  }, 12);
  stage('leaves3', 'Outer leaves', 2.05, -.01, [2.95, 3.9], (S, B, R) => { const n = 15; for (let i = 0; i < n; i++) (i % 3 ? broadLeaf(S, B, R, i / n * TAU + .1, 3.05, 3.8, .36, .2 + R() * .14, .22, false, i % 2 ? 1 : -1) : moduleLeaf(S, B, R, i / n * TAU + .1, 3.1, 3.85, .42, .26, .24)); S.ring(2.98, 2.995, -.05, .03, STEEL); }, 13);
  stage('rim', 'Front rim', 2.75, .008, [3.9, 5.1], (S, B, R) => {
    const n = 14; for (let i = 0; i < n; i++) broadLeaf(S, B, R, i / n * TAU, 4.15, 4.95, .5, .2 + (i % 4 ? 0 : .14), .3, false, i % 2 ? 1 : -1);
    S.ring(3.9, 3.95, -.1, .05, STEEL); for (const [a, b] of [[3.55, 4.15], [.3, .75], [2.4, 2.75], [5.4, 5.8]]) S.ring(3.98, 4.1, -.05, .06, dim(GREY, .75), a, b);
    S.dashes(3.925, .06, .02, .05, .07, 120, dim(GREY, .4), (i) => i % 5);
  }, 14);
  return out;
}

/** What does not turn: tie rods, carrier rings and the drive behind the hub. The rods run along the line of sight of the front view, so they show only once you leave it. Drawn at true size. */
export function buildFrame() {
  const S = new Mesher(), R = rng(77), k = (z) => (EYE - z) / EYE;
  const rods = (a, z0, z1, n, rad, off = 0) => { for (let i = 0; i < n; i++) { const t = (i + off) / n * TAU, c = Math.cos(t), s = Math.sin(t), p = (z) => [a * k(z) * c, a * k(z) * s, z]; S.wire(ID, [p(z0), p(z1)], rad, STEEL, 0, 8); for (const z of [z0, z1]) S.box(polar(t, a * k(z), z), -rad * 2, rad * 2, -rad * 2.4, rad * 2.4, -.03, .03, dim(STEEL, 1.4)); } };
  const hoop = (a, z, w, h, m = STEEL) => { const r = a * k(z); S.ring(r - w / 2, r + w / 2, z - h / 2, z + h / 2, m); };
  rods(.56, -.95, .1, 9, .008); rods(1.255, -.3, .72, 12, .011, .5); rods(1.545, .1, 1.2, 12, .012); rods(2.31, .7, 1.8, 14, .015, .5); rods(2.93, 1.25, 2.85, 14, .018);
  for (const [a, z, w, h] of [[.56, -.95, .03, .04], [1.255, -.3, .014, .05], [1.255, .72, .012, .05], [1.545, .1, .014, .05], [1.545, 1.2, .013, .06], [2.31, .7, .018, .06], [2.31, 1.8, .016, .06], [2.93, 1.25, .03, .06], [2.93, 2.85, .035, .08]]) hoop(a, z, w, h);
  // drums: numbered casing bands, edge-on and almost invisible from the front
  const drum = (a, z, h, size, arcs) => { const r = a * k(z), t0 = R() * TAU; for (let i = 0; i < arcs; i++) S.ring(r, r + .02, z - h / 2, z + h / 2, DARK, t0 + i / arcs * TAU, t0 + (i + .82) / arcs * TAU); for (const e of [-1, 1]) S.ring(r - .004, r + .03, z + e * h / 2 - .008, z + e * h / 2 + .008, a > 2 ? DARK : STEEL); S.drumDigits(r + .02, z + h * .12, size, R, dim(INK, .8), (i) => i % 8 > 5); const n = arcs * 24; for (let i = 0; i < n; i++) S.box(polar(i / n * TAU, r + .02), 0, .012, -.004, .004, z - h * .42, z - h * (i % 4 ? .32 : .24), dim(GREY, .8)); };
  drum(1.255, .2, .26, .09, 7); drum(1.545, .72, .3, .11, 9); drum(2.31, 1.18, .34, .13, 9); drum(2.93, 2.1, .42, .17, 11);
  // carrier arms, tucked behind the leaves
  for (let i = 0; i < 6; i++) { const t = (i + .5) / 6 * TAU, c = Math.cos(t), s = Math.sin(t), p = (r, z) => [r * c, r * s, z]; S.wire(ID, [p(.5, -1), p(1.1, -.86), p(1.32, -.3), p(1.52, .1), p(2.0, .7), p(2.26, 1.25)], .026, DARK, .16, 8); S.wire(ID, [p(.56, -1.08), p(1.16, -.93), p(1.4, -.32), p(1.6, .1), p(2.07, .7)], .008, WIRE_LO, .16, 6); }
  // the drive
  S.ring(.3, .62, -1.08, -.98, DARK); S.ring(.36, .56, -1.16, -1.08, STEEL); S.ring(.02, .4, -1.72, -1.16, DARK); for (let i = 0; i < 9; i++) S.ring(.39, .47, -1.24 - i * .045, -1.222 - i * .045, i % 4 ? DARK : STEEL);
  S.ring(.36, .415, -1.8, -1.64, STEEL); S.drumDigits(.417, -1.72, .07, R, INK, (i) => i % 7 === 3); S.ring(.05, .3, -1.9, -1.8, DARK); S.dashes(.34, .05, .03, -1.83, -1.8, 24, HOT); S.dashes(.6, .03, .07, -1.05, -1.01, 40, WARM, (i) => i % 5);
  S.ring(.0801, .16, -2.05, -1.9, STEEL); S.ring(.1, .2, -.98, -.74, STEEL); S.drumDigits(1.32 , -.302, .03, R, INK_LO, (i) => i % 6 === 1);
  for (let i = 0; i < 9; i++) { const t = i / 9 * TAU + .2, p = (r, z, d = 0) => [r * Math.cos(t + d), r * Math.sin(t + d), z]; S.wire(ID, [p(.26, -1.9), p(.3, -2.06), p(.56, -2.0, .2), p(.6, -1.5, .3), p(.58, -1.1, .32)], .012, i % 3 ? BLACK : dim(WIRE, .6), .12, 7); }
  return S.geometry();
}
