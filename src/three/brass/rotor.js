// The brass rotor: the winding weight of a self-winding watch, a heavy half moon that swings round an open movement.
// Units are free; the weight reaches 4.7. +z faces the viewer. Angles run clockwise from twelve o'clock.
import * as THREE from '../../vendor/three.module.min.js';
import { Bag, PAL, solid, stud, circle, stroke, cut, join, off, pieces, BOLT } from '../machines/panel.js';
import { tube } from '../machines/solid.js';
export const TAU = Math.PI * 2;
const none = () => [0, 0, 0];
export const pol = (r, a) => [r * Math.sin(a), r * Math.cos(a)];
const flat = (z) => (u, v, h) => [u, v, z + h];
const put = (g, loops, z, T, slot, c = Math.min(0.02, T * 0.35), L = 0.09) => {
  for (const pc of pieces(loops)) solid(g, pc, { P: flat(z), bind: none, T, c, slot, L, floor: false });
};
const disc = (g, x, y, z, r, T, slot, seg = 24) =>
  stud(
    g,
    flat(z),
    x,
    y,
    0,
    [
      [r, 0],
      [r, T * 0.7],
      [r * 0.82, T],
      [0.0001, T],
    ],
    seg,
    slot,
    none,
  );
const ringStud = (g, x, y, z, r0, r1, T, slot, seg = 40) =>
  stud(
    g,
    flat(z),
    x,
    y,
    0,
    [
      [r1, 0],
      [r1, T * 0.7],
      [r1 - (r1 - r0) * 0.2, T],
      [r0 + (r1 - r0) * 0.2, T],
      [r0, T * 0.7],
      [r0, 0],
    ],
    seg,
    slot,
    none,
  );
const band = (g, r0, r1, z, T, slot, seg = 180) => ringStud(g, 0, 0, z, r0, r1, T, slot, seg);
const screw = (g, x, y, z, r, slot = PAL.brass) => {
  stud(g, flat(z), x, y, 0, BOLT(r), 14, slot, none);
  put(
    g,
    [
      [
        [x - r * 0.45, y - r * 0.09],
        [x + r * 0.45, y - r * 0.09],
        [x + r * 0.45, y + r * 0.09],
        [x - r * 0.45, y + r * 0.09],
      ],
    ],
    z + r * 0.45,
    0.004,
    PAL.rubber,
    0.001,
    0.3,
  );
};
function gear(r, teeth, depth, rim, spokes, hub, ph = 0) {
  const out = [];
  for (let i = 0; i < teeth; i++) {
    const a = ph + (i / teeth) * TAU,
      w = TAU / teeth;
    for (const [t, q] of [
      [0, r - depth],
      [0.16, r],
      [0.46, r],
      [0.62, r - depth],
    ])
      out.push(pol(q, a + t * w));
  }
  let holes = [];
  const inner = r - depth - rim;
  if (spokes && inner > hub + 0.02)
    for (let i = 0; i < spokes; i++) {
      const a = ph + (i / spokes) * TAU,
        da = TAU / spokes,
        g0 = 0.028 / inner,
        g1 = 0.028 / hub,
        loop = [];
      for (let k = 0; k <= 10; k++) loop.push(pol(inner, a + g0 + ((da - 2 * g0) * k) / 10));
      for (let k = 10; k >= 0; k--)
        loop.push(pol(hub, a + Math.min(g1, da * 0.3) + ((da - 2 * Math.min(g1, da * 0.3)) * k) / 10));
      holes.push(loop);
    }
  return holes.length ? cut([out], holes) : [out];
}

/** A wedge of a ring from angle a0 to a1, with a radius that may change along it. */
const sector = (r0, r1, a0, a1, n = 90) => {
  const f = (r, t) => (typeof r === 'function' ? r(t) : r),
    out = [];
  for (let i = 0; i <= n; i++) out.push(pol(f(r1, i / n), a0 + ((a1 - a0) * i) / n));
  for (let i = n; i >= 0; i--) out.push(pol(f(r0, i / n), a0 + ((a1 - a0) * i) / n));
  return out;
};
const D = Math.PI / 180;

