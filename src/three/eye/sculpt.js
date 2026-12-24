/* The bone parts, sculpted as distance fields and meshed in the browser. 1 unit is about the radius of the iris and a quarter.
   Each field returns a rough distance: negative inside the bone. net() turns a field into a mesh with exact normals and baked occlusion. */
const { hypot, abs, max, min, sin, cos, atan2, PI } = Math;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x),
  mix = (a, b, t) => a + (b - a) * t;
const smin = (a, b, k) => {
    const h = max(k - abs(a - b), 0) / k;
    return min(a, b) - h * h * k * 0.25;
  },
  smax = (a, b, k) => -smin(-a, -b, k);
/** Tapered capsule from a to b. */
const limb = (x, y, z, ax, ay, az, ra, bx, by, bz, rb) => {
  const dx = bx - ax,
    dy = by - ay,
    dz = bz - az,
    t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz));
  return hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t) - mix(ra, rb, t);
};

/** One rib lid: a slice of a sphere shell that narrows to an eyelet at each corner of the eye. Leading edge is at -y. */
export const LID = { R: 1.655, half: 0.2 };
export function lid(x, y, z) {
  const q = hypot(y, z),
    psi = atan2(y, z),
    rho = hypot(x, q),
    lat = q * (abs(psi) - LID.half),
    across = clamp(q / 1.1);
  const lead = Math.exp(-(((psi + LID.half - 0.045) / 0.05) ** 2)),
    crest = Math.exp(-(((psi - 0.06) / 0.045) ** 2));
  let d =
    abs(rho - LID.R - 0.012 * lead * across - 0.008 * crest * across) -
    0.02 -
    0.024 * lead * across -
    0.012 * crest * across;
  d = smax(d, lat, 0.03);
  const th = atan2(x, q); // slits between the crest and the leading edge, like the gaps in a rib cage
  for (const c of [-0.84, -0.42, 0, 0.42, 0.84])
    d = smax(d, -(hypot(max(abs(th - c) - 0.13, 0), (psi + 0.035) * cos(th)) - 0.021) * 1.5, 0.014);
  const eye = max(q - 0.15, abs(abs(x) - LID.R - 0.004) - 0.03); // the hinge eyelet
  d = smin(d, eye, 0.05);
  return smax(d, 0.062 - q, 0.01);
}

/** One of the eight plates of the socket. The plate is centred on +x; its edges meet the next one in a wavy suture, as in a skull. */
export function plate(x, y, z) {
  const r = hypot(x, y),
    a = atan2(y, x),
    s = r * a,
    e = abs(a) / (PI / 8);
  const dip = 0.075 * cos(e * PI),
    rim = limb(r, 0, z, 2.17, 0, 0.22 + dip, 0.075, 1.99, 0, -0.34, 0.12);
  let d = smin(rim, hypot(r - 2.215, z - 0.245 - dip) - 0.1, 0.07);
  d = smin(d, hypot((r - 1.97) * 0.9, s * 0.8, z + 0.4) - 0.15, 0.12); // tubercle the muscle pulls on
  d = smin(d, limb(r, s, z, 2.0, 0, -0.38, 0.07, 2.2, 0, 0.16, 0.05), 0.1); // buttress up from it
  d = smax(d, 0.105 - hypot(max(abs(abs(s) - 0.4) - 0.04, 0) * 1.1, (z + 0.07) * 1.05), 0.05); // two foramina
  const wob = 0.028 * sin(z * 24) + 0.014 * sin(z * 53 + 1);
  d = smax(d, r * (a - PI / 8) + 0.016 + wob, 0.02);
  d = smax(d, -r * (a + PI / 8) + 0.016 - wob, 0.02);
  return smax(d, -(hypot(r - 2.295, z - 0.23 - dip) - 0.032), 0.015); // a gutter round the lip
}

