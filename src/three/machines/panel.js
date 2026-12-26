// Hard-surface panelling. A drawn outline is a region; seams are cut through it with real polygon booleans, and every piece that
// falls out becomes its own bevelled solid laid on a curved surface. Four designs treat the same regions differently.
import * as THREE from '../../vendor/three.module.min.js';
import { inside, edgeDist } from './solid.js';
import '../../vendor/clipper.js';
const K = globalThis.ClipperLib,
  S = 1e5;
let FINE = 1; // how much of a curve's points survive a cut
// palette slots, shared with look.js
export const PAL = {
  main: 0,
  second: 1,
  accent: 2,
  under: 3,
  frame: 4,
  brass: 5,
  rubber: 6,
  glow: 7,
  pale: 8,
  tooth: 9,
  cast: 10,
};

// ---- region algebra (a region is a list of loops; holes run the other way) ----
const toC = (R) => R.map((l) => l.map((p) => ({ X: Math.round(p[0] * S), Y: Math.round(p[1] * S) }))),
  toR = (C) => C.map((l) => l.map((p) => [p.X / S, p.Y / S]));
const run = (A, B, op) => {
  const c = new K.Clipper(),
    out = new K.Paths();
  c.AddPaths(toC(A), 0, true);
  if (B && B.length) c.AddPaths(toC(B), 1, true);
  c.Execute(op, out, 1, 1);
  return toR(K.Clipper.CleanPolygons(out, 0.0015 * S * FINE)).filter((l) => l.length > 2);
};
export const cut = (A, B) => run(A, B, 2),
  both = (A, B) => run(A, B, 0),
  join = (A, B) => run(A, B, 1);
export const region = (loops) => {
  const c = new K.Clipper(),
    out = new K.Paths();
  c.AddPaths(toC(loops), 0, true);
  c.Execute(1, out, 0, 0);
  return toR(out);
};
export const off = (R, d, round) => {
  const o = new K.ClipperOffset(2.5, 0.002 * S * Math.sqrt(FINE)),
    out = new K.Paths();
  o.AddPaths(toC(R), round ? 1 : 2, 4);
  o.Execute(out, d * S);
  return toR(K.Clipper.CleanPolygons(out, 0.0012 * S * FINE)).filter((l) => l.length > 2);
};
export const stroke = (lines, w, round) => {
  const o = new K.ClipperOffset(2.5, 0.002 * S * Math.sqrt(FINE)),
    out = new K.Paths();
  o.AddPaths(toC(lines), 2, round ? 1 : 2);
  o.Execute(out, (w / 2) * S);
  return toR(out);
};
export const pieces = (R) => {
  const c = new K.Clipper(),
    t = new K.PolyTree(),
    out = [];
  c.AddPaths(toC(R), 0, true);
  c.Execute(1, t, 1, 1);
  const go = (n) => {
    for (const k of n.Childs()) {
      if (!k.IsHole()) out.push([toR([k.Contour()])[0], ...k.Childs().map((h) => toR([h.Contour()])[0])]);
      go(k);
    }
  };
  go(t);
  return out;
};
export const areaOf = (R) =>
  Math.abs(
    R.reduce((s, l) => {
      let a = 0;
      for (let i = 0, j = l.length - 1; i < l.length; j = i++) a += l[j][0] * l[i][1] - l[i][0] * l[j][1];
      return s + a / 2;
    }, 0),
  );
export const circle = (x, y, r, n = 24) =>
  Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.28318) * r, y + Math.sin((i / n) * 6.28318) * r]);
