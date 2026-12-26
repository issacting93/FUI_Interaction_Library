/**
 * The hologram models. Each is built from a seed with mesh.js and fits a sphere of radius about 1. Original shapes:
 * the seed moves plates, counts and proportions, so one model gives many machines.
 * view is the pose it shows best: [yaw, pitch, zoom].
 */
import { Mesh, octagon, ngon, sectorShape } from './mesh.js';
import { seed } from '../core/seed.js';

const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;

/** Panels and vents scattered on a face: greeble(m, w, h, n) in the local xy plane. */
function greeble(m, w, h, n, d = 0.05) {
  const r = m.rnd,
    o = m.o,
    base = m.tone;
  for (let i = 0; i < n; i++) {
    const pw = w * lerp(0.08, 0.3, r()),
      ph = h * lerp(0.08, 0.34, r()),
      x = (r() - 0.5) * (w - pw),
      y = (r() - 0.5) * (h - ph),
      z = d * lerp(0.3, 1, r());
    m.o = [0, 1, 2].map((q) => o[q] + m.x[q] * x + m.y[q] * y + (m.z[q] * z) / 2);
    m.tone = base * lerp(0.6, 1.3, r());
    m.box(pw, ph, z, { k: 0.7 });
  }
  m.o = o;
  m.tone = base;
}

