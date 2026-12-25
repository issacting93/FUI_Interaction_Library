/* A geared reticle under armour. The train is fui-geared-reticle's own: a castle-toothed ring, four planets and a sun that mesh at
   their true ratios round a fixed crosshair, with four pawls to hold the rim. Bone plates ride on the ring and the sun.
   Everything is posed from one state object, so the sequence can be scrubbed or run backwards. */
import * as THREE from '../../vendor/three.module.min.js';
import { mesh } from './sculpt.js';
import { planets } from '../../gen/gear.js';
import {
  G,
  PI,
  TAU,
  cl,
  lerp,
  ss,
  v3,
  mat,
  dress,
  lamp,
  cordMat,
  merge,
  turned,
  at,
  spin,
  around,
  box,
  bolt,
  torus,
  wedge,
  withAO,
  Letters,
  Tubes,
} from './kit.js';

export const OUT = 12,
  IN = 8,
  LID = 6,
  CASTLE = 24;
/** Tooth counts and the radius of each pitch circle. One module for the whole train, as in the component. */
export const RING = 72,
  SUN = 44,
  TRAIN = planets(RING, SUN, 4),
  PLANET = TRAIN.z;
const PITCH = 3.16 / RING,
  Rr = 3.16,
  Rs = PITCH * SUN,
  Rp = PITCH * PLANET,
  ORBIT = Rs + Rp,
  BORE = 1.27,
  FLOOR = -5.75,
  DEG = PI / 180;
export const PARTS = ['ring', 'planet', 'sun', 'sight', 'pawl'];
/** Radius of each part's point of interest, and how far forward it rides, closed and open. The teeth are deep enough to stay in mesh. */
export const LAYER = {
  ring: { r: 3.45, z: [0, 0] },
  planet: { r: ORBIT, z: [-0.05, 0.1] },
  sun: { r: 1.6, z: [0, 0.42] },
  sight: { r: 0, z: [-0.12, 0.72] },
  pawl: { r: 3.95, z: [0, 0] },
};

/* ---------- gear outlines: the same proportions as gearPath, as shapes to extrude ---------- */
const P2 = (r, a) => new THREE.Vector2(r * Math.sin(a * DEG), r * Math.cos(a * DEG));
function teeth(n, r, inside = false) {
  const m = (2 * r) / n,
    p = 360 / n,
    q = inside ? -1 : 1,
    root = r - q * m * 1.05,
    tip = r + q * m * 0.85,
    o = [];
  for (let i = 0; i < n; i++)
    for (const [R, k] of [
      [root, -0.3],
      [tip, -0.15],
      [tip, 0.15],
      [root, 0.3],
    ])
      o.push(P2(R, (i + k) * p));
  return o;
}
function castle() {
  const p = 360 / CASTLE,
    o = [],
    arcTo = (r, a, b) => {
      for (let i = 0; i <= 4; i++) o.push(P2(r, lerp(a, b, i / 4)));
    };
  for (let i = 0; i < CASTLE; i++) {
    const a = i * p;
    arcTo(3.7, a - p * 0.5, a - p * 0.27);
    arcTo(3.96, a - p * 0.2, a + p * 0.2);
    arcTo(3.7, a + p * 0.27, a + p * 0.499);
  }
  return o;
}
const slot = (r0, r1, a0, a1) => {
  const o = [],
    n = 10;
  for (let i = 0; i <= n; i++) o.push(P2(r1, lerp(a0, a1, i / n)));
  for (let i = n; i >= 0; i--) o.push(P2(r0, lerp(a0, a1, i / n)));
  return o;
};
const circle = (r, n = 96) => Array.from({ length: n }, (_, i) => P2(r, (i / n) * 360));
/** Extrude an outline with holes from z0 to z1, with a small chamfer on every edge. */
function plate(outline, holes, z0, z1, b = 0.012) {
  const s = new THREE.Shape(outline);
  s.holes = holes.map((h) => new THREE.Path(h));
  return at(
    withAO(
      new THREE.ExtrudeGeometry(s, {
        depth: z1 - z0 - 2 * b,
        bevelEnabled: true,
        bevelThickness: b,
        bevelSize: b,
        bevelOffset: -b,
        bevelSegments: 1,
      }),
    ),
    0,
    0,
    z0 + b,
  );
}
/** A flat arc of the given width, as a solid. */
const bow = (r, w, a0, a1, z0, z1) => {
  const o = [],
    n = Math.ceil(Math.abs(a1 - a0) / 3);
  for (let i = 0; i <= n; i++) o.push(P2(r + w / 2, lerp(a0, a1, i / n)));
  for (let i = n; i >= 0; i--) o.push(P2(r - w / 2, lerp(a0, a1, i / n)));
  return plate(o, [], z0, z1, 0.008);
};

