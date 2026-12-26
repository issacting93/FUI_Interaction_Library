/* The vertebra, sculpted as a distance field and meshed in the browser.
   Axes: x across, y up, z towards the viewer (the back of the neck). 1 unit = 100 px of the Spine Lock drawing. */
const { hypot, abs, max, min, sqrt, sin, cos } = Math;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const mix = (a, b, t) => a + (b - a) * t;
const smin = (a, b, k) => {
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - h * h * k * 0.25;
};
const smax = (a, b, k) => -smin(-a, -b, k);

/** Tapered capsule from a (radius ra) to b (radius rb), squashed by (sx, sy, sz) around its own axis. */
function limb(x, y, z, ax, ay, az, ra, bx, by, bz, rb, sx = 1, sy = 1, sz = 1) {
  const dx = bx - ax,
    dy = by - ay,
    dz = bz - az,
    t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz)),
    r = mix(ra, rb, t);
  return (hypot((x - ax - dx * t) / sx, (y - ay - dy * t) / sy, (z - az - dz * t) / sz) - r) * min(sx, sy, sz);
}

/** Outer skin of one vertebra. Symmetric in x, so only |x| is modelled. */
export function skin(X, y, z, v) {
  const x = abs(X);
  // body: a waisted drum with proud rims, flattened where it meets the canal
  const yy = abs(y),
    waist = 0.085 * (1 - (yy / 0.3) ** 2),
    rx = v.bw - (yy < 0.3 ? waist : 0),
    rz = v.bd - (yy < 0.3 ? waist : 0);
  const q = hypot(x / rx, (z + 0.56) / rz);
  let d = (q - 1) * min(rx, rz) * 0.92;
  d = smax(d, yy - 0.315, 0.09);
  d = smax(d, z + 0.1, 0.12);
  // pedicle, lamina, and the joint pillar that stacks on its neighbours
  d = smin(d, limb(x, y, z, 0.36, 0.04, -0.36, 0.125, 0.44, 0.02, 0.1, 0.135, 1, 1.05, 1), 0.14);
  const arch = limb(x, y, z, 0.43, 0.01, 0.12, 0.13, 0.06, -0.03, 0.47, 0.125, 1, 1.45, 0.8);
  d = smin(d, arch, 0.13);
  d = smin(d, limb(x, y, z, 0.47, 0.27, 0.06, 0.1, 0.47, -0.3, 0.2, 0.105, 1.15, 1, 0.9), 0.12);
  // transverse process: a swept wing with a cupped tip
  d = smin(d, limb(x, y, z, 0.46, 0.03, -0.02, 0.125, v.tp, 0.13, -0.07, 0.078, 1, 0.95, 1.25), 0.15);
  d = smin(d, limb(x, y, z, v.tp - 0.02, 0.1, -0.09, 0.115, v.tp + 0.03, 0.16, 0.03, 0.105), 0.08);
  // spinous process: tall thin keel, drooping, split at the tip like a real neck vertebra
  const sy = -0.05 - v.droop,
    k = limb(x, y, z, 0, -0.02, 0.42, 0.15, 0, sy, v.sp, 0.085, 0.62, 1.35, 1);
  d = smin(d, k, 0.12);
  d = smin(d, limb(x, y, z, 0, sy + 0.01, v.sp - 0.1, 0.07, v.fork, sy - 0.035, v.sp + 0.09, 0.075, 1, 1.1, 1), 0.09);
  // hollows: muscle seats scooped from the wing and the lamina
  d = smax(d, 0.15 - hypot(x - 0.72, y - 0.3, z + 0.02), 0.08);
  d = smax(d, 0.1 - hypot(x - 0.28, (y + 0.32) * 1.2, z - 0.5), 0.09);
  return d;
}
/** The canal down the middle, for the cord, and the small foramen in each wing. */
const canal = (X, y, z) => min((hypot(X / 1.18, z - 0.14) - 0.215) * 0.95, hypot(abs(X) - 0.66, z + 0.04) - 0.062);

/* Parts cut from that skin. Each takes the skin distance, already sampled, so the parts share one sculpt. */
const R = 0.02,
  cutr = (a, b) => smax(a, b, R);
const T = 0.046; // plate thickness
const wrap = (d) => max(d, -d - T); // a hollow plate just under the skin
const seam = (x, y, z) => z - 0.43 - 0.1 * sin(y * 5.5) + 0.22 * abs(x); // where the keel cap meets the side plates
const slot = (x, y, z, cx, cy, cz, hx, hy, hz, r) =>
  hypot(max(abs(x - cx) - hx, 0), max(abs(y - cy) - hy, 0), max(abs(z - cz) - hz, 0)) - r;