/* ---------- the train: where each wheel sits, how many teeth it has, how high it runs ---------- */
export const WHEELS = [
  { id: 'barrel', x: -1.05, y: 0.62, r: 1.36, teeth: 68, z: -0.32, spokes: 0, slot: PAL.brass },
  { id: 'second', x: 1.0, y: -0.02, r: 0.79, teeth: 39, z: -0.32, spokes: 5, slot: PAL.brass },
  { id: 'third', x: 1.36, y: -1.32, r: 0.56, teeth: 28, z: -0.32, spokes: 4, slot: PAL.tooth },
];
const ESCAPE = [0.6, -0.98];
export const BALANCE = { x: -0.42, y: -1.42, r: 0.96, z: 0.02 };

/** The weight: half a moon, thick at the rim, hung from a bearing by three curved arms. At rest it hangs straight down. */
function weight() {
  const g = new Bag(),
    lo = 92 * D,
    hi = 268 * D;
  // horns: both ends sweep in to a point
  const swell = (t) => Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** 0.42,
    inner = (t) => 3.98 - 1.02 * swell(t),
    outer = (t) => 4.1 + 0.42 * swell(t),
    body = sector(inner, outer, lo, hi);
  // a fan of leaning slots, longest in the middle
  const slots = [],
    lean = 0.075;
  for (let i = 0; i < 17; i++) {
    const t = (i + 0.5) / 17,
      a = lo + (hi - lo) * (0.1 + 0.8 * t),
      len = 0.2 + 0.62 * Math.sin(Math.PI * t) ** 0.7,
      p = [];
    for (let k = 0; k <= 8; k++) p.push(pol(3.66 - len / 2 + (len * k) / 8, a + lean * (0.5 - k / 8) * len));
    slots.push(p);
  }
  const holes = stroke(slots, 0.15, true);
  put(g, cut([body], holes), 0.42, 0.24, PAL.main, 0.05);
  // the floor behind the slots, in dark oxide, and a bright lip round each one
  put(g, off([body], -0.09), 0.36, 0.06, PAL.cast, 0.01);
  put(g, cut(off(holes, 0.035, true), holes), 0.65, 0.025, PAL.brass, 0.008);
  // a line graved just inside the edge, and a row of pin holes under the rim
  put(g, cut(off([body], -0.1), off([body], -0.125)), 0.652, 0.012, PAL.under, 0.002);
  for (let i = 0; i < 52; i++) {
    const t = 0.07 + (0.86 * i) / 51;
    disc(g, ...pol(outer(t) - 0.19, lo + (hi - lo) * t), 0.652, 0.022, 0.01, i % 4 ? PAL.under : PAL.pale, 10);
  }
  // the heavy rim, a second metal keyed on in five lengths
  put(g, [sector(4.3, 4.66, 107 * D, 253 * D, 120)], 0.32, 0.3, PAL.cast, 0.02);
  for (let i = 0; i < 5; i++) {
    const a0 = (107 + i * 29.3) * D,
      a1 = a0 + 28.8 * D;
    put(g, [sector(4.36, 4.7, a0, a1, 24)], 0.3, 0.5, PAL.pale, 0.06);
    put(g, [sector(4.43, 4.47, a0 + 0.05, a1 - 0.05, 24)], 0.79, 0.02, PAL.frame, 0.006);
    for (const a of [a0 + 0.045, a1 - 0.045]) screw(g, ...pol(4.6, a), 0.8, 0.05, PAL.frame);
  }
  // a graved scale along the inner edge
  for (let i = 0; i <= 60; i++) {
    const t = 0.14 + (0.72 * i) / 60,
      a = lo + (hi - lo) * t,
      r = inner(t) + 0.07;
    put(g, [sector(r, r + (i % 5 ? 0.06 : 0.12), a - 0.0035, a + 0.0035, 1)], 0.655, 0.014, PAL.under, 0.002);
  }
  // arms
  const arm = (a, bend, w) => {
    const p = [];
    for (let k = 0; k <= 14; k++) p.push(pol(0.5 + (2.75 * k) / 14, a + bend * Math.sin((Math.PI * k) / 14)));
    return stroke([p], w, true);
  };
  let arms = join(arm(128 * D, 0.2, 0.3), arm(232 * D, -0.2, 0.3));
  arms = join(arms, arm(180 * D, 0, 0.2));
  arms = join(arms, [circle(0, 0, 0.78, 60)]);
  put(g, cut(arms, [circle(0, 0, 0.44, 48)]), 0.4, 0.17, PAL.main, 0.045);
  put(g, off(cut(arms, [circle(0, 0, 0.8, 48)]), -0.075), 0.565, 0.02, PAL.cast, 0.006);
  for (const a of [128, 180, 232]) screw(g, ...pol(3.14, a * D), 0.66, 0.075, PAL.frame);
  // bearing: steel race and seven rubies
  band(g, 0.44, 0.52, 0.57, 0.07, PAL.pale, 60);
  band(g, 0.2, 0.27, 0.57, 0.07, PAL.pale, 48);
  for (let i = 0; i < 7; i++) ruby(g, ...pol(0.355, (i / 7) * TAU), 0.52, 0.066);
  return g;
}
function ruby(g, x, y, z, r) {
  stud(
    g,
    flat(z),
    x,
    y,
    0,
    [
      [r, 0],
      [r * 0.96, r * 0.5],
      [r * 0.7, r * 0.86],
      [0.0001, r],
    ],
    20,
    PAL.accent,
    none,
  );
}
/** A jewel in its gold setting. */
const jewel = (g, x, y, z, r) => {
  ringStud(g, x, y, z, r, r * 1.6, r * 0.45, PAL.brass, 30);
  ruby(g, x, y, z, r);
};

