// The rotor, plated with the armour study's panel kit. Rings lie in the xy plane; +z is toward the viewer.
import * as THREE from '../../vendor/three.module.min.js';
import { Bag, PAL, armour, solid, stud, circle, stroke, cut, off, both, pieces, BOLT, rng } from '../machines/panel.js';
import { tube, turned } from '../machines/solid.js';
export const TAU = Math.PI * 2,
  D = 10.5; // D: the front camera's distance; radii are drawn as seen from there
const none = () => [0, 0, 0];
const pol = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
const arc = (r, a, b, n) => Array.from({ length: n + 1 }, (_, i) => pol(r, a + ((b - a) * i) / n));
const sector = (r0, r1, a, b) => {
  const n = Math.max(3, Math.ceil(((b - a) * r1) / 0.07));
  return [...arc(r1, a, b, n), ...arc(r0, b, a, n)];
};
// [radius share, angle share] points -> an outline
const shape = (r0, r1, a0, da, pts) => {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i],
      q = pts[(i + 1) % pts.length];
    const n = Math.max(1, Math.ceil((Math.abs(q[1] - p[1]) * da * r1) / 0.08));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      out.push(pol(r0 + (r1 - r0) * (p[0] + (q[0] - p[0]) * t), a0 + da * (p[1] + (q[1] - p[1]) * t)));
    }
  }
  return out;
};
const flat =
  (z, r0 = 0, slope = 0) =>
  (u, v, h) => [u, v, z + h + slope * (Math.hypot(u, v) - r0)];
const band = (bag, r0, r1, z, T, slot, a = 0, b = TAU, seg = 128) => {
  const n = Math.max(4, Math.ceil((seg * (b - a)) / TAU)),
    c = Math.min(T * 0.3, (r1 - r0) * 0.25),
    prof = [
      [r0, z],
      [r0, z + T - c],
      [r0 + c, z + T],
      [r1 - c, z + T],
      [r1, z + T - c],
      [r1, z],
    ];
  for (let i = 0; i < prof.length - 1; i++) {
    const [p, q] = [prof[i], prof[i + 1]],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1,
      nr = -(q[1] - p[1]) / l,
      nz = (q[0] - p[0]) / l;
    for (let k = 0; k < n; k++) {
      const x = a + ((b - a) * k) / n,
        y = a + ((b - a) * (k + 1)) / n,
        V = (s, t) => [...pol(s[0], t), s[1]],
        N = (t) => [nr * Math.cos(t), nr * Math.sin(t), nz];
      bag.tri(V(p, x), V(p, y), V(q, y), N(x), N(y), N(y), [slot, 0.5, 0], none);
      bag.tri(V(p, x), V(q, y), V(q, x), N(x), N(y), N(x), [slot, 0.5, 0], none);
    }
  }
};
const boltRing = (bag, r, z, n, size, slot = PAL.frame, ph = 0) => {
  for (let i = 0; i < n; i++) {
    const [x, y] = pol(r, ph + (i / n) * TAU);
    stud(bag, flat(z), x, y, 0, BOLT(size), 6, slot, none, 0.5);
  }
};
const dashes = (bag, r, len, w, z, n, slot, keep = () => true) => {
  for (let i = 0; i < n; i++)
    if (keep(i)) {
      const a = (i / n) * TAU;
      solid(
        bag,
        [[pol(r, a - w / r / 2), pol(r + len, a - w / r / 2), pol(r + len, a + w / r / 2), pol(r, a + w / r / 2)]],
        { P: flat(z), bind: none, T: 0.016, c: 0.003, slot, L: 0.2 },
      );
    }
};
// engraved marks: little hooked strokes, a few to a glyph
function glyphs(bag, r, z, n, size, slot, seed) {
  const R = rng(seed);
  for (let i = 0; i < n; i++) {
    if (R() < 0.18) continue;
    const a = (i / n) * TAU,
      at = (x, y) => pol(r + y * size, a + (x * size) / r);
    const g = [
        [-0.3, -0.5 + R() * 0.3],
        [R() * 0.4 - 0.2, R() - 0.5],
        [0.3, 0.2 + R() * 0.3],
      ],
      h = [
        [-0.3, R() * 0.5],
        [0.3 * R(), 0.5],
        [0.3, R() * 0.2],
      ];
    for (const l of R() < 0.6 ? [g, h] : [g])
      for (const pc of pieces(stroke([l.map(([x, y]) => at(x, y))], size * 0.14)))
        solid(bag, pc, { P: flat(z), bind: none, T: 0.008, c: 0.002, slot, L: 0.2 });
  }
}