// drop the tracing's jitter and leave straight runs with hard corners
const dp = (P, tol) => {
  if (P.length < 3) return P;
  const a = P[0],
    b = P[P.length - 1],
    L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9;
  let m = 0,
    k = 0;
  for (let i = 1; i < P.length - 1; i++) {
    const d = Math.abs((b[0] - a[0]) * (P[i][1] - a[1]) - (b[1] - a[1]) * (P[i][0] - a[0])) / L;
    if (d > m) {
      m = d;
      k = i;
    }
  }
  return m <= tol ? [a, b] : [...dp(P.slice(0, k + 1), tol).slice(0, -1), ...dp(P.slice(k), tol)];
};
export const crisp = (l, tol = 0.012) => {
  if (l.length < 9) return l;
  let far = 0,
    m = 0;
  l.forEach((p, i) => {
    const d = Math.hypot(p[0] - l[0][0], p[1] - l[0][1]);
    if (d > m) {
      m = d;
      far = i;
    }
  });
  const r = [...dp(l.slice(0, far + 1), tol).slice(0, -1), ...dp([...l.slice(far), l[0]], tol).slice(0, -1)];
  return r.length > 2 ? r : l;
};
export const rng = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// ---- a bag of triangles: position, normal, [slot, shade, edge], [bone, bone, share] ----
export class Bag {
  constructor() {
    this.p = [];
    this.n = [];
    this.t = [];
    this.b = [];
  }
  get tris() {
    return this.p.length / 9;
  }
  tri(a, b, c, na, nb, nc, t, bind) {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2],
      vx = c[0] - a[0],
      vy = c[1] - a[1],
      vz = c[2] - a[2],
      x = uy * vz - uz * vy,
      y = uz * vx - ux * vz,
      z = ux * vy - uy * vx;
    if (x * x + y * y + z * z < 1e-18) return;
    if (x * (na[0] + nb[0] + nc[0]) + y * (na[1] + nb[1] + nc[1]) + z * (na[2] + nb[2] + nc[2]) < 0) {
      [b, c] = [c, b];
      [nb, nc] = [nc, nb];
    }
    for (const [p, n] of [
      [a, na],
      [b, nb],
      [c, nc],
    ]) {
      this.p.push(p[0], p[1], p[2]);
      this.n.push(n[0], n[1], n[2]);
      this.t.push(t[0], t[1], t[2]);
      const w = bind(p[0], p[1], p[2]);
      this.b.push(w[0], w[1], w[2]);
    }
  }
  add(g, slot, bind, shade = 0.5) {
    const p = g.attributes.position,
      n = g.attributes.normal,
      e = g.attributes.aE,
      ix = g.index;
    for (let q = 0, N = ix ? ix.count : p.count; q < N; q++) {
      const i = ix ? ix.getX(q) : q,
        x = p.getX(i),
        y = p.getY(i),
        z = p.getZ(i);
      this.p.push(x, y, z);
      this.n.push(n.getX(i), n.getY(i), n.getZ(i));
      this.t.push(slot, shade, e ? Math.max(0, e.getX(i)) : 0);
      const w = bind(x, y, z);
      this.b.push(w[0], w[1], w[2]);
    }
    return this;
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('aT', new THREE.Float32BufferAttribute(this.t, 3));
    g.setAttribute('aB', new THREE.Float32BufferAttribute(this.b, 3));
    return g;
  }
}
const nrm = (v) => {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  },
  mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export function frameAt(P, u, v, h) {
  const e = 0.004,
    p = P(u, v, h),
    a = nrm(sub(P(u + e, v, h), P(u - e, v, h))),
    b = nrm(sub(P(u, v + e, h), P(u, v - e, h)));
  let n = nrm(cross(a, b));
  const up = sub(P(u, v, h + 0.01), p);
  if (n[0] * up[0] + n[1] * up[1] + n[2] * up[2] < 0) n = n.map((q) => -q);
  return { p, a, b, n };
}
const resamp = (l, st) => {
  const o = [];
  l.forEach((a, i) => {
    const b = l[(i + 1) % l.length],
      n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / st));
    for (let k = 0; k < n; k++) o.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  });
  return o;
};

