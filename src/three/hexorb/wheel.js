// The orb and its circle, in five calm layers: spun gold bowl, needles, tracery, black marble ring, outer ring. Blades float outside.
import {
  Bag,
  PAL,
  cut,
  join,
  off,
  stroke,
  circle,
  TAU,
  pol,
  put,
  disc,
  ringStud,
  band,
  at,
  poly,
  gear,
  lathe,
  ridge,
  path,
} from './kit.js';
export const N = 14,
  POD = 2.96,
  R = 1.42,
  LENS = 1.22; // records, where they sit, the glass, the picture
export const NEEDLES = 28,
  HAND = 2.42;
const smooth = (x) => {
  x = Math.max(0, Math.min(1, x));
  return x * x * (3 - 2 * x);
};

// one needle of the shutter, drawn shut: its point at the centre. Together, shut, they fill the circle but for a star of light
function needle() {
  const g = new Bag(),
    C = [],
    w = [];
  for (let i = 0; i <= 22; i++) {
    const r = 0.05 + (1.52 * i) / 22,
      wedge = Math.tan(Math.PI / NEEDLES) * r;
    C.push([0, r]);
    w.push(wedge * (0.3 + 0.69 * smooth((r - 0.2) / 0.62)) + 0.001);
  }
  ridge(g, C, w, 0, PAL.main, 0.34, 0.1);
  return g;
}

// one bay of tracery, drawn in a unit square and bent round the circle. Two patterns take turns, as in a rose window
const R0 = 1.5,
  R1 = 2.27,
  bay = TAU / N;
