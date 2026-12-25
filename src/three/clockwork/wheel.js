// The front of the machine: the glass orb and its iris, the dial, the planetary train, and the wheel that carries fourteen records.
import {
  pieces,
  Bag,
  PAL,
  solid,
  cut,
  join,
  off,
  stroke,
  circle,
  TAU,
  pol,
  flat,
  none,
  put,
  disc,
  ringStud,
  band,
  screw,
  at,
  poly,
  rrect,
  gear,
  lathe,
  pipe,
  rod,
  plain,
  mirrored,
  THREE,
} from './kit.js';
export const N = 14,
  POD = 3.66;
// One module for the whole train, so the teeth really engage: sun 126, seven planets of 14, ring 154.
const m = 2.98 / 77;
export const TRAIN = {
  sun: 126,
  planet: 14,
  ring: 154,
  planets: 7,
  carrier: m * 70,
  rim: 160,
  rimR: 3.2,
  pinion: 20,
  pinionAt: 2.12,
};
export const R = 1.72; // the glass

// an iris blade: an arc as long as the opening is wide, hung from one end
const BL = 1.55,
  BW = 0.17,
  SPAN = TAU / 6;
function blade() {
  const g = new Bag(),
    a = [],
    b = [];
  for (let i = 0; i <= 14; i++) {
    const t = (i / 14) * SPAN,
      w = BW * (1 - 0.75 * (i / 14) ** 5),
      [x0, y0] = pol(BL + w, t),
      [x1, y1] = pol(BL - w, t);
    a.push([x0, y0 - BL]);
    b.unshift([x1, y1 - BL]);
  }
  put(g, [[...a, ...b]], 0, 0.014, PAL.main, 0.006, 0.12);
  screw(g, 0.03, 0, 0.014, 0.035);
  return g;
}