/** Right half of the cradle: half a pelvis, from the clamp at the bottom up to the hip socket at (4.02, 0, 0). */
export const HIP = 4.02;
export function cradle(x, y, z) {
  const r = hypot(x, y),
    t = clamp(atan2(x, -y) / (PI / 2), 0, 1.15),
    w = sin(t * PI),
    hump = Math.exp(-(((t - 0.34) / 0.2) ** 2));
  const rc = 4.02 + 0.1 * hump - 0.02 * w,
    hr = 0.17 + 0.17 * hump + 0.06 * Math.exp(-((t / 0.1) ** 2)),
    hz = 0.36 + 0.1 * Math.exp(-((t / 0.16) ** 2)) - 0.14 * w + 0.06 * hump,
    zc = -0.05 * w;
  let d = (hypot((r - rc) / hr, (z - zc) / hz) - 1) * min(hr, hz) * 0.9;
  if (atan2(x, -y) > PI / 2) d = max(d, y - 0.1);
  d = smin(d, hypot(x - HIP, y, z) - 0.47, 0.2);
  d = smin(d, limb(x, y, z, 4.12, 0.22, -0.05, 0.2, 4.42, 1.2, -0.22, 0.055), 0.22); // crest that rises past the joint
  d = smin(d, limb(x, y, z, 4.3, 0.8, -0.16, 0.09, 4.16, 1.5, -0.3, 0.03), 0.12);
  d = smin(d, limb(x, y, z, 3.42, -2.42, -0.02, 0.17, 4.3, -2.72, -0.12, 0.05), 0.22); // spur
  d = smin(d, limb(x, y, z, 2.3, -3.42, 0, 0.15, 2.85, -4.02, -0.06, 0.045), 0.2);
  d = smin(d, limb(x, y, z, 3.75, -1.6, 0.2, 0.1, 3.98, -0.25, 0.3, 0.12), 0.14); // front ridge into the joint
  const o = clamp((atan2(x, -y) - 0.4) / 0.34),
    oa = 0.4 + 0.34 * o; // the long foramen
  d = smax(d, 0.13 - 0.03 * abs(o - 0.5) - hypot(x - sin(oa) * 4.13, y + cos(oa) * 4.13), 0.09);
  d = smax(d, 0.1 - hypot(x - 3.93, y + 1.02, (z - 0.08) * 0.6), 0.07);
  d = smax(d, 0.345 - hypot(x - HIP + 0.02, y, z), 0.03); // the cup, open towards the eye
  d = smax(d, 0.3 - limb(x, y, z, 2.6, 0, 0, 0, HIP, 0, 0, 0), 0.04);
  return smax(d, 0.09 - x, 0.03);
}

/** Surface nets over a box, then every point is pulled onto the true surface. */
export function net(F, [x0, y0, z0, x1, y1, z1], step) {
  const nx = Math.ceil((x1 - x0) / step) + 1,
    ny = Math.ceil((y1 - y0) / step) + 1,
    nz = Math.ceil((z1 - z0) / step) + 1,
    A = new Float32Array(nx * ny * nz).fill(1),
    id = (i, j, k) => i + nx * (j + ny * k),
    B = 5;
  for (let c = 0; c < nz; c += B)
    for (let b = 0; b < ny; b += B)
      for (let a = 0; a < nx; a += B) {
        const m = ((B - 1) / 2) * step,
          f = F(x0 + a * step + m, y0 + b * step + m, z0 + c * step + m),
          far = abs(f) > B * step * 1.25 + 0.03;
        for (let k = c; k < min(nz, c + B); k++)
          for (let j = b; j < min(ny, b + B); j++)
            for (let i = a; i < min(nx, a + B); i++)
              A[id(i, j, k)] = far ? f : F(x0 + i * step, y0 + j * step, z0 + k * step);
      }
  const V = new Int32Array(nx * ny * nz).fill(-1),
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
          quad = (p, q, r, s) => {
            p = V[p];
            q = V[q];
            r = V[r];
            s = V[s];
            if (p < 0 || q < 0 || r < 0 || s < 0) return;
            a ? I.push(p, q, r, q, s, r) : I.push(p, r, q, q, r, s);
          };
        if (a !== A[o + 1] < 0) quad(o, o - nx, o - nx * ny, o - nx - nx * ny);
        if (a !== A[o + nx] < 0) quad(o, o - nx * ny, o - 1, o - 1 - nx * ny);
        if (a !== A[o + nx * ny] < 0) quad(o, o - 1, o - nx, o - 1 - nx);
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
      gx = F(x + h, y, z) - F(x - h, y, z);
      gy = F(x, y + h, z) - F(x, y - h, z);
      gz = F(x, y, z + h) - F(x, y, z - h);
      const l = hypot(gx, gy, gz) || 1;
      gx /= l;
      gy /= l;
      gz /= l;
      if (it < 2) {
        const s = clamp(F(x, y, z), -lim, lim);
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
      o += w * clamp((r - F(x + gx * r, y + gy * r, z + gz * r)) / r);
    ao[i] = clamp(1.12 - o * 0.62, 0.12, 1);
  }
  return { pos, nor, ao, index: new Uint32Array(I) };
}
