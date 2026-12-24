/* Reads the drawing as a solid. The left half is painted to a canvas, then measured:
     d   distance from each point to the nearest outline (px)
     M   how thick the limb is there: the radius of the largest circle that fits inside the shape and covers the point
     maps  fine relief for the shader: scales, spirals, rims, wires and shade
   The drawing is mirrored, so only x = 0 .. axis is kept. */
import { DRAWING, SHEET } from '../drawing.js';
const { min, max, abs, sqrt, floor, ceil, hypot, atan2, PI } = Math;
const cl = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x),
  ss = (a, b, x) => {
    x = cl((x - a) / (b - a));
    return x * x * (3 - 2 * x);
  };
const rnd = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Exact squared distance to the nearest zero cell (Felzenszwalb and Huttenlocher). */
function edt(f, w, h) {
  const n = max(w, h),
    v = new Int32Array(n),
    z = new Float64Array(n + 1),
    g = new Float64Array(n);
  const run = (o, step, m) => {
    for (let i = 0; i < m; i++) g[i] = f[o + i * step];
    let k = 0;
    v[0] = 0;
    z[0] = -1e20;
    z[1] = 1e20;
    for (let q = 1; q < m; q++) {
      let s;
      do {
        const p = v[k];
        s = (g[q] + q * q - g[p] - p * p) / (2 * q - 2 * p);
      } while (s <= z[k] && --k > -1);
      k++;
      v[k] = q;
      z[k] = s;
      z[k + 1] = 1e20;
    }
    k = 0;
    for (let q = 0; q < m; q++) {
      while (z[k + 1] < q) k++;
      const p = v[k];
      f[o + q * step] = (q - p) * (q - p) + g[p];
    }
  };
  for (let x = 0; x < w; x++) run(x, w, h);
  for (let y = 0; y < h; y++) run(y * w, 1, w);
  return f;
}
function blur(a, w, h, r, times = 2) {
  let s = a,
    t = new Float32Array(a.length);
  const k = 1 / (2 * r + 1);
  const pass = (src, dst, lines, len, a0, st, flip) => {
    for (let l = 0; l < lines; l++) {
      const o = l * a0;
      let sum = 0;
      const at = (i) => src[o + (i < 0 ? min(-i, len - 1) : i >= len ? (flip ? 2 * len - 2 - i : len - 1) : i) * st];
      for (let i = -r; i <= r; i++) sum += at(i);
      for (let i = 0; i < len; i++) {
        dst[o + i * st] = sum * k;
        sum += at(i + r + 1) - at(i - r);
      }
    }
  };
  s = Float32Array.from(a);
  for (let n = 0; n < times; n++) {
    pass(s, t, h, w, w, 1, true);
    pass(t, s, w, h, 1, w, false);
  }
  return s;
}

/** Redraws the outlines with straight cuts, as if milled: no edge strays more than tol px from the drawing. */
export function milled(tol) {
  const out = [];
  for (const sub of DRAWING.split(/(?=M)/)) {
    const P = [];
    let x = 0,
      y = 0;
    for (const [, c, a] of sub.matchAll(/([MLCZ])([^MLCZ]*)/g)) {
      const n = (a.match(/-?[\d.]+/g) || []).map(Number);
      if (c === 'M' || c === 'L')
        for (let i = 0; i < n.length; i += 2) {
          [x, y] = [n[i], n[i + 1]];
          P.push([x, y]);
        }
      if (c === 'C')
        for (let i = 0; i < n.length; i += 6) {
          const [a1, b1, a2, b2, a3, b3] = n.slice(i, i + 6);
          for (let k = 1; k <= 6; k++) {
            const t = k / 6,
              u = 1 - t;
            P.push([
              u * u * u * x + 3 * u * u * t * a1 + 3 * u * t * t * a2 + t * t * t * a3,
              u * u * u * y + 3 * u * u * t * b1 + 3 * u * t * t * b2 + t * t * t * b3,
            ]);
          }
          [x, y] = [a3, b3];
        }
    }
    if (P.length < 3) continue;
    let far = 0,
      best = 0;
    P.forEach((p, i) => {
      const q = hypot(p[0] - P[0][0], p[1] - P[0][1]);
      if (q > best) {
        best = q;
        far = i;
      }
    });
    const keep = new Set([0, far]),
      cut = (i, j) => {
        const A = P[i],
          B = P[j % P.length],
          dx = B[0] - A[0],
          dy = B[1] - A[1],
          l = hypot(dx, dy) || 1;
        let m = 0,
          k = -1;
        for (let q = i + 1; q < j; q++) {
          const e = abs((P[q][0] - A[0]) * dy - (P[q][1] - A[1]) * dx) / l;
          if (e > m) {
            m = e;
            k = q;
          }
        }
        if (m > min(tol, best * 0.09)) {
          keep.add(k);
          cut(i, k);
          cut(k, j);
        }
      };
    cut(0, far);
    cut(far, P.length);
    out.push(
      'M' +
        [...keep]
          .sort((a, b) => a - b)
          .map((i) => P[i].map((v) => v.toFixed(1)).join(' '))
          .join('L') +
        'Z',
    );
  }
  return out.join('');
}