// a claw drawn flat and laid on the glass; its origin is the hinge on the bezel
function claw() {
  const g = new Bag(),
    S = (u, v, h) => {
      const t = Math.PI / 2 - v,
        r = R + 0.035 + h,
        w = u / Math.max(0.35, Math.sin(t));
      return [r * Math.sin(t) * Math.sin(w), r * Math.sin(t) * Math.cos(w) - R, r * Math.cos(t)];
    };
  const lay = (loops, h0, T, slot, c = 0.012) => solid(g, loops, { P: S, bind: none, h0, T, c, slot, L: 0.06 });
  const out = [
      [-0.3, 0.02],
      [0.3, 0.02],
      [0.27, 0.2],
      [0.13, 0.3],
      [0.1, 0.5],
      [0, 0.72],
      [-0.1, 0.5],
      [-0.13, 0.3],
      [-0.27, 0.2],
    ],
    win = [
      [-0.17, 0.08],
      [0.17, 0.08],
      [0.15, 0.16],
      [0.05, 0.24],
      [0, 0.46],
      [-0.05, 0.24],
      [-0.15, 0.16],
    ];
  for (const w of pieces(cut([out], [win]))) lay(w, 0, 0.045, PAL.main, 0.016);
  for (const w of pieces(cut(off([win], 0.03), [win]))) lay(w, 0.045, 0.014, PAL.frame, 0.005);
  lay([win], -0.005, 0.015, PAL.under, 0.004);
  lay(
    [
      [
        [-0.012, 0.09],
        [0.012, 0.09],
        [0.006, 0.42],
        [-0.006, 0.42],
      ],
    ],
    0.01,
    0.018,
    PAL.frame,
    0.004,
  );
  rod(g, [-0.24, 0.03, 0], [0.24, 0.03, 0], 0.05, PAL.brass);
  for (const x of [-0.27, 0.27]) rod(g, [x - 0.03, 0.03, 0], [x + 0.03, 0.03, 0], 0.068, PAL.frame);
  return g;
}
function pod() {
  const g = new Bag();
  ringStud(g, 0, 0, -0.14, 0.0, 0.262, 0.3, PAL.tooth, 40);
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * TAU;
    put(
      g,
      [
        poly(at(0.262, a), [
          [-0.012, -0.012],
          [0.012, -0.012],
          [0.012, 0.014],
          [-0.012, 0.014],
        ]),
      ],
      -0.1,
      0.18,
      PAL.brass,
      0.004,
    );
  }
  ringStud(g, 0, 0, 0.12, 0.205, 0.3, 0.12, PAL.main, 44);
  ringStud(g, 0, 0, 0.2, 0.2, 0.222, 0.05, PAL.frame, 40);
  for (let i = 0; i < 3; i++) {
    const F = at(0.265, (i / 3) * TAU);
    put(g, [poly(F, rrect(-0.055, -0.05, 0.055, 0.065, 0.012))], 0.2, 0.06, PAL.pale, 0.012);
    screw(g, ...F(0, 0.01), 0.26, 0.026);
  }
  return g;
}
const J = [0.2, -0.4];
export const JAW = J;
// half of the cradle that holds a pod
function jaw() {
  const g = new Bag(),
    arc = [];
  for (let i = 0; i <= 12; i++) {
    const a = 2.55 - (i / 12) * 1.55;
    arc.push(pol(0.345, a));
  }
  put(g, stroke([arc], 0.085, false), 0.0, 0.14, PAL.main, 0.022, 0.06);
  put(
    g,
    [
      [
        [0.12, -0.42],
        [0.27, -0.42],
        [0.3, -0.26],
        [0.17, -0.26],
      ],
    ],
    -0.02,
    0.17,
    PAL.main,
    0.02,
  );
  const tip = pol(0.345, 0.98);
  put(
    g,
    [
      [
        [tip[0] - 0.06, tip[1] - 0.06],
        [tip[0] + 0.06, tip[1] - 0.02],
        [tip[0] + 0.035, tip[1] + 0.15],
        [tip[0] - 0.04, tip[1] + 0.06],
      ],
    ],
    0.0,
    0.17,
    PAL.frame,
    0.02,
  );
  screw(g, J[0], J[1] + 0.03, 0.15, 0.04);
  return g;
}
function seat() {
  const g = new Bag();
  put(
    g,
    [
      [
        [-0.34, -0.52],
        [0.34, -0.52],
        [0.28, -0.36],
        [0.12, -0.3],
        [-0.12, -0.3],
        [-0.28, -0.36],
      ],
    ],
    -0.06,
    0.12,
    PAL.second,
    0.02,
  );
  put(
    g,
    cut(
      [
        [
          [-0.3, -0.5],
          [0.3, -0.5],
          [0.25, -0.38],
          [-0.25, -0.38],
        ],
      ],
      [
        [
          [-0.26, -0.48],
          [0.26, -0.48],
          [0.22, -0.4],
          [-0.22, -0.4],
        ],
      ],
    ),
    0.06,
    0.015,
    PAL.frame,
    0.004,
  );
  return g;
}