export async function buildDisc(scene, { step = 0.013, progress = () => {} } = {}) {
  const root = new THREE.Group();
  scene.add(root);
  const rest = () => new Promise((r) => setTimeout(r, 0)),
    group = (p, z = 0) => {
      const g = new THREE.Group();
      g.position.z = z;
      p.add(g);
      return g;
    };
  const add = (p, g, m, shadow = true) => {
    const h = new THREE.Mesh(g, m);
    h.castShadow = shadow;
    h.receiveShadow = true;
    p.add(h);
    return h;
  };
  const geo = {};
  let done = 0;
  for (const k of ['outer', 'inner', 'lid', 'pawl']) {
    const m = mesh(k, step),
      g = new THREE.BufferGeometry();
    for (const [n, a, s] of [
      ['position', m.pos, 3],
      ['normal', m.nor, 3],
      ['ao', m.ao, 1],
    ])
      g.setAttribute(n, new THREE.BufferAttribute(a, s));
    g.setIndex(new THREE.BufferAttribute(m.index, 1));
    geo[k] = g;
    progress(++done / 5);
    await rest();
  }
  const L = new Letters([{ id: 'n', chars: '0123456789', font: '600 104px "Chakra Petch",sans-serif' }]),
    black = L.ink('#161514');
  const brass = dress(new THREE.MeshStandardMaterial({ color: '#b98a45', roughness: 0.28, metalness: 0.95 }));

  /* ---------- housing: a drum behind the gears, a ball race, and the stand ---------- */
  add(
    root,
    turned(
      [
        [1.95, -1.3],
        [1.95, -0.78],
        [2.02, -0.74],
        [3.05, -0.74],
        [3.1, -0.7],
        [3.3, -0.7],
        [3.34, -0.74],
        [3.34, -0.86],
        [3.26, -0.9],
        [3.26, -0.98],
        [3.34, -1.02],
        [3.34, -1.16],
        [3.2, -1.26],
        [1.9, -1.42],
        [0, -1.42],
      ],
      180,
    ),
    mat.metal,
  );
  add(
    root,
    turned(
      [
        [0, -1.32],
        [1.96, -1.32],
      ],
      96,
    ),
    mat.dark,
  );
  add(
    root,
    around(24, () => at(box(0.05, 1.2, 0.1), 0, 1.3, -1.28)),
    mat.metal,
  ); // the drum's floor, seen past the sun
  add(
    root,
    around(96, () => at(box(0.04, 0.05, 0.24), 0, 3.35, -0.98)),
    mat.dark,
  );
  for (const [R, r] of [
    [2.12, 0.04],
    [2.95, 0.04],
    [3.02, 0.03],
  ])
    add(root, torus(R, r, -0.7), mat.rubber);
  add(root, torus(2.2, 0.02, -0.69), mat.red);
  {
    const s = withAO(new THREE.SphereGeometry(0.07, 16, 12));
    add(
      root,
      around(60, () => at(s.clone(), 0, 3.44, -0.55)),
      mat.steel,
    );
    add(
      root,
      turned([
        [3.3, -0.72],
        [3.3, -0.6],
        [3.58, -0.6],
        [3.58, -0.68],
        [3.34, -0.72],
      ]),
      mat.dark,
    );
  }
  const lathY = (p, n) => turned(p, n).rotateX(-PI / 2);
  add(
    root,
    at(
      lathY(
        [
          [0, 1.6],
          [0.2, 1.6],
          [0.2, 0.34],
          [0.3, 0.26],
          [0.3, 0.16],
          [1.0, 0.1],
          [1.12, 0.06],
          [1.12, 0],
        ],
        96,
      ),
      0,
      FLOOR,
      -0.95,
    ),
    mat.metal,
  );
  add(
    root,
    at(
      lathY(
        [
          [1.13, 0.05],
          [1.18, 0.05],
          [1.18, 0],
        ],
        96,
      ),
      0,
      FLOOR,
      -0.95,
    ),
    mat.bone,
  );
  add(
    root,
    merge(
      Array.from({ length: 10 }, (_, i) =>
        at(bolt(0.036), Math.cos((i / 10) * TAU) * 0.8, FLOOR + 0.13, -0.95 + Math.sin((i / 10) * TAU) * 0.8, -PI / 2),
      ),
    ),
    mat.steel,
  );
  {
    const s = new THREE.Shape(),
      a = 0.4;
    s.absarc(0, 0, 3.32, -PI / 2 - a, -PI / 2 + a, false);
    s.lineTo(0.26, -4.55);
    s.lineTo(-0.26, -4.55);
    add(
      root,
      at(
        withAO(
          new THREE.ExtrudeGeometry(s, {
            depth: 0.3,
            bevelEnabled: true,
            bevelSize: 0.04,
            bevelThickness: 0.04,
            bevelSegments: 4,
            curveSegments: 40,
          }),
        ),
        0,
        0,
        -1.12,
      ),
      mat.bone,
    );
    add(
      root,
      at(
        turned(
          [
            [0, 0.06],
            [0.12, 0.06],
            [0.15, 0.03],
            [0.15, -0.4],
          ],
          48,
        ),
        0,
        -4.22,
        -0.75,
      ),
      mat.steel,
    );
  }

  /* ---------- the ring: castle teeth outside, fine teeth inside, a scale of degrees between ---------- */
  const ring = group(root);
  add(ring, plate(castle(), [teeth(RING, Rr, true)], -0.46, 0.02), mat.metal);
  add(
    ring,
    turned(
      [
        [3.45, 0.018],
        [3.45, 0.034],
        [3.67, 0.034],
        [3.67, 0.018],
      ],
      220,
    ),
    mat.bone,
  );
  add(ring, merge([torus(3.44, 0.012, 0.024), torus(3.68, 0.012, 0.024)]), mat.steel);
  add(
    ring,
    around(CASTLE, () =>
      merge([at(box(0.16, 0.1, 0.02), 0, 3.83, 0.026), at(box(0.014, 0.05, 0.01), 0, 3.645, 0.036)]),
    ),
    mat.enamel,
  );
  add(
    ring,
    around(CASTLE * 6, (i) => at(box(0.007, i % 3 ? 0.02 : 0.035, 0.01), 0, 3.655, 0.036)),
    mat.enamel,
  );
  add(
    ring,
    L.ring(
      Array.from({ length: CASTLE }, (_, i) => ({
        set: 'n',
        text: String(i * 15).padStart(3, '0'),
        r: 3.545,
        a: (-i / CASTLE) * TAU,
        size: 0.15,
      })),
      0.0365,
    ),
    black,
    false,
  );
  add(
    ring,
    spin(
      around(CASTLE, () => at(bolt(0.026), 0, 3.56, 0.035)),
      TAU / CASTLE / 2,
    ),
    mat.steel,
  );

  /* ---------- planets on a fixed carrier ---------- */
  const planetL = group(root),
    wheels = TRAIN.at.map((q) => {
      const arm = group(planetL);
      arm.rotation.z = -q.a * DEG;
      const g = group(arm);
      g.position.y = ORBIT;
      const spinner = group(g); // the arm turns the frame, so undo it
      spinner.userData.base = q.a;
      add(
        spinner,
        plate(
          teeth(PLANET, Rp),
          [0, 1, 2].map((k) => slot(Rp * 0.34, Rp * 0.66, k * 120 + 16, k * 120 + 104)),
          -0.62,
          0,
        ),
        mat.enamel,
      );
      add(
        spinner,
        merge([
          turned(
            [
              [Rp * 0.7, 0],
              [Rp * 0.7, 0.014],
              [Rp * 0.76, 0.014],
              [Rp * 0.76, 0],
            ],
            72,
          ),
          ...[0, 1, 2].map((k) => spin(at(bolt(0.026), 0, Rp * 0.5, 0.02), (k * TAU) / 3)),
        ]),
        mat.steel,
      );
      const k = lamp();
      add(
        g,
        turned(
          [
            [0, -0.3],
            [Rp * 0.7, -0.3],
          ],
          48,
        ),
        k,
        false,
      );
      add(
        g,
        turned(
          [
            [0, 0.07],
            [0.075, 0.07],
            [0.1, 0.045],
            [0.1, 0.01],
            [0.15, 0.01],
            [0.15, -0.7],
          ],
          40,
        ),
        mat.steel,
      );
      add(
        g,
        turned(
          [
            [0, 0.075],
            [0.034, 0.075],
          ],
          6,
        ),
        k,
      );
      return { spinner, k };
    });
  {
    const gap = Rp / ORBIT / DEG + 7,
      arms = [],
      cords = [];
    TRAIN.at.forEach((q, i) => {
      const n = TRAIN.at[(i + 1) % 4].a + (i === 3 ? 360 : 0),
        a0 = q.a + gap,
        a1 = n - gap;
      arms.push(bow(ORBIT, 0.3, a0, a1, -0.5, -0.2));
      cords.push(bow(ORBIT, 0.05, a0 + 4, a1 - 4, -0.2, -0.16));
      for (const t of [a0 + 3, (a0 + a1) / 2, a1 - 3])
        for (const s of [-0.1, 0.1]) arms.push(spin(at(bolt(0.026), 0, ORBIT + s, -0.18), t * DEG));
    });
    add(planetL, merge(arms), mat.metal);
    add(planetL, merge(cords), cordMat);
  }

  /* ---------- the sun: a deep gear with six windows, carrying the inner crown and the lids ---------- */
  const sun = group(root);
  add(
    sun,
    plate(
      teeth(SUN, Rs),
      [circle(BORE), ...Array.from({ length: 6 }, (_, k) => slot(Rs * 0.74, Rs * 0.86, k * 60 + 8, k * 60 + 52))],
      -1.0,
      0.0,
    ),
    mat.metal,
  );
  add(
    sun,
    turned([
      [BORE, -0.98],
      [BORE, 0.02],
      [BORE + 0.035, 0.03],
      [BORE + 0.06, 0.0],
    ]),
    mat.steel,
  );
  add(
    sun,
    turned([
      [1.7, 0],
      [1.7, 0.012],
      [1.78, 0.012],
      [1.78, 0],
    ]),
    mat.bone,
  );
  add(
    sun,
    around(SUN, (i) => at(box(i % 11 ? 0.008 : 0.018, 0.05, 0.008), 0, 1.74, 0.015)),
    mat.enamel,
  );
  const sunLamp = lamp();
  add(
    sun,
    turned([
      [1.38, -0.5],
      [1.72, -0.5],
    ]),
    sunLamp,
    false,
  );

  /* ---------- the sight: a tube that does not turn, with the crosshair in its mouth ---------- */
  const sightZ = group(root),
    sight = group(sightZ),
    W = BORE - 0.05,
    dot = lamp(),
    bars = lamp();
  {
    const p = [
      [W - 0.09, -1.1],
      [W - 0.09, 0],
      [W - 0.06, 0.03],
      [W, 0.03],
    ];
    for (let i = 0; i <= 20; i++) p.push([W - (i % 2 ? 0.016 : 0), (-i / 20) * 0.9]);
    add(sight, turned(p, 150), mat.dark);
  }
  add(
    sight,
    turned(
      [
        [0, -0.8],
        [0.16, -0.8],
        [0.16, -0.72],
        [0.3, -0.72],
        [0.34, -0.62],
        [0.5, -0.62],
        [0.55, -0.5],
        [0.74, -0.5],
        [0.79, -0.38],
        [0.94, -0.38],
        [1.0, -0.26],
        [1.12, -0.26],
      ],
      150,
    ),
    mat.enamel,
  );
  add(
    sight,
    merge([torus(0.32, 0.012, -0.66), torus(0.53, 0.012, -0.55), torus(0.77, 0.012, -0.43), torus(0.98, 0.012, -0.3)]),
    mat.steel,
  );
  const eye = lamp();
  add(
    sight,
    turned(
      [
        [0, -0.78],
        [0.13, -0.78],
      ],
      6,
    ),
    eye,
    false,
  );
  {
    const B = [],
      M = [];
    for (let q = 0; q < 4; q++) {
      const t = (q * PI) / 2;
      B.push(spin(at(box(0.022, W * 0.72, 0.03), 0, W * 0.58, -0.05), t));
      for (let k = 1; k < 6; k++)
        M.push(spin(at(box(k % 2 ? 0.06 : 0.12, 0.012, 0.02), 0, W * (0.3 + k * 0.1), -0.05), t));
    }
    add(sight, merge(B), brass);
    add(sight, merge(M), mat.steel);
  }
  add(
    sight,
    around(60, () => at(box(0.01, 0.03, 0.012), 0, W * 0.56, -0.05)),
    mat.steel,
  );
  add(sight, merge([bow(W * 0.8, 0.06, -32, 32, -0.07, -0.02), bow(W * 0.8, 0.06, 148, 212, -0.07, -0.02)]), bars);
  add(sight, at(withAO(new THREE.SphereGeometry(0.038, 20, 14)), 0, 0, -0.05), dot);
  add(
    sight,
    turned(
      [
        [0.1, -0.06],
        [0.1, -0.04],
        [0.115, -0.04],
        [0.115, -0.06],
      ],
      48,
    ),
    brass,
  );
  const glass = new THREE.Mesh(
    new THREE.CircleGeometry(W - 0.09, 64),
    new THREE.MeshPhysicalMaterial({
      color: '#cfe0e4',
      transparent: true,
      opacity: 0.1,
      roughness: 0.04,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      depthWrite: false,
    }),
  );
  glass.position.z = -0.012;
  sight.add(glass);

  /* ---------- pawls: on arms from the drum, dropping into the castle teeth ---------- */
  const pawls = Array.from({ length: 4 }, (_, i) => {
    const g = group(root);
    g.rotation.z = (-(i + 0.5) * PI) / 2;
    add(
      g,
      merge([
        at(box(0.3, 1.5, 0.1), 0, 3.98, -0.8),
        at(box(0.36, 0.14, 0.82), 0, 4.8, -0.44),
        at(box(0.05, 1.3, 0.1), 0.16, 4.0, -0.72),
        at(box(0.05, 1.3, 0.1), -0.16, 4.0, -0.72),
      ]),
      mat.metal,
    );
    add(g, merge([-1, 1].map((s) => at(bolt(0.034), s * 0.1, 4.8, -0.02))), mat.steel);
    add(
      g,
      at(
        turned(
          [
            [0, 0.5],
            [0.045, 0.5],
            [0.045, 0],
          ],
          20,
        ),
        0,
        4.76,
        -0.22,
        PI / 2,
      ),
      mat.dark,
    );
    const s = group(g, -0.22),
      h = add(s, geo.pawl, mat.bone);
    h.position.y = 3.74;
    add(
      s,
      at(
        turned(
          [
            [0, 0.5],
            [0.026, 0.5],
            [0.026, 0],
          ],
          16,
        ),
        0,
        4.95,
        0,
        PI / 2,
      ),
      mat.steel,
    );
    const k = lamp();
    add(
      s,
      at(
        turned(
          [
            [0.05, 0],
            [0.05, 0.012],
            [0.075, 0.012],
            [0.075, 0],
          ],
          6,
        ),
        0,
        4.36,
        0.225,
      ),
      k,
    );
    add(
      s,
      at(
        turned(
          [
            [0, 0.008],
            [0.034, 0.008],
          ],
          6,
        ),
        0,
        4.36,
        0.225,
      ),
      k,
    );
    return { s, k };
  });
  {
    const k = lamp();
    k.k.value = 1.4;
    add(root, merge([wedge(4.0, 4.13, 0.004, 0.05, -0.02, 0.02)]), k);
    add(root, merge([at(box(0.09, 0.05, 0.84), 0, 4.15, -0.4), at(box(0.09, 0.98, 0.06), 0, 3.7, -0.8)]), mat.metal);
  } // reads the scale of degrees

  /* ---------- plates: each on its own hinge, the outer crown on the ring and the inner on the sun ---------- */
  const hinge = (parent, n, i, r, z) => {
    const s = group(parent);
    s.rotation.z = (-i / n) * TAU;
    const h = group(s, z);
    h.position.y = r;
    return h;
  };
  const barrel = (w, r) =>
    merge([
      at(
        turned(
          [
            [0, w / 2],
            [r, w / 2],
            [r, -w / 2],
            [0, -w / 2],
          ],
          20,
        ),
        0,
        0,
        0,
        0,
        PI / 2,
      ),
      ...[-1, 1].map((k) => at(box(0.04, r * 4, r * 2), k * w * 0.36, r * 1.6, -r * 0.4)),
    ]);
  const outer = Array.from({ length: OUT }, (_, i) => {
    const h = hinge(ring, OUT, i, 3.2, 0.06);
    add(h, geo.outer, mat.bone);
    add(
      h,
      merge([
        at(
          turned(
            [
              [0.04, 0.1],
              [0.04, 0.24],
              [0.062, 0.25],
              [0.086, 0.25],
              [0.09, 0.235],
              [0.09, 0.06],
            ],
            40,
          ),
          0,
          -0.2,
          0.02,
        ),
        at(bolt(0.026), -0.5, -0.13, 0.15, -0.1, -0.5),
        at(bolt(0.026), 0.56, -0.13, 0.15, -0.1, 0.5),
      ]),
      mat.steel,
    );
    const k = lamp();
    add(
      h,
      at(
        turned(
          [
            [0, 0],
            [0.042, 0],
          ],
          6,
        ),
        0,
        -0.2,
        0.19,
      ),
      k,
    );
    add(h.parent, at(barrel(0.7, 0.035), 0, 3.2, 0.04), mat.steel);
    return { h, k };
  });
  const inner = Array.from({ length: IN }, (_, i) => {
    const h = hinge(sun, IN, i, 1.9, 0.04);
    add(h, geo.inner, mat.bone);
    add(h, at(bolt(0.024), -0.37, -0.12, 0.13, -0.1, -0.4), mat.steel);
    add(h.parent, at(barrel(0.4, 0.026), 0, 1.89, 0.03), mat.steel);
    return { h };
  });
  const lids = Array.from({ length: LID }, (_, i) => {
    const h = hinge(sun, LID, i, 1.26, 0.05);
    add(h, geo.lid, mat.bone);
    add(h.parent, at(barrel(0.3, 0.022), 0, 1.27, 0.035), mat.steel);
    return { h };
  });
  // tendons: strands anchored on the rim run over the hinge and pull each outer plate open, with a ram either side
  const RN = 7,
    strands = new Tubes(mat.flesh, OUT * RN, 16, 7);
  ring.add(strands.mesh);
  const barrelG = turned(
      [
        [0, 0.24],
        [0.018, 0.25],
        [0.028, 0.24],
        [0.028, 0],
      ],
      20,
    ),
    rod = turned(
      [
        [0, 1],
        [0.013, 1],
        [0.013, 0],
      ],
      14,
    ),
    ballG = withAO(new THREE.SphereGeometry(0.03, 16, 12)),
    rams = [];
  for (let i = 0; i < OUT; i++)
    for (const s of [-1, 1]) {
      const g = group(outer[i].h.parent);
      add(g, barrelG, mat.dark);
      const r = add(g, rod, mat.steel);
      add(g, ballG, mat.steel);
      const e = add(g, ballG, mat.steel);
      rams.push({ g, r, e, i, s });
    }
  progress(1);
  await rest();

  const up = v3(0, 0, 1),
    d = v3(),
    hinged = (i, x, y, z) => {
      const h = outer[i].h,
        c = Math.cos(h.rotation.x),
        s = Math.sin(h.rotation.x);
      return [x, h.position.y + y * c - z * s, h.position.z + y * s + z * c];
    };
  function pose(S) {
    G.time.value = S.time;
    G.live.value = S.live;
    const t = TRAIN.turn(S.sun);
    ring.rotation.z = -(TRAIN.ring + t.ring) * DEG;
    sun.rotation.z = -t.sun * DEG;
    wheels.forEach((w, i) => {
      w.spinner.rotation.z = -(TRAIN.at[i].turn + t.planet - w.spinner.userData.base) * DEG;
      w.k.k.value = 0.1 + S.live * 1.1;
    });
    planetL.position.z = lerp(...LAYER.planet.z, S.rise.planet);
    sun.position.z = lerp(...LAYER.sun.z, S.rise.sun);
    sightZ.position.z = lerp(...LAYER.sight.z, S.rise.sight);
    sight.rotation.set(S.aim[1], S.aim[0], 0);
    sunLamp.k.value = 0.7 * S.live;
    bars.k.value = 0.15 + 1.3 * S.on;
    dot.k.value = 0.5 + 1.4 * S.on;
    eye.k.value = 0.2 + 1.2 * S.on;
    for (const p of pawls) {
      p.s.position.y = (1 - S.pawl) * 0.33;
      p.k.k.value = 0.08 + 1.7 * S.pawl;
    }
    outer.forEach((p, i) => {
      const o = S.outer[i],
        a = cl((o - 0.1) / 0.9, 0, 1.2);
      p.h.rotation.x = -(1.62 * a + S.nudge[i] * 0.09);
      p.h.position.z = 0.06 + 0.05 * ss(0, 0.18, o);
      p.k.k.value = 0.1 + S.live * (0.35 + S.nudge[i]);
    });
    inner.forEach((p, i) => {
      const o = S.inner[i];
      p.h.rotation.x = -1.42 * cl((o - 0.1) / 0.9, 0, 1.2);
      p.h.position.z = 0.04 + 0.05 * ss(0, 0.18, o);
    });
    lids.forEach((p, i) => {
      p.h.rotation.x = -1.72 * S.lid[i];
    });
    for (const R of rams) {
      const a = [R.s * 0.3, 3.41, 0.07],
        b = hinged(R.i, R.s * 0.33, -0.36, 0.2);
      d.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const l = d.length();
      R.g.position.set(...a);
      R.g.quaternion.setFromUnitVectors(up, d.normalize());
      R.r.scale.z = l;
      R.e.position.z = l;
    }
    let c = 0;
    for (let i = 0; i < OUT; i++) {
      const q = (-i / OUT) * TAU,
        C = Math.cos(q),
        Q = Math.sin(q);
      for (let f = 0; f < RN; f++) {
        const w = f / (RN - 1) - 0.5,
          a = [w * 0.3, 3.4, 0.04],
          m = hinged(i, w * 0.26, -0.02, 0.3),
          b = hinged(i, w * 0.2, -0.4, 0.25),
          short = ss(0.1, 1, S.outer[i]);
        strands.set(
          c++,
          (u) => {
            const A = (1 - u) ** 2,
              B = 2 * u * (1 - u),
              D = u * u,
              x = A * a[0] + B * m[0] + D * b[0],
              y = A * a[1] + B * m[1] + D * b[1],
              z = A * a[2] + B * m[2] + D * b[2];
            return [x * C - y * Q, x * Q + y * C, z];
          },
          (u) => 0.009 + (0.015 + 0.007 * short) * Math.sin(cl(u, 0.02, 0.98) * PI) ** 0.8,
        );
      }
    }
    strands.done();
  }
  return { root, ring, sun, sight, outer, inner, lids, wheels, pawls, pose, floorY: FLOOR };
}