// one bevelled solid: wall, chamfer, top (and an underside where it can be seen)
export function solid(
  bag,
  piece,
  { P, h0 = 0, T = 0.03, c = 0.006, slot = 0, shade = 0.5, bind, floor = false, L = 0.075, ch = c },
) {
  const loops = piece.map((l) => resamp(l, L)).filter((l) => l.length > 2);
  if (!loops.length) return;
  let ar = 0;
  {
    const l = loops[0];
    for (let i = 0, j = l.length - 1; i < l.length; j = i++) ar += l[j][0] * l[i][1] - l[i][0] * l[j][1];
  }
  const sg = ar > 0 ? 1 : -1;
  const inner = [],
    tt = [slot, shade, 0],
    te = [slot, shade, 1],
    tw = [slot, shade, 0.4];
  const c0 = c;
  for (const l of loops) {
    const c = l === loops[0] ? c0 : ch,
      n = l.length,
      N = l.map((a, i) => {
        const b = l[(i + 1) % n],
          d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [((b[1] - a[1]) / d) * sg, (-(b[0] - a[0]) / d) * sg];
      });
    const I = l.map((p, i) => {
      const a = N[(i + n - 1) % n],
        b = N[i],
        x = a[0] + b[0],
        y = a[1] + b[1],
        q = x * x + y * y,
        k = q > 0.25 ? 2 / q : 1;
      return [p[0] - x * k * c, p[1] - y * k * c];
    });
    inner.push(I);
    const F = l.map((p) => frameAt(P, p[0], p[1], h0)),
      dir = (f, m) =>
        nrm([f.a[0] * m[0] + f.b[0] * m[1], f.a[1] * m[0] + f.b[1] * m[1], f.a[2] * m[0] + f.b[2] * m[1]]);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        m = N[i],
        soft = (k, o) => (m[0] * o[0] + m[1] * o[1] > 0.86 ? [(m[0] + o[0]) / 2, (m[1] + o[1]) / 2] : m),
        da = dir(F[i], soft(i, N[(i + n - 1) % n])),
        db = dir(F[j], soft(j, N[j])),
        a0 = F[i].p,
        b0 = F[j].p,
        a1 = P(l[i][0], l[i][1], h0 + T - c),
        b1 = P(l[j][0], l[j][1], h0 + T - c),
        a2 = P(I[i][0], I[i][1], h0 + T),
        b2 = P(I[j][0], I[j][1], h0 + T),
        ca = nrm([da[0] + F[i].n[0], da[1] + F[i].n[1], da[2] + F[i].n[2]]),
        cb = nrm([db[0] + F[j].n[0], db[1] + F[j].n[1], db[2] + F[j].n[2]]);
      bag.tri(a0, b0, b1, da, db, db, tw, bind);
      bag.tri(a0, b1, a1, da, db, da, tw, bind);
      bag.tri(a1, b1, b2, ca, cb, cb, te, bind);
      bag.tri(a1, b2, a2, ca, cb, ca, te, bind);
    }
  }
  // the top: triangulate, then split long edges until it can follow the surface
  const V = inner.flat(),
    v2 = (l) => l.map((p) => new THREE.Vector2(p[0], p[1]));
  let tri = THREE.ShapeUtils.triangulateShape(v2(inner[0]), inner.slice(1).map(v2));
  const flat = tri;
  for (let pass = 0; pass < 6; pass++) {
    const mid = new Map(),
      next = [],
      half = (a, b) => {
        if (Math.hypot(V[a][0] - V[b][0], V[a][1] - V[b][1]) <= L * 1.35) return -1;
        const k = a < b ? a * 1e5 + b : b * 1e5 + a;
        if (!mid.has(k)) {
          V.push([(V[a][0] + V[b][0]) / 2, (V[a][1] + V[b][1]) / 2]);
          mid.set(k, V.length - 1);
        }
        return mid.get(k);
      };
    for (const [a, b, q] of tri) {
      const x = half(a, b),
        y = half(b, q),
        z = half(q, a),
        n = (x >= 0) + (y >= 0) + (z >= 0);
      if (!n) next.push([a, b, q]);
      else if (n === 3) next.push([a, x, z], [x, b, y], [z, y, q], [x, y, z]);
      else if (n === 1)
        x >= 0
          ? next.push([a, x, q], [x, b, q])
          : y >= 0
            ? next.push([a, b, y], [a, y, q])
            : next.push([a, b, z], [z, b, q]);
      else
        x < 0
          ? next.push([a, b, y], [a, y, z], [z, y, q])
          : y < 0
            ? next.push([b, q, z], [b, z, x], [x, z, a])
            : next.push([q, a, x], [q, x, y], [y, x, b]);
    }
    if (next.length === tri.length) break;
    tri = next;
  }
  const F = V.map((p) => frameAt(P, p[0], p[1], h0 + T));
  for (const [a, b, q] of tri) bag.tri(F[a].p, F[b].p, F[q].p, F[a].n, F[b].n, F[q].n, tt, bind);
  if (floor) {
    const G = V.map((p) => {
      const f = frameAt(P, p[0], p[1], h0);
      return [f.p, f.n.map((x) => -x)];
    });
    for (const [a, b, q] of tri) bag.tri(G[a][0], G[b][0], G[q][0], G[a][1], G[b][1], G[q][1], tw, bind);
  }
}
// a small turned fitting standing on the surface: profile [[radius, height], ...]
export function stud(bag, P, u, v, h, prof, seg, slot, bind, shade = 0.5, turn = 0) {
  const f = frameAt(P, u, v, h),
    pt = (r, y, a) => [0, 1, 2].map((k) => f.p[k] + (f.a[k] * Math.cos(a) + f.b[k] * Math.sin(a)) * r + f.n[k] * y);
  for (let i = 0; i < prof.length - 1; i++) {
    const [r0, y0] = prof[i],
      [r1, y1] = prof[i + 1],
      l = Math.hypot(r1 - r0, y1 - y0) || 1,
      nr = (y0 - y1) / l,
      ny = (r1 - r0) / l,
      s = nr * r0 + ny * 0.001 + (r1 === r0 ? 0 : Math.sign(ny) * 1) >= 0 ? 1 : -1,
      nn = (a) => [0, 1, 2].map((k) => ((f.a[k] * Math.cos(a) + f.b[k] * Math.sin(a)) * nr + f.n[k] * ny) * s);
    for (let q = 0; q < seg; q++) {
      const a = turn + (q / seg) * 6.28318,
        b = turn + ((q + 1) / seg) * 6.28318,
        m = (a + b) / 2,
        na = seg < 9 ? nn(m) : nn(a),
        nb = seg < 9 ? nn(m) : nn(b);
      bag.tri(pt(r0, y0, a), pt(r0, y0, b), pt(r1, y1, b), na, nb, nb, [slot, shade, 0], bind);
      bag.tri(pt(r0, y0, a), pt(r1, y1, b), pt(r1, y1, a), na, nb, na, [slot, shade, 0], bind);
    }
  }
}
export const BOLT = (r) => [
  [r, 0],
  [r, r * 0.5],
  [r * 0.72, r * 0.8],
  [r * 0.5, r * 0.8],
  [r * 0.4, r * 0.45],
  [0.0001, r * 0.45],
];

