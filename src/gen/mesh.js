/**
 * A small mesh builder for holograms: boxes, plates, lathes and lofts, with their drawn edges and a cloud of surface
 * points. No 3D library. Every solid belongs to a part, and a part carries the direction it flies in when exploded.
 *
 *   const m = new Mesh(seed('X'));
 *   m.part([0, 1, 0]).at([0, .4, 0]).plate(octagon(.5), .1, { cut: .02 });
 *   m.done()      typed arrays for holo-engine.js
 */
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const TAU = Math.PI * 2;

/** Outlines for plate(): lists of [x, y] going round once. */
export const octagon = (w, h = w, c = Math.min(w, h) * 0.3) => [
  [-w + c, -h],
  [w - c, -h],
  [w, -h + c],
  [w, h - c],
  [w - c, h],
  [-w + c, h],
  [-w, h - c],
  [-w, -h + c],
];
export const ngon = (r, n, t = 0) =>
  Array.from({ length: n }, (_, i) => [r * Math.cos((i * TAU) / n + t), r * Math.sin((i * TAU) / n + t)]);
export const sectorShape = (r0, r1, a0, a1, n = 6) => [
  ...Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [r1 * Math.cos(a), r1 * Math.sin(a)];
  }),
  ...Array.from({ length: n + 1 }, (_, i) => {
    const a = a1 + ((a0 - a1) * i) / n;
    return [r0 * Math.cos(a), r0 * Math.sin(a)];
  }),
];

