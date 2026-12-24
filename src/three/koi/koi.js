// Longfin Koi. By hand: a deep fish body on a ten-joint spine; the drawing's long plate is its back, the swept shapes are fins with a web behind them.
import { DRAWING as D } from './koi-drawing.js';
import { toXZ, tube, turned, soften } from './solid.js';
import {
  Bag,
  PAL,
  armour,
  solid,
  stud,
  swell,
  region,
  cut,
  off,
  crisp,
  circle,
  both,
  stroke,
  BOLT,
  rng,
} from './panel.js';
import { trunk, loft, spine, ribs, loom } from './body.js';
import { Rig, chain, one } from './rig.js';
const L = (p, i = 0, m = 1) => toXZ(D[p][i], m),
  KN = [0.75, 1.35, 1.95, 2.55, 3.15, 3.75, 4.35, 4.95, 5.55, 6.05],
  SP = KN.map((_, i) => 's' + i),
  sm = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
export const rig = new Rig([
  ...SP.map((n, i) => [
    n,
    i === 3 ? null : i < 3 ? SP[i + 1] : SP[i - 1],
    [0, 0, i < 3 ? (KN[i] + KN[i + 1]) / 2 : i === 3 ? 2.2 : (KN[i] + KN[i - 1]) / 2],
  ]).sort(
    (a, b) =>
      (a[1] === null ? -1 : b[1] === null ? 1 : 0) ||
      (+a[0][1] < 3 && +b[0][1] < 3 ? +b[0][1] - +a[0][1] : +a[0][1] - +b[0][1]),
  ),
  ...[1, -1].flatMap((m) => {
    const s = m > 0 ? 'R' : 'L';
    return [
      ['p1' + s, 's1', [m * 0.46, -0.04, 1.75]],
      ['p2' + s, 'p1' + s, [m * 1.05, -0.08, 2.0]],
      ['p3' + s, 'p2' + s, [m * 1.75, -0.1, 2.35]],
      ['v1' + s, 's4', [m * 0.24, -0.1, 3.2]],
      ['v2' + s, 'v1' + s, [m * 0.55, -0.15, 3.6]],
      ['t1' + s, 's8', [m * 0.12, 0, 5.3]],
      ['t2' + s, 't1' + s, [m * 0.35, 0, 6.1]],
      ['t3' + s, 't2' + s, [m * 0.75, 0, 6.6]],
    ];
  }),
  ['jaw', 's0', [0, -0.12, 0.75]],
  ['d1', 's3', [0, 0.45, 2.3]],
]);
const id = (n) => rig.id(n),
  soft = chain(SP.map(id), KN, (x, y, z) => z),
  side = (x) => (x > 0 ? 'R' : 'L');