// a plate's own swell: distance to its rim, rounded over and smoothed, so all its panels follow one crowned form
export function swell(loops, wide, high, fine = 0.028) {
  let x0 = 1e9,
    x1 = -1e9,
    y0 = 1e9,
    y1 = -1e9;
  for (const p of loops[0]) {
    x0 = Math.min(x0, p[0]);
    x1 = Math.max(x1, p[0]);
    y0 = Math.min(y0, p[1]);
    y1 = Math.max(y1, p[1]);
  }
  const st = Math.max(fine, Math.max(x1 - x0, y1 - y0) / 90);
  x0 -= 2 * st;
  y0 -= 2 * st;
  const nx = Math.ceil((x1 - x0) / st) + 3,
    ny = Math.ceil((y1 - y0) / st) + 3;
  let A = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const p = [x0 + i * st, y0 + j * st];
      if (inside(p, loops)) {
        const d = Math.min(1, edgeDist(p, loops) / wide);
        A[j * nx + i] = Math.sqrt(1 - (1 - d) * (1 - d)) * high;
      }
    }
  for (let r = 0; r < 4; r++) {
    const B = A.slice();
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const k = j * nx + i;
        B[k] = (A[k] * 2 + A[k - 1] + A[k + 1] + A[k - nx] + A[k + nx]) / 6;
      }
    A = B;
  }
  return (x, y) => {
    let u = (x - x0) / st,
      v = (y - y0) / st;
    u = Math.max(0, Math.min(nx - 1.001, u));
    v = Math.max(0, Math.min(ny - 1.001, v));
    const i = u | 0,
      j = v | 0,
      f = u - i,
      g = v - j,
      k = j * nx + i;
    return (A[k] * (1 - f) + A[k + 1] * f) * (1 - g) + (A[k + nx] * (1 - f) + A[k + nx + 1] * f) * g;
  };
}

const axis = (l) => {
  let x = 0,
    y = 0,
    X = 0,
    Y = 0,
    Z = 0;
  const q = resamp(l, 0.03);
  for (const p of q) {
    x += p[0];
    y += p[1];
  }
  x /= q.length;
  y /= q.length;
  for (const p of q) {
    X += (p[0] - x) ** 2;
    Y += (p[1] - y) ** 2;
    Z += (p[0] - x) * (p[1] - y);
  }
  const a = 0.5 * Math.atan2(2 * Z, X - Y),
    d = [Math.cos(a), Math.sin(a)],
    n = [-d[1], d[0]];
  let lo = 1e9,
    hi = -1e9,
    wl = 1e9,
    wh = -1e9;
  for (const p of q) {
    const s = (p[0] - x) * d[0] + (p[1] - y) * d[1],
      t = (p[0] - x) * n[0] + (p[1] - y) * n[1];
    lo = Math.min(lo, s);
    hi = Math.max(hi, s);
    wl = Math.min(wl, t);
    wh = Math.max(wh, t);
  }
  return {
    x,
    y,
    d,
    n,
    lo,
    hi,
    wl,
    wh,
    len: hi - lo,
    wid: wh - wl,
    at: (s, t) => [x + d[0] * s + n[0] * t, y + d[1] * s + n[1] * t],
  };
};
// keep halving a piece across its length until it is small enough; the seam jogs sideways, as a milled panel line does
function divide(pc, max, gap, rnd, depth = 0) {
  if (areaOf(pc) < max || depth > 6) return [pc];
  const A = axis(pc[0]);
  if (A.len < 0.15) return [pc];
  const s = A.lo + A.len * (0.36 + 0.28 * rnd()),
    j = (rnd() < 0.7 ? 1 : 0) * Math.min(0.07, A.len * 0.13) * (rnd() < 0.5 ? -1 : 1),
    k = A.wl + A.wid * (0.3 + 0.4 * rnd()),
    sl = Math.abs(j) * 0.7;
  const line = [A.at(s, A.wl - 0.1), A.at(s, k - sl), A.at(s + j, k + sl), A.at(s + j, A.wh + 0.1)],
    r = pieces(cut(pc, stroke([line], gap)));
  return r.length < 2 ? [pc] : r.flatMap((q) => divide(q, max, gap, rnd, depth + 1));
}
// bolts sit just inside a panel's real corners, never crowded
function corners(pc, m, min) {
  const r = off(pc, -m);
  if (!r.length) return [];
  const o = [],
    l = r[0];
  for (let i = 0; i < l.length; i++) {
    const a = l[(i + l.length - 1) % l.length],
      b = l[i],
      c = l[(i + 1) % l.length];
    let w = Math.abs(Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]));
    if (w > Math.PI) w = 6.28318 - w;
    if (w > 0.75 && o.every((q) => Math.hypot(q[0] - b[0], q[1] - b[1]) > min)) o.push(b);
  }
  return o;
}

// ---- plated: a dark cast frame in the drawn outline, and a few thick crowned shells seated on it ----
const longest = (R) => R.reduce((a, b) => (areaOf([b]) > areaOf([a]) ? b : a)),
  smooth = (R, a, b) => off(off(off(off(R, b, 1), -b - a, 1), a * 2, 1), -a, 1); // fill notches narrower than 2b, drop spurs narrower than 2a
// a share of a loop, from one place round it to another
const walk = (l, a, b) => {
  const q = resamp(l, 0.012),
    n = q.length;
  return Array.from({ length: Math.max(2, Math.round((b - a) * n)) }, (_, i) => q[(Math.round(a * n) + i + n * 2) % n]);
};
const RING = (r, y, d) => [
    [r, -d],
    [r, y],
    [r * 0.9, y + r * 0.1],
    [r * 0.72, y + r * 0.1],
    [r * 0.62, y],
    [r * 0.62, y - d * 0.75],
  ],
  PIN = (r, y, d) => [
    [r * 0.62, y - d * 0.75],
    [r * 0.44, y - d * 0.75],
    [r * 0.4, y - d * 0.3],
    [r * 0.32, y - d * 0.22],
    [r * 0.16, y - d * 0.22],
    [r * 0.13, y - d * 0.6],
    [0.0001, y - d * 0.6],
  ];