export class Mesh {
  constructor(rnd) {
    this.rnd = rnd;
    this.tri = [];
    this.edge = [];
    this.dot = [];
    this.dir = [0, 0, 0];
    this.tone = 0.5;
    this.reset();
  }
  reset() {
    this.o = [0, 0, 0];
    this.x = [1, 0, 0];
    this.y = [0, 1, 0];
    this.z = [0, 0, 1];
    return this;
  }
  /** Start a part: where it flies when exploded, and how bright it is (0 deep to 1 hot). */
  part(dir = [0, 0, 0], tone = 0.5) {
    this.dir = dir;
    this.tone = tone;
    return this.reset();
  }
  at(p) {
    this.o = p;
    return this;
  }
  /** Turn the local axes, in degrees, about x, then y, then z. */
  turn(rx = 0, ry = 0, rz = 0) {
    const R = (v) => {
      let [x, y, z] = v,
        c,
        s;
      c = Math.cos((rx * TAU) / 360);
      s = Math.sin((rx * TAU) / 360);
      [y, z] = [y * c - z * s, y * s + z * c];
      c = Math.cos((ry * TAU) / 360);
      s = Math.sin((ry * TAU) / 360);
      [x, z] = [x * c + z * s, -x * s + z * c];
      c = Math.cos((rz * TAU) / 360);
      s = Math.sin((rz * TAU) / 360);
      [x, y] = [x * c - y * s, x * s + y * c];
      return [x, y, z];
    };
    this.x = R([1, 0, 0]);
    this.y = R([0, 1, 0]);
    this.z = R([0, 0, 1]);
    return this;
  }
  w(p) {
    return [0, 1, 2].map((i) => this.o[i] + this.x[i] * p[0] + this.y[i] * p[1] + this.z[i] * p[2]);
  }
  face(pts, n = null, tone = this.tone) {
    // a convex face, local coordinates
    const P = pts.map((p) => this.w(p)),
      N = n ? n.map((q) => norm(sub(this.w(q), this.o))) : null;
    for (let i = 1; i < P.length - 1; i++) {
      const a = P[0],
        b = P[i],
        c = P[i + 1],
        fn = norm(cross(sub(b, a), sub(c, a)));
      if (N && fn[0] * N[i][0] + fn[1] * N[i][1] + fn[2] * N[i][2] < 0)
        this.tri.push({ p: [a, c, b], n: [N[0], N[i + 1], N[i]], d: this.dir, t: tone }); // wind it to match its normal
      else this.tri.push({ p: [a, b, c], n: N ? [N[0], N[i], N[i + 1]] : [fn, fn, fn], d: this.dir, t: tone });
    }
  }
  line(a, b, k = 1) {
    this.edge.push({ p: [this.w(a), this.w(b)], d: this.dir, t: this.tone, k });
    return this;
  }
  loop(pts, k = 1) {
    pts.forEach((p, i) => this.line(p, pts[(i + 1) % pts.length], k));
    return this;
  }
  spot(p, t = this.tone, s = 1) {
    this.dot.push({ p: this.w(p), d: this.dir, t, s });
    return this;
  }
  /** An outline pulled into a slab along local z. cut bevels both faces. The outline may be concave if it is a sector. */
  plate(shape, depth, { cut = 0, sector = false, k = 1, tone } = {}) {
    let area = 0;
    shape.forEach((p, i) => {
      const q = shape[(i + 1) % shape.length];
      area += p[0] * q[1] - q[0] * p[1];
    });
    if (area < 0) shape = [...shape].reverse();
    const h = depth / 2,
      c = Math.min(cut, h),
      n = shape.length,
      cx = shape.reduce((s, p) => s + p[0], 0) / n,
      cy = shape.reduce((s, p) => s + p[1], 0) / n;
    const inn = c
        ? shape.map(([x, y]) => {
            const l = Math.hypot(x - cx, y - cy) || 1;
            return [x - ((x - cx) / l) * c * 1.2, y - ((y - cy) / l) * c * 1.2];
          })
        : shape,
      F = inn.map(([x, y]) => [x, y, h]),
      B = inn.map(([x, y]) => [x, y, -h]),
      f = shape.map(([x, y]) => [x, y, h - c]),
      b = shape.map(([x, y]) => [x, y, -h + c]);
    if (sector) {
      const m = n / 2;
      for (let i = 0; i < m - 1; i++) {
        const q = [i, i + 1, n - 2 - i, n - 1 - i];
        this.face(
          q.map((j) => F[j]),
          null,
          tone,
        );
        this.face(q.map((j) => B[j]).reverse(), null, tone);
      }
    } else {
      this.face(F, null, tone);
      this.face([...B].reverse(), null, tone);
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      this.face([b[i], b[j], f[j], f[i]], null, tone);
      if (c) {
        this.face([f[i], f[j], F[j], F[i]], null, tone);
        this.face([B[i], B[j], b[j], b[i]], null, tone);
      }
    }
    this.loop(F, k);
    this.loop(B, k * 0.7);
    if (c) this.loop(f, k * 0.5);
    for (let i = 0; i < n; i++) {
      const p = shape[(i - 1 + n) % n],
        q = shape[(i + 1) % n],
        a = Math.atan2(shape[i][1] - p[1], shape[i][0] - p[0]),
        e = Math.atan2(q[1] - shape[i][1], q[0] - shape[i][0]);
      if (Math.abs(Math.sin(a - e)) > 0.4) this.line(b[i], f[i], k * 0.8);
    }
    return this;
  }
  box(w, h, d, o = {}) {
    return this.plate(
      [
        [-w / 2, -h / 2],
        [w / 2, -h / 2],
        [w / 2, h / 2],
        [-w / 2, h / 2],
      ],
      d,
      { cut: Math.min(w, h, d) * 0.12, ...o },
    );
  }
  /** Turn a profile of [radius, height] about local y. ribs draws that many meridians. */
  lathe(prof, { seg = 48, from = 0, to = TAU, ribs = 0, rings = true, tone, k = 1 } = {}) {
    const P = (r, y, a) => [r * Math.cos(a), y, r * Math.sin(a)],
      A = (i) => from + ((to - from) * i) / seg;
    for (let j = 0; j < prof.length - 1; j++) {
      const [r0, y0] = prof[j],
        [r1, y1] = prof[j + 1],
        l = Math.hypot(r1 - r0, y1 - y0) || 1,
        nr = (y1 - y0) / l,
        ny = -(r1 - r0) / l;
      for (let i = 0; i < seg; i++) {
        const a = A(i),
          b = A(i + 1),
          N = (t) => [nr * Math.cos(t), ny, nr * Math.sin(t)];
        this.face([P(r0, y0, a), P(r1, y1, a), P(r1, y1, b), P(r0, y0, b)], [N(a), N(a), N(b), N(b)], tone);
      }
    }
    if (rings)
      for (const [r, y] of prof)
        if (r > 0.004) for (let i = 0; i < seg; i++) this.line(P(r, y, A(i)), P(r, y, A(i + 1)), k);
    for (let i = 0; i < ribs; i++) {
      const a = from + ((to - from) * i) / ribs;
      for (let j = 0; j < prof.length - 1; j++) this.line(P(...prof[j], a), P(...prof[j + 1], a), k * 0.6);
    }
    return this;
  }
  /** A skin over sections { p: [x,y,z], w, h, n?: tilt } along local z. sides sets how faceted it is. */
  loft(sec, { sides = 8, k = 1, tone, every = 1, sq = 1 } = {}) {
    const R = sec.map((s) =>
      Array.from({ length: sides }, (_, i) => {
        const a = ((i + 0.5) * TAU) / sides,
          c = Math.cos(a),
          q = Math.sin(a);
        return [
          s.p[0] + s.w * Math.sign(c) * Math.abs(c) ** sq,
          s.p[1] + s.h * Math.sign(q) * Math.abs(q) ** sq,
          s.p[2],
        ];
      }),
    );
    for (let j = 0; j < R.length - 1; j++)
      for (let i = 0; i < sides; i++) {
        const q = (i + 1) % sides;
        this.face([R[j][i], R[j][q], R[j + 1][q]], null, tone);
        this.face([R[j][i], R[j + 1][q], R[j + 1][i]], null, tone);
        this.line(R[j][i], R[j + 1][i], k * 0.8);
      }
    this.face([...R[0]].reverse(), null, tone);
    this.face(R[R.length - 1], null, tone);
    R.forEach((r, j) => {
      if (j % every === 0) this.loop(r, k);
    });
    return this;
  }
  ring(r, y = 0, seg = 96, k = 1, from = 0, to = TAU) {
    for (let i = 0; i < seg; i++) {
      const a = from + ((to - from) * i) / seg,
        b = from + ((to - from) * (i + 1)) / seg;
      this.line([r * Math.cos(a), y, r * Math.sin(a)], [r * Math.cos(b), y, r * Math.sin(b)], k);
    }
    return this;
  }

