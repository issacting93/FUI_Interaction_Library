/* The bone plates, sculpted as distance fields and meshed in the browser, in the same way as the vertebrae of the Spine Lock.
   Axes: the disc faces +z, a plate points along +y, and the centre of the disc is the origin. */
const { hypot, abs, max, min, sin, cos, atan2, ceil } = Math;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x),
  mix = (a, b, t) => a + (b - a) * t;
const smin = (a, b, k) => {
  const h = max(k - abs(a - b), 0) / k;
  return min(a, b) - h * h * k * 0.25;
};
const smax = (a, b, k) => -smin(-a, -b, k);
/** Tapered capsule from a (radius ra) to b (radius rb). */
function limb(x, y, z, ax, ay, az, ra, bx, by, bz, rb) {
  const dx = bx - ax,
    dy = by - ay,
    dz = bz - az,
    t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz));
  return hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - mix(ra, rb, t);
}
const ball = (x, y, z, cx, cy, cz, rx, ry, rz) =>
  (hypot((x - cx) / rx, (y - cy) / ry, (z - cz) / rz) - 1) * min(rx, ry, rz);
const T = 0.044; // plate thickness
const shell = (d) => max(d, -d - T); // hollow, open at the back
/** Press a panel line into the skin along g = 0. The edges are soft so that the mesh can follow them. */
const score = (d, g, w = 0.017, deep = 0.02) => d + deep * Math.exp(-((g / w) ** 2));
/** A flat sector with domed top, leaned by `lean` so that neighbours interlock in a swirl. */
function sector(x, y, z, { r0, r1, half, gap, lean, top, round }) {
  const r = hypot(x, y),
    u = (r - r0) / (r1 - r0),
    a = atan2(x, y) - lean * sin(clamp(u, -0.2, 1.2) * 2.6);
  const flat = smax(abs(r - (r0 + r1) / 2) - (r1 - r0) / 2, (abs(a) - half) * r + gap, round);
  return { r, u, a, d: smax(flat, z - top(u, a / half), 0.11) };
}
export const PLATES = {
  /* outer armour: twelve shields with a forked keel, two shoulders and a bored boss, after the vertebra's spinous process */
  outer: {
    box: [-0.98, 2.0, -0.06, 0.98, 3.2, 0.62],
    pivot: [0, 3.12, 0.02],
    f(x, y, z) {
      const s = sector(x, y, z, {
        r0: 2.24,
        r1: 3.12,
        half: Math.PI / 12,
        gap: 0.014,
        lean: 0.075,
        round: 0.1,
        top: (u, k) => 0.17 + 0.07 * (1 - k * k) + 0.05 * sin(clamp(u) * 3.1),
      });
      const X = x - s.r * 0.075 * sin(clamp(s.u, -0.2, 1.2) * 2.6),
        x1 = abs(X);
      let d = s.d;
      d = smin(d, limb(X, y, z, 0, 2.56, 0.27, 0.085, 0, 2.94, 0.25, 0.12), 0.14);
      d = smin(d, limb(x1, y, z, 0, 2.6, 0.28, 0.08, 0.2, 2.2, 0.235, 0.058), 0.1); // the fork
      d = smin(d, limb(x1, y, z, 0.06, 2.86, 0.24, 0.085, 0.6, 2.98, 0.16, 0.07), 0.13); // shoulders
      d = smax(d, -ball(x1, y, z, 0.33, 2.72, 0.36, 0.2, 0.13, 0.14), 0.09); // muscle seats
      d = smax(d, -ball(X, y, z, 0, 2.3, 0.33, 0.1, 0.16, 0.14), 0.07);
      d = score(d, s.r - 3.045);
      d = score(d, x1 - 0.47 + (y - 2.5) * 0.22);
      let e = shell(d);
      e = smax(
        e,
        -(hypot(max(abs(x1 - 0.36 - (y - 2.45) * 0.1) - 0.012, 0), max(abs(y - 2.44) - 0.075, 0)) - 0.03),
        0.015,
      ); // lightening slots
      e = smax(e, -(hypot(X, y - 2.92) - 0.092), 0.014); // bore for the steel socket
      return smax(e, -z, 0.012);
    },
  },
  /* middle armour: eight swept petals that end in a claw */
  inner: {
    box: [-0.86, 1.02, -0.05, 0.86, 1.98, 0.48],
    pivot: [0, 1.93, 0.02],
    f(x, y, z) {
      const s = sector(x, y, z, {
        r0: 1.28,
        r1: 1.93,
        half: Math.PI / 8,
        gap: 0.013,
        lean: -0.17,
        round: 0.09,
        top: (u, k) => 0.13 + 0.05 * (1 - k * k) + 0.035 * sin(clamp(u) * 3.1),
      });
      const X = x + s.r * 0.17 * sin(clamp(s.u, -0.2, 1.2) * 2.6);
      let d = s.d;
      d = smin(d, limb(X, y, z, -0.3, 1.8, 0.15, 0.06, 0.05, 1.52, 0.2, 0.085), 0.11);
      d = smin(d, limb(X, y, z, 0.05, 1.52, 0.2, 0.085, 0.1, 1.14, 0.15, 0.03), 0.11); // the claw
      d = smin(d, limb(X, y, z, 0.05, 1.55, 0.19, 0.07, 0.46, 1.72, 0.12, 0.05), 0.11);
      d = smax(d, -ball(X, y, z, 0.1, 1.76, 0.27, 0.17, 0.08, 0.11), 0.07);
      d = smax(d, -ball(X, y, z, -0.24, 1.52, 0.26, 0.1, 0.14, 0.11), 0.07);
      d = score(d, s.r - 1.86);
      d = score(d, (s.a - 0.24) * s.r);
      let e = shell(d);
      e = smax(e, -(hypot(max(abs(X - 0.3) - 0.06, 0), y - 1.52) - 0.024), 0.013);
      return smax(e, -z, 0.012);
    },
  },
  /* sight cover: six lids round a peephole */
  lid: {
    box: [-0.72, 0.3, -0.05, 0.72, 1.28, 0.4],
    pivot: [0, 1.24, 0.02],
    f(x, y, z) {
      const s = sector(x, y, z, {
        r0: 0.44,
        r1: 1.24,
        half: Math.PI / 6,
        gap: 0.012,
        lean: 0.12,
        round: 0.07,
        top: (u, k) => 0.12 + 0.06 * (1 - k * k) + 0.05 * clamp(1 - u),
      });
      const X = x - s.r * 0.12 * sin(clamp(s.u, -0.2, 1.2) * 2.6);
      let d = smin(s.d, limb(X, y, z, 0, 0.52, 0.16, 0.05, 0, 1.12, 0.13, 0.075), 0.1);
      d = smax(d, -ball(abs(X), y, z, 0.21, 0.93, 0.24, 0.1, 0.15, 0.11), 0.06);
      d = score(d, s.r - 1.16);
      let e = shell(d);
      return smax(e, -z, 0.012);
    },
  },
  /* pawl: a bone talon whose tip fits the gap between two castle teeth */
  pawl: {
    box: [-0.42, 3.68, -0.26, 0.42, 4.6, 0.3],
    pivot: [0, 3.74, 0],
    f(x, y, z) {
      const X = abs(x),
        w = 0.15 + 0.17 * clamp((y - 3.76) / 0.5),
        t = 0.13 + 0.05 * clamp((y - 3.8) / 0.4);
      let d = smax(smax(X - w, abs(z) - t, 0.1), abs(y - 4.13) - 0.39, 0.09);
      d = smin(d, limb(x, y, z, 0, 3.86, 0.1, 0.05, 0, 4.4, 0.15, 0.085), 0.1);
      d = smin(d, limb(X, y, z, 0.1, 4.2, 0.08, 0.08, 0.28, 4.46, 0.06, 0.08), 0.1);
      d = smax(d, -ball(X, y, z, 0.17, 4.12, 0.22, 0.06, 0.17, 0.1), 0.05);
      return score(d, y - 3.98, 0.014, 0.016);
    },
  },
};
/** Surface nets over the part's box; each point is then pulled onto the true surface and given its exact normal and occlusion. */
export function mesh(name, step) {
  const {
    box: [x0, y0, z0, x1, y1, z1],
    f,
    pivot,
  } = PLATES[name];
  const nx = ceil((x1 - x0) / step) + 1,
    ny = ceil((y1 - y0) / step) + 1,
    nz = ceil((z1 - z0) / step) + 1,
    A = new Float32Array(nx * ny * nz),
    id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0, o = 0; k < nz; k++)
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) A[o++] = f(x0 + i * step, y0 + j * step, z0 + k * step);
  const V = new Int32Array(A.length).fill(-1),
    P = [],
    I = [],
    C = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1],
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
          a = A[o] < 0,
          quad = (p, q, r, s, flip) => {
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
      const d = f(x, y, z);
      gx = f(x + h, y, z) - f(x - h, y, z);
      gy = f(x, y + h, z) - f(x, y - h, z);
      gz = f(x, y, z + h) - f(x, y, z - h);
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
    pos.set([x - pivot[0], y - pivot[1], z - pivot[2]], i * 3);
    nor.set([gx, gy, gz], i * 3);
    let o = 0;
    for (const [r, w] of [
      [0.025, 0.9],
      [0.07, 0.8],
      [0.15, 0.6],
    ])
      o += w * clamp((r - f(x + gx * r, y + gy * r, z + gz * r)) / r);
    ao[i] = clamp(1.12 - o * 0.62, 0.12, 1);
  }
  return { pos, nor, ao, index: new Uint32Array(I) };
}
