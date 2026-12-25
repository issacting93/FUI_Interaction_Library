/* The Forge gimbal as a component. One motion runs the machine: pistons push rockers, rockers turn the control ring, its legs turn the
   cam ring, and each radial slot in the cam ring carries a pin that swings one shutter blade on its pivot.
   The machine keeps its state in the model, so every element builds its own. */
import * as T from '../../vendor/three.module.min.js';
import { dressed } from '../finish.js';
import {
  PI,
  TAU,
  D,
  cl,
  lerp,
  ss,
  P2,
  extr,
  circ,
  annulus,
  sector,
  cyl,
  rod,
  box,
  turn,
  lathe,
  tube,
  teeth,
  stroke,
  engrave,
  Body,
  bodies,
  metal,
  lines,
  U,
} from './kit.js';
const ARC = [-1.4, -Math.sqrt(3.5 * 3.5 - 1.4 * 1.4), 3.5]; // centre and radius of a blade's leading edge
const CONTENT = [
  ['Eye', 'eye'],
  ['Radar', 'radar'],
  ['Eclipse', 'eclipse'],
  ['Signal wheel', 'signal'],
  ['Heading', 'heading'],
  ['Constellation', 'constellation'],
];

export const single = true;
export async function build(kit, _, el) {
  const R = kit.renderer();
  return (V) => machine(R, V, el);
}
export const live = (make, V) => make(V);