const pect = {
  R: chain([id('s1'), id('p1R'), id('p2R'), id('p3R')], [0.4, 0.62, 1.45, 2.15], (x) => x),
  L: chain([id('s1'), id('p1L'), id('p2L'), id('p3L')], [0.4, 0.62, 1.45, 2.15], (x) => -x),
};
const pelv = {
  R: chain([id('s4'), id('v1R'), id('v2R')], [0.16, 0.34, 0.75], (x) => x),
  L: chain([id('s4'), id('v1L'), id('v2L')], [0.16, 0.34, 0.75], (x) => -x),
};
const tail = {
  R: chain([id('s8'), id('t1R'), id('t2R'), id('t3R')], [5.05, 5.6, 6.3, 6.95], (x, y, z) => z),
  L: chain([id('s8'), id('t1L'), id('t2L'), id('t3L')], [5.05, 5.6, 6.3, 6.95], (x, y, z) => z),
};
const B = trunk([
  [0.2, 0.09, 0.05, 0.06, -0.02],
  [0.42, 0.22, 0.15, 0.15, 0.0],
  [0.8, 0.37, 0.31, 0.29, 0.0],
  [1.3, 0.47, 0.44, 0.4, 0.0],
  [1.9, 0.5, 0.5, 0.45, 0.0],
  [2.6, 0.44, 0.47, 0.42, 0.0],
  [3.4, 0.32, 0.36, 0.32, 0.0],
  [4.2, 0.21, 0.24, 0.21, 0.0],
  [5.0, 0.14, 0.17, 0.15, 0.0],
  [5.6, 0.1, 0.13, 0.11, 0.0],
  [6.02, 0.05, 0.06, 0.05, 0.0],
]);
export const info = {
  name: 'Longfin Koi',
  length: 7.0,
  centre: 3.65,
  swims: true,
  wide: 5.2,
  veinRoot: [
    [0.46, 1.75],
    [0.2, 3.2],
    [0.1, 5.3],
  ],
};
// the web behind each fin: hand-set outlines that take in the drawn blade
const WEB = {
  p: [
    [0.4, 1.34],
    [0.62, 1.36],
    [0.98, 1.6],
    [1.4, 1.98],
    [1.86, 2.18],
    [2.22, 2.42],
    [2.62, 3.0],
    [2.74, 3.6],
    [2.46, 3.62],
    [2.2, 3.92],
    [1.92, 3.8],
    [1.62, 4.1],
    [1.34, 3.9],
    [1.06, 4.04],
    [0.84, 3.66],
    [0.58, 3.3],
    [0.4, 2.5],
  ],
  v: [
    [0.14, 2.96],
    [0.4, 3.02],
    [0.74, 3.02],
    [0.9, 3.4],
    [0.92, 3.9],
    [0.98, 4.36],
    [0.72, 4.22],
    [0.56, 4.5],
    [0.36, 4.2],
    [0.12, 3.7],
  ],
  t: [
    [0.05, 5.0],
    [0.24, 5.1],
    [0.34, 5.5],
    [0.36, 6.0],
    [0.7, 6.28],
    [1.12, 6.34],
    [1.46, 6.56],
    [1.86, 6.98],
    [1.52, 6.98],
    [1.3, 7.24],
    [1.02, 7.14],
    [0.76, 7.42],
    [0.54, 7.2],
    [0.32, 7.38],
    [0.19, 6.7],
    [0.06, 6.12],
  ],
};
const PY = (x, z) => -0.05 - 0.1 * Math.max(0, x - 0.45) - 0.02 * Math.sin(x * 3),
  VY = (x) => -0.1 - 0.42 * Math.max(0, x - 0.2),
  TY = (x, z) => 0.0 + 0.03 * Math.sin(x * 3.5);