  /** Typed arrays: fill (pos3 nor3 dir3 tone1), line (pos3 dir3 tone1 weight1), dot (pos3 dir3 tone1 size1). */
  done(scatter = 9000) {
    const T = this.tri,
      fill = new Float32Array(T.length * 30),
      line = new Float32Array(this.edge.length * 16);
    let k = 0;
    const areas = T.map((t) => Math.hypot(...cross(sub(t.p[1], t.p[0]), sub(t.p[2], t.p[0]))) / 2),
      total = areas.reduce((a, b) => a + b, 0) || 1,
      dots = [...this.dot];
    for (const t of T)
      for (let i = 0; i < 3; i++) {
        fill.set(t.p[i], k);
        fill.set(t.n[i], k + 3);
        fill.set(t.d, k + 6);
        fill[k + 9] = t.t;
        k += 10;
      }
    k = 0;
    for (const e of this.edge)
      for (let i = 0; i < 2; i++) {
        line.set(e.p[i], k);
        line.set(e.d, k + 3);
        line[k + 6] = e.t;
        line[k + 7] = e.k;
        k += 8;
      }
    let acc = 0;
    T.forEach((t, i) => {
      acc += (areas[i] / total) * scatter;
      while (acc > 1) {
        acc--;
        let u = this.rnd(),
          v = this.rnd();
        if (u + v > 1) {
          u = 1 - u;
          v = 1 - v;
        }
        dots.push({
          p: [0, 1, 2].map((q) => t.p[0][q] + (t.p[1][q] - t.p[0][q]) * u + (t.p[2][q] - t.p[0][q]) * v),
          d: t.d,
          t: t.t * (0.6 + this.rnd() * 0.6),
          s: 0.7,
        });
      }
    });
    const dot = new Float32Array(dots.length * 8);
    dots.forEach((d, i) => {
      dot.set(d.p, i * 8);
      dot.set(d.d, i * 8 + 3);
      dot[i * 8 + 6] = d.t;
      dot[i * 8 + 7] = d.s;
    });
    return { fill, line, dot, own: this.dot.length };
  }
}