function shells(bag, R, o) {
  const { P, bind, seams, detail, gapK, role, lift, k, slotOf, rnd } = o,
    FT = 0.024 * k,
    T = (role === 'trim' ? 0.024 : 0.034) * k,
    c = 0.012 * k,
    seat = 0.012 * k + lift,
    limb = role !== 'body',
    gap = 0.03 * k * gapK,
    holes = pieces(R).flatMap((q) => q.slice(1));
  let S0 = both(
    off(smooth(R, (limb ? 0.02 : 0.04) * k, (limb ? 0.05 : 0.11) * k), -0.012 * k, 1),
    off(R, (limb ? 0.012 : 0.045) * k, 1),
  );
  S0 = smooth(S0, 0.016 * k, 0.03 * k);
  if (holes.length)
    S0 = cut(
      S0,
      holes.flatMap((h) => off([h], 0.022 * k, 1)),
    );
  // the frame: the drawn outline, plus a lip wherever a shell reaches past it
  let F = join(R, off(S0, 0.016 * k));
  if (holes.length) F = cut(F, holes);
  for (const pc of pieces(off(off(F, -0.004 * k), 0.004 * k)))
    if (areaOf(pc) > 0.0012 * k * k)
      solid(bag, pc, { P, bind, h0: lift - 0.004 * k, T: FT, c: 0.007 * k, slot: PAL.cast, shade: 0.5, floor: true });
  // a seam is only cut where it leaves shells worth having
  const least = ((limb ? 0.016 : 0.05) * k * k) / (0.3 + detail),
    used = [];
  let list = pieces(S0);
  for (const sm of seams)
    list = list.flatMap((pc) => {
      const q = pieces(cut(pc, stroke([sm], gap)));
      if (q.length > 1 && q.every((t) => areaOf(t) > least)) {
        used.push(sm);
        return q;
      }
      return [pc];
    });
  list = list.flatMap((pc) => divide(pc, ((limb ? 0.2 : 0.42) * k * k) / (0.35 + 0.65 * detail), gap, rnd));
  const done = [];
  for (let pc of list) {
    const rr = Math.min(0.03 * k, Math.sqrt(areaOf(pc)) * 0.12),
      r = off(off(pc, -rr, 1), rr, 1);
    for (pc of pieces(r)) {
      const a = areaOf(pc);
      if (a < 0.0042 * k * k) continue;
      let deep = 0;
      const A = axis(pc[0]),
        room = (p) => (inside(p, pc) ? edgeDist(p, pc) : 0),
        best = (s0, s1) => {
          let b = null,
            d = 0;
          for (let i = 0; i <= 8; i++)
            for (let j = 1; j < 14; j++) {
              const p = A.at(A.lo + A.len * (s0 + ((s1 - s0) * i) / 8), A.wl + (A.wid * j) / 14),
                e = room(p);
              if (e > d) {
                d = e;
                b = p;
              }
            }
          return [b, d];
        };
      deep = best(0.05, 0.95)[1];
      const sw = swell(pc, Math.min(0.17 * k, deep * 1.05), Math.min(0.06 * k, deep * 0.42), 0.012 + 0.01 * k),
        Q = (u, v, h) => P(u, v, h + seat + sw(u, v)),
        slot = slotOf(pc),
        cuts = [],
        flip = rnd() < 0.5;
      // one round socket where the shell is widest near its end; two on a long shell
      let slots = null;
      const boss = [];
      for (const [s0, s1] of A.len > 0.62 * k
        ? [
            [0.1, 0.34],
            [0.66, 0.9],
          ]
        : [flip ? [0.12, 0.5] : [0.5, 0.88]]) {
        const [p, d] = best(s0, s1),
          r_ = Math.min(0.036 * k, d * 0.42);
        if (p && r_ > 0.0165 * k && a > 0.01 * k * k) {
          boss.push([p, r_]);
          cuts.push([circle(p[0], p[1], r_ * 1.06, 32)]);
        }
      }
      const clear = (p, m) => boss.every(([b, r_]) => Math.hypot(p[0] - b[0], p[1] - b[1]) > r_ * 1.1 + m);
      // slotted holes in a row, on some
      if (detail > 0.2 && a > 0.018 * k * k && rnd() < 0.42 && boss.length < 2) {
        const [p, d] = best(flip ? 0.62 : 0.14, flip ? 0.86 : 0.38);
        if (p && d > 0.034 * k) {
          const sl = [];
          for (let i = -1; i <= 1; i++) {
            const q = [p[0] + A.d[0] * i * 0.034 * k, p[1] + A.d[1] * i * 0.034 * k],
              w = Math.min(0.03 * k, d * 0.5),
              e = [q[0] + A.n[0] * w, q[1] + A.n[1] * w],
              f = [q[0] - A.n[0] * w, q[1] - A.n[1] * w];
            if (room(e) > 0.02 * k && room(f) > 0.02 * k && clear(q, w + 0.012 * k)) sl.push([e, f]);
          }
          if (sl.length > 1) {
            slots = stroke(sl, 0.015 * k, 1);
            cuts.push(slots);
          }
        }
      }
      // a single hairline that shadows the edge, then breaks inward
      if (deep > 0.055 * k && detail > 0.1) {
        const in_ = off([pc[0]], -Math.min(0.05 * k, deep * 0.55));
        if (in_.length) {
          const at = rnd(),
            w = walk(longest(in_), at, at + 0.26 + 0.12 * rnd()),
            e = w[w.length - 1],
            m = best(0.35, 0.65)[0],
            L = Math.hypot(m[0] - e[0], m[1] - e[1]) || 1,
            l = [
              ...crisp(w, 0.01 * k),
              [e[0] + ((m[0] - e[0]) / L) * 0.045 * k, e[1] + ((m[1] - e[1]) / L) * 0.045 * k],
            ];
          const ln = both(stroke([l], 0.0056 * k), off(pc, -0.02 * k));
          const lim = boss.length
            ? cut(
                ln,
                boss.map(([b, r_]) => circle(b[0], b[1], r_ * 1.5)),
              )
            : ln;
          cuts.push(slots ? cut(lim, off(slots, 0.014 * k)) : lim);
        }
      }
      for (const q of pieces(cuts.reduce((q, c) => (c.length ? cut(q, c) : q), pc)))
        if (areaOf(q) > 0.0006 * k * k)
          solid(bag, q, {
            P: Q,
            bind,
            T,
            c: areaOf(q) < 0.004 * k * k ? c * 0.4 : c,
            slot,
            ch: 0.0028 * k,
            shade: 0.5 + (rnd() - 0.5) * 0.35,
            L: 0.028 + 0.03 * k,
          });
      for (const [b, r_] of boss) {
        stud(bag, Q, b[0], b[1], 0, RING(r_, T + 0.002 * k, T), 32, PAL.cast, bind, 0.5);
        stud(bag, Q, b[0], b[1], 0, PIN(r_, T + 0.002 * k, T), 28, PAL.frame, bind, 0.5);
      }
      done.push({ pc, sw, clear, room });
    }
  }
  // cast links with a ring at each end carry the load across a seam
  if (detail > 0.05)
    for (const sm of new Set(used)) {
      const q = resamp(sm, 0.02)
        .slice(0, -1)
        .filter((p) => inside(p, R));
      let n = 0,
        last = null;
      for (const i of [0.5, 0.3, 0.7, 0.4, 0.6, 0.2, 0.8]) {
        const j = Math.floor(q.length * i),
          p = q[j],
          z = q[Math.min(q.length - 1, j + 2)],
          y = q[Math.max(0, j - 2)];
        if (!p || n > (limb ? 0 : 1)) break;
        if (last && Math.hypot(p[0] - last[0], p[1] - last[1]) < 0.3 * k) continue;
        const l = Math.hypot(z[0] - y[0], z[1] - y[1]);
        if (l < 0.01 || l > 0.12) continue;
        const nn = [-(z[1] - y[1]) / l, (z[0] - y[0]) / l],
          w = (limb ? 0.052 : 0.072) * k,
          a = [p[0] + nn[0] * w, p[1] + nn[1] * w],
          b = [p[0] - nn[0] * w, p[1] - nn[1] * w],
          r = (limb ? 0.025 : 0.034) * k,
          on = (e) => done.find((d) => d.room(e) > 0.03 * k && d.clear(e, r * 1.15)),
          A = on(a),
          B = on(b);
        if (!A || !B || A === B) continue;
        const h = seat + T + Math.max(A.sw(...a), B.sw(...b)) * 0.92 - 0.003 * k,
          bone = cut(join(join([circle(a[0], a[1], r, 26)], [circle(b[0], b[1], r, 26)]), stroke([[a, b]], r * 1.05)), [
            circle(a[0], a[1], r * 0.55, 20),
            circle(b[0], b[1], r * 0.55, 20),
          ]);
        for (const pc of pieces(bone))
          solid(bag, pc, {
            P,
            bind,
            h0: h - 0.012 * k,
            T: 0.03 * k,
            c: 0.006 * k,
            slot: PAL.cast,
            shade: 0.7,
            floor: true,
          });
        for (const e of [a, b])
          stud(
            bag,
            P,
            e[0],
            e[1],
            h + 0.018 * k,
            [
              [r * 0.8, -0.004 * k],
              [r * 0.8, 0.005 * k],
              [r * 0.7, 0.008 * k],
              [r * 0.52, 0.008 * k],
              [r * 0.46, 0],
              [r * 0.46, -0.016 * k],
              [0.0001, -0.016 * k],
            ],
            24,
            PAL.frame,
            bind,
            0.6,
          );
        last = p;
        n++;
      }
    }
}

