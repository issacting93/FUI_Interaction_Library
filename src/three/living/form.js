/* Turns the flat drawing into an armour plan. Works on (X, y): X = distance from the mirror line in px, y = down the sheet in px.
   1 unit in the scene is 100 px. The drawing decides every outline; the depth, the plate seams and the anatomy are invented here. */
import * as THREE from '../../vendor/three.module.min.js';
import { SHEET } from '../drawing.js';
const { min, max, abs, sqrt, cos, sin, atan2, PI, hypot, ceil } = Math;
export const cl = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x),
  mix = (a, b, t) => a + (b - a) * t,
  ss = (a, b, x) => {
    x = cl((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  };
export const MID = 900,
  wx = (X) => X / 100,
  wy = (y) => (MID - y) / 100;
const keyed = (K) => (x) => {
  if (x <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (x <= K[i][0]) return mix(K[i - 1][1], K[i][1], ss(K[i - 1][0], K[i][0], x));
  return K[K.length - 1][1];
};
export const rnd = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const keel = keyed([
  [255, -0.75],
  [450, 0.3],
  [600, 0.42],
  [860, 0],
  [1150, -0.42],
  [1400, -0.35],
  [1600, 0.35],
  [1797, 1.25],
]);
const swell = keyed([
  [440, 0],
  [580, 0.55],
  [720, 0.78],
  [880, 1.12],
  [1040, 0.95],
  [1200, 0.66],
  [1390, 0.26],
  [1480, 0.22],
  [1620, 0.46],
  [1770, 0.06],
]);
export const girth = keyed([
  [440, 1.0],
  [580, 1.15],
  [720, 1.45],
  [880, 1.85],
  [1040, 1.75],
  [1200, 1.05],
  [1390, 0.5],
  [1480, 0.4],
  [1620, 0.8],
  [1770, 0.3],
]);
/* Each limb leaves at its own angle (0 = up, 180 = down) and sweeps forward (+) or back (-). */
const sweep = keyed([
  [0, -2.4],
  [30, -2.4],
  [42, 1.7],
  [66, 1.9],
  [80, -1.7],
  [96, -1.7],
  [116, 2.1],
  [138, 2.1],
  [150, -3.4],
  [172, -3.4],
]);
export const bulge = (X, y) => {
  const u = cl(X / 100 / girth(y));
  const f = [1, 0.93, 0.62, 0],
    k = u * 3,
    i = min(2, k | 0);
  return swell(y) * mix(f[i], f[i + 1], k - i);
}; // faceted, like folded sheet
export const plane = (X, y) => {
  const s = max(0, X / 100 - 1.05) / 3.6,
    a = (atan2(X, 850 - y) * 180) / PI;
  return keel(y) * (1 - 0.55 * ss(0.6, 2.6, X / 100)) + sweep(a) * s ** 1.55;
};
export const spineZ = (y) => plane(0, y) - mix(1.0, 0.3, cl((y - 1080) / 330)) * cl((y - 430) / 190, 0.35, 1);
/** How far the armour stands off the middle of a limb: a folded box with two bends, not a round. */
export const dome = (d, M) => {
  const u = cl(d / M);
  return 0.0088 * M * (u < 0.34 ? u * 2.1 : u < 0.74 ? 0.714 + (u - 0.34) * 0.6 : 0.954 + (u - 0.74) * 0.12);
};

/** Cuts the outline into plates. Seams are straight, with stepped tabs that lock neighbours together; each plate runs on under the one nearer the body. */
export function cut(F, joints = []) {
  const { w, h, dc, Mc } = F,
    rand = rnd(5),
    S = [],
    ridge = [];
  for (let y = 2; y < h - 2; y++)
    for (let x = 2; x < w; x++) {
      const i = y * w + x,
        v = dc[i];
      if (v < 2.5) continue;
      const gx = x === w - 1 ? 0 : (dc[i + 1] - dc[i - 1]) / 2,
        gy = (dc[i + w] - dc[i - w]) / 2;
      if (hypot(gx, gy) < 0.8) ridge.push([SHEET.axis - x, y, v, rand()]);
    }
  ridge.sort((a, b) => b[2] + b[3] * 14 - a[2] - a[3] * 14);
  const chest = (X, y) => X < 175 && y > 735 && y < 1065;
  for (const [X0, y, v] of ridge) {
    const m = Mc[y * w + cl(Math.round(SHEET.axis - X0), 0, w - 1)],
      r = chest(X0, y) ? 50 : y > 1470 ? 34 : max(27, 1.12 * m + 10);
    let X = X0;
    if (X < r * 0.55) {
      if (chest(X, y)) {
        if (X < 14) continue;
      } else X = 0;
    }
    if (S.some((s) => hypot(s.X - X, s.y - y) < ((0.92 * (r + s.r)) / 2) * (X === 0 && s.X === 0 ? 1.1 : 1))) continue;
    S.push({ X, y, r, M: m, k: hypot(X * 1.15, y - 880), id: rand(), chest: chest(X, y) ? 1 : 0 });
  }
  // keep every scrap of the drawing: loose islands without a seed get one
  for (const [X, y, v] of ridge)
    if (v > 2.5 && !S.some((s) => hypot(s.X - X, s.y - y) < s.r * 1.5 + 14))
      S.push({ X, y, r: 26, M: v, k: hypot(X * 1.15, y - 880), id: rand(), chest: 0 });
  for (const s of S) {
    const l = hypot(s.X * 1.15, s.y - 880) || 1;
    s.out = s.X === 0 ? [0, s.y < 880 ? 1 : -1] : [(s.X * 1.15) / l, (880 - s.y) / l];
    s.box = s.r * 1.75 + s.M;
    s.vent = !s.chest && s.X > 20 && s.M > 17 && s.id > 0.52;
    s.cap = s.M > 13 && s.id < 0.5;
    s.near = [];
    for (const q of S)
      if (q !== s) {
        const D = hypot(q.X - s.X, q.y - s.y);
        if (D < s.box * 2.2)
          s.near.push({
            D,
            nx: (q.X - s.X) / D,
            ny: (q.y - s.y) / D,
            mx: (q.X + s.X) / 2,
            my: (q.y + s.y) / 2,
            off: q.k < s.k - 6 ? (s.chest && q.chest ? 5 : 11) : -1.4,
          });
      }
  }
  /** Distance to the edge of plate s: inside is positive. */
  const field = (s) => (X, y) => {
    let d = min(F.D(SHEET.axis - X, y), SHEET.axis - X, y);
    if (d < -4) return d;
    for (const n of s.near) {
      const t = (X - n.mx) * -n.ny + (y - n.my) * n.nx,
        e = (n.mx - X) * n.nx + (n.my - y) * n.ny + n.off + (n.D > 34 ? 3.2 * cl(5 * sin(t * 0.13), -1, 1) : 0);
      if (e < d) d = e;
    }
    if (s.vent) {
      const a = (X - s.X) * s.out[0] - (y - s.y) * s.out[1],
        b = (X - s.X) * s.out[1] + (y - s.y) * s.out[0];
      for (const o of [-9, 0, 9]) d = min(d, hypot(max(abs(b + a * 0.35) - s.M * 0.3, 0), a - o + 2) - 1.9);
    }
    for (const [jx, jy, jr] of joints) d = min(d, hypot(X - jx, y - jy) - jr);
    if (s.X !== 0 && X < 40) d = min(d, X - 1.2);
    return d;
  };
  return { S, field };
}

/** Builds plates as closed solids. Every vertex carries its hinge, so the shader can move each plate alone. */
export function plates(F, C, g = 2.2) {
  const pos = [],
    uv = [],
    piv = [],
    ax = [],
    pl = [],
    ed = [],
    lo = [],
    idx = [],
    flat = [];
  let nPlates = 0;
  const one = (s, back, cap = 0) => {
    const f = C.field(s),
      shrink = cap ? 7.5 : back ? 2.5 : 0,
      over = cap ? 0.085 : 0,
      sg = back ? -1 : 1,
      X0 = s.X === 0 ? 0 : max(0, s.X - s.box),
      nx = ceil((s.X + s.box - X0) / g) + 2,
      y0 = s.y - s.box,
      ny = ceil((2 * s.box) / g) + 2,
      V = new Float32Array(nx * ny);
    let any = 0;
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const v = (V[j * nx + i] = f(X0 + i * g, y0 + j * g) - shrink);
        if (v > 0) any++;
      }
    if (any < (cap ? 60 : 4)) return;
    nPlates++;
    const P = [],
      N = new Map(),
      tri = [],
      at = (i, j) => V[j * nx + i];
    const node = (i, j) => {
      const k = j * nx + i;
      let v = N.get(k);
      if (v === undefined) {
        v = P.length;
        const d = V[k],
          X = X0 + i * g,
          y = y0 + j * g;
        if (d < 0.5 * g && i && j && i < nx - 1 && j < ny - 1) {
          const a = X === 0 ? 0 : (at(i + 1, j) - at(i - 1, j)) / 2 / g,
            b = (at(i, j + 1) - at(i, j - 1)) / 2 / g,
            l = max(0.5, a * a + b * b);
          P.push([X - (a / l) * d, y - (b / l) * d, 0]);
        } else P.push([X, y, d]);
        N.set(k, v);
      }
      return v;
    };
    const edge = (i, j, a, b) => {
      const p = j * nx + i,
        q = b * nx + a,
        k = p < q ? p * 1e6 + q : q * 1e6 + p;
      let v = N.get(-k);
      if (v === undefined) {
        const t = cl(V[p] / (V[p] - V[q]), 0.02, 0.98);
        v = P.length;
        P.push([X0 + mix(i, a, t) * g, y0 + mix(j, b, t) * g, 0]);
        N.set(-k, v);
      }
      return v;
    };
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const c = [
            [i, j],
            [i + 1, j],
            [i + 1, j + 1],
            [i, j + 1],
          ],
          q = c.map(([a, b]) => at(a, b) > 0),
          m = q[0] + q[1] + q[2] + q[3];
        if (!m) continue;
        if (m === 2 && q[0] === q[2]) {
          for (let k = 0; k < 4; k++)
            if (q[k]) tri.push(edge(...c[(k + 3) % 4], ...c[k]), node(...c[k]), edge(...c[k], ...c[(k + 1) % 4]));
          continue;
        }
        const y = [];
        for (let k = 0; k < 4; k++) {
          const a = c[k],
            b = c[(k + 1) % 4];
          if (q[k]) y.push(node(...a));
          if (q[k] !== q[(k + 1) % 4]) y.push(edge(...a, ...b));
        }
        for (let k = 1; k < y.length - 1; k++) tri.push(y[0], y[k], y[k + 1]);
      }
    const n = P.length,
      base = pos.length / 3,
      zTrue = (X, y) => {
        const x = SHEET.axis - X,
          d = max(F.D(x, y), 0),
          M = F.M(x, y);
        return plane(X, y) + (back ? 0.25 : 1) * bulge(X, y) + sg * dome(d, M) * (back ? 0.8 : 1);
      };
    // each plate is folded sheet: the flat faces that best follow the body there, with a crease either side of the middle
    const B = (X, y) => {
        const a = ((X - s.X) * s.out[0] - (y - s.y) * s.out[1]) / s.r,
          b = abs((X - s.X) * s.out[1] + (y - s.y) * s.out[0]) / s.r;
        return [
          1,
          a,
          s.X === 0 ? 0 : ((X - s.X) * s.out[1] + (y - s.y) * s.out[0]) / s.r,
          max(b - 0.22, 0),
          max(b - 0.62, 0),
        ];
      },
      Q = Array.from({ length: 5 }, (_, i) => [0, 0, 0, 0, 0, 0].map((_, k) => (k === i ? 0.02 : 0)));
    for (let j = 0; j < ny; j += 2)
      for (let i = 0; i < nx; i += 2)
        if (at(i, j) > 1) {
          const X = X0 + i * g,
            y = y0 + j * g,
            v = B(X, y),
            z = zTrue(X, y);
          for (let p = 0; p < 5; p++) {
            for (let q = 0; q < 5; q++) Q[p][q] += v[p] * v[q];
            Q[p][5] += v[p] * z;
          }
        }
    for (let p = 0; p < 5; p++) {
      const d = Q[p][p] || 1;
      for (let q = p; q < 6; q++) Q[p][q] /= d;
      for (let k = 0; k < 5; k++)
        if (k !== p) {
          const m = Q[k][p];
          for (let q = p; q < 6; q++) Q[k][q] -= m * Q[p][q];
        }
    }
    const zAt = (X, y) => {
        const v = B(X, y);
        let z = 0;
        for (let p = 0; p < 5; p++) z += v[p] * Q[p][5];
        return mix(z, zTrue(X, y), 0.1);
      },
      hx = s.X - s.out[0] * s.r * 0.62,
      hy = s.y + s.out[1] * s.r * 0.62,
      hz = zAt(max(hx, 0), hy),
      kind = [s.id, s.k / 100, s.chest, cl(s.r / 60, 0.35, 1) * (back ? 0.6 : 1)];
    const under = new Int32Array(n);
    let m = n;
    for (let i = 0; i < n; i++) under[i] = P[i][2] > 0 ? m++ : i;
    const L = new Array(m);
    for (let i = 0; i < n; i++) {
      const [X, y, d] = P[i],
        z = zAt(X, y),
        along = ((X - s.X) * s.out[0] - (y - s.y) * s.out[1]) / s.r,
        tilt = 0.055 * cl(along, -1.4, 1.2),
        T = 0.052 * min(1, max(d, 0) / 3.4) - (cap || s.M < 9 ? 0 : 0.02 * ss(6.2, 7.2, d) * ss(11.5, 10.5, d)); // a flat chamfer, then a milled channel
      L[i] = [X, y, z + sg * (tilt + T + 0.03 + over), d];
      if (under[i] !== i) L[under[i]] = [X, y, z + sg * (tilt + over - 0.03 * min(1, d / 2)), -1];
    }
    // the face normal without its chamfer; the shader cuts the chamfer and channel per pixel, so their edges stay sharp
    {
      const zF = (X, y) => zAt(X, y) + sg * 0.055 * cl(((X - s.X) * s.out[0] - (y - s.y) * s.out[1]) / s.r, -1.4, 1.2);
      for (let i = 0; i < n; i++) {
        const [X, y] = L[i],
          a = (zF(X + 1, y) - zF(X - 1, y)) * 50,
          b = -(zF(X, y + 1) - zF(X, y - 1)) * 50,
          l = sg / hypot(a, b, 1);
        flat.push(base + i, -a * l, -b * l, l);
      }
    }
    for (const [X, y, z, d] of L) {
      pos.push(wx(X), wy(y), z);
      uv.push(((SHEET.axis - X) * F.S) / F.W, (y * F.S) / F.H);
      piv.push(wx(hx), wy(hy), hz);
      ax.push(sg * s.out[1], -sg * s.out[0], 0);
      pl.push(...kind);
      ed.push(d);
      lo.push((X - s.X) * s.out[0] - (y - s.y) * s.out[1], (X - s.X) * s.out[1] + (y - s.y) * s.out[0]);
    }
    for (let i = 0; i < tri.length; i += 3) {
      const [a, b, c] = [tri[i], tri[i + 1], tri[i + 2]],
        [A, B, D] = [under[a], under[b], under[c]];
      back
        ? idx.push(base + a, base + b, base + c, base + A, base + D, base + B)
        : idx.push(base + a, base + c, base + b, base + A, base + B, base + D);
    }
    // bolts near the corners: they carry the plate's own hinge, so they ride with it
    const spots = [],
      dist = (X, y) => f(X, y) - shrink,
      inset = cap ? 5 : 4.6,
      rb = cap ? 1.7 : 1.9;
    if (s.r > 25)
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * 2 * PI + 0.3,
          cx = cos(a),
          cy = sin(a);
        let L = 0;
        for (let q = 4; q < s.box; q += 1.5) {
          const X = s.X + cx * q,
            y = s.y + cy * q;
          if (X < (s.X === 0 ? 0 : X0) || dist(X, y) < inset) break;
          L = q;
        }
        if (L > 9) spots.push([s.X + cx * L, s.y + cy * L, L]);
      }
    spots.sort((a, b) => b[2] - a[2]);
    const got = [];
    for (const p of spots)
      if (got.length < 4 && (s.X !== 0 || p[0] > 4) && got.every((q) => hypot(q[0] - p[0], q[1] - p[1]) > 15))
        got.push(p);
    for (const [bx, by] of got) {
      const z0 =
          zAt(bx, by) +
          sg * (0.055 * cl(((bx - s.X) * s.out[0] - (by - s.y) * s.out[1]) / s.r, -1.4, 1.2) + 0.03 + over + 0.045),
        rings = [
          [1, -0.02],
          [1, 0.016],
          [0.78, 0.026],
          [0.5, 0.026],
          [0.5, 0.006],
          [0, 0.006],
        ],
        b0 = pos.length / 3,
        e = 6 * 2;
      for (const [q, h] of rings)
        for (let k = 0; k < e; k++) {
          const a = (k / e) * 2 * PI,
            X = bx + cos(a) * rb * q,
            y = by + sin(a) * rb * q;
          pos.push(wx(X), wy(y), z0 + sg * h);
          uv.push(((SHEET.axis - bx) * F.S) / F.W, (by * F.S) / F.H);
          piv.push(wx(hx), wy(hy), hz);
          ax.push(sg * s.out[1], -sg * s.out[0], 0);
          pl.push(...kind);
          ed.push(99);
          lo.push(0, 0);
        }
      for (let q = 0; q < rings.length - 1; q++)
        for (let k = 0; k < e; k++) {
          const a = b0 + q * e + k,
            b = b0 + q * e + ((k + 1) % e),
            c = a + e,
            d2 = b + e;
          sg > 0 ? idx.push(a, c, b, b, c, d2) : idx.push(a, b, c, b, d2, c);
        }
    }
  };
  const onFlesh = (s) => s.X < 175 && s.y > 560 && s.y < 1260;
  for (const s of C.S) {
    one(s, false);
    if (s.cap) one(s, false, 1);
    if (!onFlesh(s) && (s.M < 15 || s.id < 0.5 || s.k > 560)) one(s, true);
  }
  const m = pos.length / 3,
    p2 = new Float32Array(m * 6),
    half = new THREE.BufferGeometry();
  half.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  half.setIndex(idx);
  half.computeVertexNormals();
  const no = half.attributes.normal.array;
  for (let i = 0; i < flat.length; i += 4) no.set([flat[i + 1], flat[i + 2], flat[i + 3]], flat[i] * 3);
  for (let i = 0; i < m; i++)
    if (abs(pos[i * 3]) < 0.003) {
      const l = hypot(no[i * 3 + 1], no[i * 3 + 2]) || 1;
      no[i * 3] = 0;
      no[i * 3 + 1] /= l;
      no[i * 3 + 2] /= l;
    }
  const twice = (a, sgn) => {
    const s = sgn.length,
      o = new Float32Array(m * s * 2);
    o.set(a);
    for (let i = 0; i < m; i++) for (let k = 0; k < s; k++) o[(m + i) * s + k] = a[i * s + k] * sgn[k];
    return new THREE.BufferAttribute(o, s);
  };
  const G = new THREE.BufferGeometry(),
    I = new Uint32Array(idx.length * 2);
  I.set(idx);
  for (let i = 0; i < idx.length; i += 3) I.set([idx[i] + m, idx[i + 2] + m, idx[i + 1] + m], idx.length + i);
  G.setAttribute('position', twice(pos, [-1, 1, 1])); // first copy is written for x > 0, second is its mirror
  G.setAttribute('normal', twice(no, [-1, 1, 1]));
  G.setAttribute('uv', twice(uv, [1, 1]));
  G.setAttribute('aPiv', twice(piv, [-1, 1, 1]));
  G.setAttribute('aAx', twice(ax, [1, -1, -1]));
  G.setAttribute('aPl', twice(pl, [1, 1, 1, 1]));
  G.setAttribute('aEd', twice(ed, [1]));
  G.setAttribute('aLo', twice(lo, [1, 1]));
  G.setIndex(new THREE.BufferAttribute(I, 1));
  G.userData.count = nPlates * 2;
  return G;
}
export function hollows(F) {
  const { w, h, dc, Mc, S, W, H, B, blur } = F,
    z = new Float32Array(w * h);
  for (let i = 0; i < z.length; i++) z[i] = dc[i] > 0 ? dome(dc[i], max(Mc[i], 1)) : -0.12;
  const a = blur(z, w, h, 4),
    b = blur(z, w, h, 13);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const o = min(h - 1, (j / S) | 0) * w + min(w - 1, (i / S) | 0);
      B[(j * W + i) * 4 + 2] = cl(0.86 + (z[o] - a[o]) * 2.6 + (z[o] - b[o]) * 1.2) * 255;
    }
}