const bend = (l) => {
  const o = [];
  l.forEach((a, i) => {
    const b = l[(i + 1) % l.length],
      n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.07));
    for (let k = 0; k < n; k++) {
      const u = a[0] + ((b[0] - a[0]) * k) / n,
        v = a[1] + ((b[1] - a[1]) * k) / n;
      o.push(pol(R0 + (R1 - R0) * v, u * bay));
    }
  });
  return o;
};
const flip = (l) => l.map(([x, y]) => [-x, y]).reverse();
function tracery(kind) {
  const g = new Bag();
  const body = path(
    [0, 0],
    [
      [0.03, 0.16],
      [0.1, 0.26],
      [0.24, 0.3],
    ],
    [
      [0.34, 0.33],
      [0.44, 0.38],
      [0.5, 0.5],
    ],
    [0.5, 1],
    [-0.5, 1],
    [-0.5, 0.5],
    [
      [-0.44, 0.38],
      [-0.34, 0.33],
      [-0.24, 0.3],
    ],
    [
      [-0.1, 0.26],
      [-0.03, 0.16],
      [0, 0],
    ],
  );
  const corner = path(
    [0.46, 0.93],
    [
      [0.38, 0.93],
      [0.3, 0.92],
      [0.24, 0.89],
    ],
    [
      [0.34, 0.84],
      [0.42, 0.74],
      [0.46, 0.62],
    ],
  );
  const holes = kind
    ? [
        // a drop between two leaves
        path(
          [0, 0.3],
          [
            [0.05, 0.4],
            [0.17, 0.48],
            [0.17, 0.64],
          ],
          [
            [0.17, 0.76],
            [0.09, 0.84],
            [0, 0.84],
          ],
          [
            [-0.09, 0.84],
            [-0.17, 0.76],
            [-0.17, 0.64],
          ],
          [
            [-0.17, 0.48],
            [-0.05, 0.4],
            [0, 0.3],
          ],
        ),
        path(
          [0.12, 0.37],
          [
            [0.22, 0.38],
            [0.36, 0.44],
            [0.4, 0.54],
          ],
          [
            [0.37, 0.66],
            [0.33, 0.74],
            [0.25, 0.8],
          ],
          [
            [0.27, 0.62],
            [0.24, 0.46],
            [0.12, 0.37],
          ],
        ),
      ]
    : [
        // four petals
        path(
          [0, 0.26],
          [
            [0.03, 0.36],
            [0.09, 0.42],
            [0.085, 0.51],
          ],
          [
            [0.06, 0.57],
            [-0.06, 0.57],
            [-0.085, 0.51],
          ],
          [
            [-0.09, 0.42],
            [-0.03, 0.36],
            [0, 0.26],
          ],
        ),
        path(
          [0, 0.92],
          [
            [0.06, 0.87],
            [0.085, 0.8],
            [0.075, 0.74],
          ],
          [
            [0.05, 0.68],
            [-0.05, 0.68],
            [-0.075, 0.74],
          ],
          [
            [-0.085, 0.8],
            [-0.06, 0.87],
            [0, 0.92],
          ],
        ),
        path(
          [0.07, 0.625],
          [
            [0.12, 0.54],
            [0.24, 0.52],
            [0.34, 0.625],
          ],
          [
            [0.24, 0.73],
            [0.12, 0.71],
            [0.07, 0.625],
          ],
        ),
        path(
          [0.15, 0.37],
          [
            [0.26, 0.39],
            [0.38, 0.46],
            [0.42, 0.56],
          ],
          [
            [0.34, 0.5],
            [0.24, 0.46],
            [0.15, 0.37],
          ],
        ),
      ];
  const all = [corner, flip(corner), ...holes];
  for (const h of kind ? [holes[1]] : [holes[2], holes[3]]) all.push(flip(h));
  const H = all.map(bend);
  put(g, cut([bend(body)], H), 0, 0.075, PAL.main, 0.018, 0.08);
  for (const h of [H[2]]) put(g, cut(off([h], 0.032), [h]), 0.075, 0.014, PAL.frame, 0.005, 0.08);
  return g;
}
// a floating crescent: pointed at both ends, heaviest a third of the way along
function crescent(r, a0, a1, w, bow = 0) {
  const g = new Bag(),
    C = [],
    W = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40,
      q = Math.sin(Math.PI * t ** 0.72);
    C.push(pol(r + bow * t * t, a0 + (a1 - a0) * t));
    W.push(w * q ** 1.25 + 0.002);
  }
  ridge(g, C, W, 0, PAL.main, 0.5, 0.3);
  return g;
}
const mirror = (a) => {
  const g = new Bag();
  for (let i = 0; i < a.p.length; i += 9)
    for (const q of [0, 6, 3]) {
      const k = i + q;
      g.p.push(-a.p[k], a.p[k + 1], a.p[k + 2]);
      g.n.push(-a.n[k], a.n[k + 1], a.n[k + 2]);
      g.t.push(a.t[k], a.t[k + 1], a.t[k + 2]);
      g.b.push(0, 0, 0);
    }
  return g;
};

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
  // ---- the marble ring that carries the records ----
  g = part(2, -0.04, { id: 'ring' });
  band(g, 2.36, 3.42, 0, 0.12, PAL.under, 220);
  {
    const loops = join(
      [circle(0, 0, 3.03, 260)],
      Array.from({ length: N }, (_, i) => circle(...pol(POD, (i / N) * TAU), 0.335, 56)),
    );
    put(g, cut(loops, off(loops, -0.034)), 0.12, 0.022, PAL.frame, 0.008, 0.08);
  }
  band(g, 3.4, 3.5, -0.02, 0.17, PAL.main, 220);
  band(g, 3.3, 3.312, 0.12, 0.012, PAL.main, 220);
  for (let i = 0; i < N; i++) {
    const F = at(3.19, ((i + 0.5) / N) * TAU);
    put(
      g,
      [
        poly(F, [
          [0, 0.055],
          [0.03, 0],
          [0, -0.055],
          [-0.03, 0],
        ]),
      ],
      0.12,
      0.018,
      PAL.frame,
      0.006,
    );
    for (const s of [-1, 1])
      put(
        g,
        [
          poly(at(3.19, ((i + 0.5 + s * 0.16) / N) * TAU), [
            [-0.05, -0.007],
            [0.05, -0.007],
            [0.05, 0.007],
            [-0.05, 0.007],
          ]),
        ],
        0.12,
        0.012,
        PAL.main,
        0.003,
      );
  }
  {
    const bag = new Bag();
    disc(bag, 0, 0, 0, 0.245, 0.1, PAL.second, 56);
    ringStud(bag, 0, 0, 0.02, 0.228, 0.268, 0.115, PAL.main, 56);
    around(bag, 3, 0.09, N, POD, 0, { id: 'pod' });
  }
  // ---- one fine toothed ring, the only gear left in sight ----
  g = part(1, -0.16, { id: 'back' });
  put(g, cut(gear(3.62, 252, 0.038, 0, 0, 0), [circle(0, 0, 3.4, 200)]), 0, 0.07, PAL.main, 0.01, 0.12);
  // ---- signs between the tracery and the marble ----
  g = part(4, 0.02);
  band(g, 2.28, 2.6, 0, 0.1, PAL.second, 220);
  band(g, 2.262, 2.295, 0, 0.14, PAL.main, 220);
  band(g, 2.588, 2.612, 0, 0.125, PAL.main, 220);
  for (let i = 0; i < 84; i++) {
    const F = at(2.445, (i / 84) * TAU),
      k = i % 6;
    if (k === 0)
      put(
        g,
        [
          poly(F, [
            [-0.034, -0.03],
            [0.034, -0.03],
            [0, 0.034],
          ]),
        ],
        0.1,
        0.014,
        PAL.frame,
        0.005,
      );
    else if (k === 3) disc(g, ...F(0, 0), 0.1, 0.022, 0.014, PAL.frame, 16);
    else
      put(
        g,
        [
          poly(F, [
            [-0.034, -0.006],
            [0.034, -0.006],
            [0.034, 0.006],
            [-0.034, 0.006],
          ]),
        ],
        0.1,
        0.01,
        PAL.main,
        0.003,
      );
  }
  // ---- tracery over a dark bed ----
  g = part(5, 0.085);
  band(g, 1.6, 2.275, 0, 0.02, PAL.second, 200);
  for (const k of [0, 1]) around(tracery(k), 5, 0.105, N / 2, 0, k * bay, { id: 'tracery' });
  g = part(5, 0.09);
  for (let i = 0; i < N; i++) {
    const a = (i + 0.5) * bay;
    ridge(
      g,
      [pol(1.62, a), pol(1.74, a), pol(1.95, a), pol(2.27, a)],
      [0.002, 0.026, 0.017, 0.017],
      0.1,
      PAL.frame,
      0.7,
      0,
    );
  }
  // ---- needles, bezel, bowl ----
  around(needle(), 6, 0.0, NEEDLES, 0, 0, { id: 'needle' });
  g = part(6, 0.0);
  band(g, 1.415, 1.475, -0.09, 0.065, PAL.main, 200);
  band(g, 1.46, 1.75, -0.16, 0.03, PAL.second, 160);
  g = part(7, 0);
  {
    const prof = [[1.455, -0.02]];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14,
        r = 1.44 - 0.23 * t,
        z = -0.03 - 0.27 * t * t;
      prof.push([r, z]);
      if (i % 2 && i < 13) prof.push([r - 0.004, z - 0.01], [r - 0.009, z - 0.006]);
    }
    prof.push([1.21, -0.34], [1.455, -0.34]);
    lathe(g, prof, PAL.brass, { axis: 'z', seg: 160 });
  }
  // the back of the orb: a smooth black shell with three gold hoops
  g = part(6, 0);
  {
    const prof = [[1.44, -0.08]];
    for (let i = 0; i <= 16; i++) {
      const t = ((i / 16) * TAU) / 4;
      prof.push([1.43 * Math.cos(t), -0.1 - 1.05 * Math.sin(t)]);
    }
    prof.push([0, -1.1], [1.2, -0.36]);
    lathe(g, prof, PAL.under, { axis: 'z', seg: 96 });
    for (const t of [0.35, 0.75, 1.15])
      lathe(
        g,
        [
          [1.42 * Math.cos(t), -0.06 - 1.05 * Math.sin(t)],
          [1.42 * Math.cos(t) + 0.025, -0.1 - 1.05 * Math.sin(t)],
          [1.42 * Math.cos(t), -0.14 - 1.05 * Math.sin(t)],
          [1.36 * Math.cos(t), -0.1 - Math.sin(t)],
        ],
        PAL.main,
        { axis: 'z', seg: 96 },
      );
  }
  g = part(1, -0.22);
  for (let i = 0; i < 7; i++)
    ridge(
      g,
      [pol(1.3, (i / 7) * TAU), pol(2.2, (i / 7) * TAU), pol(3.45, (i / 7) * TAU)],
      [0.1, 0.05, 0.03],
      0,
      PAL.main,
      0.5,
      0.9,
    );
  // ---- the triangle, floating in front of the glass ----
  g = part(8, 0.8, { id: 'hand' });
  {
    const T = [0, 1, 2].map((i) => pol(HAND, (i * TAU) / 3));
    const bars = stroke(
      [
        [T[0], T[1]],
        [T[1], T[2]],
        [T[2], T[0]],
      ],
      0.075,
    );
    put(
      g,
      cut(
        bars,
        T.map((p) => circle(...p, 0.17, 40)),
      ),
      0,
      0.05,
      PAL.frame,
      0.02,
      0.12,
    );
    for (const [x, y] of T) {
      disc(g, x, y, -0.01, 0.17, 0.05, PAL.second, 48);
      ringStud(g, x, y, -0.02, 0.155, 0.195, 0.085, PAL.main, 48);
      ringStud(g, x, y, 0.03, 0.085, 0.097, 0.018, PAL.frame, 36);
      disc(g, x, y, 0.04, 0.038, 0.03, PAL.glow, 6);
    }
  }
  // ---- the outer ring: fourteen lengths with a breath between them ----
  g = part(1, -0.06, { id: 'outer' });
  for (let i = 0; i < N; i++) {
    const a0 = (i + 0.04) * bay,
      a1 = (i + 0.96) * bay,
      L = [];
    for (let k = 0; k <= 20; k++) L.push(pol(3.9, a0 + ((a1 - a0) * k) / 20));
    for (let k = 20; k >= 0; k--) L.push(pol(3.8, a0 + ((a1 - a0) * k) / 20));
    put(g, [L], 0, 0.09, i % 2 ? PAL.frame : PAL.cast, 0.022, 0.12);
  }
  // ---- blades floating outside, mirrored on both axes ----
  {
    const big = crescent(4.2, 0.34, 1.36, 0.155, 0.04),
      slim = crescent(4.44, 0.62, 1.18, 0.055, -0.02),
      set = (bag, id) => {
        for (const [b, s] of [
          [bag, 1],
          [mirror(bag), -1],
        ])
          parts.push({
            bag: b,
            z: 0.02,
            layer: 0,
            id,
            copies: [
              { x: 0, y: 0, rot: 0, a: s * 0.85, s },
              { x: 0, y: 0, rot: Math.PI, a: Math.PI + s * 0.85, s },
            ],
          });
      };
    set(big, 'wing');
    set(slim, 'wing2');
  }
  // spires above and below, chevrons that lock on to the chosen record, points at the sides
  {
    const s = new Bag();
    ridge(
      s,
      [
        [0, 3.98],
        [0, 4.1],
        [0, 4.22],
        [0, 4.42],
        [0, 4.86],
      ],
      [0.002, 0.085, 0.055, 0.028, 0.001],
      0,
      PAL.frame,
      0.7,
      0.5,
    );
    for (const k of [-1, 1])
      ridge(
        s,
        [
          [k * 0.06, 4.02],
          [k * 0.17, 4.1],
          [k * 0.2, 4.24],
          [k * 0.12, 4.44],
        ],
        [0.002, 0.03, 0.024, 0.001],
        0,
        PAL.main,
        0.6,
        0.4,
      );
    parts.push({
      bag: s,
      z: 0.04,
      layer: 0,
      id: 'spire',
      copies: [0, Math.PI].map((a) => ({ x: 0, y: 0, rot: a, a })),
    });
    const p = new Bag();
    ridge(
      p,
      [
        [0, 4.0],
        [0, 4.12],
        [0, 4.46],
      ],
      [0.002, 0.065, 0.001],
      0,
      PAL.frame,
      0.7,
      0.5,
    );
    parts.push({
      bag: p,
      z: 0.04,
      layer: 0,
      id: 'spire',
      copies: [1, -1].map((k) => ({ x: 0, y: 0, rot: (-k * TAU) / 4, a: (k * TAU) / 4 })),
    });
  }
  g = part(8, 0.1, { id: 'chevron' });
  put(
    g,
    stroke(
      [
        [
          [-0.5, 3.8],
          [0, 3.42],
          [0.5, 3.8],
        ],
      ],
      0.1,
    ),
    0,
    0.1,
    PAL.frame,
    0.03,
    0.07,
  );
  put(
    g,
    stroke(
      [
        [
          [-0.36, 3.86],
          [0, 3.585],
          [0.36, 3.86],
        ],
      ],
      0.035,
    ),
    0,
    0.07,
    PAL.second,
    0.008,
    0.07,
  );
  return parts;
}