export const PARTS = {
  core(d, X, y, z) {
    const x = abs(X);
    let e = d + 0.062;
    const fin = sin(y * 62) * 0.5 + 0.5,
      onBody = clamp((-0.2 - z) * 9); // cooling fins round the body
    e += onBody * 0.02 * fin;
    e += (1 - onBody) * 0.013 * (sin(x * 58 + z * 10) * 0.5 + 0.5) * clamp((x - 0.5) * 8);
    e += 0.016 * clamp((z - 0.5) * 8) * (sin(z * 60) * 0.5 + 0.5); // vertebra keel: stacked discs
    e = smin(e, max(hypot(x / 0.98, (z + 0.56) / 0.8) - 0.52, abs(abs(y) - 0.3) - 0.026), 0.015); // end plates
    return max(e, 0.012 - canal(X, y, z));
  },
  side(d, X, y, z) {
    // right-hand plate; the left is its mirror
    let e = wrap(d);
    e = cutr(e, 0.035 - X);
    e = cutr(e, seam(X, y, z) + 0.012);
    e = cutr(e, abs(y) - 0.335 + 0.05 * clamp((-0.3 - z) * 4));
    e = cutr(e, -(z + 0.9 + 0.12 * sin(y * 7))); // open at the front of the body
    e = cutr(e, 0.03 - canal(X, y, z));
    e = cutr(e, -slot(X, y, z, 0.6, 0, -0.62, 0.3, 0.012, 0.13, 0.034)); // lightening slots
    e = cutr(e, -slot(X, y, z, 0.6, 0.12, -0.6, 0.3, 0.004, 0.07, 0.024));
    e = cutr(e, -slot(X, y, z, 0.6, -0.12, -0.6, 0.3, 0.004, 0.07, 0.024));
    e = cutr(e, -max(abs(X - 0.8 - y * 0.35) - 0.012, -0.2 - z)); // the wing tip is its own piece
    return e;
  },
  cap(d, X, y, z) {
    let e = wrap(d);
    e = cutr(e, 0.012 - seam(X, y, z));
    e = cutr(e, -slot(X, y, z, 0, -0.1, 0.78, 0.4, 0.012, 0.1, 0.026));
    e = cutr(e, 0.03 - canal(X, y, z));
    return cutr(e, -max(abs(z - 0.97 - y * 0.3) - 0.009, -1));
  },
};
const BOX = {
  side: [0, -0.52, -1.15, 1.3, 0.46, 0.75],
  cap: [-0.4, -0.72, 0.1, 0.4, 0.4, 1.4],
  core: [-1.3, -0.72, -1.15, 1.3, 0.46, 1.4],
};