export function build() {
  const parts = [],
    part = (layer, z, o = {}) => {
      const bag = new Bag();
      parts.push({ bag, z, layer, copies: [{ x: 0, y: 0, rot: 0, a: 0 }], ...o });
      return bag;
    };
  const around = (bag, layer, z, n, r, ph = 0, o = {}) =>
    parts.push({
      bag,
      z,
      layer,
      copies: Array.from({ length: n }, (_, i) => {
        const a = ph + (i / n) * TAU,
          [x, y] = pol(r, a);
        return { x, y, rot: -a, a };
      }),
      ...o,
    });
  let g;
  // ---- the wheel of records ----
  g = part(2, -0.1, { id: 'ring' });
  put(
    g,
    cut(
      [circle(0, 0, 3.32, 220)],
      [
        gear(2.98 + m * 0.95, TRAIN.ring, m * 1.9, 0, 0, 0)[0]
          .slice()
          .reverse(),
      ],
    ),
    0,
    0.14,
    PAL.main,
    0.018,
    0.12,
  );
  band(g, 3.075, 3.1, 0.14, 0.02, PAL.frame, 200);
  band(g, 3.285, 3.31, 0.14, 0.02, PAL.frame, 200);
  for (let i = 0; i < N; i++) {
    const a0 = ((i + 0.22) / N) * TAU,
      a1 = ((i + 0.78) / N) * TAU,
      L = [];
    for (let k = 0; k <= 10; k++) L.push(pol(3.255, a0 + ((a1 - a0) * k) / 10));
    for (let k = 10; k >= 0; k--) L.push(pol(3.125, a0 + ((a1 - a0) * k) / 10));
    put(g, [L], 0.14, 0.008, PAL.under, 0.003);
    for (const t of [0.3, 0.42, 0.5, 0.58, 0.7])
      disc(
        g,
        ...pol(3.19, ((i + t) / N) * TAU),
        0.145,
        t === 0.5 ? 0.032 : 0.014,
        0.018,
        PAL.brass,
        t === 0.5 ? 6 : 10,
      );
  }
  g = part(1, -0.3, { id: 'ring' });
  put(
    g,
    cut(gear(TRAIN.rimR + 0.035, TRAIN.rim, 0.075, 0, 0, 0), [circle(0, 0, 3.06, 180)]),
    0,
    0.1,
    PAL.brass,
    0.012,
    0.12,
  );
  around(seat(), 2, -0.04, N, POD, 0, { id: 'seat' });
  around(jaw(), 2, 0.0, N, POD, 0, { id: 'jawR' });
  around(mirrored(jaw()), 2, 0.0, N, POD, 0, { id: 'jawL' });
  around(pod(), 3, 0.0, N, POD, 0, { id: 'pod' });
  // ---- the planetary train ----
  {
    const pr = m * 7,
      bag = new Bag();
    put(bag, gear(pr + m * 0.85, TRAIN.planet, m * 1.8, 0, 0, 0), 0, 0.12, PAL.brass, 0.012, 0.1);
    disc(bag, 0, 0, 0.12, 0.165, 0.02, PAL.under, 28);
    ringStud(bag, 0, 0, 0.12, 0.15, 0.185, 0.035, PAL.main, 28);
    screw(bag, 0, 0, 0.14, 0.06);
    for (let i = 0; i < 3; i++) disc(bag, ...pol(0.105, (i / 3) * TAU), 0.14, 0.018, 0.012, PAL.frame, 8);
    around(bag, 2, -0.08, TRAIN.planets, TRAIN.carrier, TAU / 14, { id: 'planet' });
  }
  g = part(1, -0.24);
  band(g, 2.67, 2.75, 0, 0.05, PAL.second, 160);
  for (let i = 0; i < 7; i++) disc(g, ...pol(TRAIN.carrier, ((i + 0.5) / 7) * TAU), 0, 0.13, 0.13, PAL.main, 24);
  for (let i = 0; i < 7; i++) screw(g, ...pol(TRAIN.carrier, (i / 7) * TAU), 0.05, 0.07);
  g = part(3, -0.1, { id: 'sun' });
  put(
    g,
    cut(gear(m * 63 + m * 0.85, TRAIN.sun, m * 1.8, 0, 0, 0), [circle(0, 0, 2.2, 140)]),
    0,
    0.12,
    PAL.tooth,
    0.012,
    0.12,
  );
  // ---- the dial ----
  g = part(4, 0.0);
  band(g, 1.98, 2.36, -0.02, 0.05, PAL.second, 200);
  band(g, 2.335, 2.375, 0, 0.075, PAL.main, 200);
  band(g, 1.96, 2.0, 0, 0.075, PAL.main, 200);
  band(g, 2.128, 2.14, 0.03, 0.02, PAL.frame, 200);
  // ---- the triangle hand: three arrowheads on a ring ----
  {
    g = part(5, 0.085, { id: 'hand' });
    const T = (r) => [0, 1, 2].map((i) => pol(r, TAU / 6 + (i * TAU) / 3)),
      ring = [circle(0, 0, 1.985, 160)],
      hole = [circle(0, 0, 1.93, 160)];
    let V = cut(cut([T(2.9)], [T(2.52)]), ring);
    V = cut(join(V, ring), hole);
    put(g, V, 0, 0.075, PAL.main, 0.026, 0.09);
    for (let i = 0; i < 3; i++) {
      const F = at(0, TAU / 6 + (i * TAU) / 3);
      put(
        g,
        [
          poly(F, [
            [0, 2.3],
            [0.055, 2.18],
            [0, 2.02],
            [-0.055, 2.18],
          ]),
        ],
        0,
        0.06,
        PAL.frame,
        0.018,
      );
      put(
        g,
        stroke(
          [
            poly(F, [
              [0, 2.0],
              [0, 2.36],
            ]),
          ],
          0.022,
        ),
        0,
        0.045,
        PAL.main,
        0.006,
      );
      disc(g, ...F(0, 2.72), 0.075, 0.036, 0.03, PAL.pale, 14);
    }
  }
  // ---- the orb and its gimbal ----
  g = part(6, -0.06, { id: 'gimbal', tilt: 0.45 });
  band(g, 1.865, 1.925, 0, 0.12, PAL.brass, 180);
  for (const s of [-1, 1]) {
    rod(g, [s * 1.8, 0, 0.06], [s * 1.99, 0, 0.06], 0.055, PAL.pale);
    for (let i = 0; i < 24; i++) screw(g, ...pol(1.895, ((i + 0.5) / 24) * TAU), 0.12, 0.02);
  }
  g = part(7, -0.1, { tilt: 1 });
  band(g, 1.7, 1.83, 0, 0.2, PAL.main, 200);
  band(g, 1.735, 1.755, 0.2, 0.02, PAL.frame, 200);
  for (let i = 0; i < 72; i++)
    put(
      g,
      [
        poly(at(1.79, (i / 72) * TAU), [
          [-0.012, -0.024],
          [0.012, -0.024],
          [0.012, 0.024],
          [-0.012, 0.024],
        ]),
      ],
      0.19,
      0.022,
      i % 6 ? PAL.cast : PAL.frame,
      0.004,
    );
  band(g, 1.4, 1.7, -0.02, 0.06, PAL.second, 160);
  for (let i = 0; i < 26; i++) screw(g, ...pol(1.64, (i / 26) * TAU), 0.04, 0.022);
  around(blade(), 7, 0.13, 26, BL, 0, { id: 'blade', tilt: 1, dim: true });
  around(claw(), 8, 0.03, 3, R, 0, { id: 'claw', tilt: 1 });
  // the bowl behind the glass, dark with gold ribs
  g = part(6, 0, { tilt: 1 });
  {
    const prof = [[1.8, -0.08]];
    for (let i = 0; i <= 14; i++) {
      const t = ((i / 14) * TAU) / 4;
      prof.push([1.78 * Math.cos(t), -0.1 - 1.42 * Math.sin(t)]);
    }
    prof.push([0, -1.45], [1.6, -0.1]);
    lathe(g, prof, PAL.under, { axis: 'z', seg: 72 });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU,
        pts = [];
      for (let k = 0; k <= 10; k++) {
        const t = (k / 10) * 1.35;
        pts.push([...pol(1.79 * Math.cos(t), a + 0.1 * Math.sin((k / 10) * TAU)), -0.1 - 1.43 * Math.sin(t)]);
      }
      pipe(g, pts, 0.028, PAL.main, 40, 8);
    }
    for (const t of [0.45, 0.95])
      lathe(
        g,
        [
          [1.8 * Math.cos(t), -0.06 - 1.43 * Math.sin(t)],
          [1.8 * Math.cos(t) + 0.02, -0.1 - 1.43 * Math.sin(t)],
          [1.8 * Math.cos(t), -0.14 - 1.43 * Math.sin(t)],
          [1.72 * Math.cos(t), -0.1 - 1.4 * Math.sin(t)],
        ],
        PAL.main,
        { axis: 'z', seg: 72 },
      );
    lathe(
      g,
      [
        [0, -1.42],
        [0.42, -1.42],
        [0.46, -1.5],
        [0.3, -1.62],
        [0.16, -1.66],
        [0.16, -1.8],
        [0, -1.8],
      ],
      PAL.brass,
      { axis: 'z', seg: 40 },
    );
  }
  // ---- the loader at twelve o'clock ----
  g = part(8, 0.16);
  put(
    g,
    [
      [
        [-0.34, 2.0],
        [0.34, 2.0],
        [0.4, 2.12],
        [0.32, 2.44],
        [0.24, 2.52],
        [-0.24, 2.52],
        [-0.32, 2.44],
        [-0.4, 2.12],
      ],
    ],
    0,
    0.14,
    PAL.main,
    0.035,
    0.07,
  );
  put(
    g,
    [
      [
        [-0.09, 2.05],
        [0.09, 2.05],
        [0.09, 2.46],
        [-0.09, 2.46],
      ],
    ],
    0.14,
    0.01,
    PAL.rubber,
    0.003,
  );
  for (const x of [-1, 1]) {
    put(
      g,
      [
        [
          [x * 0.3, 2.14],
          [x * 0.14, 2.08],
          [x * 0.14, 2.4],
          [x * 0.25, 2.38],
        ],
      ],
      0.14,
      0.012,
      PAL.under,
      0.004,
    );
    rod(g, [x * 0.2, 2.42, 0.1], [x * 0.2, 2.92, 0.1], 0.075, PAL.main, 20);
    for (const y of [2.44, 2.66, 2.88]) rod(g, [x * 0.2, y, 0.1], [x * 0.2, y + 0.05, 0.1], 0.092, PAL.frame, 20);
    screw(g, x * 0.31, 2.1, 0.14, 0.032);
  }
  put(
    g,
    [
      [
        [0, 1.8],
        [0.095, 1.965],
        [-0.095, 1.965],
      ],
    ],
    0.1,
    0.05,
    PAL.accent,
    0.012,
  );
  for (const y of [2.06, 2.5]) rod(g, [0, y, 0.19], [0, y + 0.06, 0.19], 0.085, PAL.brass, 20);
  g = part(8, 0.16, { id: 'plunger' });
  for (const x of [-1, 1]) rod(g, [x * 0.2, 2.55, 0.1], [x * 0.2, 3.12, 0.1], 0.04, PAL.pale, 14);
  put(
    g,
    [
      [
        [-0.3, 3.06],
        [0.3, 3.06],
        [0.34, 3.16],
        [0.27, 3.3],
        [0.18, 3.21],
        [-0.18, 3.21],
        [-0.27, 3.3],
        [-0.34, 3.16],
      ],
    ],
    0.05,
    0.12,
    PAL.main,
    0.028,
    0.06,
  );
  rod(g, [0, 3.02, 0.19], [0, 3.2, 0.19], 0.085, PAL.brass, 20);
  for (const x of [-0.24, 0.24]) screw(g, x, 3.13, 0.17, 0.03);
  // ---- slow wheels seen through the open work ----
  {
    const bag = new Bag();
    put(bag, gear(0.52, 30, 0.06, 0.06, 5, 0.12), 0, 0.07, PAL.tooth, 0.012, 0.12);
    disc(bag, 0, 0, 0.07, 0.09, 0.05, PAL.main, 18);
    around(bag, 0, -0.62, 7, 2.72, 0, { id: 'slow' });
  }
  // ---- the frame behind ----
  g = part(0, -0.98);
  put(g, cut([circle(0, 0, 2.92, 160)], [circle(0, 0, 2.5, 160)]), 0, 0.16, PAL.main, 0.03, 0.14);
  band(g, 2.68, 2.74, 0.16, 0.02, PAL.under, 160);
  for (let i = 0; i < 7; i++) {
    rod(
      g,
      [...pol(TRAIN.carrier, ((i + 0.5) / 7) * TAU), 0.1],
      [...pol(TRAIN.carrier, ((i + 0.5) / 7) * TAU), 0.8],
      0.06,
      PAL.pale,
    );
    rod(g, [...pol(2.72, (i / 7) * TAU), 0.1], [...pol(2.72, (i / 7) * TAU), 0.4], 0.045, PAL.pale);
  }
  return parts;
}