// ---- plates, one bag each, later turned into place ----
function shellPlate(o) {
  const g = new Bag(),
    { r0, r1, da, z, seed, k, pts, seams = [], paint, slope = 0, detail = 0.7, style = 'plated', top } = o;
  armour(g, [shape(r0, r1, -da / 2, da, pts)], {
    P: flat(z, r0, slope),
    bind: none,
    style,
    detail,
    gapK: 0.9,
    k,
    seed,
    seams,
    paint,
  });
  // a second, smaller course of armour riding on the first
  if (top)
    for (const [u0, u1, a0, a1, lift, slot, p] of top)
      armour(g, [shape(r0 + (r1 - r0) * u0, r0 + (r1 - r0) * u1, da * a0, da * (a1 - a0), p)], {
        P: flat(z, r0, slope),
        bind: none,
        style,
        detail: 0.6,
        gapK: 0.8,
        k: k * 0.66,
        seed: seed + 5,
        lift,
        paint: () => slot,
      });
  return g;
}
const KEYSTONE = [
  [0, 0.1],
  [0.1, 0.03],
  [0.62, 0.02],
  [0.72, 0.1],
  [1, 0.16],
  [1, 0.84],
  [0.72, 0.9],
  [0.62, 0.98],
  [0.1, 0.97],
  [0, 0.9],
  [0, 0.62],
  [0.14, 0.56],
  [0.14, 0.44],
  [0, 0.38],
];
const HOOK = [
  [0, 0.02],
  [0.55, 0.0],
  [0.66, 0.09],
  [1, 0.11],
  [1, 0.7],
  [0.8, 0.78],
  [0.74, 0.98],
  [0.3, 0.98],
  [0.24, 0.86],
  [0, 0.84],
];
// an openwork blade: a swept, pointed frame with windows, a violet/amber inlay and gems
function blade(bag, r0, r1, z, seed) {
  const R = rng(seed),
    P = (u, v, h) => [u, v, z + h + 0.16 * (Math.hypot(u, v) - r0)],
    s = (pts) =>
      shape(
        r0,
        r1,
        0,
        1,
        pts.map(([a, b]) => [a, b]),
      );
  const out = s([
    [0.0, -0.46],
    [0.16, -0.3],
    [0.3, -0.33],
    [0.55, -0.14],
    [0.8, 0.12],
    [1.04, 0.5],
    [0.78, 0.34],
    [0.74, 0.4],
    [0.7, 0.3],
    [0.46, 0.2],
    [0.4, 0.3],
    [0.26, 0.24],
    [0.08, 0.3],
    [0.04, 0.08],
    [0.14, -0.06],
    [0.02, -0.2],
  ]);
  const win = [
    s([
      [0.12, -0.24],
      [0.26, -0.22],
      [0.34, -0.08],
      [0.2, -0.04],
    ]),
    s([
      [0.14, 0.06],
      [0.28, 0.02],
      [0.36, 0.13],
      [0.18, 0.18],
    ]),
    s([
      [0.36, -0.12],
      [0.55, -0.03],
      [0.66, 0.1],
      [0.46, 0.09],
    ]),
    s([
      [0.66, 0.16],
      [0.8, 0.24],
      [0.9, 0.37],
      [0.74, 0.27],
    ]),
  ];
  const body = cut([out], win);
  for (const pc of pieces(body))
    solid(bag, pc, { P, bind: none, h0: 0, T: 0.07, c: 0.02, slot: PAL.main, floor: true, L: 0.09 });
  for (const pc of pieces(
    cut(
      cut(
        off([out], -0.05),
        win.flatMap((w) => off([w], 0.036)),
      ),
      off([out], -0.105),
    ),
  ))
    solid(bag, pc, {
      P,
      bind: none,
      h0: 0.066,
      T: 0.014,
      c: 0.004,
      slot: seed === 41 ? PAL.accent : PAL.second,
      L: 0.08,
    });
  for (const w of win)
    for (const pc of pieces(cut(off([w], 0.028), [w])))
      solid(bag, pc, { P, bind: none, h0: 0.064, T: 0.03, c: 0.008, slot: PAL.brass, L: 0.08 });
  const spine = [
    [0.06, -0.28],
    [0.24, -0.16],
    [0.4, 0.02],
    [0.62, 0.13],
    [0.92, 0.41],
  ].map(([a, b]) => pol(r0 + (r1 - r0) * a, b));
  for (const pc of pieces(both(stroke([spine], 0.075), off([out], -0.02)))) {
    solid(bag, pc, { P, bind: none, h0: 0.075, T: 0.036, c: 0.016, slot: PAL.main, L: 0.07 });
  }
  for (const i of [2]) {
    const [x, y] = spine[i],
      r = 0.078;
    stud(
      bag,
      P,
      x,
      y,
      0.1,
      [
        [r, -0.01],
        [r, 0.03],
        [r * 0.8, 0.045],
        [r * 0.66, 0.03],
        [r * 0.66, 0.012],
      ],
      20,
      PAL.brass,
      none,
    );
    stud(
      bag,
      P,
      x,
      y,
      0.1,
      [
        [r * 0.66, 0.012],
        [r * 0.5, 0.04],
        [r * 0.25, 0.056],
        [0.0001, 0.06],
      ],
      8,
      PAL.glow,
      none,
    );
  }
  for (const [a, b] of [
    [0.1, -0.36],
    [0.5, -0.11],
    [0.72, 0.22],
  ]) {
    const [x, y] = pol(r0 + (r1 - r0) * a, b + 0.03);
    stud(bag, P, x, y, 0.07, BOLT(0.022), 6, PAL.frame, none);
  }
}
const DIGIT = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abfgcd'];
export function number(value, z) {
  const g = new Bag(),
    W = 0.05,
    H = 0.096,
    seg = {
      a: [0, H / 2, W, 0],
      b: [W / 2, H / 4, 0, H / 2],
      c: [W / 2, -H / 4, 0, H / 2],
      d: [0, -H / 2, W, 0],
      e: [-W / 2, -H / 4, 0, H / 2],
      f: [-W / 2, H / 4, 0, H / 2],
      g: [0, 0, W, 0],
    };
  [...String(value).padStart(2, '0')].forEach((ch, i) => {
    const cx = (i - 0.5) * 0.074;
    for (const s of DIGIT[+ch]) {
      const [x, y, w, h] = seg[s],
        hw = Math.max(w - 0.006, 0.012) / 2,
        hh = Math.max(h - 0.006, 0.012) / 2;
      solid(
        g,
        [
          [
            [cx + x - hw, y - hh],
            [cx + x + hw, y - hh],
            [cx + x + hw, y + hh],
            [cx + x - hw, y + hh],
          ],
        ],
        { P: flat(z), bind: none, T: 0.012, c: 0.002, slot: PAL.glow, L: 0.2 },
      );
    }
  });
  return g;
}

