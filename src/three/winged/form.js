/* Gives the flat drawing its body. Everything here works on (X, y): X = distance from the mirror line in px, y = down the sheet in px.
   1 unit in the scene is 100 px. The front view keeps the outline exactly; only depth is invented. */
import * as THREE from '../../vendor/three.module.min.js';
import { SHEET } from '../drawing.js';
const { min, max, abs, sqrt, cos, atan2, PI, hypot, floor, ceil } = Math;
export const cl = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x),
  mix = (a, b, t) => a + (b - a) * t,
  ss = (a, b, x) => {
    x = cl((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  };
export const MID = 900,
  wx = (X) => X / 100,
  wy = (y) => (MID - y) / 100;
/** Smooth curve through [x, value] pairs. */
const keyed = (K) => (x) => {
  if (x <= K[0][0]) return K[0][1];
  for (let i = 1; i < K.length; i++) if (x <= K[i][0]) return mix(K[i - 1][1], K[i][1], ss(K[i - 1][0], K[i][0], x));
  return K[K.length - 1][1];
};

/* Side profile of the body: the crown leans back, the head comes forward, the tail curls under and forward. */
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
  [580, 0.5],
  [720, 0.62],
  [880, 1.0],
  [1040, 0.86],
  [1200, 0.62],
  [1390, 0.24],
  [1480, 0.2],
  [1620, 0.42],
  [1770, 0.06],
]);
const girth = keyed([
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
/* Each limb leaves the body at its own angle (0 = straight up, 180 = down) and sweeps forward (+) or back (-). */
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
  return swell(y) * cos((u * PI) / 2) ** 1.5;
};
export const plane = (X, y) => {
  const s = max(0, X / 100 - 1.05) / 3.6,
    a = (atan2(X, 850 - y) * 180) / PI;
  return keel(y) * (1 - 0.55 * ss(0.6, 2.6, X / 100)) + sweep(a) * s ** 1.55;
};
/** Half thickness: round at the edge, a crest along the middle of blades, dished where a plate is broad. */
export const thick = (d, M) => {
  const u = cl(d / M),
    big = ss(9, 18, M);
  return (
    0.0074 *
    M ** 0.97 *
    (0.7 * sqrt(u * (2 - u)) +
      0.5 * u * (1 - big) +
      big * (0.62 * u ** 1.5 - 0.16 * ss(0.12, 0.3, u) + 0.1 * ss(0.3, 0.5, u)))
  );
};

/** Double-sided skin over the filled drawing: marching squares for the outline, then a front and a back sheet that share the edge. */
export function shell(F, g = 2) {
  const { D, M } = F,
    nx = ceil(SHEET.axis / g) + 1,
    ny = ceil(SHEET.h / g) + 2,
    V = new Float32Array(nx * ny);
  const dist = (X, y) => D(SHEET.axis - X, y);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[j * nx + i] = dist(i * g, (j - 0.5) * g);
  const P = [],
    N = new Map(),
    tri = [];
  const node = (i, j) => {
    const k = 'n' + (j * nx + i);
    let v = N.get(k);
    if (v === undefined) {
      v = P.length;
      const X = i * g,
        y = (j - 0.5) * g,
        d = V[j * nx + i];
      if (d < 0.5 * g) {
        const a = i ? (dist(X + 0.7, y) - dist(X - 0.7, y)) / 1.4 : 0,
          b = (dist(X, y + 0.7) - dist(X, y - 0.7)) / 1.4,
          l = hypot(a, b) || 1;
        P.push([X - (a / l) * d, y - (b / l) * d, 0]);
      } else P.push([X, y, d]); // points too close to the outline are drawn onto it, so the edge stays clean
      N.set(k, v);
    }
    return v;
  };
  const edge = (i, j, a, b) => {
    const p = j * nx + i,
      q = b * nx + a,
      k = p < q ? p + ':' + q : q + ':' + p;
    let v = N.get(k);
    if (v === undefined) {
      const s = V[p],
        e = V[q],
        t = cl(s / (s - e), 0.02, 0.98);
      v = P.length;
      P.push([mix(i, a, t) * g, (mix(j, b, t) - 0.5) * g, 0]);
      N.set(k, v);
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
        s = c.map(([a, b]) => V[b * nx + a] > 0),
        m = s[0] + s[1] + s[2] + s[3];
      if (!m) continue;
      if (m === 2 && s[0] === s[2]) {
        for (let k = 0; k < 4; k++)
          if (s[k]) {
            const p = c[(k + 3) % 4],
              q = c[(k + 1) % 4];
            tri.push(edge(...p, ...c[k]), node(...c[k]), edge(...c[k], ...q));
          }
        continue;
      }
      const poly = [];
      for (let k = 0; k < 4; k++) {
        const a = c[k],
          b = c[(k + 1) % 4];
        if (s[k]) poly.push(node(...a));
        if (s[k] !== s[(k + 1) % 4]) poly.push(edge(...a, ...b));
      }
      for (let k = 1; k < poly.length - 1; k++) tri.push(poly[0], poly[k], poly[k + 1]);
    }
  const n = P.length,
    back = new Int32Array(n);
  let m = n;
  for (let i = 0; i < n; i++) back[i] = P[i][2] > 0 ? m++ : i;
  const pos = new Float32Array(m * 3),
    uv = new Float32Array(m * 2),
    side = new Float32Array(m),
    idx = [];
  for (let i = 0; i < n; i++) {
    const [X, y, d] = P[i],
      x = SHEET.axis - X,
      z = plane(X, y) + bulge(X, y),
      t = d > 0 ? thick(d, M(x, y)) : 0;
    for (const [k, s] of [
      [i, 1],
      [back[i], -0.72],
    ]) {
      if (k === i && s < 0) continue;
      pos.set([-wx(X), wy(y), z + t * s], k * 3);
      uv.set([(x * F.S) / F.W, (y * F.S) / F.H], k * 2);
      side[k] = s > 0 ? 1 : 0.72;
    }
  }
  for (let i = 0; i < tri.length; i += 3) {
    const [a, b, c] = [tri[i], tri[i + 1], tri[i + 2]];
    idx.push(a, b, c, back[a], back[c], back[b]);
  }
  const half = new THREE.BufferGeometry();
  half.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  half.setIndex(idx);
  half.computeVertexNormals();
  const no = half.attributes.normal.array;
  for (let i = 0; i < m; i++)
    if (abs(pos[i * 3]) < 0.003) {
      const l = hypot(no[i * 3 + 1], no[i * 3 + 2]) || 1;
      no[i * 3] = 0;
      no[i * 3 + 1] /= l;
      no[i * 3 + 2] /= l;
    }
  // both halves in one mesh
  const p2 = new Float32Array(m * 6),
    n2 = new Float32Array(m * 6),
    u2 = new Float32Array(m * 4),
    s2 = new Float32Array(m * 2),
    I = new Uint32Array(idx.length * 2);
  p2.set(pos);
  n2.set(no);
  u2.set(uv);
  u2.set(uv, m * 2);
  s2.set(side);
  s2.set(side, m);
  I.set(idx);
  for (let i = 0; i < m; i++) {
    const o = i * 3,
      q = (m + i) * 3;
    p2[q] = -pos[o];
    p2[q + 1] = pos[o + 1];
    p2[q + 2] = pos[o + 2];
    n2[q] = -no[o];
    n2[q + 1] = no[o + 1];
    n2[q + 2] = no[o + 2];
  }
  for (let i = 0; i < idx.length; i += 3) I.set([idx[i] + m, idx[i + 2] + m, idx[i + 1] + m], idx.length + i);
  const G = new THREE.BufferGeometry();
  for (const [k, a, s] of [
    ['position', p2, 3],
    ['normal', n2, 3],
    ['uv', u2, 2],
    ['ao', s2, 1],
  ])
    G.setAttribute(k, new THREE.BufferAttribute(a, s));
  G.setIndex(new THREE.BufferAttribute(I, 1));
  return G;
}
/** Shade in the hollows, from how far a point sits below its surroundings. Goes in map B, blue. */
export function hollows(F) {
  const { w, h, dc, Mc, S, W, H, B, blur } = F,
    z = new Float32Array(w * h);
  for (let i = 0; i < z.length; i++) z[i] = dc[i] > 0 ? thick(dc[i], max(Mc[i], 1)) : -0.12;
  const a = blur(z, w, h, 4),
    b = blur(z, w, h, 13);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const o = min(h - 1, (j / S) | 0) * w + min(w - 1, (i / S) | 0);
      B[(j * W + i) * 4 + 2] = cl(0.82 + (z[o] - a[o]) * 3.2 + (z[o] - b[o]) * 1.5) * 255;
    }
}
