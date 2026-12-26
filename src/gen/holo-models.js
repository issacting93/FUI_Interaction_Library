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
function greeble(m, w, h, n, d = .05) {
  const r = m.rnd, o = m.o, base = m.tone;
  for (let i = 0; i < n; i++) { const pw = w * lerp(.08, .3, r()), ph = h * lerp(.08, .34, r()), x = (r() - .5) * (w - pw), y = (r() - .5) * (h - ph), z = d * lerp(.3, 1, r()); m.o = [0, 1, 2].map((q) => o[q] + m.x[q] * x + m.y[q] * y + m.z[q] * z / 2); m.tone = base * lerp(.6, 1.3, r()); m.box(pw, ph, z, { k: .7 }); }
  m.o = o; m.tone = base;
}

export const MODELS = {
  hauler: {
    label: 'Hauler section', view: [-38, 20, 1.02],
    build(m) {
      const r = m.rnd;
      // hull: stacked octagonal frames, each a little different
      const N = 6; for (let i = 0; i < N; i++) { const z = lerp(-.82, .1, i / (N - 1)), s = lerp(.4, .56, Math.sin((i + .6) / N * Math.PI)) * lerp(.94, 1.06, r()); m.part([0, 0, z * .9], .34 + r() * .18).at([0, .02, z]).plate(octagon(s, s * .82, s * .34), .15, { cut: .018 }); if (i < N - 1) m.part([0, 0, z * .9], .2).at([0, .02, z + .092]).plate(octagon(s * .84, s * .68, s * .28), .05); }
      // spine and side plates with vents
      for (const q of [-1, 1]) {
        m.part([q * .5, .1, 0], .42).at([q * .55, .06, -.38]).turn(0, q * 90, 0).plate(octagon(.44, .26, .1), .06, { cut: .02 }); greeble(m, .72, .4, 12, .07);
        m.part([q * .55, .5, -.2], .5).at([q * .36, .47, -.42]).turn(-90, 0, -q * 24).plate([[-.2, -.42], [.2, -.3], [.2, .34], [-.2, .42]], .05, { cut: .015 }); greeble(m, .34, .6, 9, .06);
        for (let i = 0; i < 7; i++) m.part([q * .5, -.4, -.2], .3 + i * .03).at([q * .38, -.44, -.74 + i * .115]).turn(0, 0, q * 38).box(.28, .03, .07);
        // a raked fin, laddered
        m.part([q * .7, .4, -.6], .55).at([q * .52, .5, -.86]).turn(8, q * 14, -q * 20).plate([[-.03, -.3], [.12, -.22], [.17, .4], [.02, .46]], .3, { cut: .012 });
        for (let i = 0; i < 9; i++) m.at([q * (.545 + i * .009), .28 + i * .06, -.69]).box(.12, .018, .03, { k: .6 });
      }
      // twin pods at the nose
      for (const q of [-1, 1]) {
        const x = q * .2; m.part([q * .25, -.1, .9], .82).at([x, -.02, .5]).loft([{ p: [0, 0, -.42], w: .15, h: .15 }, { p: [0, 0, -.3], w: .185, h: .2 }, { p: [0, 0, .22], w: .185, h: .2 }, { p: [0, 0, .36], w: .15, h: .15 }, { p: [0, 0, .44], w: .09, h: .1 }], { sides: 8, sq: .72 });
        m.at([x, .185, .42]).turn(-90, 0, 0).plate(octagon(.1, .2, .04), .03, { cut: .01, tone: .95 }); greeble(m, .14, .3, 4, .04);
        m.part([q * .25, -.1, .9], .6).at([x, .18, .67]).turn(-90, 0, 0).plate(octagon(.07, .035, .02), .05);
        m.at([x + q * .185, 0, .45]).turn(0, q * 90, 0).plate(octagon(.2, .07, .03), .03, { tone: .7 });
        m.part([q * .25, -.1, 1.15], .9).at([x, -.02, .97]).turn(90, 0, 0).lathe([[.1, -.03], [.1, .03], [.07, .05], [.05, .05], [.05, -.03]], { seg: 20 });
      }
      m.part([0, .7, 0], .6).at([0, .5, -.35]).turn(-90, 0, 0).plate(octagon(.16, .4, .06), .1, { cut: .02 }); greeble(m, .28, .7, 14, .1);
      m.part([0, .2, -.8], .4).at([0, .02, -.98]).turn(90, 0, 0).lathe([[.16, -.1], [.3, .02], [.33, .1], [.25, .1], [.12, -.02]], { seg: 32, ribs: 16 });
    },
  },
  reactor: {
    label: 'Reactor', view: [18, 21, 1.02],
    build(m) {
      const r = m.rnd, n = [10, 12, 14][Math.floor(r() * 3)];
      // the dotted floor
      m.part([0, -.35, 0], .42); for (let i = 0; i < 17; i++) { const R = lerp(.56, 1.18, i / 16), k = Math.round(R * 150); for (let j = 0; j < k; j++) { const a = j * TAU / k; m.spot([R * Math.cos(a), -.2 - (R - .5) * .06, R * Math.sin(a)], .28 + .3 * (i % 4 === 0) + r() * .15, i % 4 === 0 ? 1.1 : .8); } }
      for (const R of [.56, .86, 1.18]) m.ring(R, -.2 - (R - .5) * .06, 120, .7);
      for (let j = 0; j < 36; j++) { const a = j * TAU / 36; m.line([.98 * Math.cos(a), -.22, .98 * Math.sin(a)], [(j % 3 ? 1.03 : 1.12) * Math.cos(a), -.225, (j % 3 ? 1.03 : 1.12) * Math.sin(a)], .8); }
      // housing: stepped wall and a ring of blocks
      m.part([0, -.12, 0], .16).lathe([[.52, -.2], [.55, -.12], [.55, -.05], [.47, 0], [.4, 0]], { seg: 72, k: .7 });
      for (let j = 0; j < n; j++) { const a = j * TAU / n; m.part([Math.cos(a) * .5, .05, Math.sin(a) * .5], j % 3 ? .4 : .62).at([.53 * Math.cos(a), -.05, .53 * Math.sin(a)]).turn(0, 90 - a * 360 / TAU, 0).plate(octagon(.1, .055, .025), .1, { cut: .012 }); m.at([.6 * Math.cos(a), -.05, .6 * Math.sin(a)]).box(.08, .03, .04, { k: .6 }); }
      for (const q of [.35, 2.7]) m.part([Math.cos(q) * .6, 0, Math.sin(q) * .6], .9).turn(-90, 0, 0).at([0, -.2, 0]).plate(sectorShape(.9, .98, q, q + .42, 10), .05, { sector: true, cut: .01 });
      // the red dome under the mast
      m.part([0, .1, 0], .3).lathe([[.4, 0], [.385, .06], [.33, .13], [.25, .175], [.15, .2]], { seg: 60, ribs: 30, tone: .22, k: .6 });
      // mast: rings, posts, cup and flame
      m.part([0, .4, 0], .7).lathe([[.15, .2], [.15, .23], [.1, .25]], { seg: 36 }).lathe([[.105, .3], [.13, .3], [.13, .33], [.105, .33], [.105, .3]], { seg: 36, tone: .85 }).lathe([[.105, .37], [.13, .37], [.13, .4], [.105, .4], [.105, .37]], { seg: 36, tone: .85 });
      for (let j = 0; j < 8; j++) { const a = j * TAU / 8; m.at([.118 * Math.cos(a), .31, .118 * Math.sin(a)]).box(.014, .16, .014, { k: .7 }); }
      m.part([0, .6, 0], 1.25); for (const [w, h, x, z] of [[.05, .27, 0, 0], [.036, .19, .035, .02], [.034, .2, -.034, .012], [.03, .15, .01, -.04]]) m.at([x, .4, z]).lathe([[w * .6, 0], [w, h * .2], [w * .72, h * .5], [w * .3, h * .8], [0, h]], { seg: 10, rings: false });
      // rays from the cup
      m.part([0, .4, 0], .75); for (let j = 0; j < 40; j++) { const a = j * TAU / 40 + r() * .06, L = lerp(.5, 1.12, r()), y = lerp(-.04, .1, r()); m.line([.14 * Math.cos(a), .35, .14 * Math.sin(a)], [L * Math.cos(a), .35 + y * L, L * Math.sin(a)], .4 + r() * .7); }
      m.line([0, .62, 0], [0, .95, 0], 1).line([0, -.2, 0], [0, -.9, 0], .8);
    },
  },
  turbine: {
    label: 'Turbine half', view: [66, 4, 1.02],
    build(m) {
      const r = m.rnd, n = 26, A = (i) => -Math.PI * .5 + (i + .5) * TAU / n;
      // segmented rim round three quarters of the wheel
      for (let i = 0; i < n; i++) { const a = A(i), hot = i > 2 && i < n - 9; if (!hot && r() < .4) continue; m.part([Math.cos(a) * .4, Math.sin(a) * .4, 0], hot ? .62 + r() * .2 : .25).plate(sectorShape(.74, .92, a - TAU / n * .42, a + TAU / n * .42, 3), hot ? .26 : .12, { sector: true, cut: .02 }); if (hot) m.at([.83 * Math.cos(a), .83 * Math.sin(a), .15]).turn(0, 0, a * 360 / TAU).box(.1, .08, .05, { k: .6 }); }
      // stepped bowl, deep red
      m.part([0, 0, -.25], .16).turn(90, 0, 0).lathe([[.7, -.12], [.72, .02], [.58, .16], [.44, .22], [.3, .24]], { seg: 72, ribs: 36, k: .55 });
      m.part([0, 0, -.45], .3).turn(90, 0, 0).at([0, 0, -.3]).lathe([[.3, -.03], [.24, .12], [.1, .2], [.03, .2]], { seg: 40, ribs: 20 });
      // blades
      for (let i = 0; i < 22; i++) { const a = i * TAU / 22; m.part([Math.cos(a) * .15, Math.sin(a) * .15, .3], .34).at([.44 * Math.cos(a), .44 * Math.sin(a), .02]).turn(0, 38, a * 360 / TAU).box(.36, .06, .012, { k: .7 }); }
      m.part([0, 0, .55], .85).turn(90, 0, 0).at([0, 0, .1]).lathe([[.16, -.02], [.18, -.1], [.12, -.18], [.04, -.22]], { seg: 32, ribs: 8 });
      // thin orbit rings, off to both sides
      for (const [R, z, k] of [[1.06, .3, 1.2], [1.02, .36, .6], [1.12, -.1, .8], [.98, -.34, .9], [.8, -.5, .6], [.62, -.62, .5]]) m.part([0, 0, z * 1.4], .7).turn(90, 0, 0).at([0, 0, z]).ring(R, 0, 120, k);
      m.part([0, 0, .4], .5); for (let q = 0; q < 6; q++) for (let j = 0; j < 90; j++) { const a = j * TAU / 90, R = .5 + q * .055; m.spot([R * Math.cos(a), R * Math.sin(a), .22 + q * .015], .5 + .4 * (j % 5 === 0), .8); }
      for (let j = 0; j < 72; j++) { const a = j * TAU / 72, R = 1.06; m.line([R * Math.cos(a), R * Math.sin(a), .3], [(R - (j % 6 ? .02 : .06)) * Math.cos(a), (R - (j % 6 ? .02 : .06)) * Math.sin(a), .3], .7); }
    },
  },
  optic: {
    label: 'Optic', view: [-24, 14, 1.12],
    build(m) {
      const r = m.rnd;
      m.part([0, 0, .1], .5).turn(90, 0, 0).at([0, 0, .1]).lathe([[.5, .34], [.54, .3], [.54, .12], [.5, .1], [.5, -.02], [.56, -.04], [.56, -.16], [.52, -.2], [.44, -.2]], { seg: 72, ribs: 0 });
      for (let i = 0; i < 48; i++) { const a = i * TAU / 48; m.part([0, 0, .1], .6).at([.55 * Math.cos(a), .55 * Math.sin(a), -.1]).turn(0, 0, a * 360 / TAU).box(.03, .035, .16, { k: .5 }); }
      m.part([0, 0, .55], .72).turn(90, 0, 0).at([0, 0, .32]).lathe([[.44, .06], [.47, .02], [.47, -.05], [.4, -.07], [.38, 0]], { seg: 64 });
      m.part([0, 0, .8], .95).turn(90, 0, 0).at([0, 0, .3]).lathe([[.38, 0], [.33, -.09], [.24, -.15], [.12, -.185], [.001, -.195]], { seg: 56, ribs: 16, k: .5 });
      m.part([0, 0, .3], .4).turn(90, 0, 0).at([0, 0, .06]).lathe([[.3, 0], [.3, .05], [.14, .08], [.12, .02]], { seg: 40 });
      for (let i = 0; i < 9; i++) { const a = i * TAU / 9; m.part([0, 0, .42], .55).at([.21 * Math.cos(a), .21 * Math.sin(a), .16]).turn(0, 0, a * 360 / TAU + 34).box(.24, .1, .008, { k: .6 }); }
      // housing behind, with fins and a bracket
      m.part([0, 0, -.5], .42).at([.12, .02, -.46]).plate(octagon(.62, .46, .16), .42, { cut: .03 });
      for (let i = 0; i < 9; i++) m.part([.6, .1, -.4], .55).at([.76, .02, -.62 + i * .042]).box(.14, .62, .016, { k: .6 });
      m.part([0, .5, -.4], .5).at([.1, .5, -.46]).turn(-90, 0, 0).plate(octagon(.42, .17, .05), .08, { cut: .015 }); greeble(m, .74, .28, 12, .08);
      m.part([-.5, 0, -.4], .5).at([-.5, .02, -.46]).turn(0, -90, 0).plate(octagon(.18, .34, .06), .06, { cut: .015 }); greeble(m, .3, .5, 9, .06);
      m.part([0, -.6, -.2], .32).at([.05, -.56, -.34]).plate([[-.4, -.1], [.4, -.1], [.3, .1], [-.3, .1]], .5, { cut: .02 });
      m.part([.3, .7, -.6], .8).at([.42, .66, -.44]).turn(0, 0, 0).lathe([[.05, -.1], [.05, .1], [.08, .1], [.08, .16], [.03, .18]], { seg: 20 });
      m.part([-.2, .5, .1], .85).at([-.2, .56, -.1]).box(.16, .08, .3); m.part([0, 0, .8 + r() * .1], 1).turn(90, 0, 0).at([0, 0, .62]).ring(.6, 0, 96, .5).ring(.66, .1, 96, .35);
    },
  },
  talon: {
    label: 'Talon craft', view: [-62, 14, 1.0],
    build(m) {
      const r = m.rnd;
      // body: a faceted shell, blunt at the nose, falling away behind
      const S = [[.98, .06, .05, -.16], [.88, .15, .15, -.13], [.66, .23, .24, -.05], [.36, .27, .29, .03], [.04, .25, .26, .08], [-.28, .17, .17, .08], [-.6, .08, .08, .05], [-.84, .02, .02, .03]];
      m.part([0, 0, 0], .06).loft(S.map(([z, w, h, y]) => ({ p: [0, y, z], w: w * lerp(.96, 1.05, r()), h })), { sides: 14, k: .6 });
      // overlapping armour down the back
      for (let i = 0; i < 6; i++) { const z = .74 - i * .2, y = lerp(.13, .31, Math.sin((i + 1) / 7 * Math.PI)); m.part([0, .5, z * .3], .16 + i * .05).at([0, y, z]).turn(-80 + i * 5, 0, 0).plate([[-.18, -.13], [0, -.19], [.18, -.13], [.13, .1], [0, .17], [-.13, .1]], .03, { cut: .01, k: .9 }); }
      // sensor slits and a lens at the nose
      for (const q of [-1, 1]) { m.part([q * .4, 0, .3], 1).at([q * .222, .085, .6]).turn(0, q * 72, q * 10).plate([[-.13, -.012], [.1, -.03], [.14, .005], [-.05, .028]], .03, { cut: .006 }); for (let i = 0; i < 3; i++) m.part([q * .35, 0, .3], .5).at([q * (.225 - i * .012), -.07 - i * .035, .56 - i * .03]).turn(0, q * 74, 0).box(.2 - i * .04, .014, .03, { k: .8 }); m.part([q * .3, .1, .1], .36).at([q * .27, .02, .22]).turn(0, q * 84, 0).plate([[-.2, -.12], [.16, -.16], [.22, .02], [.06, .15], [-.18, .1]], .04, { cut: .012 }); }
      m.part([0, 0, .5], .7).turn(90, 0, 0).at([0, -.16, .97]).lathe([[.05, -.02], [.085, 0], [.085, .05], [.055, .06], [.05, 0]], { seg: 24 });
      // jaw
      m.part([0, -.4, .2], .3).loft([{ p: [0, -.31, .84], w: .05, h: .025 }, { p: [0, -.3, .6], w: .14, h: .05 }, { p: [0, -.24, .2], w: .16, h: .06 }, { p: [0, -.12, -.1], w: .06, h: .03 }], { sides: 8, k: .8 });
      // swept spines: curved, tapering, hot at the tips
      const spine = (q, x, y, z, len, up, out, w, t) => { m.part([q * out * .5, up * .5, -.4], t); const n = 9; m.loft(Array.from({ length: n }, (_, i) => { const u = i / (n - 1), e = u * u; return { p: [q * (x + out * (u * .6 + e * .4)), y + up * (u * .35 + e * .65), z - len * u], w: w * .8 * (1 - u) ** .8 + .003, h: w * 1.35 * (1 - u) ** .8 + .003 }; }), { sides: 6, k: .8 }); };
      for (const q of [-1, 1]) { spine(q, .14, .16, .1, 1.15, .42, .2, .05, .62); spine(q, .2, .06, .0, 1.2, .14, .42, .055, .7); spine(q, .2, -.04, -.02, 1.02, -.08, .5, .045, .66); spine(q, .15, -.12, .04, .92, -.3, .3, .04, .56); spine(q, .07, .2, -.1, 1.1, .2, .06, .032, .8); if (r() < .7) spine(q, .22, .0, .2, .62, .36, .5, .03, .85); }
      spine(1, 0, .22, 0, 1.0, .62, 0, .03, .8);
      for (let i = 0; i < 9; i++) for (const q of [-1, 1]) spine(q, .08 + r() * .14, lerp(-.14, .22, r()), lerp(-.25, .3, r()), lerp(.35, .8, r()), lerp(-.25, .4, r()), lerp(.05, .4, r()), .018, .75 + r() * .4);
      for (let i = 0; i < 130; i++) { const a = r() * TAU, z = -.2 - r() * 1.1, R = .05 + r() * .4 * (-z); m.part([Math.cos(a) * .4, Math.sin(a) * .4, -.6], .9).spot([R * Math.cos(a), .1 + R * Math.sin(a) * .7, z], .5 + r() * .7, .8 + r()); }
    },
  },
  chart: {
    label: 'Chart plate', view: [0, 0, 1.12],
    build(m) {
      const r = m.rnd; m.part([0, 0, -.2], .22).turn(90, 0, 0).at([0, 0, -.06]).lathe([[0, -.02], [.9, -.02], [.93, .0], [.93, .05]], { seg: 96, rings: true, k: .8 });
      m.part([0, 0, 0], .6).turn(90, 0, 0).at([0, 0, 0]).lathe([[.9, .02], [.9, -.05], [.96, -.05], [.96, .02]], { seg: 96 });
      const wall = (x0, y0, x1, y1, t = .6, h = .08) => { const L = Math.hypot(x1 - x0, y1 - y0); m.part([(x0 + x1) * .2, (y0 + y1) * .2, .2], t).at([(x0 + x1) / 2, (y0 + y1) / 2, .02]).turn(0, 0, Math.atan2(y1 - y0, x1 - x0) * 360 / TAU).box(L, .02, h, { cut: 0, k: .9 }); };
      wall(-.12, .86, -.12, -.2); wall(-.12, .1, .3, .1); wall(.02, .1, .02, -.86); wall(-.84, .1, -.12, .1); wall(-.7, .5, -.12, .5, .5);
      // radial beams in one half
      for (let i = 0; i < 9; i++) { const a = lerp(-1.35, .95, i / 8), L = lerp(.66, .84, r()); m.part([Math.cos(a) * .4, Math.sin(a) * .4, .2], .95).at([(.16 + L) / 2 * Math.cos(a) + .1, (.16 + L) / 2 * Math.sin(a), .03]).turn(0, 0, a * 360 / TAU).box(L - .26, .028, .04, { k: 1 }); }
      m.part([0, 0, .4], 1).at([.1, 0, .05]).turn(90, 0, 0).lathe([[.05, -.04], [.09, -.02], [.09, .04]], { seg: 28 });
      // curved vault and chambers
      for (let i = 0; i < 7; i++) m.part([-.2, .3, .1], .5).turn(-90, 0, 0).at([-.12, .5, .02]).turn(0, 0, 0).plate(sectorShape(.1 + i * .045, .118 + i * .045, Math.PI * .5, Math.PI, 8), .06, { sector: true, k: .8 });
      for (const [x, y, w, h] of [[-.62, .3, .1, .2], [-.46, .3, .07, .16], [-.32, .28, .1, .1], [-.55, -.18, .16, .1], [-.3, -.42, .24, .12], [-.52, -.52, .1, .16], [-.22, -.68, .12, .08], [.32, .5, .2, .1], [.2, .68, .12, .1]]) { m.part([x * .4, y * .4, .25], .7).at([x, y, .02]).plate(octagon(w / 2, h / 2, .018), .07, { cut: .01 }); if (r() < .6) m.at([x, y, .06]).box(w * .5, h * .5, .03, { k: .6, tone: 1 }); }
      for (let i = 0; i < 72; i++) { const a = i * TAU / 72; m.part([0, 0, 0], .7).line([.97 * Math.cos(a), .97 * Math.sin(a), 0], [(i % 6 ? 1 : 1.05) * Math.cos(a), (i % 6 ? 1 : 1.05) * Math.sin(a), 0], .8); }
    },
  },
};
const store = new Map();
/** The finished arrays for a model and seed, built once. */
export function holoModel(name, sd) {
  const k = `${name}|${sd}`; if (!store.has(k)) { if (store.size > 40) store.delete(store.keys().next().value); const M = MODELS[name] || MODELS.hauler, m = new Mesh(seed(k)); M.build(m); store.set(k, { ...m.done(), key: k, view: M.view, label: M.label }); }
  return store.get(k);
}
export { ngon };