export function guts() {
  const g = new Bag(),
    skin = new Bag(),
    web = new Bag(),
    halo = [];
  loft(skin, B, soft, { NZ: 170, grow: 0.985 });
  spine(
    g,
    B,
    soft,
    [0.95, 1.25, 1.55, 1.85, 2.15, 2.45, 2.75, 3.05, 3.35, 3.65, 3.95, 4.25, 4.55, 4.85, 5.15, 5.45, 5.72],
    0.085,
    0.3,
  );
  ribs(g, B, soft, [1.05, 1.4, 1.75, 2.1, 2.45, 2.8, 3.15, 3.5, 3.85, 4.2, 4.55, 4.9]);
  loom(g, B, soft, [-1.2, -0.7, -1.7, -2.3, 0.1, 3.04], 0.95, 5.3, 0.016);
  // a heart behind the gills, seen through the belly
  g.add(
    turned(
      [
        [0.001, -0.2],
        [0.1, -0.17],
        [0.155, -0.06],
        [0.155, 0.06],
        [0.1, 0.17],
        [0.001, 0.2],
      ],
      { axis: 'z', y: -0.06, z: 1.72, seg: 32 },
    ),
    PAL.glow,
    soft,
  );
  halo.push([0, -0.06, 1.72, 0.42, id('s2')]);
  for (const z of [1.6, 1.72, 1.84])
    g.add(
      turned(
        [
          [0.16, -0.012],
          [0.182, -0.012],
          [0.182, 0.012],
          [0.16, 0.012],
        ],
        { axis: 'z', y: -0.06, z, seg: 32 },
      ),
      PAL.brass,
      soft,
    );
  for (const m of [1, -1]) {
    const s = side(m),
      sgn = (l) => l.map(([x, z]) => [x * m, z]);
    for (const [k, P, b] of [
      ['p', (u, v, h) => [u, PY(Math.abs(u), v) + h - 0.006, v], pect[s]],
      ['v', (u, v, h) => [u, VY(Math.abs(u)) + h - 0.03, v], pelv[s]],
      ['t', (u, v, h) => [u, TY(Math.abs(u), v) + h - 0.012, v], tail[s]],
    ])
      solid(web, [sgn(soften(WEB[k], 2, 1.15))], {
        P,
        T: 0.01,
        c: 0.003,
        slot: k === 'p' ? 0 : k === 'v' ? 1 : 2,
        shade: 0.5,
        bind: b,
        floor: true,
        L: 0.09,
      });
    // fin rays: jointed struts from a shoulder drum out to the web's points
    const y = (x, z) => PY(x, z) + 0.004,
      ray = (a, b, P, bind, r) => {
        const n = 5;
        for (let i = 0; i < n; i++) {
          const p = i / n,
            q = (i + 0.86) / n,
            f = (t) => {
              const x = a[0] + (b[0] - a[0]) * t,
                z = a[1] + (b[1] - a[1]) * t + 0.1 * Math.sin(t * 3.14) * -0.5;
              return [m * x, P(x, z), z];
            };
          g.add(
            tube([f(p), f((p + q) / 2), f(q)], (t) => r * (1 - 0.7 * (p + (q - p) * t)), { seg: 5, sides: 7 }),
            i % 2 ? PAL.brass : PAL.frame,
            bind,
          );
        }
      };
    for (const e of [
      [2.68, 3.52],
      [2.2, 3.84],
      [1.9, 3.74],
      [1.62, 4.02],
      [1.08, 3.96],
      [0.66, 3.32],
    ])
      ray([0.5, 1.8], e, y, pect[s], 0.021);
    for (const e of [
      [0.94, 4.26],
      [0.56, 4.4],
      [0.34, 4.1],
    ])
      ray([0.22, 3.12], e, VY, pelv[s], 0.015);
    for (const e of [
      [1.8, 6.95],
      [1.3, 7.16],
      [0.76, 7.34],
      [0.32, 7.28],
    ])
      ray([0.12, 5.5], e, (x, z) => TY(x, z), tail[s], 0.016);
    const drum = (x, yy, z, r, b) => {
      g.add(
        turned(
          [
            [0.001, -r],
            [r * 0.8, -r],
            [r, -r * 0.7],
            [r, r * 0.7],
            [r * 0.8, r],
            [0.001, r],
          ],
          { x: m * x, y: yy, z, seg: 28 },
        ),
        PAL.frame,
        b,
      );
      g.add(
        turned(
          [
            [r * 0.001, r * 1.0],
            [r * 0.45, r * 1.0],
            [r * 0.5, r * 1.18],
            [r * 0.001, r * 1.18],
          ],
          { x: m * x, y: yy, z, seg: 20 },
        ),
        PAL.brass,
        b,
      );
    };
    drum(0.5, -0.05, 1.78, 0.095, one(id('p1' + s)));
    drum(0.22, -0.12, 3.12, 0.06, one(id('v1' + s)));
    // barbels
    for (const [a, r] of [
      [0.1, 0.014],
      [0.15, 0.01],
    ])
      g.add(
        tube(
          [
            [m * a, -0.05, 0.34],
            [m * (a + 0.12), -0.12, 0.24],
            [m * (a + 0.24), -0.2, 0.34],
            [m * (a + 0.28), -0.3, 0.52],
          ],
          (t) => r * (1.1 - 0.8 * t),
          { seg: 22, sides: 7 },
        ),
        PAL.rubber,
        one(id('jaw')),
      );
    halo.push([m * 0.46, 0.05, 6.55, 0.16, id('t3' + s)]);
  }
  // the dorsal fin: made up (the drawing is seen from above)
  {
    const o = [
        [1.78, 0.42],
        [1.98, 0.92],
        [2.26, 1.24],
        [2.7, 1.32],
        [2.84, 1.12],
        [3.22, 1.14],
        [3.36, 0.92],
        [3.74, 0.88],
        [3.72, 0.6],
        [3.4, 0.33],
        [2.6, 0.4],
      ],
      P = (u, v, h) => [h - 0.005, v, u],
      d = chain([id('s2'), id('d1')], [0.45, 0.95], (x, y) => y),
      dd = (x, y, z) => (y > 0.5 ? d(x, y, z) : soft(x, y, z));
    solid(web, [soften(o, 2, 1.0)], { P, T: 0.01, c: 0.003, slot: 3, bind: soft, floor: true, L: 0.09 });
    for (const [u, v] of [
      [2.26, 1.2],
      [2.68, 1.28],
      [3.18, 1.1],
      [3.66, 0.84],
    ])
      g.add(
        tube(
          [
            [0, 0.4, 1.8 + (u - 1.9) * 0.75],
            [0, (0.4 + v) / 2 + 0.05, (1.8 + (u - 1.9) * 0.75 + u) / 2 - 0.04],
            [0, v, u],
          ],
          (t) => 0.018 * (1 - 0.6 * t),
          { seg: 12, sides: 7 },
        ),
        PAL.frame,
        soft,
      );
  }
  halo.push([0, 0.56, 1.42, 0.26, id('s1')]);
  return { frame: g, skin, web, halo };
}
const under = (f) => (x, y, z) => {
  const b = f(x, y, z);
  return [b[0], b[1], b[2] + 2];
}; // a share of 2 or more marks a plate that drops when the armour opens
export function plates(o) {
  const g = new Bag(),
    rnd = rng(o.seed + 5),
    nz = (x, z) =>
      Math.sin(x * 3.1 + z * 2.3 + 0.6) +
      Math.sin(z * 3.7 - Math.abs(x) * 4.1 + 1.9) * 0.8 +
      Math.sin(x * 6.3 - z * 1.3) * 0.35;
  // a Showa's coat: black and red patches over white, laid panel by panel
  const coat = (x, z) => {
      const n = nz(x, z);
      return n > 0.85 ? PAL.accent : n < -0.62 ? PAL.second : PAL.main;
    },
    base = { ...o, bind: soft, paint: coat };
  const back = region([crisp(L(0, 0), 0.01)]),
    isl = [11, 12, 18].map((i) => crisp(L(0, i), 0.008)),
    sw = swell(back, 0.22, 0.045),
    lie = (l) => (u, v, h) => [u, B.top(u, v) + 0.012 + l + sw(u, v) + h, v];
  const eyes = [crisp(L(0, 3)), crisp(L(0, 4))];
  // seams by hand: gill line, shoulder, the long pair either side of the ridge, and where the back tapers
  const mir = (l) => [l, l.map(([x, z]) => [-x, z])],
    seams = [
      [
        [-0.6, 0.83],
        [-0.24, 0.8],
        [0, 0.72],
        [0.24, 0.8],
        [0.6, 0.83],
      ],
      ...mir([
        [0.1, 0.1],
        [0.13, 0.55],
        [0.3, 0.78],
      ]),
      ...mir([
        [0.46, 1.02],
        [0.52, 1.36],
        [0.44, 1.76],
      ]),
      [
        [-0.8, 1.86],
        [-0.2, 1.8],
        [0, 1.72],
        [0.2, 1.8],
        [0.8, 1.86],
      ],
      ...mir([
        [0.2, 1.8],
        [0.24, 2.4],
        [0.16, 2.9],
      ]),
      [
        [-0.7, 2.42],
        [0, 2.36],
        [0.7, 2.42],
      ],
      [
        [-0.5, 3.0],
        [0, 3.1],
        [0.5, 3.0],
      ],
      [
        [-0.5, 3.42],
        [0, 3.52],
        [0.5, 3.42],
      ],
    ];
  armour(g, cut(back, off([...isl, ...eyes], 0.012)), { ...base, P: lie(0), seams, scallop: 0.045 });
  for (const l of isl.slice(0, 2)) armour(g, [l], { ...base, P: lie(0.018), seed: o.seed + 1, k: 0.85 });
  armour(g, cut([isl[2]], [circle(0.003, 1.459, 0.125)]), {
    ...base,
    P: lie(0.026),
    seed: o.seed + 2,
    k: 0.8,
    paint: () => PAL.main,
  });
  {
    const P = lie(0.02);
    stud(
      g,
      P,
      0.003,
      1.459,
      0,
      [
        [0.112, 0],
        [0.112, 0.045],
        [0.1, 0.056],
        [0.082, 0.056],
        [0.074, 0.044],
        [0.074, 0.02],
      ],
      40,
      PAL.brass,
      soft,
    );
    stud(
      g,
      P,
      0.003,
      1.459,
      0,
      [
        [0.074, 0.02],
        [0.05, 0.044],
        [0.0001, 0.054],
      ],
      28,
      PAL.glow,
      soft,
    );
  }
  for (const m of [1, -1]) {
    const s = side(m),
      P = lie(0.0),
      hb = one(id('s0')); // eyes, in the sockets the drawing leaves
    stud(
      g,
      P,
      m * 0.212,
      0.482,
      -0.03,
      [
        [0.062, 0],
        [0.062, 0.05],
        [0.05, 0.062],
        [0.044, 0.05],
      ],
      28,
      PAL.frame,
      hb,
    );
    stud(
      g,
      P,
      m * 0.212,
      0.482,
      -0.03,
      [
        [0.046, 0.045],
        [0.03, 0.062],
        [0.0001, 0.07],
      ],
      24,
      PAL.glow,
      hb,
    );
    // flanks, made up: rows of side plates that wrap the body below the drawn back
    {
      const FP = (u, v, h) => {
          const q = B.f(v),
            a = -u / Math.max(0.12, (q[0] + q[1]) / 2) + 0.42,
            p = B.on(a, v, h + 0.008);
          return [p[0] * m, p[1], p[2]];
        },
        fl = [
          [0.0, 1.02],
          [0.3, 0.98],
          [0.52, 1.08],
          [0.56, 1.44],
          [0.36, 1.46],
          [0.33, 2.16],
          [0.54, 2.22],
          [0.5, 2.75],
          [0.4, 3.35],
          [0.27, 4.05],
          [0.18, 4.5],
          [0.02, 4.5],
          [0.0, 3.2],
        ];
      armour(g, [fl], {
        ...base,
        P: FP,
        seed: o.seed + 3,
        seams: [
          [
            [-0.1, 1.86],
            [0.7, 1.8],
          ],
          [
            [-0.1, 2.55],
            [0.7, 2.62],
          ],
          [
            [-0.1, 3.2],
            [0.7, 3.3],
          ],
          [
            [-0.1, 3.85],
            [0.7, 3.9],
          ],
        ],
        scallop: 0.045,
        bow: 0,
        k: 0.95,
        paint: (x, z) => coat(x * m * 1.7 + 0.5, z),
      });
      const gill = [
        [0.02, 0.62],
        [0.26, 0.6],
        [0.4, 0.74],
        [0.44, 0.96],
        [0.28, 0.955],
        [0.02, 0.98],
      ];
      armour(g, [gill], {
        ...base,
        P: (u, v, h) => FP(u, v, h + 0.02),
        seed: o.seed + 4,
        k: 0.8,
        paint: () => PAL.main,
      });
    }
    // fins
    const pf = region([crisp(L(m > 0 ? 11 : 10), 0.01)]),
      psw = swell(pf, 0.13, 0.035);
    armour(g, pf, {
      ...base,
      bind: pect[s],
      role: 'limb',
      P: (u, v, h) => [u, PY(Math.abs(u), v) + 0.01 + psw(u, v) + h, v],
      flow: [m * 0.8, 0.6],
      bow: 0,
      seed: o.seed + 6,
      seams: [
        [
          [m * 0.92, 1.3],
          [m * 1.02, 2.1],
        ],
        [
          [m * 1.62, 1.8],
          [m * 1.5, 2.6],
        ],
        [
          [m * 2.15, 2.3],
          [m * 2.0, 3.0],
        ],
        [
          [m * 0.4, 2.12],
          [m * 1.1, 2.16],
        ],
      ],
    });
    for (const i of [59, 63, 65])
      armour(g, [crisp(L(0, m > 0 ? i + 1 : i), 0.008)], {
        ...base,
        bind: i === 65 ? soft : pelv[s],
        role: 'trim',
        P: (u, v, h) => [u, VY(Math.abs(u)) + (i === 63 ? -0.02 : 0.014) + h, v],
        flow: [0, 1],
        seed: o.seed + i,
        base: PAL.second,
        paint: null,
        bow: 0,
      });
    const vf = region([crisp(L(1, m > 0 ? 20 : 21), 0.008)]);
    armour(g, vf, {
      ...base,
      bind: pelv[s],
      role: 'limb',
      P: (u, v, h) => [u, VY(Math.abs(u)) + 0.04 + h, v],
      seed: o.seed + 9,
      bow: 0,
      k: 0.9,
    });
    const tf = region([crisp(L(m > 0 ? 6 : 7), 0.01)]),
      eye = crisp(L(m > 0 ? 9 : 8)),
      tsw = swell(tf, 0.12, 0.035),
      TP = (u, v, h) => [u, TY(Math.abs(u), v) + 0.004 + tsw(u, v) + h, v];
    armour(g, cut(tf, off([eye], 0.008)), {
      ...base,
      bind: tail[s],
      role: 'limb',
      P: TP,
      seed: o.seed + 10,
      bow: 0,
      seams: [
        [
          [0, 5.55],
          [m * 1.2, 5.45],
        ],
        [
          [0, 6.12],
          [m * 0.9, 6.0],
        ],
        [
          [m * 0.1, 6.42],
          [m * 1.0, 6.36],
        ],
        [
          [m * 0.4, 6.92],
          [m * 0.9, 6.62],
        ],
      ],
    });
    solid(g, [off([eye], -0.012)[0]], { P: TP, T: 0.018, c: 0.006, slot: PAL.glow, bind: tail[s], floor: true });
  }
  // the stalk of the tail, and the V-blade the drawing lays along the back
  {
    const pd = region([crisp(L(1, 0), 0.008)]);
    armour(g, pd, {
      ...base,
      P: (u, v, h) => [u, B.top(u, v) + 0.014 + h, v],
      seed: o.seed + 11,
      seams: [
        [
          [-0.4, 4.35],
          [0.4, 4.35],
        ],
        [
          [-0.4, 4.86],
          [0.4, 4.86],
        ],
      ],
      k: 0.8,
    });
  }
  {
    const v = region([crisp(L(1, 27), 0.008)]);
    armour(g, v, {
      ...base,
      P: (u, w, h) => [u, B.top(u, w) + 0.085 + h, w],
      seed: o.seed + 12,
      k: 0.8,
      role: o.style === 'lamellar' ? 'trim' : 'limb',
      paint: () => PAL.second,
      bow: 0,
    });
  }
  // lower jaw
  {
    const P = (u, v, h) => {
      const p = B.on(-Math.PI / 2 + u / 0.24, v, h + 0.01);
      return [p[0], p[1], p[2]];
    };
    armour(
      g,
      [
        [
          [-0.24, 0.8],
          [-0.27, 0.52],
          [-0.16, 0.3],
          [0, 0.24],
          [0.16, 0.3],
          [0.27, 0.52],
          [0.24, 0.8],
          [0, 0.88],
        ],
      ],
      { ...base, P, bind: under(one(id('jaw'))), k: 0.8, seed: o.seed + 13, paint: () => PAL.main },
    );
  }
  return g;
}
export function pose(t) {
  const w = t * 2.6,
    s = Math.sin;
  rig.pose((n) => {
    const k = +n[1],
      m = n.endsWith('L') ? -1 : 1;
    if (n[0] === 's')
      return [0.02 * s(w * 0.5 - k * 0.5), (k < 3 ? -0.035 : 0.03 + 0.022 * (k - 3)) * s(w - k * 0.62), 0];
    if (n[0] === 'p')
      return [
        0.05 * s(w * 0.5 - k * 0.8),
        0,
        m * (0.05 + [0, 0.15, 0.17, 0.2][k] * s(w * 0.5 - k * 0.95 + (m > 0 ? 0 : 0.25))),
      ];
    if (n[0] === 'v') return [0, 0, m * (0.02 + 0.14 * s(w * 0.5 - 1.2 - k))];
    if (n[0] === 't')
      return [0.09 * s(w * 0.8 - k * 0.9 - (m > 0 ? 0 : 0.8)), 0.07 * s(w - 5.6 - k * 0.7), m * 0.07 * s(w * 0.8 - k)];
    if (n === 'jaw') return [-0.06 - 0.05 * s(t * 1.7), 0, 0];
    return null;
  });
  return rig.m;
}