function machine(R, V, el) {
  bodies.length = 0;
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(26, 1, 6, 90);
  {
    const s = new T.Scene();
    s.background = new T.Color(0.135, 0.135, 0.138);
    const soft = (w, h, x, y, z, c, i) => {
      const m = new T.Mesh(
        new T.PlaneGeometry(w, h),
        new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: 2 }),
      );
      m.position.set(x, y, z);
      m.lookAt(0, 0, 0);
      s.add(m);
    };
    soft(9, 3.5, -3, 8, 5, '#ffffff', 9);
    soft(2, 9, -9, 1, 4, '#dfe9ff', 6);
    soft(2.4, 7, 9, -1, 3, '#ffc48a', 4.5);
    soft(8, 1.4, 2, -8, 4, '#ffb070', 2);
    soft(5, 2.5, 5, 5, 9, '#ffffff', 1.6);
    soft(1, 6, -3, 2, -10, '#ffffff', 4);
    soft(7, 5, -4, 4, 11, '#ffffff', 1.5);
    soft(12, 3, 0, -6, 11, '#a8a39a', 0.4);
    scene.environment = new T.PMREMGenerator(R).fromScene(s, 0.025).texture;
  }
  const key = new T.DirectionalLight('#fff3e2', 3.1);
  key.position.set(-7, 10, 13);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 4, far: 36 });
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 5;
  const fill = new T.DirectionalLight('#e6e8ee', 0.4);
  fill.position.set(5, -2, 14);
  scene.add(key, fill);
  const bgU = { a: { value: new T.Color('#3a3e44') }, b: { value: new T.Color('#0b0c0e') }, asp: { value: 1 } };
  const bg = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: bgU,
      vertexShader: 'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,1.,1.);}',
      fragmentShader:
        'varying vec2 v;uniform vec3 a,b;uniform float asp;void main(){vec2 p=(v-vec2(-.12,.22))*vec2(min(asp,1.6),1.);gl_FragColor=vec4(mix(a,b,smoothstep(.0,1.7,length(p))),1.);}',
    }),
  );
  bg.frustumCulled = false;
  bg.renderOrder = -10;
  scene.add(bg);

  /* ---------- the machine ---------- */
  const root = new T.Group();
  scene.add(root);
  const HALF = 6.65;

  /* Frame: a bored backplate, with four armour corners latched to it. */
  const frame = new Body(root);
  {
    const h = HALF - 0.35,
      c = 2.6;
    frame.add(
      'dark',
      extr(
        [
          [h - c, -h],
          [h, -h + c],
          [h, h - c],
          [h - c, h],
          [-h + c, h],
          [-h, h - c],
          [-h, -h + c],
          [-h + c, -h],
        ],
        -0.95,
        -0.7,
        0.05,
        [circ(5.78, 160).reverse()],
      ),
    );
    frame.add('steel', annulus(5.72, 5.84, -0.72, -0.62, 0.02, 160));
    for (let q = 0; q < 4; q++) {
      // latch rods, seen when the corners slide out
      for (const y of [-0.75, 0.75]) frame.add('steel', turn(rod(0.1, 5.95, 6.95, y, -0.3), (q * PI) / 2 + PI / 4));
      frame.add('black', turn(box(5.86, 6.2, -1, 1, -0.7, -0.12, 0.06), (q * PI) / 2 + PI / 4));
    }
    for (const s of [0, PI]) {
      // yoke bearings, left and right
      frame.add('gun', turn(box(5.72, 6.62, -0.46, 0.46, -0.7, 0.22, 0.12, 0.04), s));
      frame.add('steel', turn(rod(0.3, 5.66, 5.76), s), turn(rod(0.13, 5.5, 5.7), s));
      for (const y of [-0.3, 0.3])
        for (const x of [5.9, 6.42]) {
          const g = [cyl(0.075, 0.2, 0.26, x, y, 6)];
          frame.add(
            'steel',
            g.map((k) => turn(k, s)),
          );
        }
      frame.add('black', turn(box(6.0, 6.32, -0.14, 0.14, 0.2, 0.235, 0.03, 0.008), s));
    }
  }
  const corners = [0, 1, 2, 3].map((q) => {
    const b = new Body(root),
      a = (q * PI) / 2,
      H = HALF,
      put = (m, ...g) => b.add(m, ...g.flat().map((k) => turn(k, a)));
    put(
      'cream',
      extr(
        [
          [0.62, H],
          [3.3, H],
          [H, 3.3],
          [H, 0.62],
          [H - 0.78, 0.62],
          [H - 0.78, 2.62],
          [2.62, H - 0.78],
          [0.62, H - 0.78],
        ],
        -0.68,
        0.22,
        0.08,
      ),
    );
    put(
      'cream',
      extr(
        [
          [2.9, H + 0.1],
          [3.62, H + 0.1],
          [H + 0.1, 3.62],
          [H + 0.1, 2.9],
          [H - 0.66, 2.52],
          [2.52, H - 0.66],
        ],
        -0.5,
        0.5,
        0.1,
      ),
    );
    for (const f of [
      (x0, x1, y0, y1, ...r) => box(x0, x1, y0, y1, ...r),
      (x0, x1, y0, y1, ...r) => box(y0, y1, x0, x1, ...r),
    ]) {
      put('cream', f(0.56, 1.12, H - 0.84, H + 0.06, -0.6, 0.4, 0.14, 0.07));
      put('black', f(1.36, 2.5, H - 0.6, H - 0.18, 0.2, 0.236, 0.06, 0.01));
      put('gun', f(1.42, 2.44, H - 0.54, H - 0.24, 0.2, 0.25, 0.05, 0.01));
      for (let k = 0; k < 6; k++)
        put('black', f(1.54 + k * 0.14, 1.6 + k * 0.14, H - 0.48, H - 0.3, 0.24, 0.262, 0.01, 0.004));
      put('black', f(1.3, 2.2, H + 0.0, H + 0.16, -0.5, -0.05, 0.05));
    }
    for (const [x, y] of [
      [0.84, H - 0.39],
      [H - 0.39, 0.84],
      [3.24, H - 0.42],
      [H - 0.42, 3.24],
    ]) {
      const z = x < 1 || y < 1 ? 0.4 : 0.5;
      put('steel', cyl(0.13, z - 0.02, z + 0.05, x, y, 28));
      put('black', cyl(0.065, z, z + 0.062, x, y, 6));
    }
    const s = (g) => (g.rotateZ(-PI / 4), g.translate(4.62, 4.62, 0), g);
    put('black', s(box(-0.72, 0.72, -0.17, 0.17, 0.48, 0.515, 0.08, 0.01)));
    put('steel', s(box(-0.6, 0.34, -0.075, 0.075, 0.5, 0.55, 0.05, 0.015)));
    b.a = a + PI / 4;
    return b;
  });

  /* Yoke: pitches on the frame, carries the core on its vertical pins. */
  const yoke = new Body(root);
  yoke.add('gun', annulus(5.36, 5.62, -0.24, 0.16, 0.05, 180));
  yoke.add('black', annulus(5.44, 5.54, 0.15, 0.172, 0.005, 180));
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2 + PI / 4;
    yoke.add('dark', turn(box(5.28, 5.68, -0.5, 0.5, -0.3, 0.26, 0.1, 0.03), a));
    yoke.add('steel', turn(cyl(0.08, 0.25, 0.3, 5.48, 0.3), a), turn(cyl(0.08, 0.25, 0.3, 5.48, -0.3), a));
  }
  for (const a of [PI / 2, -PI / 2]) {
    yoke.add('dark', turn(box(5.28, 5.7, -0.42, 0.42, -0.3, 0.26, 0.1, 0.03), a));
    yoke.add('steel', turn(rod(0.12, 5.1, 5.4), a), turn(cyl(0.15, 0.24, 0.31, 5.5, 0, 28), a));
    yoke.add('black', turn(cyl(0.07, 0.25, 0.32, 5.5, 0, 6), a));
  }
  for (const a of [0, PI]) yoke.add('dark', turn(rod(0.24, 5.34, 5.68, 0, -0.04), a));
  for (let i = 0; i < 144; i++) {
    const c = (i * 2.5) % 45;
    if (c > 38 || c < 7) continue;
    yoke.add(
      'num',
      turn(
        stroke(
          [
            [i % 4 ? 5.39 : 5.37, 0],
            [5.43, 0],
          ],
          0.012,
          0.16,
          0.168,
        ),
        i * 2.5 * D,
      ),
    );
  }

  /* Core: everything below shares one body, so the drive train stays in mesh however the gimbal tilts. */
  const core = new T.Group();
  yoke.g.add(core);
  const deck = new Body(core); // the piston deck: mostly plain metal, so the eye can rest
  deck.add('gun', annulus(4.22, 5.22, -0.34, -0.12, 0.04, 180));
  deck.add('steel', annulus(4.2, 4.28, -0.13, -0.06, 0.015, 180));
  deck.add('dark', annulus(5.1, 5.2, -0.13, -0.09, 0.01, 180));
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4;
    if (i !== 2) deck.add('steel', turn(cyl(0.055, -0.12, -0.06, 4.42, 0, 6), a));
    deck.add('dark', turn(annulus(0.06, 0.1, -0.125, -0.105, 0.003, 28).translate(4.98, 0, 0), a));
  }
  deck.add(
    'index',
    extr(
      [
        [-0.16, 4.62],
        [0.16, 4.62],
        [0, 4.3],
      ],
      -0.1,
      0.12,
      0.02,
    ),
  );
  deck.add('dark', box(-0.24, 0.24, 4.4, 4.78, -0.13, -0.04, 0.06));
  deck.add('num', engrave('FORGE-01', 4.72, 180, 0.15, 0.018, -0.12));
  const bowl = new Body(core); // tunnel wall, floor and throat
  for (const P of [
    [
      [4.24, -0.3],
      [4.24, -1.6],
    ],
    [
      [4.24, -1.6],
      [2.3, -1.6],
    ],
    [
      [2.3, -1.6],
      [2.3, -3.4],
    ],
    [
      [2.3, -3.4],
      [0, -3.4],
    ],
  ])
    bowl.add('wall', lathe(P));
  bowl.add('dark', annulus(3.94, 4.2, -0.72, -0.56, 0.03, 160));
  bowl.add('steel', annulus(4.08, 4.16, -1.2, -1.12, 0.02, 160));
  for (let i = 0; i < 24; i++)
    bowl.add('dark', turn(box(3.98, 4.24, -0.06, 0.06, -1.5, -0.3, 0.02, 0.01), i * 15 * D + 7.5 * D));

  /* Control ring, turned a few degrees by the rockers. Numerals come from the compass dial. */
  const ctrl = new Body(core);
  ctrl.add('dark', annulus(3.7, 4.16, -0.24, -0.02, 0.04, 180));
  ctrl.add('steel', annulus(3.67, 3.73, -0.2, 0.02, 0.015, 180));
  for (let i = 0; i < 120; i++) {
    const L = i % 10 === 0,
      M = i % 5 === 0;
    ctrl.add(
      'num',
      turn(
        stroke(
          [
            [4.115, 0],
            [L ? 4.03 : M ? 4.055 : 4.08, 0],
          ],
          L ? 0.022 : 0.012,
          -0.02,
          -0.01,
        ),
        i * 3 * D,
      ),
    );
  }
  for (let k = 0; k < 12; k++)
    ctrl.add('num', engrave(String(k * 30).padStart(3, '0'), 3.8, k * 30, 0.13, 0.018, -0.02));
  for (let k = 0; k < 4; k++) {
    const a = (k * PI) / 2 + PI / 4;
    ctrl.add(
      'dark',
      turn(box(3.7, 3.9, -0.11, 0.11, -1.26, -0.1, 0.03), a),
      turn(box(3.02, 3.9, -0.11, 0.11, -1.29, -1.19, 0.03), a),
    );
  }

  /* Index ring: twelve cells and keystones from the segment dial. The lit cell is the one under the pointer. */
  const cells = new Body(core),
    CI = 3.1,
    CO = 3.64,
    lits = [];
  cells.add('dark', annulus(3.04, 3.67, -0.86, -0.7, 0.03, 160));
  cells.add('steel', annulus(3.0, 3.06, -0.84, -0.62, 0.012, 160));
  for (let i = 0; i < 12; i++) {
    const a = i * 30 * D,
      k = (y, x) => [y, x];
    cells.add(
      'key',
      turn(
        extr(
          [
            k(3.08, -0.085),
            k(3.08, 0.085),
            k(3.18, 0.05),
            k(3.5, 0.05),
            k(3.56, 0.11),
            k(3.66, 0.11),
            k(3.66, -0.11),
            k(3.56, -0.11),
            k(3.5, -0.05),
            k(3.18, -0.05),
          ],
          -0.72,
          -0.56,
          0.018,
        ),
        a + 15 * D,
      ),
    );
    const l = new Body(cells.g);
    l.add('lit', turn(sector(CI + 0.05, CO - 0.06, -11 * D, 11 * D, -0.72, -0.66, 0.012), a));
    l.add(
      'gem',
      turn(
        extr(
          [
            [3.24, 0],
            [3.37, -0.07],
            [3.5, 0],
            [3.37, 0.07],
          ],
          -0.67,
          -0.635,
          0.008,
        ),
        a,
      ),
    );
    l.a = a;
    lits.push(l);
  }

  /* Shutter: twelve blades pivot on fixed posts. A pin on each blade rides in a radial slot of the cam ring. */
  const NB = 12,
    RI = 2.8,
    ARM = 0.42,
    PSI = 27 * D,
    LEAN = -2.6 * D;
  const pinAt = (psi) => Math.atan2(ARM * Math.sin(psi), RI - ARM * Math.cos(psi)),
    SLOT = pinAt(PSI);
  /** Blade angle for a cam turn, by bisection: the pin must sit on its slot's centre line. */
  const bladeAt = (d) => {
    let a = -PSI,
      b = PSI + 0.2;
    for (let i = 0; i < 30; i++) {
      const m = (a + b) / 2;
      if (pinAt(m) + SLOT < d) a = m;
      else b = m;
    }
    return (a + b) / 2;
  };
  const cam3 = new Body(core),
    slot = (a) => {
      const o = [],
        w = 0.052;
      for (let i = 0; i <= 8; i++) {
        const [x, y] = P2(w, PI / 2 + (i / 8) * PI);
        o.push([2.34 + x, y]);
      }
      for (let i = 0; i <= 8; i++) {
        const [x, y] = P2(w, -PI / 2 + (i / 8) * PI);
        o.push([2.49 + x, y]);
      }
      return o.map(([x, y]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]).reverse();
    };
  cam3.add(
    'gun',
    extr(circ(2.62, 180), -1.29, -1.17, 0.012, [
      circ(2.22, 180).reverse(),
      ...Array.from({ length: NB }, (_, n) => slot((n / NB) * TAU - SLOT)),
    ]),
  );
  cam3.add('steel', annulus(2.2, 2.25, -1.3, -1.14, 0.012, 180));
  for (let k = 0; k < 4; k++)
    cam3.add('dark', turn(box(2.56, 3.06, -0.11, 0.11, -1.29, -1.19, 0.03), (k * PI) / 2 + PI / 4));
  const bezel = new Body(core);
  bezel.add('dark', annulus(2.64, 2.99, -1.13, -1.01, 0.03, 180));
  bezel.add('steel', annulus(2.63, 2.67, -1.12, -0.98, 0.01, 180));
  for (let n = 0; n < NB; n++) {
    const a = (n / NB) * TAU;
    bezel.add('steel', turn(cyl(0.075, -1.03, -0.97, RI, 0, 28), a), turn(cyl(0.04, -1.5, -1.1, RI, 0), a));
    bezel.add('black', turn(box(RI - 0.06, RI + 0.06, -0.01, 0.01, -0.975, -0.962, 0.003, 0.001), a + 0));
    for (const f of [-1, 0, 1])
      bezel.add(
        'num',
        turn(
          stroke(
            [
              [2.93, 0],
              [f ? 2.895 : 2.87, 0],
            ],
            0.012,
            -1.01,
            -1.0,
          ),
          a + (15 + f * 5) * D,
        ),
      );
  }
  const blades = Array.from({ length: NB }, (_, n) => {
    const a = (n / NB) * TAU,
      hub = new T.Group(),
      lean = new T.Group();
    hub.position.set(...P2(RI, a), -1.42);
    hub.rotation.z = a;
    lean.rotation.x = LEAN;
    hub.add(lean);
    core.add(hub);
    // local: pivot at 0, middle of the opening at (-RI, 0). The leading edge is hollow, so the open shutter reads as a circle.
    const b = new Body(lean),
      Rb = RI * 1.25,
      h = Math.sqrt(Rb * Rb - (RI * RI) / 4),
      t0 = Math.atan2(h, RI / 2),
      t1 = Math.atan2(h, -RI / 2),
      K = 36,
      lead = [],
      back = [];
    for (let i = 0; i <= K; i++) {
      const f = i / K,
        t = lerp(t0, t1 + 0.012, f);
      lead.push([-RI / 2 + Rb * Math.cos(t), -h + Rb * Math.sin(t)]);
      const w = 1.42 * Math.pow(Math.sin(PI * (0.06 + 0.94 * (1 - f)) * 0.5), 0.75) * (1 - 0.55 * Math.pow(1 - f, 5));
      back.unshift([-RI / 2 + (Rb + w) * Math.cos(t), -h + (Rb + w) * Math.sin(t)]);
    }
    b.add('blade', extr([...lead, ...back], -0.006, 0.006, 0));
    b.add('rim', stroke(lead, 0.026, 0, 0.016));
    b.add(
      'crease',
      stroke(
        lead
          .map(([x, y], i) => {
            const f = i / K,
              k = 0.34 * Math.min(1, f * 5, (1 - f) * 2.2);
            return [x + ((x + RI / 2) / Rb) * k, y + ((y + h) / Rb) * k];
          })
          .slice(5, -7),
        0.012,
        0,
        0.009,
      ),
    );
    const c = new Body(hub);
    c.add('steel', cyl(0.045, 0.0, 0.3, 0, 0));
    c.add('brass', cyl(0.047, 0.02, 0.29, -ARM, 0, 20));
    c.add('black', cyl(0.02, 0.285, 0.296, -ARM, 0, 8));
    return { b, c, a, hub };
  });

  /* Pistons and rockers. */
  const rD = 3.95,
    LR = 0.75,
    TH0 = 1.5 * D,
    TRAVEL = 8.3 * D,
    slideAt = (t) => rD * Math.cos(t) + Math.sqrt(LR * LR - (rD * Math.sin(t)) ** 2);
  const pistons = Array.from({ length: 8 }, (_, n) => {
    const a = (n * 45 + 22.5) * D,
      hub = new T.Group();
    hub.rotation.z = a;
    core.add(hub);
    const f = new Body(hub),
      Z = 0.1;
    f.add(
      'dark',
      box(4.26, 5.24, -0.3, 0.3, -0.14, -0.06, 0.06),
      box(4.86, 5.3, -0.27, 0.27, -0.1, 0.32, 0.06, 0.025),
      box(5.12, 5.3, -0.34, 0.34, -0.1, 0.3, 0.05),
    );
    f.add('steel', rod(0.17, 4.78, 5.16, 0, Z), rod(0.2, 4.76, 4.84, 0, Z));
    for (const y of [-0.2, 0.2]) f.add('steel', rod(0.035, 4.3, 4.9, y, -0.0));
    for (const y of [-0.2, 0.2]) f.add('steel', cyl(0.045, 0.3, 0.345, 5.2, y, 6));
    const s = new Body(hub);
    s.add('steel', rod(0.075, 0.1, 0.75, 0, Z));
    s.add('orange', box(-0.09, 0.16, -0.24, 0.24, -0.05, 0.09, 0.04, 0.012));
    s.add('steel', cyl(0.06, 0.05, 0.23));
    s.add('gun', box(-0.1, 0.1, -0.1, 0.1, 0.0, 0.19, 0.03));
    const r = new Body(hub);
    r.add(
      'orange',
      extr(
        [
          ...Array.from({ length: 13 }, (_, i) => P2(0.105, PI / 2 + (i / 12) * PI)),
          ...Array.from({ length: 13 }, (_, i) => {
            const p = P2(0.105, -PI / 2 + (i / 12) * PI);
            return [p[0] + LR, p[1]];
          }),
        ],
        0.1,
        0.17,
        0.015,
        [circ(0.045, 20).reverse()],
      ),
    );
    r.add('steel', cyl(0.06, -0.03, 0.2, LR, 0));
    r.add('black', cyl(0.028, 0.19, 0.212, LR, 0, 6));
    r.add('black', cyl(0.03, 0.2, 0.235, 0, 0, 6));
    const mid = P2(4.52, 22.5 * D),
      C = [
        P2(5.08, 3.7 * D),
        P2(4.93, 7.5 * D),
        P2(4.62, 13 * D),
        P2(4.55, 22.5 * D),
        P2(4.62, 32 * D),
        P2(4.93, 37.5 * D),
        P2(5.08, 41.3 * D),
      ];
    if (n !== 1) {
      const [g] = tube(
        C.map(([x, y], i) => [x, y, [0.02, 0.06, 0.02, -0.02, 0.02, 0.06, 0.02][i]]),
        0.05,
      );
      f.add('hose', g);
      for (const t of [6.2, 38.8])
        f.add(
          'brassy',
          turn(rod(0.075, -0.07, 0.07), (t < 20 ? 112 : -67) * D + 0).translate(...P2(4.97, t * D), 0.055),
        );
      f.add(
        'gun',
        turn(box(-0.12, 0.12, -0.05, 0.05, -0.13, 0.05, 0.02), 22.5 * D).translate(mid[0] + 0.02, mid[1], 0),
      );
    }
    return { f, s, r, a };
  });
  bodies.forEach((b) => b.bake());
  const own = [...bodies];

  /* ---------- what the iris reveals: library pieces behind a lens ---------- */
  const load = new T.TextureLoader(),
    tex = CONTENT.map(([, f]) => {
      const t = load.load(new URL(`../../../assets/forge/${f}.jpg`, import.meta.url).href, () => el.invalidate());
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    });
  const stage = new T.Group();
  core.add(stage);
  stage.position.z = -2.8;
  stage.scale.set(1.68, 1.68, 1);
  const eyeM = new T.ShaderMaterial({
    uniforms: { t: { value: tex[0] }, k: { value: 1 }, tint: { value: new T.Color(1, 1, 1) } },
    vertexShader:
      'varying vec3 p,n;void main(){p=position;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'varying vec3 p,n;uniform sampler2D t;uniform float k;uniform vec3 tint;void main(){vec2 u=p.xy/1.3;if(p.z<0.)discard;vec3 c=texture2D(t,u*.485+.5).rgb;float l=max(0.,dot(n,normalize(vec3(-.4,.5,.8))));gl_FragColor=vec4(c*tint*k*(.12+1.1*l),1.);}',
  });
  const eye = new T.Mesh(new T.SphereGeometry(1.3, 64, 48), eyeM);
  eye.position.z = -0.14;
  stage.add(eye);
  const disc = new T.Mesh(new T.CircleGeometry(1.34, 96), new T.MeshBasicMaterial({ map: tex[1] }));
  disc.position.z = 0.75;
  stage.add(disc);
  const lens = new T.Mesh(
    new T.SphereGeometry(2.5, 64, 24, 0, TAU, 0, 0.7),
    new T.MeshPhysicalMaterial({
      color: '#0a0b0c',
      metalness: 0,
      roughness: 0.02,
      transparent: true,
      opacity: 0.13,
      depthWrite: false,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      envMapIntensity: 1.6,
    }),
  );
  lens.rotation.x = PI / 2;
  lens.position.z = -1.35;
  lens.renderOrder = 5;
  stage.add(lens);
  const glow = new T.PointLight('#ff9a50', 0, 6, 1.6);
  glow.position.z = -1.2;
  core.add(glow);

  /* ---------- finishes ---------- */
  const lit = Array.from({ length: 12 }, () =>
    metal('#17191c', 0.4, 0.5, { brush: 0, wear: 0, emissive: '#ff8a1c', emissiveIntensity: 0 }),
  );
  const MACHINE = {
    cream: metal('#cfc6b2', 0.25, 0.5, { brush: 0.12, wear: 1 }),
    gun: metal('#85878b', 0.85, 0.42),
    dark: metal('#46484c', 0.8, 0.44, { wear: 0.9 }),
    steel: metal('#d3d6d8', 0.95, 0.27),
    black: metal('#0f1012', 0.3, 0.6, { brush: 0, wear: 0.3 }),
    wall: metal('#33373d', 0.8, 0.5, { side: 2, wear: 0 }),
    orange: metal('#e27a12', 0.3, 0.42, { brush: 0.1, wear: 1 }),
    index: metal('#e27a12', 0.3, 0.42, { brush: 0, emissive: '#e27a12', emissiveIntensity: 0.5 }),
    brass: metal('#b8894e', 1, 0.3),
    brassy: metal('#a98756', 1, 0.34),
    key: metal('#a9adb1', 1, 0.33),
    gem: metal('#0c0d0e', 0.4, 0.5, { brush: 0 }),
    hose: metal('#7d8187', 0.7, 0.42, { brush: 0, wear: 0 }),
    blade: metal('#a3a6aa', 1, 0.33, { brush: 0.7, wear: 0, grime: 0, tunnel: 0.25, arc: ARC, side: 2 }),
    rim: metal('#f4f5f6', 0.9, 0.25, { brush: 0, wear: 0, grime: 0, tunnel: 0.2 }),
    crease: metal('#26282b', 0.8, 0.5, { brush: 0, wear: 0 }),
    num: new T.MeshStandardMaterial({
      color: '#f2efe6',
      metalness: 0,
      roughness: 0.6,
      emissive: '#f2efe6',
      emissiveIntensity: 0.32,
    }),
  };
  for (const m of [...lit, ...Object.values(MACHINE)]) if (m !== MACHINE.num) dressed(m);
  /* Relic is drawn, not lit: three line weights in coral, filled keystones and planets, and teal only on what is active. */
  const CORAL = new T.Color('#ff5a40'),
    TEAL = new T.Color('#2ff0d4'),
    col = (c, k) => new T.Color(c).multiplyScalar(k);
  const flat = (c) =>
      new T.MeshBasicMaterial({ color: c, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
    ground = flat('#0b0403');
  const mover = flat(CORAL.clone()),
    litR = Array.from({ length: 12 }, () => flat('#160806'));
  const RELIC = {
    cream: flat('#120705'),
    gun: ground,
    dark: ground,
    steel: ground,
    black: ground,
    wall: flat('#070202'),
    hose: ground,
    gem: flat('#0b0403'),
    blade: new T.MeshBasicMaterial({ color: '#1a0906', side: 2 }),
    key: flat(col('#ff5a40', 0.42)),
    brass: flat(col('#ff5a40', 0.62)),
    brassy: ground,
    orange: mover,
    index: flat(col('#2ff0d4', 1.5)),
    num: flat(col('#ff7a62', 1.25)),
    rim: flat(col('#ff7a62', 1.5)),
    crease: flat(col('#ff5a40', 0.3)),
  };
  const thin = new T.LineBasicMaterial({ color: col('#ff5a40', 0.34), transparent: true }),
    mid = new T.LineBasicMaterial({ color: col('#ff5a40', 0.85) });
  const hullU = { px: { value: new T.Vector2(1, 1) }, w: { value: 1.6 }, c: { value: col('#ff6a50', 1.35) } };
  const hullM = new T.ShaderMaterial({
    side: T.BackSide,
    uniforms: hullU,
    vertexShader:
      'uniform vec2 px;uniform float w;void main(){vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);vec3 n=normalMatrix*normal;float l=length(n.xy);if(l>.001)p.xy+=n.xy/l*w*px*2.*p.w;p.z+=.0006*p.w;gl_Position=p;}',
    fragmentShader: 'uniform vec3 c;void main(){gl_FragColor=vec4(c,1.);}',
  });
  const HEAVY = new Set([...corners.map((b) => b.m.cream), ctrl.m.dark, yoke.m.gun]),
    MID = new Set([bezel.m.dark, cells.m.dark, deck.m.gun, ...pistons.map((p) => p.f.m.dark)]);
  const THIN = new Set([
    cam3.m.gun,
    ...corners.map((b) => b.m.black),
    ...corners.map((b) => b.m.gun),
    frame.m.dark,
    frame.m.gun,
    bowl.m.dark,
    deck.m.dark,
    yoke.m.dark,
    ...pistons.map((p) => p.f.m.steel),
    ...pistons.map((p) => p.f.m.hose),
    ...corners.map((b) => b.m.cream),
  ]);
  let relic = false,
    drawn = false;
  function finish(on) {
    relic = on;
    for (const b of own)
      for (const role in b.m) {
        const h = b.m[role],
          i = lits.indexOf(b);
        if (on && !drawn) {
          const l = HEAVY.has(h) || THIN.has(h) ? thin : MID.has(h) ? mid : null;
          if (l) {
            h.userData.l = new T.LineSegments(lines(h.geometry, h === cam3.m.gun || h === frame.m.dark ? 0.16 : 0), l);
            h.add(h.userData.l);
          }
          if (HEAVY.has(h)) {
            h.userData.o = new T.Mesh(h.geometry, hullM);
            h.add(h.userData.o);
          }
        }
        h.material = role === 'lit' ? (on ? litR : lit)[i] : (on ? RELIC : MACHINE)[role];
        for (const k of ['l', 'o']) if (h.userData[k]) h.userData[k].visible = on;
      }
    if (on) drawn = true;
    key.visible = !on;
    bgU.a.value.set(on ? '#1c0a07' : '#3a3e44');
    bgU.b.value.set(on ? '#060202' : '#0b0c0e');
  }
  finish(false);

  /* ---------- film finish: soft focus down the tunnel, bloom, grain ---------- */
  const rt = (o = {}) =>
    new T.WebGLRenderTarget(4, 4, {
      type: T.HalfFloatType,
      minFilter: T.LinearFilter,
      magFilter: T.LinearFilter,
      ...o,
    });
  const main = rt({ samples: 4, depthTexture: new T.DepthTexture(4, 4) }),
    A = rt({ depthBuffer: false }),
    B = rt({ depthBuffer: false }),
    G = rt({ depthBuffer: false }),
    H2 = rt({ depthBuffer: false });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2)),
    qs = new T.Scene(),
    qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  quad.frustumCulled = false;
  qs.add(quad);
  const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const blurM = new T.ShaderMaterial({
    vertexShader: VS,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
    uniforms: { t: { value: null }, d: { value: new T.Vector2() }, th: { value: 0 } },
    fragmentShader:
      'varying vec2 u;uniform sampler2D t;uniform vec2 d;uniform float th;vec3 s(vec2 p){vec3 c=min(texture2D(t,p).rgb,vec3(12.));float l=max(c.r,max(c.g,c.b));return th>0.?c*smoothstep(th*.6,th*1.3,l):c;}void main(){vec3 c=s(u)*.227;c+=(s(u+d*1.385)+s(u-d*1.385))*.316;c+=(s(u+d*3.231)+s(u-d*3.231))*.0703;gl_FragColor=vec4(c,1.);}',
  });
  const endM = new T.ShaderMaterial({
    vertexShader: VS,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      t: { value: main.texture },
      z: { value: main.depthTexture },
      s: { value: A.texture },
      g: { value: G.texture },
      n: { value: 1 },
      f: { value: 1 },
      focus: { value: 30 },
      range: { value: 3 },
      amt: { value: 0 },
      bloom: { value: 0.4 },
      time: { value: 0 },
      grain: { value: 0.03 },
      scan: { value: 0 },
    },
    fragmentShader: `varying vec2 u;uniform sampler2D t,z,s,g;uniform float n,f,focus,range,amt,bloom,time,grain,scan;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){float d=texture2D(z,u).x;float e=n*f/(f-d*(f-n));float c=d>.9999?0.:clamp((abs(e-focus)-range*.45)/range,0.,1.)*amt;vec3 q=mix(texture2D(t,u).rgb,texture2D(s,u).rgb,c)+texture2D(g,u).rgb*bloom;
vec2 v=u-.5;q*=1.-dot(v,v)*.55;q*=1.-scan*(.5+.5*sin(gl_FragCoord.y*1.6));gl_FragColor=vec4(q,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
gl_FragColor.rgb+=(h(gl_FragCoord.xy+fract(time)*61.)-.5)*grain;}`,
  });
  const pass = (mat, to) => {
    quad.material = mat;
    R.setRenderTarget(to);
    R.render(qs, qc);
  };
  const blur = (src, tmp, out, k, th) => {
    const w = out.width,
      h = out.height;
    blurM.uniforms.t.value = src.texture;
    blurM.uniforms.th.value = th;
    blurM.uniforms.d.value.set(k / w, 0);
    pass(blurM, tmp);
    blurM.uniforms.t.value = tmp.texture;
    blurM.uniforms.th.value = 0;
    blurM.uniforms.d.value.set(0, k / h);
    pass(blurM, out);
  };

  /* ---------- state ---------- */
  const S = {
    t: 0,
    open: 0,
    ov: 0,
    openG: 0.74,
    shut: 0,
    act: 0,
    cell: 0,
    cv: 0,
    step: 0,
    idx: 0,
    shown: 0,
    tilt: 0.35,
    tiltG: 0.35,
    latch: 0,
    latchG: 0,
    exp: 0,
    expG: 0,
    run: false,
    wait: 0,
    az: -0.42,
    el: 0.17,
    azG: -0.42,
    elG: 0.17,
    zoom: 1,
    gx: 0,
    gy: 0,
    px: 0,
    py: 0,
  };
  const spr = (x, v, g, k, c, dt) => {
    v += (k * (g - x) - c * v) * dt;
    return [x + v * dt, v];
  };
  /** Close, index the ring, change what is behind the iris, open again. */
  const advance = (n = 1) => {
    S.step += n;
  };
  function show(i) {
    S.shown = i;
    eye.visible = i === 0;
    disc.visible = i > 0;
    if (i) {
      disc.material.map = tex[i];
      disc.material.needsUpdate = true;
    }
    el.emit('fui-step', { index: i, name: CONTENT[i][0] }, !S.run);
  }
  function step(dt) {
    S.openG = el.get('iris');
    S.tiltG = el.get('tilt');
    S.latchG = el.get('unlatch');
    S.expG = el.get('explode');
    S.run = el.get('run') && !V.still;
    const p = V.ptr && !V.still ? V.ptr : { x: 0, y: 0 };
    S.px = cl(p.x, -1, 1);
    S.py = cl(p.y, -1, 1);
    S.t += dt;
    const pend = S.step !== S.idx,
      tgt = pend || (S.cell !== S.idx && Math.abs(S.cell - S.idx) > 0.02) ? 0 : S.openG,
      was = S.open;
    [S.open, S.ov] = spr(S.open, S.ov, tgt, tgt < S.open ? 300 : 46, tgt < S.open ? 33 : 11, dt);
    S.open = cl(S.open, 0, 1.04);
    if (pend && S.open < 0.03) {
      S.idx += Math.sign(S.step - S.idx);
      show(((S.idx % 6) + 6) % 6);
    }
    [S.cell, S.cv] = spr(S.cell, S.cv, S.idx, 110, 15, dt);
    if (Math.abs(S.cell - S.idx) < 0.002 && Math.abs(S.cv) < 0.02) {
      S.cell = S.idx;
      S.cv = 0;
    }
    S.act = lerp(S.act, cl((Math.abs(S.open - was) / dt) * 1.6 + Math.abs(S.cv) * 0.6), 1 - Math.exp(-dt * 9));
    if (S.run) {
      S.wait += dt;
      if (S.wait > 2.6) {
        S.wait = 0;
        advance();
      }
    }
    const k = 1 - Math.exp(-dt * 3.4);
    for (const n of ['tilt', 'latch', 'exp']) S[n] = lerp(S[n], S[n + 'G'], k);
    S.azG = lerp(-0.42, -1.0, S.expG);
    S.elG = lerp(0.17, 0.26, S.expG);
    S.az = lerp(S.az, S.azG, k);
    S.el = lerp(S.el, S.elG, k);
    const e = 1 - Math.exp(-dt * 7);
    S.gx = lerp(S.gx, S.px, e);
    S.gy = lerp(S.gy, S.py, e);
  }
  function pose() {
    const ex = S.exp * S.exp * (3 - 2 * S.exp),
      lt = S.latch * S.latch * (3 - 2 * S.latch),
      t = V.still ? 1.2 : S.t,
      w = S.run ? 1.5 : 0.42;
    yoke.g.rotation.x = S.tilt * (0.42 * Math.sin(t * w) + 0.1);
    core.rotation.y = S.tilt * 0.62 * Math.sin(t * w * 0.73 + 1.1);
    corners.forEach((c) => c.g.position.set(Math.cos(c.a) * lt * 0.82, Math.sin(c.a) * lt * 0.82, 0));
    // explode: outer frame falls back, the train comes forward in order
    const z = (g, v) => {
      g.position.z = v * ex;
    };
    z(frame.g, -2.6);
    corners.forEach((c) => z(c.g, -2.6));
    z(yoke.g, -0.9);
    z(bowl.g, -1.6);
    stage.position.z = -2.8 - 1.6 * ex;
    z(deck.g, 1.1);
    z(ctrl.g, 1.1);
    z(cells.g, 2.6);
    z(cam3.g, 4.4);
    z(bezel.g, 5.3);
    // the drive train, from the pistons down to the blades
    const io = cl(S.open + (V.still ? 0 : 0.02 * Math.sin(t * 1.3) * S.open), 0, 1.03),
      d = io * TRAVEL,
      th = TH0 + d;
    pistons.forEach(({ f, s, r }) => {
      const x = slideAt(th),
        [px, py] = P2(rD, th);
      f.g.position.z = r.g.position.z = s.g.position.z = 1.1 * ex;
      s.g.position.x = x;
      r.g.position.x = x;
      r.g.position.y = 0;
      r.g.rotation.z = Math.atan2(py, px - x);
    });
    ctrl.g.rotation.z = d;
    cam3.g.rotation.z = d;
    const psi = bladeAt(d);
    blades.forEach(({ b, c, hub }) => {
      b.g.rotation.z = -(psi + PSI);
      c.g.rotation.z = -psi;
      hub.position.z = -1.42 + 3.5 * ex;
    });
    cells.g.rotation.z = PI / 2 - 0 + S.cell * 30 * D;
    lits.forEach((l, i) => {
      const p = (((i + S.cell) % 12) + 12) % 12,
        q = Math.min(p, 12 - p),
        v = cl(1 - q * 1.15);
      lit[i].emissiveIntensity = v * 2.1;
      litR[i].color.set('#1c0a07').lerp(col('#2ff0d4', 1.25), v);
    });
    mover.color.copy(CORAL).multiplyScalar(0.95).lerp(col('#2ff0d4', 1.3), S.act);
    // what is inside
    const vis = ss(0.02, 0.5, io);
    eyeM.uniforms.k.value = (relic ? 2.1 : 1.35) * (0.25 + 0.75 * vis);
    eyeM.uniforms.tint.value.set(relic ? '#ff9c86' : '#ffffff');
    disc.material.color.setScalar((relic ? 1.5 : 1.9) * (0.2 + 0.8 * vis));
    eye.rotation.set(
      -S.gy * 0.34 - cl(S.el + V.pit, -0.6, 0.6) * 0.75 - yoke.g.rotation.x * 0.8,
      S.gx * 0.4 + cl(Math.sin(S.az + V.yaw), -0.6, 0.6) * 0.75 - core.rotation.y * 0.8,
      0,
    );
    glow.intensity = relic ? 0 : (S.shown ? 7 : 1.5) * vis;
    // keep the exhibit centred in the opening as you walk round it
    core.updateWorldMatrix(true, false);
    const v = core.worldToLocal(cam.position.clone()),
      k = v.z > 4 ? (1.35 * (1 - ex)) / v.z : 0;
    stage.position.x = -cl(v.x * k, -0.62, 0.62);
    stage.position.y = -cl(v.y * k, -0.62, 0.62);
    U.deep.value = 1 - ex * 0.85;
    core.updateWorldMatrix(true, false);
    U.coreInv.value.copy(core.matrixWorld).invert();
  }

  /* ---------- camera and frame ---------- */
  let W = 0,
    H = 0;
  function resize() {
    if (V.W === W && V.H === H) return;
    W = V.W;
    H = V.H;
    cam.aspect = W / H;
    bgU.asp.value = W / H;
    main.setSize(W, H);
    for (const r of [A, B]) r.setSize(Math.max(1, W >> 1), Math.max(1, H >> 1));
    for (const r of [G, H2]) r.setSize(Math.max(1, W >> 2), Math.max(1, H >> 2));
    hullU.px.value.set(V.w ? 1 / V.w : 1, 1 / V.h);
    hullU.w.value = cl(Math.min(V.w, V.h) / 560, 0.7, 1.7);
  }
  function draw() {
    resize();
    R.toneMapping = T.ACESFilmicToneMapping;
    pose();
    const th = Math.tan((cam.fov * PI) / 360),
      r = 7.35 + S.latch * 0.8 + S.exp * 0.7,
      d = Math.max(r / th, (r + S.exp * 1.2) / ((th * W) / H)) * V.zoom,
      c = -S.exp * 0.3,
      az = S.az + V.yaw,
      el_ = cl(S.el + V.pit, -1.35, 1.35);
    cam.position.set(Math.sin(az) * Math.cos(el_) * d, Math.sin(el_) * d, Math.cos(az) * Math.cos(el_) * d + c);
    cam.lookAt(0, 0, c);
    cam.near = Math.max(0.5, d - 14);
    cam.far = d + 14;
    cam.updateProjectionMatrix();
    R.setRenderTarget(main);
    R.render(scene, cam);
    const u = endM.uniforms;
    blur(main, B, A, 1.3, 0);
    blur(A, B, A, 2.2, 0);
    blur(A, H2, G, 1.6, relic ? 0.5 : 1.1);
    blur(G, H2, G, 3.4, 0);
    u.n.value = cam.near;
    u.f.value = cam.far;
    u.focus.value = d + 0.5;
    u.range.value = 5;
    u.amt.value = relic ? 0.25 : 0.75 * (1 - S.exp * 0.6);
    u.bloom.value = relic ? 0.95 : 0.3;
    u.grain.value = relic ? 0.055 : 0.025;
    u.scan.value = relic ? 0.05 : 0;
    u.time.value = V.still ? 0 : S.t;
    pass(endM, null);
  }

  const look = () => {
    const on = el.get('finish') === 'relic';
    if (on !== relic) finish(on);
  };
  S.step = S.idx = S.cell = Math.round(el.get('show')) - 1;
  look();
  show(((S.idx % 6) + 6) % 6);
  S.open = V.still ? S.openG : 0;
  return {
    hz: 120,
    limits: { pit: [-1.3, 1.3], zoom: [0.3, 1.8] },
    step,
    draw,
    press() {
      advance();
    },
    tap() {
      advance();
    },
    advance,
    set(name) {
      if (name === 'finish') look();
      if (name === 'show') {
        const n = Math.round(el.get('show')) - 1;
        S.step += ((((n - S.step) % 6) + 9) % 6) - 3;
      }
    },
    dispose() {
      for (const r of [main, A, B, G, H2]) {
        r.depthTexture?.dispose();
        r.dispose();
      }
      scene.traverse((o) => {
        o.geometry?.dispose();
      });
      tex.forEach((q) => q.dispose());
    },
  };
}