// ---- the four designs ----
export const DESIGNS = ['plated', 'lamellar', 'skeleton', 'siege'];
// o: P (u, v, h) -> xyz; bind; seams: hand-drawn cuts; flow: direction the lames run; paint(x, y, rnd) -> slot or undefined; role: 'body' | 'limb' | 'trim'
export function armour(bag, loops, o) {
  const {
      P,
      bind,
      style,
      seams = [],
      detail = 1,
      gapK = 1,
      seed = 1,
      role = 'body',
      flow = [0, 1],
      lift = 0,
      k = 1,
      scallop = 0,
      pitch = 0.17,
      base = PAL.main,
    } = o,
    rnd = rng(seed * 7919 + 13),
    paint = o.paint || (() => undefined),
    tiny = 0.0009;
  const tol = style === 'siege' ? 0.03 * k : 0.01 * k,
    R = region(loops.map((l) => crisp(l, tol))),
    gap = 0.013 * gapK * k,
    S_ = (pc, q) => solid(bag, pc, { P, bind, ...q, h0: (q.h0 || 0) + lift }),
    tidy = (R_, c) => off(off(R_, -c * 1.15), c * 1.15),
    each = (R_, f) =>
      pieces(R_).forEach((pc) => {
        if (areaOf(pc) > tiny * k * k) f(pc);
      }),
    tone = () => 0.5 + (rnd() - 0.5) * 0.9,
    slotOf = (pc) => {
      const a = axis(pc[0]);
      return paint(a.x, a.y, rnd) ?? base;
    };
  if (style === 'plated') {
    FINE = 0.12;
    try {
      shells(bag, R, {
        P,
        bind,
        seams,
        detail,
        gapK,
        role,
        lift,
        k,
        rnd,
        slotOf: (pc) => {
          const q = slotOf(pc);
          return q === PAL.second && role === 'body' ? PAL.main : q;
        },
      });
    } finally {
      FINE = 1;
    }
    return;
  }
  if (role === 'trim' && style !== 'lamellar') {
    const T = (style === 'siege' ? 0.045 : 0.026) * k,
      c = (style === 'siege' ? 0.013 : 0.006) * k;
    if (style !== 'skeleton')
      each(tidy(R, c), (pc) => {
        const s = slotOf(pc);
        S_(pc, { T, c, slot: s, shade: tone(), floor: true });
        each(tidy(off(pc, -0.022 * k), c * 0.7), (q) =>
          S_(q, { h0: T, T: 0.009 * k, c: 0.004 * k, slot: s, shade: tone() }),
        );
      });
    else
      each(tidy(R, c), (pc) => {
        const w = off(pc, -0.016 * k),
          r = areaOf(w) > 0.0025 * k * k ? cut(pc, w) : pc;
        each(r, (q) => S_(q, { T, c: 0.004 * k, slot: slotOf(pc), shade: tone(), floor: true }));
      });
    return;
  }

  if (style === 'lamellar') {
    // overlapping lames across the flow: each is lifted at its trailing edge and tucks over the one behind
    const n = [-flow[1], flow[0]];
    let lo = 1e9,
      hi = -1e9;
    for (const p of R.flat()) {
      const s = p[0] * flow[0] + p[1] * flow[1];
      lo = Math.min(lo, s);
      hi = Math.max(hi, s);
    }
    const st = (pitch * k) / (0.45 + 0.55 * detail),
      N = Math.max(1, Math.round((hi - lo) / st)),
      d = (hi - lo) / N,
      bow = o.bow ?? 0.22,
      wave = (t) =>
        bow * Math.abs(t) * -1 + (scallop ? scallop * Math.abs(Math.sin((t / (pitch * 1.05 * k)) * Math.PI)) : 0);
    each(tidy(off(R, -0.012 * k), 0.004 * k), (pc) =>
      S_(pc, { T: 0.01 * k, c: 0.003, slot: PAL.under, shade: 0.4, floor: true }),
    );
    for (let i = -4; i <= N + 4; i++) {
      const a = lo + i * d,
        b = a + d * 1.22,
        side = (s, sh) => {
          const r = [];
          for (let t = -2.7; t <= 2.7001; t += 0.03) {
            const w = s + wave(t) - (sh ? 0 : 0);
            r.push([flow[0] * w + n[0] * t, flow[1] * w + n[1] * t]);
          }
          return r;
        };
      const flat = side(a).map((p) => p),
        band = [...flat, ...side(b).reverse()],
        ink = (p, q) => {
          const t = p * n[0] + q * n[1],
            s = p * flow[0] + q * flow[1];
          return Math.max(0, Math.min(1, (s - wave(t) - a) / (b - a)));
        },
        Q = (u, v, h) => P(u, v, h + lift + (0.01 + 0.034 * ink(u, v)) * k),
        pcs = both(R, [band]);
      each(tidy(pcs, 0.005 * k), (pc) => {
        const s = slotOf(pc),
          sh = tone();
        solid(bag, pc, { P: Q, bind, T: 0.02 * k, c: 0.0055 * k, slot: s, shade: sh, floor: false });
        const A = areaOf(pc);
        if (A < 0.004 * k * k) return;
        const near = (x, w) => {
          const l0 = side(b - x),
            l1 = side(b - x - w);
          return [...l0, ...l1.reverse()];
        };
        each(tidy(both(off(pc, -0.012 * k), [near(0.02 * k, 0.01 * k)]), 0.002 * k), (r) =>
          solid(bag, r, { P: Q, bind, h0: 0.018 * k, T: 0.007 * k, c: 0.0025 * k, slot: PAL.brass, shade: 0.5 }),
        );
        const ax = axis(pc[0]),
          m = Math.max(1, Math.floor(ax.len / (0.13 * k)));
        if (detail > 0.3)
          for (let q = 0; q < m; q++) {
            const p = ax.at(ax.lo + (ax.len * (q + 0.5)) / m, 0),
              t = p[0] * n[0] + p[1] * n[1],
              z = b - 0.062 * k + wave(t),
              c = [flow[0] * z + n[0] * t, flow[1] * z + n[1] * t];
            if (inside(c, pc) && edgeDist(c, pc) > 0.014 * k)
              stud(
                bag,
                Q,
                c[0],
                c[1],
                0.019 * k,
                [
                  [0.0085 * k, 0],
                  [0.007 * k, 0.005 * k],
                  [0.0001, 0.007 * k],
                ],
                10,
                PAL.frame,
                bind,
              );
          }
      });
    }
  } else if (style === 'skeleton') {
    // only the load paths are left: a rim, a zigzag web, nodes where they meet; the machine shows through
    let list = pieces(tidy(seams.length ? cut(R, stroke(seams, gap * 1.8)) : R, 0.006 * k));
    list = list.flatMap((pc) =>
      divide(pc, ((role === 'limb' ? 0.13 : 0.2) * k * k) / (0.4 + 0.6 * detail), gap * 1.8, rnd),
    );
    for (const pc of list) {
      if (areaOf(pc) < tiny * k * k) continue;
      const s = slotOf(pc),
        w = 0.026 * k,
        hole = off(pc, -w),
        T = 0.034 * k,
        sh = tone();
      if (areaOf(hole) < 0.004 * k * k) {
        S_(pc, { T, c: 0.006 * k, slot: s, shade: sh, floor: true });
        continue;
      }
      const A = axis(pc[0]),
        m = Math.max(2, Math.round(A.len / (0.15 * k))),
        zig = [],
        nodes = [];
      for (let i = 0; i <= m; i++) {
        const p = A.at(A.lo + (A.len * i) / m, (i % 2 ? A.wl : A.wh) * 1.02);
        zig.push(p);
      }
      const web = both(off(hole, 0.004 * k), stroke([zig], 0.016 * k)),
        R2 = join(cut(pc, hole), web);
      each(tidy(R2, 0.004 * k), (q) => S_(q, { T, c: 0.0055 * k, slot: s, shade: sh, floor: true }));
      if (rnd() < 0.3 + 0.25 * detail) {
        const cell = pieces(tidy(cut(off(hole, -0.007 * k), stroke([zig], 0.03 * k)), 0.004 * k)).sort(
          (a, b) => areaOf(b) - areaOf(a),
        );
        cell.slice(0, 1 + ((rnd() * 2) | 0)).forEach((q) => {
          if (areaOf(q) > 0.002 * k * k)
            S_(q, {
              h0: 0.006 * k,
              T: 0.016 * k,
              c: 0.004 * k,
              slot: rnd() < 0.35 ? PAL.accent : PAL.second,
              shade: tone(),
              floor: true,
            });
        });
      }
      if (detail > 0.15)
        for (const b of corners(pc, 0.013 * k, 0.12 * k).slice(0, 8))
          stud(bag, P, b[0], b[1], lift + T - 0.001, BOLT(0.0085 * k), 6, PAL.brass, bind, 0.6);
    }
  } else {
    // siege: few, thick, deeply bevelled slabs stacked in tiers
    each(tidy(off(R, -0.018 * k), 0.006 * k), (pc) =>
      S_(pc, { T: 0.018 * k, c: 0.004, slot: PAL.under, shade: 0.4, floor: true }),
    );
    let list = pieces(tidy(seams.length ? cut(R, stroke(seams, gap * 2)) : R, 0.014 * k));
    list = list.flatMap((pc) =>
      divide(pc, ((role === 'limb' ? 0.13 : 0.22) * k * k) / (0.4 + 0.6 * detail), gap * 2, rnd),
    );
    for (const pc of list) {
      if (areaOf(pc) < tiny * 2 * k * k) continue;
      const s = slotOf(pc),
        T = 0.056 * k,
        c = 0.016 * k,
        sh = tone();
      S_(pc, { T, c, slot: s, shade: sh });
      const up = tidy(off(pc, -0.04 * k), 0.012 * k);
      let h = T;
      each(up, (q) => {
        const A = axis(q[0]),
          sl = both(
            stroke([[A.at(A.lo + A.len * 0.28, 0), A.at(A.hi - A.len * 0.28, 0)]], 0.016 * k),
            off(q, -0.024 * k),
          ),
          slit = areaOf(q) > 0.012 * k * k && rnd() < 0.55;
        each(slit ? cut(q, sl) : q, (r) => S_(r, { h0: h, T: 0.026 * k, c: 0.012 * k, slot: s, shade: tone() }));
        const t3 = tidy(off(q, -0.05 * k), 0.01 * k);
        if (!slit && areaOf(t3) > 0.004 * k * k)
          each(t3, (r) =>
            S_(r, {
              h0: h + 0.026 * k,
              T: 0.014 * k,
              c: 0.008 * k,
              slot: rnd() < 0.4 ? PAL.accent : PAL.second,
              shade: tone(),
            }),
          );
      });
      if (detail > 0.15)
        for (const b of corners(pc, 0.027 * k, 0.17 * k).slice(0, 6))
          stud(bag, P, b[0], b[1], lift + T - 0.002, BOLT(0.0125 * k), 6, PAL.frame, bind, 0.6);
    }
  }
}