export function readDrawing(S = 2, path = DRAWING) {
  const W = floor(SHEET.axis * S) + 1,
    H = ceil(SHEET.h * S),
    N = W * H,
    c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true });
  g.scale(S, S);
  g.fill(new Path2D(path), 'evenodd');
  const px = g.getImageData(0, 0, W, H).data,
    inside = new Uint8Array(N),
    e = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    inside[i] = px[i * 4 + 3] > 127 ? 1 : 0;
    e[i] = inside[i] ? 1e12 : 0;
  }
  const f2 = edt(e, W, H),
    o2 = new Float64Array(N);
  for (let i = 0; i < N; i++) o2[i] = inside[i] ? 0 : 1e12;
  edt(o2, W, H);
  const d = new Float32Array(N);
  for (let i = 0; i < N; i++) d[i] = (sqrt(f2[i]) - sqrt(o2[i]) + (inside[i] ? -0.5 : 0.5)) / S;

  {
    const b = blur(d, W, H, 1, 1);
    for (let i = 0; i < N; i++) if (abs(d[i]) < 3) d[i] = b[i];
  } // takes the pixel steps out of the outline

  // limb thickness, on a coarser grid
  const q = S,
    w = ceil(W / q),
    h = ceil(H / q),
    n = w * h,
    dc = new Float32Array(n);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) dc[y * w + x] = d[min(H - 1, y * q) * W + min(W - 1, x * q)];
  const R = [],
    M0 = new Float32Array(n);
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w; x++) {
      const i = y * w + x,
        v = dc[i];
      if (v < 1) continue;
      const gx = x === w - 1 ? 0 : (dc[i + 1] - dc[i - 1]) / 2,
        gy = (dc[i + w] - dc[i - w]) / 2;
      if (hypot(gx, gy) < 0.8) R.push(i);
    }
  for (const i of R) {
    const r = dc[i],
      x0 = i % w,
      y0 = (i / w) | 0,
      k = ceil(r);
    for (let y = max(0, y0 - k); y <= min(h - 1, y0 + k); y++)
      for (let x = max(0, x0 - k); x <= min(w - 1, x0 + k); x++)
        if ((x - x0) ** 2 + (y - y0) ** 2 <= r * r && M0[y * w + x] < r) M0[y * w + x] = r;
  }
  const on = new Float32Array(n);
  for (let i = 0; i < n; i++) on[i] = M0[i] > 0 ? 1 : 0;
  const mb = blur(M0, w, h, 5),
    ob = blur(on, w, h, 5),
    Mc = new Float32Array(n);
  for (let i = 0; i < n; i++) Mc[i] = ob[i] > 0.001 ? mb[i] / ob[i] : 0;
  const smp = (a, x, y) => {
    x = cl(x, 0, w - 1.001);
    y = cl(y, 0, h - 1.001);
    const i = floor(x),
      j = floor(y),
      u = x - i,
      v = y - j,
      o = j * w + i;
    return (a[o] * (1 - u) + a[o + 1] * u) * (1 - v) + (a[o + w] * (1 - u) + a[o + w + 1] * u) * v;
  };
  const M = (x, y) => max(smp(Mc, x, y), 1),
    D = (x, y) => {
      x = cl(x * S, 0, W - 1.001);
      y = cl(y * S, 0, H - 1.001);
      const i = floor(x),
        j = floor(y),
        u = x - i,
        v = y - j,
        o = j * W + i;
      return (d[o] * (1 - u) + d[o + 1] * u) * (1 - v) + (d[o + W] * (1 - u) + d[o + W + 1] * u) * v;
    };

  // overlapping scales, laid from the tips inwards like roof tiles
  const seeds = [],
    rand = rnd(11),
    cand = R.filter((i) => dc[i] > 9)
      .map((i) => [i, rand()])
      .sort((a, b) => a[1] - b[1])
      .map((a) => a[0]);
  for (const i of cand) {
    const x = i % w,
      y = (i / w) | 0,
      r = max(11, dc[i] * 0.98);
    if (seeds.some((s) => hypot(s.x - x, s.y - y) < 0.82 * min(r, s.r) + 0.12 * max(r, s.r))) continue;
    seeds.push({
      x,
      y,
      r: r * 1.22,
      k: hypot((x - SHEET.axis) * 1.15, y - 880),
      spin: rand() < 0.5 ? -1 : 1,
      id: rand(),
    });
  }
  seeds.sort((a, b) => a.k - b.k); // later ones (further out) lie on top
  const cell = 24,
    gw = ceil(w / cell),
    gh = ceil(h / cell),
    grid = Array.from({ length: gw * gh }, () => []);
  seeds.forEach((s) => {
    for (let y = max(0, floor((s.y - s.r - 4) / cell)); y <= min(gh - 1, floor((s.y + s.r + 4) / cell)); y++)
      for (let x = max(0, floor((s.x - s.r - 4) / cell)); x <= min(gw - 1, floor((s.x + s.r + 4) / cell)); x++)
        grid[y * gw + x].push(s);
  });

  // relief: bone (rim, groove) and pattern (scales, wires), kept apart so a finish can raise or sink the pattern
  const hb = new Float32Array(N),
    hp = new Float32Array(N),
    A = new Uint8Array(N * 4),
    B = new Uint8Array(N * 4),
    bump = (x, r) => (x >= r ? 0 : sqrt(1 - (x / r) ** 2));
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const o = j * W + i,
        v = d[o];
      if (v < -2) continue;
      const x = i / S,
        y = j / S,
        m = M(x, y),
        lim = max(3.6, m * 0.2),
        big = ss(8.5, 13, m),
        pane = ss(lim, lim + 1.2, v) * big;
      let wire = bump(abs(v - lim), 1.25) * big,
        cellH = 0,
        id = 0;
      if (pane > 0.01) {
        let own = null,
          near = 1e9;
        for (const s of grid[floor(y / cell) * gw + floor(x / cell)]) {
          const a = s.r - hypot(x - s.x, y - s.y);
          if (a >= 0) {
            own = s;
            near = a;
          } else if (-a < near) near = -a;
        }
        if (own)
          for (const s of grid[floor(y / cell) * gw + floor(x / cell)])
            if (s.k > own.k) near = min(near, abs(s.r - hypot(x - s.x, y - s.y)));
        wire = max(wire, bump(near, 1.05) * pane);
        id = own ? 0.15 + 0.85 * own.id : 0.1;
        cellH = -min(near, 7) * 0.22;
        if (own && own.r > 16) {
          const r = hypot(x - own.x, y - own.y),
            p = own.r * 0.15,
            t = (own.spin * atan2(y - own.y, x - own.x)) / (2 * PI);
          let k = r / p - t;
          k -= Math.round(k);
          if (r < own.r * 0.52) wire = max(wire, bump(abs(k) * p, 0.95) * pane * ss(own.r * 0.56, own.r * 0.42, r));
          wire = max(wire, bump(r, p * 0.42) * pane);
        }
      }
      hb[o] =
        1.1 * bump(abs(v - lim * 0.45), lim * 0.5) * big -
        0.9 * ss(1.5, 0, abs(v - m * 0.42)) * (1 - big) * ss(4, 7, m);
      hp[o] = wire * 1.7 + cellH * pane;
      A[o * 4 + 2] = pane * 255;
      A[o * 4 + 3] = wire * 255;
      B[o * 4] = id * 255;
      B[o * 4 + 1] = cl(v / 32) * 255;
      B[o * 4 + 3] = cl(m / 48) * 255;
    }
  // fine slopes: bone relief in A.rg, pattern relief in A2.rg
  const C = new Uint8Array(N * 4),
    en = (s) => cl(s * 0.25 + 0.5) * 255;
  for (let j = 1; j < H - 1; j++)
    for (let i = 1; i < W - 1; i++) {
      const o = j * W + i;
      A[o * 4] = en(((hb[o + 1] - hb[o - 1]) * S) / 2);
      A[o * 4 + 1] = en(((hb[o + W] - hb[o - W]) * S) / 2);
      C[o * 4] = en(((hp[o + 1] - hp[o - 1]) * S) / 2);
      C[o * 4 + 1] = en(((hp[o + W] - hp[o - W]) * S) / 2);
    }
  for (let j = 0; j < H; j++)
    for (const i of [0, W - 1]) {
      const o = (j * W + i) * 4;
      A[o] = A[o + 1] = C[o] = C[o + 1] = 128;
    }
  return { S, W, H, w, h, d, D, M, dc, Mc, A, B, C, seeds, blur };
}