/** Surface nets over a part's box, then each point is pulled onto the true surface and given its exact normal. */
export function mesh(part, v, step) {
  const [x0, y0, z0, x1, y1, z1] = BOX[part],
    f = PARTS[part],
    F = (x, y, z) => f(skin(x, y, z, v), x, y, z);
  const nx = Math.ceil((x1 - x0) / step) + 1,
    ny = Math.ceil((y1 - y0) / step) + 1,
    nz = Math.ceil((z1 - z0) / step) + 1,
    A = new Float32Array(nx * ny * nz).fill(1),
    id = (i, j, k) => i + nx * (j + ny * k),
    B = 5;
  // skip empty blocks: the skin is nearly a true distance, so a far centre means nothing in the block
  for (let c = 0; c < nz; c += B)
    for (let b = 0; b < ny; b += B)
      for (let a = 0; a < nx; a += B) {
        const m = (B / 2) * step,
          s = skin(x0 + a * step + m, y0 + b * step + m, z0 + c * step + m, v);
        if (s > B * step * 1.25 + 0.03) continue;
        const deep = part !== 'core' && s < -T - B * step * 1.25 - 0.03;
        if (deep) continue;
        for (let k = c; k < min(nz, c + B); k++)
          for (let j = b; j < min(ny, b + B); j++)
            for (let i = a; i < min(nx, a + B); i++) A[id(i, j, k)] = F(x0 + i * step, y0 + j * step, z0 + k * step);
      }
  const V = new Int32Array(nx * ny * nz).fill(-1),
    P = [],
    I = [];
  const C = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1],
    E = [
      [0, 1],
      [2, 3],
      [4, 5],
      [6, 7],
      [0, 2],
      [1, 3],
      [4, 6],
      [5, 7],
      [0, 4],
      [1, 5],
      [2, 6],
      [3, 7],
    ];
  for (let k = 0; k < nz - 1; k++)
    for (let j = 0; j < ny - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const o = id(i, j, k);
        let n = 0;
        for (let c = 0; c < 8; c++) if (A[o + C[c]] < 0) n++;
        if (!n || n === 8) continue;
        let sx = 0,
          sy = 0,
          sz = 0,
          m = 0;
        for (const [p, q] of E) {
          const a = A[o + C[p]],
            b = A[o + C[q]];
          if (a < 0 === b < 0) continue;
          const t = a / (a - b);
          sx += mix(p & 1, q & 1, t);
          sy += mix((p >> 1) & 1, (q >> 1) & 1, t);
          sz += mix(p >> 2, q >> 2, t);
          m++;
        }
        V[o] = P.length / 3;
        P.push(x0 + (i + sx / m) * step, y0 + (j + sy / m) * step, z0 + (k + sz / m) * step);
      }
  for (let k = 1; k < nz - 1; k++)
    for (let j = 1; j < ny - 1; j++)
      for (let i = 1; i < nx - 1; i++) {
        const o = id(i, j, k),
          a = A[o] < 0;
        const quad = (p, q, r, s, flip) => {
          p = V[p];
          q = V[q];
          r = V[r];
          s = V[s];
          if (p < 0 || q < 0 || r < 0 || s < 0) return;
          flip ? I.push(p, q, r, q, s, r) : I.push(p, r, q, q, r, s);
        };
        if (a !== A[o + 1] < 0) quad(o, o - nx, o - nx * ny, o - nx - nx * ny, a);
        if (a !== A[o + nx] < 0) quad(o, o - nx * ny, o - 1, o - 1 - nx * ny, a);
        if (a !== A[o + nx * ny] < 0) quad(o, o - 1, o - nx, o - 1 - nx, a);
      }
  // drop crumbs: loose scraps where two cuts graze each other
  {
    const up = Int32Array.from({ length: P.length / 3 }, (_, i) => i),
      root = (i) => {
        while (up[i] !== i) i = up[i] = up[up[i]];
        return i;
      };
    for (let i = 0; i < I.length; i += 3) {
      const a = root(I[i]);
      up[root(I[i + 1])] = a;
      up[root(I[i + 2])] = a;
    }
    const c = new Int32Array(up.length);
    for (let i = 0; i < up.length; i++) c[root(i)]++;
    const keep = up.length * 0.04;
    let w = 0;
    for (let i = 0; i < I.length; i += 3)
      if (c[root(I[i])] > keep) {
        I[w++] = I[i];
        I[w++] = I[i + 1];
        I[w++] = I[i + 2];
      }
    I.length = w;
  }
  const n = P.length / 3,
    pos = new Float32Array(P),
    nor = new Float32Array(n * 3),
    ao = new Float32Array(n),
    h = step * 0.45,
    lim = step * 0.5;
  for (let i = 0; i < n; i++) {
    let x = pos[i * 3],
      y = pos[i * 3 + 1],
      z = pos[i * 3 + 2],
      gx,
      gy,
      gz;
    for (let it = 0; it < 3; it++) {
      const d = F(x, y, z);
      gx = F(x + h, y, z) - F(x - h, y, z);
      gy = F(x, y + h, z) - F(x, y - h, z);
      gz = F(x, y, z + h) - F(x, y, z - h);
      const l = hypot(gx, gy, gz) || 1;
      gx /= l;
      gy /= l;
      gz /= l;
      if (it < 2) {
        const s = clamp(d, -lim, lim);
        x -= gx * s;
        y -= gy * s;
        z -= gz * s;
      }
    }
    pos.set([x, y, z], i * 3);
    nor.set([gx, gy, gz], i * 3);
    let o = 0;
    for (const [r, w] of [
      [0.03, 0.9],
      [0.08, 0.8],
      [0.18, 0.6],
    ])
      o += w * clamp((r - F(x + gx * r, y + gy * r, z + gz * r)) / r, 0, 1);
    ao[i] = clamp(1.12 - o * 0.62, 0.12, 1);
  }
  return { pos, nor, ao, index: new Uint32Array(I) };
}
export const VARIANTS = {
  top: { bw: 0.6, bd: 0.47, tp: 1.02, sp: 0.82, droop: 0.02, fork: 0.13 },
  mid: { bw: 0.62, bd: 0.48, tp: 0.98, sp: 1.02, droop: 0.13, fork: 0.12 },
  low: { bw: 0.67, bd: 0.52, tp: 1.04, sp: 1.2, droop: 0.24, fork: 0.05 },
};