export const MODELS = {
  hauler: {
    label: 'Hauler section',
    view: [-38, 20, 1.02],
    build(m) {
      const r = m.rnd;
      // hull: stacked octagonal frames, each a little different
      const N = 6;
      for (let i = 0; i < N; i++) {
        const z = lerp(-0.82, 0.1, i / (N - 1)),
          s = lerp(0.4, 0.56, Math.sin(((i + 0.6) / N) * Math.PI)) * lerp(0.94, 1.06, r());
        m.part([0, 0, z * 0.9], 0.34 + r() * 0.18)
          .at([0, 0.02, z])
          .plate(octagon(s, s * 0.82, s * 0.34), 0.15, { cut: 0.018 });
        if (i < N - 1)
          m.part([0, 0, z * 0.9], 0.2)
            .at([0, 0.02, z + 0.092])
            .plate(octagon(s * 0.84, s * 0.68, s * 0.28), 0.05);
      }
      // spine and side plates with vents
      for (const q of [-1, 1]) {
        m.part([q * 0.5, 0.1, 0], 0.42)
          .at([q * 0.55, 0.06, -0.38])
          .turn(0, q * 90, 0)
          .plate(octagon(0.44, 0.26, 0.1), 0.06, { cut: 0.02 });
        greeble(m, 0.72, 0.4, 12, 0.07);
        m.part([q * 0.55, 0.5, -0.2], 0.5)
          .at([q * 0.36, 0.47, -0.42])
          .turn(-90, 0, -q * 24)
          .plate(
            [
              [-0.2, -0.42],
              [0.2, -0.3],
              [0.2, 0.34],
              [-0.2, 0.42],
            ],
            0.05,
            { cut: 0.015 },
          );
        greeble(m, 0.34, 0.6, 9, 0.06);
        for (let i = 0; i < 7; i++)
          m.part([q * 0.5, -0.4, -0.2], 0.3 + i * 0.03)
            .at([q * 0.38, -0.44, -0.74 + i * 0.115])
            .turn(0, 0, q * 38)
            .box(0.28, 0.03, 0.07);
        // a raked fin, laddered
        m.part([q * 0.7, 0.4, -0.6], 0.55)
          .at([q * 0.52, 0.5, -0.86])
          .turn(8, q * 14, -q * 20)
          .plate(
            [
              [-0.03, -0.3],
              [0.12, -0.22],
              [0.17, 0.4],
              [0.02, 0.46],
            ],
            0.3,
            { cut: 0.012 },
          );
        for (let i = 0; i < 9; i++)
          m.at([q * (0.545 + i * 0.009), 0.28 + i * 0.06, -0.69]).box(0.12, 0.018, 0.03, { k: 0.6 });
      }
      // twin pods at the nose
      for (const q of [-1, 1]) {
        const x = q * 0.2;
        m.part([q * 0.25, -0.1, 0.9], 0.82)
          .at([x, -0.02, 0.5])
          .loft(
            [
              { p: [0, 0, -0.42], w: 0.15, h: 0.15 },
              { p: [0, 0, -0.3], w: 0.185, h: 0.2 },
              { p: [0, 0, 0.22], w: 0.185, h: 0.2 },
              { p: [0, 0, 0.36], w: 0.15, h: 0.15 },
              { p: [0, 0, 0.44], w: 0.09, h: 0.1 },
            ],
            { sides: 8, sq: 0.72 },
          );
        m.at([x, 0.185, 0.42])
          .turn(-90, 0, 0)
          .plate(octagon(0.1, 0.2, 0.04), 0.03, { cut: 0.01, tone: 0.95 });
        greeble(m, 0.14, 0.3, 4, 0.04);
        m.part([q * 0.25, -0.1, 0.9], 0.6)
          .at([x, 0.18, 0.67])
          .turn(-90, 0, 0)
          .plate(octagon(0.07, 0.035, 0.02), 0.05);
        m.at([x + q * 0.185, 0, 0.45])
          .turn(0, q * 90, 0)
          .plate(octagon(0.2, 0.07, 0.03), 0.03, { tone: 0.7 });
        m.part([q * 0.25, -0.1, 1.15], 0.9)
          .at([x, -0.02, 0.97])
          .turn(90, 0, 0)
          .lathe(
            [
              [0.1, -0.03],
              [0.1, 0.03],
              [0.07, 0.05],
              [0.05, 0.05],
              [0.05, -0.03],
            ],
            { seg: 20 },
          );
      }
      m.part([0, 0.7, 0], 0.6)
        .at([0, 0.5, -0.35])
        .turn(-90, 0, 0)
        .plate(octagon(0.16, 0.4, 0.06), 0.1, { cut: 0.02 });
      greeble(m, 0.28, 0.7, 14, 0.1);
      m.part([0, 0.2, -0.8], 0.4)
        .at([0, 0.02, -0.98])
        .turn(90, 0, 0)
        .lathe(
          [
            [0.16, -0.1],
            [0.3, 0.02],
            [0.33, 0.1],
            [0.25, 0.1],
            [0.12, -0.02],
          ],
          { seg: 32, ribs: 16 },
        );
    },
  },
  reactor: {
    label: 'Reactor',
    view: [18, 21, 1.02],
    build(m) {
      const r = m.rnd,
        n = [10, 12, 14][Math.floor(r() * 3)];
      // the dotted floor
      m.part([0, -0.35, 0], 0.42);
      for (let i = 0; i < 17; i++) {
        const R = lerp(0.56, 1.18, i / 16),
          k = Math.round(R * 150);
        for (let j = 0; j < k; j++) {
          const a = (j * TAU) / k;
          m.spot(
            [R * Math.cos(a), -0.2 - (R - 0.5) * 0.06, R * Math.sin(a)],
            0.28 + 0.3 * (i % 4 === 0) + r() * 0.15,
            i % 4 === 0 ? 1.1 : 0.8,
          );
        }
      }
      for (const R of [0.56, 0.86, 1.18]) m.ring(R, -0.2 - (R - 0.5) * 0.06, 120, 0.7);
      for (let j = 0; j < 36; j++) {
        const a = (j * TAU) / 36;
        m.line(
          [0.98 * Math.cos(a), -0.22, 0.98 * Math.sin(a)],
          [(j % 3 ? 1.03 : 1.12) * Math.cos(a), -0.225, (j % 3 ? 1.03 : 1.12) * Math.sin(a)],
          0.8,
        );
      }
      // housing: stepped wall and a ring of blocks
      m.part([0, -0.12, 0], 0.16).lathe(
        [
          [0.52, -0.2],
          [0.55, -0.12],
          [0.55, -0.05],
          [0.47, 0],
          [0.4, 0],
        ],
        { seg: 72, k: 0.7 },
      );
      for (let j = 0; j < n; j++) {
        const a = (j * TAU) / n;
        m.part([Math.cos(a) * 0.5, 0.05, Math.sin(a) * 0.5], j % 3 ? 0.4 : 0.62)
          .at([0.53 * Math.cos(a), -0.05, 0.53 * Math.sin(a)])
          .turn(0, 90 - (a * 360) / TAU, 0)
          .plate(octagon(0.1, 0.055, 0.025), 0.1, { cut: 0.012 });
        m.at([0.6 * Math.cos(a), -0.05, 0.6 * Math.sin(a)]).box(0.08, 0.03, 0.04, { k: 0.6 });
      }
      for (const q of [0.35, 2.7])
        m.part([Math.cos(q) * 0.6, 0, Math.sin(q) * 0.6], 0.9)
          .turn(-90, 0, 0)
          .at([0, -0.2, 0])
          .plate(sectorShape(0.9, 0.98, q, q + 0.42, 10), 0.05, { sector: true, cut: 0.01 });
      // the red dome under the mast
      m.part([0, 0.1, 0], 0.3).lathe(
        [
          [0.4, 0],
          [0.385, 0.06],
          [0.33, 0.13],
          [0.25, 0.175],
          [0.15, 0.2],
        ],
        { seg: 60, ribs: 30, tone: 0.22, k: 0.6 },
      );
      // mast: rings, posts, cup and flame
      m.part([0, 0.4, 0], 0.7)
        .lathe(
          [
            [0.15, 0.2],
            [0.15, 0.23],
            [0.1, 0.25],
          ],
          { seg: 36 },
        )
        .lathe(
          [
            [0.105, 0.3],
            [0.13, 0.3],
            [0.13, 0.33],
            [0.105, 0.33],
            [0.105, 0.3],
          ],
          { seg: 36, tone: 0.85 },
        )
        .lathe(
          [
            [0.105, 0.37],
            [0.13, 0.37],
            [0.13, 0.4],
            [0.105, 0.4],
            [0.105, 0.37],
          ],
          { seg: 36, tone: 0.85 },
        );
      for (let j = 0; j < 8; j++) {
        const a = (j * TAU) / 8;
        m.at([0.118 * Math.cos(a), 0.31, 0.118 * Math.sin(a)]).box(0.014, 0.16, 0.014, { k: 0.7 });
      }
      m.part([0, 0.6, 0], 1.25);
      for (const [w, h, x, z] of [
        [0.05, 0.27, 0, 0],
        [0.036, 0.19, 0.035, 0.02],
        [0.034, 0.2, -0.034, 0.012],
        [0.03, 0.15, 0.01, -0.04],
      ])
        m.at([x, 0.4, z]).lathe(
          [
            [w * 0.6, 0],
            [w, h * 0.2],
            [w * 0.72, h * 0.5],
            [w * 0.3, h * 0.8],
            [0, h],
          ],
          { seg: 10, rings: false },
        );
      // rays from the cup
      m.part([0, 0.4, 0], 0.75);
      for (let j = 0; j < 40; j++) {
        const a = (j * TAU) / 40 + r() * 0.06,
          L = lerp(0.5, 1.12, r()),
          y = lerp(-0.04, 0.1, r());
        m.line(
          [0.14 * Math.cos(a), 0.35, 0.14 * Math.sin(a)],
          [L * Math.cos(a), 0.35 + y * L, L * Math.sin(a)],
          0.4 + r() * 0.7,
        );
      }
      m.line([0, 0.62, 0], [0, 0.95, 0], 1).line([0, -0.2, 0], [0, -0.9, 0], 0.8);
    },
  },
  turbine: {
    label: 'Turbine half',
    view: [66, 4, 1.02],
    build(m) {
      const r = m.rnd,
        n = 26,
        A = (i) => -Math.PI * 0.5 + ((i + 0.5) * TAU) / n;
      // segmented rim round three quarters of the wheel
      for (let i = 0; i < n; i++) {
        const a = A(i),
          hot = i > 2 && i < n - 9;
        if (!hot && r() < 0.4) continue;
        m.part([Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0], hot ? 0.62 + r() * 0.2 : 0.25).plate(
          sectorShape(0.74, 0.92, a - (TAU / n) * 0.42, a + (TAU / n) * 0.42, 3),
          hot ? 0.26 : 0.12,
          { sector: true, cut: 0.02 },
        );
        if (hot)
          m.at([0.83 * Math.cos(a), 0.83 * Math.sin(a), 0.15])
            .turn(0, 0, (a * 360) / TAU)
            .box(0.1, 0.08, 0.05, { k: 0.6 });
      }
      // stepped bowl, deep red
      m.part([0, 0, -0.25], 0.16)
        .turn(90, 0, 0)
        .lathe(
          [
            [0.7, -0.12],
            [0.72, 0.02],
            [0.58, 0.16],
            [0.44, 0.22],
            [0.3, 0.24],
          ],
          { seg: 72, ribs: 36, k: 0.55 },
        );
      m.part([0, 0, -0.45], 0.3)
        .turn(90, 0, 0)
        .at([0, 0, -0.3])
        .lathe(
          [
            [0.3, -0.03],
            [0.24, 0.12],
            [0.1, 0.2],
            [0.03, 0.2],
          ],
          { seg: 40, ribs: 20 },
        );
      // blades
      for (let i = 0; i < 22; i++) {
        const a = (i * TAU) / 22;
        m.part([Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.3], 0.34)
          .at([0.44 * Math.cos(a), 0.44 * Math.sin(a), 0.02])
          .turn(0, 38, (a * 360) / TAU)
          .box(0.36, 0.06, 0.012, { k: 0.7 });
      }
      m.part([0, 0, 0.55], 0.85)
        .turn(90, 0, 0)
        .at([0, 0, 0.1])
        .lathe(
          [
            [0.16, -0.02],
            [0.18, -0.1],
            [0.12, -0.18],
            [0.04, -0.22],
          ],
          { seg: 32, ribs: 8 },
        );
      // thin orbit rings, off to both sides
      for (const [R, z, k] of [
        [1.06, 0.3, 1.2],
        [1.02, 0.36, 0.6],
        [1.12, -0.1, 0.8],
        [0.98, -0.34, 0.9],
        [0.8, -0.5, 0.6],
        [0.62, -0.62, 0.5],
      ])
        m.part([0, 0, z * 1.4], 0.7)
          .turn(90, 0, 0)
          .at([0, 0, z])
          .ring(R, 0, 120, k);
      m.part([0, 0, 0.4], 0.5);
      for (let q = 0; q < 6; q++)
        for (let j = 0; j < 90; j++) {
          const a = (j * TAU) / 90,
            R = 0.5 + q * 0.055;
          m.spot([R * Math.cos(a), R * Math.sin(a), 0.22 + q * 0.015], 0.5 + 0.4 * (j % 5 === 0), 0.8);
        }
      for (let j = 0; j < 72; j++) {
        const a = (j * TAU) / 72,
          R = 1.06;
        m.line(
          [R * Math.cos(a), R * Math.sin(a), 0.3],
          [(R - (j % 6 ? 0.02 : 0.06)) * Math.cos(a), (R - (j % 6 ? 0.02 : 0.06)) * Math.sin(a), 0.3],
          0.7,
        );
      }
    },
  },
  optic: {
    label: 'Optic',
    view: [-24, 14, 1.12],
    build(m) {
      const r = m.rnd;
      m.part([0, 0, 0.1], 0.5)
        .turn(90, 0, 0)
        .at([0, 0, 0.1])
        .lathe(
          [
            [0.5, 0.34],
            [0.54, 0.3],
            [0.54, 0.12],
            [0.5, 0.1],
            [0.5, -0.02],
            [0.56, -0.04],
            [0.56, -0.16],
            [0.52, -0.2],
            [0.44, -0.2],
          ],
          { seg: 72, ribs: 0 },
        );
      for (let i = 0; i < 48; i++) {
        const a = (i * TAU) / 48;
        m.part([0, 0, 0.1], 0.6)
          .at([0.55 * Math.cos(a), 0.55 * Math.sin(a), -0.1])
          .turn(0, 0, (a * 360) / TAU)
          .box(0.03, 0.035, 0.16, { k: 0.5 });
      }
      m.part([0, 0, 0.55], 0.72)
        .turn(90, 0, 0)
        .at([0, 0, 0.32])
        .lathe(
          [
            [0.44, 0.06],
            [0.47, 0.02],
            [0.47, -0.05],
            [0.4, -0.07],
            [0.38, 0],
          ],
          { seg: 64 },
        );
      m.part([0, 0, 0.8], 0.95)
        .turn(90, 0, 0)
        .at([0, 0, 0.3])
        .lathe(
          [
            [0.38, 0],
            [0.33, -0.09],
            [0.24, -0.15],
            [0.12, -0.185],
            [0.001, -0.195],
          ],
          { seg: 56, ribs: 16, k: 0.5 },
        );
      m.part([0, 0, 0.3], 0.4)
        .turn(90, 0, 0)
        .at([0, 0, 0.06])
        .lathe(
          [
            [0.3, 0],
            [0.3, 0.05],
            [0.14, 0.08],
            [0.12, 0.02],
          ],
          { seg: 40 },
        );
      for (let i = 0; i < 9; i++) {
        const a = (i * TAU) / 9;
        m.part([0, 0, 0.42], 0.55)
          .at([0.21 * Math.cos(a), 0.21 * Math.sin(a), 0.16])
          .turn(0, 0, (a * 360) / TAU + 34)
          .box(0.24, 0.1, 0.008, { k: 0.6 });
      }
      // housing behind, with fins and a bracket
      m.part([0, 0, -0.5], 0.42)
        .at([0.12, 0.02, -0.46])
        .plate(octagon(0.62, 0.46, 0.16), 0.42, { cut: 0.03 });
      for (let i = 0; i < 9; i++)
        m.part([0.6, 0.1, -0.4], 0.55)
          .at([0.76, 0.02, -0.62 + i * 0.042])
          .box(0.14, 0.62, 0.016, { k: 0.6 });
      m.part([0, 0.5, -0.4], 0.5)
        .at([0.1, 0.5, -0.46])
        .turn(-90, 0, 0)
        .plate(octagon(0.42, 0.17, 0.05), 0.08, { cut: 0.015 });
      greeble(m, 0.74, 0.28, 12, 0.08);
      m.part([-0.5, 0, -0.4], 0.5)
        .at([-0.5, 0.02, -0.46])
        .turn(0, -90, 0)
        .plate(octagon(0.18, 0.34, 0.06), 0.06, { cut: 0.015 });
      greeble(m, 0.3, 0.5, 9, 0.06);
      m.part([0, -0.6, -0.2], 0.32)
        .at([0.05, -0.56, -0.34])
        .plate(
          [
            [-0.4, -0.1],
            [0.4, -0.1],
            [0.3, 0.1],
            [-0.3, 0.1],
          ],
          0.5,
          { cut: 0.02 },
        );
      m.part([0.3, 0.7, -0.6], 0.8)
        .at([0.42, 0.66, -0.44])
        .turn(0, 0, 0)
        .lathe(
          [
            [0.05, -0.1],
            [0.05, 0.1],
            [0.08, 0.1],
            [0.08, 0.16],
            [0.03, 0.18],
          ],
          { seg: 20 },
        );
      m.part([-0.2, 0.5, 0.1], 0.85).at([-0.2, 0.56, -0.1]).box(0.16, 0.08, 0.3);
      m.part([0, 0, 0.8 + r() * 0.1], 1)
        .turn(90, 0, 0)
        .at([0, 0, 0.62])
        .ring(0.6, 0, 96, 0.5)
        .ring(0.66, 0.1, 96, 0.35);
    },
  },
  talon: {
    label: 'Talon craft',
    view: [-62, 14, 1.0],
    build(m) {
      const r = m.rnd;
      // body: a faceted shell, blunt at the nose, falling away behind
      const S = [
        [0.98, 0.06, 0.05, -0.16],
        [0.88, 0.15, 0.15, -0.13],
        [0.66, 0.23, 0.24, -0.05],
        [0.36, 0.27, 0.29, 0.03],
        [0.04, 0.25, 0.26, 0.08],
        [-0.28, 0.17, 0.17, 0.08],
        [-0.6, 0.08, 0.08, 0.05],
        [-0.84, 0.02, 0.02, 0.03],
      ];
      m.part([0, 0, 0], 0.06).loft(
        S.map(([z, w, h, y]) => ({ p: [0, y, z], w: w * lerp(0.96, 1.05, r()), h })),
        { sides: 14, k: 0.6 },
      );
      // overlapping armour down the back
      for (let i = 0; i < 6; i++) {
        const z = 0.74 - i * 0.2,
          y = lerp(0.13, 0.31, Math.sin(((i + 1) / 7) * Math.PI));
        m.part([0, 0.5, z * 0.3], 0.16 + i * 0.05)
          .at([0, y, z])
          .turn(-80 + i * 5, 0, 0)
          .plate(
            [
              [-0.18, -0.13],
              [0, -0.19],
              [0.18, -0.13],
              [0.13, 0.1],
              [0, 0.17],
              [-0.13, 0.1],
            ],
            0.03,
            { cut: 0.01, k: 0.9 },
          );
      }
      // sensor slits and a lens at the nose
      for (const q of [-1, 1]) {
        m.part([q * 0.4, 0, 0.3], 1)
          .at([q * 0.222, 0.085, 0.6])
          .turn(0, q * 72, q * 10)
          .plate(
            [
              [-0.13, -0.012],
              [0.1, -0.03],
              [0.14, 0.005],
              [-0.05, 0.028],
            ],
            0.03,
            { cut: 0.006 },
          );
        for (let i = 0; i < 3; i++)
          m.part([q * 0.35, 0, 0.3], 0.5)
            .at([q * (0.225 - i * 0.012), -0.07 - i * 0.035, 0.56 - i * 0.03])
            .turn(0, q * 74, 0)
            .box(0.2 - i * 0.04, 0.014, 0.03, { k: 0.8 });
        m.part([q * 0.3, 0.1, 0.1], 0.36)
          .at([q * 0.27, 0.02, 0.22])
          .turn(0, q * 84, 0)
          .plate(
            [
              [-0.2, -0.12],
              [0.16, -0.16],
              [0.22, 0.02],
              [0.06, 0.15],
              [-0.18, 0.1],
            ],
            0.04,
            { cut: 0.012 },
          );
      }
      m.part([0, 0, 0.5], 0.7)
        .turn(90, 0, 0)
        .at([0, -0.16, 0.97])
        .lathe(
          [
            [0.05, -0.02],
            [0.085, 0],
            [0.085, 0.05],
            [0.055, 0.06],
            [0.05, 0],
          ],
          { seg: 24 },
        );
      // jaw
      m.part([0, -0.4, 0.2], 0.3).loft(
        [
          { p: [0, -0.31, 0.84], w: 0.05, h: 0.025 },
          { p: [0, -0.3, 0.6], w: 0.14, h: 0.05 },
          { p: [0, -0.24, 0.2], w: 0.16, h: 0.06 },
          { p: [0, -0.12, -0.1], w: 0.06, h: 0.03 },
        ],
        { sides: 8, k: 0.8 },
      );
      // swept spines: curved, tapering, hot at the tips
      const spine = (q, x, y, z, len, up, out, w, t) => {
        m.part([q * out * 0.5, up * 0.5, -0.4], t);
        const n = 9;
        m.loft(
          Array.from({ length: n }, (_, i) => {
            const u = i / (n - 1),
              e = u * u;
            return {
              p: [q * (x + out * (u * 0.6 + e * 0.4)), y + up * (u * 0.35 + e * 0.65), z - len * u],
              w: w * 0.8 * (1 - u) ** 0.8 + 0.003,
              h: w * 1.35 * (1 - u) ** 0.8 + 0.003,
            };
          }),
          { sides: 6, k: 0.8 },
        );
      };
      for (const q of [-1, 1]) {
        spine(q, 0.14, 0.16, 0.1, 1.15, 0.42, 0.2, 0.05, 0.62);
        spine(q, 0.2, 0.06, 0.0, 1.2, 0.14, 0.42, 0.055, 0.7);
        spine(q, 0.2, -0.04, -0.02, 1.02, -0.08, 0.5, 0.045, 0.66);
        spine(q, 0.15, -0.12, 0.04, 0.92, -0.3, 0.3, 0.04, 0.56);
        spine(q, 0.07, 0.2, -0.1, 1.1, 0.2, 0.06, 0.032, 0.8);
        if (r() < 0.7) spine(q, 0.22, 0.0, 0.2, 0.62, 0.36, 0.5, 0.03, 0.85);
      }
      spine(1, 0, 0.22, 0, 1.0, 0.62, 0, 0.03, 0.8);
      for (let i = 0; i < 9; i++)
        for (const q of [-1, 1])
          spine(
            q,
            0.08 + r() * 0.14,
            lerp(-0.14, 0.22, r()),
            lerp(-0.25, 0.3, r()),
            lerp(0.35, 0.8, r()),
            lerp(-0.25, 0.4, r()),
            lerp(0.05, 0.4, r()),
            0.018,
            0.75 + r() * 0.4,
          );
      for (let i = 0; i < 130; i++) {
        const a = r() * TAU,
          z = -0.2 - r() * 1.1,
          R = 0.05 + r() * 0.4 * -z;
        m.part([Math.cos(a) * 0.4, Math.sin(a) * 0.4, -0.6], 0.9).spot(
          [R * Math.cos(a), 0.1 + R * Math.sin(a) * 0.7, z],
          0.5 + r() * 0.7,
          0.8 + r(),
        );
      }
    },
  },
  chart: {
    label: 'Chart plate',
    view: [0, 0, 1.12],
    build(m) {
      const r = m.rnd;
      m.part([0, 0, -0.2], 0.22)
        .turn(90, 0, 0)
        .at([0, 0, -0.06])
        .lathe(
          [
            [0, -0.02],
            [0.9, -0.02],
            [0.93, 0.0],
            [0.93, 0.05],
          ],
          { seg: 96, rings: true, k: 0.8 },
        );
      m.part([0, 0, 0], 0.6)
        .turn(90, 0, 0)
        .at([0, 0, 0])
        .lathe(
          [
            [0.9, 0.02],
            [0.9, -0.05],
            [0.96, -0.05],
            [0.96, 0.02],
          ],
          { seg: 96 },
        );
      const wall = (x0, y0, x1, y1, t = 0.6, h = 0.08) => {
        const L = Math.hypot(x1 - x0, y1 - y0);
        m.part([(x0 + x1) * 0.2, (y0 + y1) * 0.2, 0.2], t)
          .at([(x0 + x1) / 2, (y0 + y1) / 2, 0.02])
          .turn(0, 0, (Math.atan2(y1 - y0, x1 - x0) * 360) / TAU)
          .box(L, 0.02, h, { cut: 0, k: 0.9 });
      };
      wall(-0.12, 0.86, -0.12, -0.2);
      wall(-0.12, 0.1, 0.3, 0.1);
      wall(0.02, 0.1, 0.02, -0.86);
      wall(-0.84, 0.1, -0.12, 0.1);
      wall(-0.7, 0.5, -0.12, 0.5, 0.5);
      // radial beams in one half
      for (let i = 0; i < 9; i++) {
        const a = lerp(-1.35, 0.95, i / 8),
          L = lerp(0.66, 0.84, r());
        m.part([Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0.2], 0.95)
          .at([((0.16 + L) / 2) * Math.cos(a) + 0.1, ((0.16 + L) / 2) * Math.sin(a), 0.03])
          .turn(0, 0, (a * 360) / TAU)
          .box(L - 0.26, 0.028, 0.04, { k: 1 });
      }
      m.part([0, 0, 0.4], 1)
        .at([0.1, 0, 0.05])
        .turn(90, 0, 0)
        .lathe(
          [
            [0.05, -0.04],
            [0.09, -0.02],
            [0.09, 0.04],
          ],
          { seg: 28 },
        );
      // curved vault and chambers
      for (let i = 0; i < 7; i++)
        m.part([-0.2, 0.3, 0.1], 0.5)
          .turn(-90, 0, 0)
          .at([-0.12, 0.5, 0.02])
          .turn(0, 0, 0)
          .plate(sectorShape(0.1 + i * 0.045, 0.118 + i * 0.045, Math.PI * 0.5, Math.PI, 8), 0.06, {
            sector: true,
            k: 0.8,
          });
      for (const [x, y, w, h] of [
        [-0.62, 0.3, 0.1, 0.2],
        [-0.46, 0.3, 0.07, 0.16],
        [-0.32, 0.28, 0.1, 0.1],
        [-0.55, -0.18, 0.16, 0.1],
        [-0.3, -0.42, 0.24, 0.12],
        [-0.52, -0.52, 0.1, 0.16],
        [-0.22, -0.68, 0.12, 0.08],
        [0.32, 0.5, 0.2, 0.1],
        [0.2, 0.68, 0.12, 0.1],
      ]) {
        m.part([x * 0.4, y * 0.4, 0.25], 0.7)
          .at([x, y, 0.02])
          .plate(octagon(w / 2, h / 2, 0.018), 0.07, { cut: 0.01 });
        if (r() < 0.6) m.at([x, y, 0.06]).box(w * 0.5, h * 0.5, 0.03, { k: 0.6, tone: 1 });
      }
      for (let i = 0; i < 72; i++) {
        const a = (i * TAU) / 72;
        m.part([0, 0, 0], 0.7).line(
          [0.97 * Math.cos(a), 0.97 * Math.sin(a), 0],
          [(i % 6 ? 1 : 1.05) * Math.cos(a), (i % 6 ? 1 : 1.05) * Math.sin(a), 0],
          0.8,
        );
      }
    },
  },
};
const store = new Map();
/** The finished arrays for a model and seed, built once. */
export function holoModel(name, sd) {
  const k = `${name}|${sd}`;
  if (!store.has(k)) {
    if (store.size > 40) store.delete(store.keys().next().value);
    const M = MODELS[name] || MODELS.hauler,
      m = new Mesh(seed(k));
    M.build(m);
    store.set(k, { ...m.done(), key: k, view: M.view, label: M.label });
  }
  return store.get(k);
}
export { ngon };