// Each ring: z, spin rate, a fixed bag, and plate sets {bag, n, phase, lift (how far they open), rise}
export function build() {
  const rings = [],
    ring = (z, spin, fn) => {
      const fixed = new Bag(),
        sets = [];
      const k = (D - z) / D;
      fn(fixed, sets, k);
      rings.push({ z, spin, fixed, sets });
    };
  const hex = (r) => Array.from({ length: 6 }, (_, i) => pol(r, (i / 6) * TAU));
  ring(-0.62, 0, (g) => {
    band(g, 0.16, 0.33, -0.82, 0.07, PAL.under);
    solid(g, [hex(0.168)], { P: flat(-0.72), bind: none, T: 0.09, c: 0.02, slot: PAL.cast, L: 0.1 });
    for (const pc of pieces(cut([hex(0.15)], [hex(0.112)])))
      solid(g, pc, { P: flat(-0.63), bind: none, T: 0.04, c: 0.012, slot: PAL.brass, L: 0.1 });
    solid(g, [hex(0.106)], { P: flat(-0.66), bind: none, T: 0.03, c: 0.006, slot: PAL.second, L: 0.1 });
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.5) / 6) * TAU;
      for (const pc of pieces(
        cut(
          [
            shape(0.195, 0.325, a - 0.46, 0.92, [
              [0, 0.12],
              [1, 0.0],
              [1, 0.42],
              [0.8, 0.5],
              [1, 0.58],
              [1, 1],
              [0, 0.88],
            ]),
          ],
          [circle(...pol(0.255, a - 0.22), 0.022, 14)],
        ),
      ))
        solid(g, pc, { P: flat(-0.66), bind: none, T: 0.055, c: 0.014, slot: PAL.main, floor: true, L: 0.08 });
      stud(
        g,
        flat(-0.66),
        ...pol(0.255, a - 0.22),
        0.01,
        [
          [0.02, 0],
          [0.02, 0.03],
          [0.012, 0.04],
          [0.0001, 0.04],
        ],
        10,
        PAL.glow,
        none,
      );
    }
    boltRing(g, 0.178, -0.75, 18, 0.011, PAL.brass);
  });
  ring(-0.46, 0.06, (g, sets) => {
    // an iris of hooked blades
    band(g, 0.345, 0.548, -0.62, 0.05, PAL.under);
    band(g, 0.548, 0.566, -0.56, 0.1, PAL.brass);
    sets.push({
      bag: shellPlate({ r0: 0.36, r1: 0.535, da: (TAU / 8) * 1.04, z: -0.5, k: 0.42, seed: 3, pts: HOOK, slope: 0.18 }),
      n: 8,
      phase: 0,
      lift: 0.07,
      rise: 0.1,
    });
    glyphs(g, 0.338, -0.55, 46, 0.026, PAL.pale, 5);
  });
  ring(-0.26, -0.045, (g, sets) => {
    band(g, 0.6, 0.8, -0.47, 0.06, PAL.cast);
    dashes(g, 0.6, 0.028, 0.012, -0.4, 72, PAL.brass, (i) => i % 9 > 1);
    for (const [s, ph] of [
      [11, 0],
      [23, TAU / 6],
    ])
      sets.push({
        bag: shellPlate({
          r0: 0.61,
          r1: 0.815,
          da: (TAU / 6) * 0.96,
          z: -0.3,
          k: 0.56,
          seed: s,
          pts: KEYSTONE,
          paint: s === 23 ? (x, y) => (x < 0.69 ? PAL.accent : PAL.main) : undefined,
        }),
        n: 3,
        step: TAU / 3,
        phase: ph,
        lift: 0.13,
        rise: 0.16,
      });
    band(g, 0.826, 0.838, -0.34, 0.05, PAL.frame);
  });
  ring(-0.08, 0.09, (g) => {
    // the machine under the armour: teeth, pistons, hoses
    band(g, 0.86, 1.04, -0.34, 0.05, PAL.under);
    dashes(g, 0.855, 0.055, 0.03, -0.24, 72, PAL.cast);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU,
        p = (r, t, z) => [...pol(r, a + t), z];
      g.add(tube([p(0.955, 0.02, -0.17), p(0.955, 0.2, -0.17)], 0.04, { seg: 3, sides: 12 }), PAL.cast, none);
      g.add(tube([p(0.955, 0.2, -0.17), p(0.955, 0.37, -0.17)], 0.022, { seg: 3, sides: 10 }), PAL.pale, none);
      for (const t of [0.02, 0.37])
        stud(
          g,
          flat(-0.24),
          ...pol(0.955, a + t),
          0,
          [
            [0.052, 0],
            [0.052, 0.09],
            [0.04, 0.105],
            [0.018, 0.105],
            [0.016, 0.085],
            [0.0001, 0.085],
          ],
          18,
          t > 0.1 ? PAL.brass : PAL.frame,
          none,
        );
      for (const [r, w] of [
        [0.905, 0.014],
        [1.012, 0.01],
      ])
        g.add(
          tube([p(r, 0, -0.24), p(r + 0.02, 0.17, -0.13), p(r, 0.33, -0.22), p(r - 0.015, 0.52, -0.26)], w, {
            seg: 14,
            sides: 7,
          }),
          PAL.rubber,
          none,
        );
    }
  });
  ring(0.14, -0.028, (g, sets) => {
    band(g, 1.08, 1.11, -0.02, 0.09, PAL.frame);
    band(g, 1.14, 1.46, -0.2, 0.04, PAL.under);
    band(g, 1.5, 1.53, -0.04, 0.09, PAL.frame);
    boltRing(g, 1.095, 0.075, 40, 0.013, PAL.brass);
    const seams = (r0, r1, da) => [
      [
        pol(r0 + (r1 - r0) * 0.55, -da),
        ...arc(r0 + (r1 - r0) * 0.55, -da * 0.12, da * 0.05, 3),
        pol(r0 + (r1 - r0) * 0.72, da * 0.22),
        pol(r0 + (r1 - r0) * 0.72, da),
      ],
    ];
    for (let v = 0; v < 2; v++)
      sets.push({
        bag: shellPlate({
          r0: 1.13,
          r1: 1.48,
          da: (TAU / 8) * 0.95,
          z: 0.04,
          k: 0.92,
          seed: 31 + v * 7,
          pts: v ? HOOK : KEYSTONE,
          seams: seams(1.13, 1.48, TAU / 8),
          slope: 0.14,
          paint: v
            ? (x, y) => (y < -0.12 ? PAL.accent : PAL.main)
            : (x, y) => (x > 1.38 && y > 0.08 ? PAL.second : PAL.main),
        }),
        n: 4,
        step: TAU / 4,
        phase: (v * TAU) / 8 + TAU / 16,
        lift: 0.22,
        rise: 0.3,
      });
  });
  ring(0.46, 0.018, (g) => {
    // the inscribed band
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU + 0.5,
        b = a + TAU / 5 - 0.1;
      band(g, 1.59, 1.76, 0.3, 0.06, PAL.second, a, b);
      band(g, 1.565, 1.59, 0.3, 0.12, PAL.brass, a, b);
      band(g, 1.76, 1.785, 0.3, 0.12, PAL.brass, a, b);
      for (const e of [a, b]) {
        for (const pc of pieces(cut([sector(1.54, 1.82, e - 0.03, e + 0.03)], [circle(...pol(1.68, e), 0.028, 14)])))
          solid(g, pc, { P: flat(0.34), bind: none, T: 0.11, c: 0.024, slot: PAL.main, floor: true, L: 0.08 });
        stud(
          g,
          flat(0.34),
          ...pol(1.68, e),
          0.01,
          [
            [0.026, 0],
            [0.026, 0.05],
            [0.014, 0.075],
            [0.0001, 0.078],
          ],
          10,
          PAL.glow,
          none,
        );
      }
    }
    glyphs(g, 1.675, 0.362, 120, 0.085, PAL.brass, 17);
    dashes(g, 1.805, 0.05, 0.01, 0.33, 180, PAL.pale, (i) => i % 13 > 3);
  });
  ring(0.78, -0.014, (g, sets) => {
    band(g, 1.88, 1.93, 0.55, 0.1, PAL.frame);
    band(g, 1.93, 1.945, 0.55, 0.13, PAL.brass);
    const a = new Bag();
    blade(a, 1.9, 2.72, 0.72, 41);
    sets.push({ bag: a, n: 6, phase: 0.2, lift: 0.3, rise: 0.45 });
    const b = new Bag();
    blade(b, 1.9, 2.36, 0.6, 43);
    sets.push({ bag: b, n: 6, phase: 0.2 + TAU / 12, lift: 0.16, rise: 0.22 });
    boltRing(g, 1.905, 0.66, 36, 0.016, PAL.brass);
  });
  ring(1.2, 0.024, (g) => {
    // loom and clamps
    band(g, 2.78, 2.83, 0.96, 0.12, PAL.cast);
    band(g, 3.12, 3.15, 0.96, 0.08, PAL.frame);
    for (let j = 0; j < 4; j++)
      g.add(
        tube(
          Array.from({ length: 145 }, (_, i) => {
            const a = (i / 144) * TAU;
            return [...pol(2.89 + j * 0.055 + 0.025 * Math.sin(a * 7 + j * 2), a), 1.04 + 0.04 * Math.sin(a * 5 + j)];
          }),
          j === 1 ? 0.022 : 0.012,
          { seg: 280, sides: 6 },
        ),
        j === 2 ? PAL.brass : PAL.rubber,
        none,
      );
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU;
      for (const pc of pieces(
        cut(
          [
            shape(2.76, 3.17, a - 0.04, 0.08, [
              [0, 0.1],
              [0.2, 0],
              [1, 0.15],
              [1, 0.85],
              [0.2, 1],
              [0, 0.9],
            ]),
          ],
          [circle(...pol(3.07, a), 0.03, 14)],
        ),
      ))
        solid(g, pc, {
          P: flat(1.08),
          bind: none,
          T: 0.09,
          c: 0.022,
          slot: i % 4 === 1 ? PAL.accent : PAL.main,
          floor: true,
          L: 0.09,
        });
      stud(
        g,
        flat(1.08),
        ...pol(3.07, a),
        0.0,
        [
          [0.028, 0],
          [0.028, 0.07],
          [0.018, 0.09],
          [0.0001, 0.09],
        ],
        8,
        PAL.brass,
        none,
      );
    }
  });
  ring(1.62, -0.01, (g, sets) => {
    band(g, 3.28, 3.34, 1.28, 0.14, PAL.frame);
    dashes(g, 3.22, 0.04, 0.016, 1.42, 150, PAL.pale, (i) => i % 7 > 2);
    const kk = (D - 1.62) / D;
    for (let v = 0; v < 2; v++)
      sets.push({
        bag: shellPlate({
          r0: 3.36 * kk * 1.14,
          r1: 4.02,
          da: (TAU / 10) * 0.9,
          z: 1.46,
          k: 1.05,
          detail: 0.95,
          top: v
            ? [
                [0.3, 0.8, -0.34, 0.16, 0.085, PAL.main, KEYSTONE],
                [0.16, 0.4, 0.1, 0.38, 0.07, PAL.second, HOOK],
              ]
            : [
                [0.42, 0.9, -0.08, 0.34, 0.085, PAL.accent, HOOK],
                [0.12, 0.34, -0.38, -0.06, 0.07, PAL.main, KEYSTONE],
              ],
          seed: 61 + v * 13,
          pts: v ? KEYSTONE : HOOK,
          slope: 0.12,
          paint: v ? undefined : (x, y) => (y > 0.05 ? PAL.second : PAL.main),
        }),
        n: 5,
        step: TAU / 5,
        phase: (v * TAU) / 10,
        lift: 0.36,
        rise: 0.4,
      });
  });
  ring(2.05, 0.007, (g, sets) => {
    band(g, 4.16, 4.26, 1.76, 0.14, PAL.cast);
    boltRing(g, 4.21, 1.905, 48, 0.03, PAL.brass);
    sets.push({
      bag: shellPlate({
        r0: 4.3,
        r1: 5.05,
        da: (TAU / 9) * 0.92,
        z: 1.9,
        k: 1.2,
        detail: 0.9,
        top: [
          [0.24, 0.66, -0.32, 0.3, 0.1, PAL.main, KEYSTONE],
          [0.7, 0.92, -0.1, 0.36, 0.09, PAL.second, HOOK],
        ],
        seed: 83,
        pts: KEYSTONE,
        slope: 0.1,
      }),
      n: 9,
      phase: 0.1,
      lift: 0.5,
      rise: 0.3,
    });
  });
  // what does not turn: struts and a drum behind, seen once you leave the front
  const still = new Bag();
  for (const [r, z0, z1, n, w] of [
    [0.57, -0.95, -0.45, 8, 0.022],
    [1.31, -0.6, 0.05, 12, 0.03],
    [2.72, -0.3, 1.1, 12, 0.045],
    [3.2, 0.3, 1.5, 15, 0.05],
  ])
    for (let i = 0; i < n; i++) {
      const [x, y] = pol(r, ((i + 0.5) / n) * TAU);
      still.add(
        tube(
          [
            [x, y, z0],
            [x, y, z1],
          ],
          w,
          { seg: 2, sides: 10 },
        ),
        PAL.cast,
        none,
      );
      still.add(
        tube(
          [
            [x, y, (z0 + z1) / 2 - 0.08],
            [x, y, (z0 + z1) / 2 + 0.08],
          ],
          w * 1.5,
          { seg: 2, sides: 10 },
        ),
        PAL.frame,
        none,
      );
    }
  for (const [r, z] of [
    [0.57, -0.95],
    [1.31, -0.6],
    [2.72, -0.3],
    [3.2, 0.3],
  ])
    band(still, r - 0.04, r + 0.04, z - 0.08, 0.1, PAL.frame);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + 0.3,
      p = (r, z) => [...pol(r, a), z];
    still.add(
      tube([p(0.45, -1.1), p(1.3, -0.8), p(2.2, -0.55), p(2.72, -0.3), p(3.2, 0.3), p(4.21, 1.7)], 0.075, {
        seg: 40,
        sides: 8,
      }),
      PAL.under,
      none,
    );
  }
  for (const [r0, r1, z, T] of [
    [0.02, 0.5, -1.6, 0.6],
    [0.5, 0.62, -1.15, 0.12],
    [0.02, 0.34, -1.0, 0.18],
  ])
    band(still, r0, r1, z, T, PAL.under);
  return { rings, still };
}
