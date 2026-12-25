// Shared anatomy: a lofted trunk from hand-set stations, and what fills it (spine spools, ribs, looms).
import { tube, turned } from './solid.js';
import { PAL } from './panel.js';
const sm = (t) => t * t * (3 - 2 * t);
export const table = (T) => (z) => {
  if (z <= T[0][0]) return T[0].slice(1);
  const n = T.length - 1;
  if (z >= T[n][0]) return T[n].slice(1);
  let i = 0;
  while (z > T[i + 1][0]) i++;
  const a = T[Math.max(0, i - 1)],
    b = T[i],
    c = T[i + 1],
    d = T[Math.min(n, i + 2)],
    h = c[0] - b[0],
    t = (z - b[0]) / h,
    r = []; // monotone-ish cubic
  for (let k = 1; k < b.length; k++) {
    const s = (c[k] - b[k]) / h,
      sa = i ? (b[k] - a[k]) / (b[0] - a[0]) : s,
      sb = i + 1 < n ? (d[k] - c[k]) / (d[0] - c[0]) : s,
      ma = sa * s <= 0 ? 0 : (2 * sa * s) / (sa + s),
      mb = sb * s <= 0 ? 0 : (2 * sb * s) / (sb + s),
      t2 = t * t,
      t3 = t2 * t;
    r.push((2 * t3 - 3 * t2 + 1) * b[k] + (t3 - 2 * t2 + t) * h * ma + (-2 * t3 + 3 * t2) * c[k] + (t3 - t2) * h * mb);
  }
  return r;
};
// stations: [z, half width, height above, depth below, centre height]
export function trunk(T) {
  const f = table(T),
    z0 = T[0][0],
    z1 = T[T.length - 1][0];
  return {
    f,
    z0,
    z1,
    top(x, z, slope = 0.55) {
      const [w, u, , c] = f(z),
        q = Math.abs(x),
        k = 0.72,
        e = k * w;
      if (q < e) return c + u * Math.sqrt(1 - (q / w) ** 2);
      const y = c + u * Math.sqrt(1 - k * k),
        s = Math.min(slope, ((u / w) * k) / Math.sqrt(1 - k * k));
      return y - (s * (q - e)) / (1 + 0.35 * (q - e));
    },
    on(a, z, h = 0) {
      const [w, u, d, c] = f(z),
        s = Math.sin(a),
        x = Math.cos(a),
        r = s > 0 ? u : d,
        nx = x / w,
        ny = s / r,
        l = Math.hypot(nx, ny);
      return [x * w + (nx / l) * h, c + s * r + (ny / l) * h, z];
    },
  };
}
export function loft(bag, tr, bind, { slot = PAL.main, NZ = 150, NA = 40, grow = 1, fold = null } = {}) {
  const at = (i, k) => {
    const z = tr.z0 + ((tr.z1 - tr.z0) * i) / NZ,
      p = tr.on((k / NA) * 6.28318, z),
      end = Math.sqrt(Math.min(1, Math.min(i, NZ - i) / 6)) * grow * (fold ? fold(z) : 1),
      c = tr.f(z)[3];
    return [p[0] * end, c + (p[1] - c) * end, z];
  };
  const G = [],
    N = [];
  for (let i = 0; i <= NZ; i++) for (let k = 0; k <= NA; k++) G.push(at(i, k));
  const id = (i, k) => Math.max(0, Math.min(NZ, i)) * (NA + 1) + ((k + NA) % NA);
  for (let i = 0; i <= NZ; i++)
    for (let k = 0; k <= NA; k++) {
      const a = G[id(i, k + 1)],
        b = G[id(i, k - 1)],
        c = G[id(i + 1, k)],
        d = G[id(i - 1, k)],
        u = a.map((v, j) => v - b[j]),
        v = c.map((q, j) => q - d[j]);
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
        l = Math.hypot(...n) || 1;
      N.push(n.map((q) => q / l));
    }
  for (let i = 0; i < NZ; i++)
    for (let k = 0; k < NA; k++) {
      const a = i * (NA + 1) + k,
        b = a + 1,
        c = a + NA + 1,
        d = c + 1,
        t = [slot, 0.5, tr.f(tr.z0 + ((tr.z1 - tr.z0) * i) / NZ)[0]];
      const out = (q) => {
        const m = G[q],
          z = m[2],
          y = m[1] - tr.f(z)[3];
        return N[q][0] * m[0] + N[q][1] * y < 0 ? N[q].map((v) => -v) : N[q];
      };
      bag.tri(G[a], G[b], G[d], out(a), out(b), out(d), t, bind);
      bag.tri(G[a], G[d], G[c], out(a), out(d), out(c), t, bind);
    }
}
export function spine(bag, tr, bind, zs, r0, y = 0.12) {
  const Y = (z) => {
    const f = tr.f(z);
    return f[3] + f[1] * y;
  };
  zs.forEach((z, i) => {
    const w = tr.f(z)[0],
      r = Math.min(r0, w * 0.42),
      l = r * 0.8;
    bag.add(
      turned(
        [
          [0.001, -l],
          [r * 0.55, -l],
          [r * 0.62, -l * 0.75],
          [r, -l * 0.62],
          [r, -l * 0.25],
          [r * 0.7, -l * 0.18],
          [r * 0.7, l * 0.18],
          [r, l * 0.25],
          [r, l * 0.62],
          [r * 0.62, l * 0.75],
          [r * 0.55, l],
          [0.001, l],
        ],
        { axis: 'z', y: Y(z), z, seg: 22 },
      ),
      PAL.frame,
      bind,
    );
    bag.add(
      turned(
        [
          [r * 0.72, -l * 0.15],
          [r * 0.88, -l * 0.15],
          [r * 0.88, l * 0.15],
          [r * 0.72, l * 0.15],
        ],
        { axis: 'z', y: Y(z), z, seg: 22 },
      ),
      PAL.brass,
      bind,
    );
    if (i) {
      const a = zs[i - 1];
      for (const m of [1, -1])
        bag.add(
          tube(
            [
              [m * r * 0.8, Y(a), a],
              [m * r * 0.8, Y((a + z) / 2), (a + z) / 2],
              [m * r * 0.8, Y(z), z],
            ],
            r * 0.17,
            { seg: 4, sides: 8 },
          ),
          PAL.brass,
          bind,
        );
      bag.add(
        tube(
          [
            [0, Y(a), a],
            [0, Y((a + z) / 2), (a + z) / 2],
            [0, Y(z), z],
          ],
          r * 0.36,
          { seg: 4, sides: 10 },
        ),
        PAL.rubber,
        bind,
      );
    }
  });
}
export function ribs(bag, tr, bind, zs, r = 0.013, grow = 0.955) {
  for (const z of zs) {
    const c = tr.f(z)[3];
    bag.add(
      tube(
        Array.from({ length: 33 }, (_, k) => {
          const p = tr.on((k / 32) * 6.28318, z);
          return [p[0] * grow, c + (p[1] - c) * grow, z];
        }),
        r,
        { seg: 60, sides: 6 },
      ),
      PAL.frame,
      bind,
    );
  }
}
export function loom(bag, tr, bind, angs, a, b, r = 0.013, grow = 0.8) {
  angs.forEach((t, j) =>
    bag.add(
      tube(
        Array.from({ length: 28 }, (_, i) => {
          const z = a + ((b - a) * i) / 27,
            p = tr.on(t + 0.1 * Math.sin(i * 0.9 + j * 2.3), z),
            c = tr.f(z)[3];
          return [p[0] * grow, c + (p[1] - c) * grow, z];
        }),
        r * (j % 3 ? 0.72 : 1.1),
        { seg: 110, sides: 7 },
      ),
      PAL.rubber,
      bind,
    ),
  );
}
// a fin's web: a thin sheet; each vertex knows where it is from the root, for the veins
export function web(bag, solid, pc, P, bind) {
  solid(bag, pc, { P, T: 0.008, c: 0.002, slot: 0, shade: 0.5, bind, floor: true, L: 0.09 });
}