/** What stands still: a plate shaped only by what it has to carry, and the bridges over the wheels. */
function movement() {
  const g = new Bag();
  let plate = [circle(0, 0, 1.0, 60)];
  for (const w of WHEELS) plate = join(plate, [circle(w.x, w.y, w.r + 0.2, 90)]);
  plate = join(plate, [circle(BALANCE.x, BALANCE.y, BALANCE.r + 0.16, 80)]);
  plate = off(off(plate, 0.22, true), -0.22, true); // fillets where two circles meet
  const windows = [
    [circle(1.0, -0.02, 0.5, 50)],
    [circle(BALANCE.x, BALANCE.y, 0.74, 60)],
    [circle(1.36, -1.32, 0.3, 40)],
  ].flat();
  put(g, cut(plate, windows), -0.62, 0.2, PAL.second, 0.05);
  put(g, cut(off(plate, -0.06), off(plate, -0.1)), -0.425, 0.015, PAL.brass, 0.004);
  put(g, plate, -0.8, 0.16, PAL.cast, 0.03);
  // feet and blued screws round the edge
  for (const [x, y] of [
    [-2.36, 1.12],
    [-1.9, -0.55],
    [-0.1, 1.72],
    [1.72, 0.55],
    [1.98, -1.62],
    [0.62, -2.02],
    [-1.32, -2.02],
  ]) {
    disc(g, x, y, -0.44, 0.17, 0.05, PAL.second, 30);
    screw(g, x, y, -0.4, 0.105, PAL.frame);
  }
  // bridges: one over the train, one finger for the balance
  const [A, B, C] = WHEELS;
  let train = stroke(
    [
      [
        [A.x - 0.95, A.y + 0.72],
        [A.x, A.y],
        [B.x, B.y],
        [C.x, C.y],
        [C.x + 0.5, C.y - 0.32],
      ],
    ],
    0.42,
    true,
  );
  train = join(train, [circle(A.x, A.y, 0.46, 50)]);
  train = join(train, [circle(B.x, B.y, 0.3, 40)]);
  train = off(off(train, 0.16, true), -0.16, true);
  put(g, train, -0.12, 0.16, PAL.second, 0.045);
  const cock = join(
    stroke(
      [
        [
          [-1.72, -1.9],
          [-1.1, -1.72],
          [BALANCE.x, BALANCE.y],
        ],
      ],
      0.3,
      true,
    ),
    [circle(BALANCE.x, BALANCE.y, 0.24, 40)],
  );
  put(g, off(off(cock, 0.1, true), -0.1, true), 0.2, 0.13, PAL.second, 0.04);
  disc(g, -1.6, -1.86, -0.44, 0.2, 0.66, PAL.second, 30);
  jewel(g, BALANCE.x, BALANCE.y, 0.33, 0.085);
  jewel(g, B.x, B.y, 0.04, 0.09);
  jewel(g, C.x, C.y, 0.04, 0.075);
  screw(g, A.x - 0.95, A.y + 0.72, 0.04, 0.12, PAL.frame);
  screw(g, C.x + 0.5, C.y - 0.32, 0.04, 0.1, PAL.frame);
  screw(g, -1.6, -1.86, 0.33, 0.1, PAL.frame);
  // the escape wheel between the train and the balance, and its fork
  const teeth = [];
  for (let i = 0; i < 15; i++)
    for (const [t, q] of [
      [0, 0.25],
      [0.55, 0.36],
      [0.66, 0.36],
      [0.7, 0.25],
    ])
      teeth.push(pol(q, ((i + t) / 15) * TAU).map((v, k) => v + ESCAPE[k]));
  put(g, cut([teeth], [circle(...ESCAPE, 0.17, 30)]), -0.34, 0.05, PAL.pale, 0.01);
  put(
    g,
    stroke(
      [
        [
          [ESCAPE[0] - 0.2, ESCAPE[1]],
          [ESCAPE[0] + 0.2, ESCAPE[1]],
        ],
        [
          [ESCAPE[0], ESCAPE[1] - 0.2],
          [ESCAPE[0], ESCAPE[1] + 0.2],
        ],
      ],
      0.05,
    ),
    -0.34,
    0.05,
    PAL.pale,
    0.01,
  );
  jewel(g, ...ESCAPE, -0.28, 0.05);
  // a register to set the spring by
  for (let i = 0; i < 13; i++) {
    const a = 3.9 + i * 0.075;
    put(
      g,
      [
        sector(BALANCE.r + 0.05, BALANCE.r + (i % 3 ? 0.1 : 0.14), a - 0.008, a + 0.008, 1).map(([x, y]) => [
          x + BALANCE.x,
          y + BALANCE.y,
        ]),
      ],
      -0.42,
      0.014,
      PAL.under,
      0.002,
    );
  }
  // the post the weight turns on
  disc(g, 0, 0, -0.42, 0.3, 0.72, PAL.second, 40);
  band(g, 0.0001, 0.19, 0.5, 0.16, PAL.brass, 40);
  screw(g, 0, 0, 0.66, 0.13, PAL.frame);
  return g;
}
function wheel(w) {
  const g = new Bag(),
    p = TAU / w.teeth;
  put(g, gear(w.r + 0.045, w.teeth, 0.09, w.spokes ? 0.11 : 0.2, w.spokes, 0.17, -0.31 * p), 0, 0.09, w.slot, 0.014);
  if (!w.spokes) {
    // the barrel: a closed drum with its ratchet on top
    band(g, 0.0001, w.r - 0.16, 0.09, 0.05, PAL.main, 90);
    band(g, w.r - 0.28, w.r - 0.23, 0.14, 0.015, PAL.cast, 90);
    put(g, gear(0.62, 30, 0.07, 0.2, 0, 0.2), 0.14, 0.05, PAL.frame, 0.01);
    for (let i = 0; i < 3; i++) screw(g, ...pol(0.86, (i / 3) * TAU + 0.4), 0.14, 0.07, PAL.frame);
  } else band(g, 0.0001, 0.12, 0.09, 0.05, PAL.pale, 24);
  return g;
}
/** The balance: a rim with weights on two arms. */
function balance() {
  const g = new Bag(),
    r = BALANCE.r;
  band(g, r - 0.11, r - 0.01, 0, 0.09, PAL.brass, 110);
  put(g, stroke([[pol(r - 0.06, 0.5), pol(r - 0.06, 0.5 + Math.PI)]], 0.1, true), 0.015, 0.06, PAL.brass, 0.014);
  for (let i = 0; i < 12; i++) disc(g, ...pol(r - 0.06, (i / 12) * TAU + 0.24), 0.09, 0.042, 0.03, PAL.pale, 14);
  disc(g, 0, 0, 0.06, 0.1, 0.06, PAL.frame, 24);
  return g;
}
/** The hairspring, wound flat. It breathes with the balance, so it is its own mesh. */
export function hairspring() {
  const p = [];
  for (let i = 0; i <= 190; i++) {
    const t = i / 190;
    p.push([...pol(0.1 + 0.46 * t, t * TAU * 6.5), 0]);
  }
  return tube(p, 0.0085, { seg: 620, sides: 5 });
}
export const parts = () => ({ weight: weight(), movement: movement(), balance: balance(), wheels: WHEELS.map(wheel) });
/** The clockwise angle that lets wheel b mesh with wheel a when a stands at angle A. */
export function mesh(a, b, A) {
  const f = Math.atan2(b.x - a.x, b.y - a.y);
  return f + Math.PI - Math.PI / b.teeth + ((f - A) * a.teeth) / b.teeth;
}
