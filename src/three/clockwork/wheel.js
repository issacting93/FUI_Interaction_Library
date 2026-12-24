// The front of the machine: the glass orb and its iris, the dial, the planetary train, and the wheel that carries fourteen records.
import { pieces, Bag, PAL, solid, cut, join, off, stroke, circle, TAU, pol, flat, none, put, disc, ringStud, band, screw, at, poly, rrect, gear, lathe, pipe, rod, plain, mirrored, THREE } from './kit.js';
export const N = 14, POD = 3.66;
// One module for the whole train, so the teeth really engage: sun 126, seven planets of 14, ring 154.
const m = 2.98 / 77;
export const TRAIN = { sun: 126, planet: 14, ring: 154, planets: 7, carrier: m * 70, rim: 160, rimR: 3.2, pinion: 20, pinionAt: 2.12 };
export const R = 1.72;   // the glass

// an iris blade: an arc as long as the opening is wide, hung from one end
const BL = 1.55, BW = 0.17, SPAN = TAU / 6;
function blade() { const g = new Bag(), a = [], b = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * SPAN, w = BW * (1 - 0.75 * (i / 14) ** 5), [x0, y0] = pol(BL + w, t), [x1, y1] = pol(BL - w, t); a.push([x0, y0 - BL]); b.unshift([x1, y1 - BL]); } put(g, [[...a, ...b]], 0, 0.014, PAL.main, 0.006, 0.12); screw(g, 0.03, 0, 0.014, 0.035); return g; }

// a claw drawn flat and laid on the glass; its origin is the hinge on the bezel
function claw() {
  const g = new Bag(), S = (u, v, h) => { const t = Math.PI / 2 - v, r = R + 0.035 + h, w = u / Math.max(0.35, Math.sin(t)); return [r * Math.sin(t) * Math.sin(w), r * Math.sin(t) * Math.cos(w) - R, r * Math.cos(t)]; };
  const lay = (loops, h0, T, slot, c = 0.012) => solid(g, loops, { P: S, bind: none, h0, T, c, slot, L: 0.06 });
  const out = [[-.30, .02], [.30, .02], [.27, .20], [.13, .30], [.10, .50], [0, .72], [-.10, .50], [-.13, .30], [-.27, .20]], win = [[-.17, .08], [.17, .08], [.15, .16], [.05, .24], [0, .46], [-.05, .24], [-.15, .16]];
  for (const w of pieces(cut([out], [win]))) lay(w, 0, 0.045, PAL.main, 0.016); for (const w of pieces(cut(off([win], .03), [win]))) lay(w, 0.045, 0.014, PAL.frame, 0.005); lay([win], -0.005, 0.015, PAL.under, 0.004);
  lay([[[-.012, .09], [.012, .09], [.006, .42], [-.006, .42]]], 0.01, 0.018, PAL.frame, 0.004);
  rod(g, [-.24, .03, 0], [.24, .03, 0], .05, PAL.brass); for (const x of [-.27, .27]) rod(g, [x - .03, .03, 0], [x + .03, .03, 0], .068, PAL.frame);
  return g;
}
function pod() {
  const g = new Bag(); ringStud(g, 0, 0, -0.14, 0.0, .262, .30, PAL.tooth, 40); for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; put(g, [poly(at(.262, a), [[-.012, -.012], [.012, -.012], [.012, .014], [-.012, .014]])], -0.10, 0.18, PAL.brass, 0.004); }
  ringStud(g, 0, 0, 0.12, .205, .300, .12, PAL.main, 44); ringStud(g, 0, 0, 0.20, .200, .222, .05, PAL.frame, 40);
  for (let i = 0; i < 3; i++) { const F = at(.265, i / 3 * TAU); put(g, [poly(F, rrect(-.055, -.05, .055, .065, .012))], 0.20, 0.06, PAL.pale, 0.012); screw(g, ...F(0, .01), 0.26, .026); }
  return g;
}
const J = [.20, -.40];
export const JAW = J;
// half of the cradle that holds a pod
function jaw() { const g = new Bag(), arc = []; for (let i = 0; i <= 12; i++) { const a = 2.55 - i / 12 * 1.55; arc.push(pol(.345, a)); } put(g, stroke([arc], .085, false), 0.0, 0.14, PAL.main, 0.022, 0.06); put(g, [[[.12, -.42], [.27, -.42], [.30, -.26], [.17, -.26]]], -0.02, 0.17, PAL.main, 0.02);
  const tip = pol(.345, 0.98); put(g, [[[tip[0] - .06, tip[1] - .06], [tip[0] + .06, tip[1] - .02], [tip[0] + .035, tip[1] + .15], [tip[0] - .04, tip[1] + .06]]], 0.0, 0.17, PAL.frame, 0.02); screw(g, J[0], J[1] + .03, 0.15, .04); return g; }
function seat() { const g = new Bag(); put(g, [[[-.34, -.52], [.34, -.52], [.28, -.36], [.12, -.30], [-.12, -.30], [-.28, -.36]]], -0.06, 0.12, PAL.second, 0.02); put(g, cut([[[-.30, -.50], [.30, -.50], [.25, -.38], [-.25, -.38]]], [[[-.26, -.48], [.26, -.48], [.22, -.40], [-.22, -.40]]]), 0.06, 0.015, PAL.frame, 0.004); return g; }

export function build() {
  const parts = [], part = (layer, z, o = {}) => { const bag = new Bag(); parts.push({ bag, z, layer, copies: [{ x: 0, y: 0, rot: 0, a: 0 }], ...o }); return bag; };
  const around = (bag, layer, z, n, r, ph = 0, o = {}) => parts.push({ bag, z, layer, copies: Array.from({ length: n }, (_, i) => { const a = ph + i / n * TAU, [x, y] = pol(r, a); return { x, y, rot: -a, a }; }), ...o });
  let g;
  // ---- the wheel of records ----
  g = part(2, -0.10, { id: 'ring' });
  put(g, cut([circle(0, 0, 3.32, 220)], [gear(2.98 + m * 0.95, TRAIN.ring, m * 1.9, 0, 0, 0)[0].slice().reverse()]), 0, 0.14, PAL.main, 0.018, 0.12);
  band(g, 3.075, 3.10, 0.14, 0.02, PAL.frame, 200); band(g, 3.285, 3.31, 0.14, 0.02, PAL.frame, 200);
  for (let i = 0; i < N; i++) { const a0 = (i + 0.22) / N * TAU, a1 = (i + 0.78) / N * TAU, L = []; for (let k = 0; k <= 10; k++) L.push(pol(3.255, a0 + (a1 - a0) * k / 10)); for (let k = 10; k >= 0; k--) L.push(pol(3.125, a0 + (a1 - a0) * k / 10)); put(g, [L], 0.14, 0.008, PAL.under, 0.003); for (const t of [0.30, 0.42, 0.5, 0.58, 0.70]) disc(g, ...pol(3.19, (i + t) / N * TAU), 0.145, t === 0.5 ? 0.032 : 0.014, 0.018, PAL.brass, t === 0.5 ? 6 : 10); }
  g = part(1, -0.30, { id: 'ring' }); put(g, cut(gear(TRAIN.rimR + .035, TRAIN.rim, .075, 0, 0, 0), [circle(0, 0, 3.06, 180)]), 0, 0.10, PAL.brass, 0.012, 0.12);
  around(seat(), 2, -0.04, N, POD, 0, { id: 'seat' }); around(jaw(), 2, 0.0, N, POD, 0, { id: 'jawR' }); around(mirrored(jaw()), 2, 0.0, N, POD, 0, { id: 'jawL' });
  around(pod(), 3, 0.0, N, POD, 0, { id: 'pod' });
  // ---- the planetary train ----
  { const pr = m * 7, bag = new Bag(); put(bag, gear(pr + m * .85, TRAIN.planet, m * 1.8, 0, 0, 0), 0, 0.12, PAL.brass, 0.012, 0.1); disc(bag, 0, 0, .12, .165, .02, PAL.under, 28); ringStud(bag, 0, 0, .12, .15, .185, .035, PAL.main, 28); screw(bag, 0, 0, .14, .06); for (let i = 0; i < 3; i++) disc(bag, ...pol(.105, i / 3 * TAU), .14, .018, .012, PAL.frame, 8); around(bag, 2, -0.08, TRAIN.planets, TRAIN.carrier, TAU / 14, { id: 'planet' }); }
  g = part(1, -0.24); band(g, 2.67, 2.75, 0, 0.05, PAL.second, 160); for (let i = 0; i < 7; i++) disc(g, ...pol(TRAIN.carrier, (i + .5) / 7 * TAU), 0, .13, .13, PAL.main, 24);
  for (let i = 0; i < 7; i++) screw(g, ...pol(TRAIN.carrier, (i) / 7 * TAU), 0.05, .07);
  g = part(3, -0.10, { id: 'sun' }); put(g, cut(gear(m * 63 + m * .85, TRAIN.sun, m * 1.8, 0, 0, 0), [circle(0, 0, 2.2, 140)]), 0, 0.12, PAL.tooth, 0.012, 0.12);
  // ---- the dial ----
  g = part(4, 0.0); band(g, 1.98, 2.36, -0.02, 0.05, PAL.second, 200); band(g, 2.335, 2.375, 0, 0.075, PAL.main, 200); band(g, 1.96, 2.0, 0, 0.075, PAL.main, 200); band(g, 2.128, 2.14, 0.03, 0.02, PAL.frame, 200);
  // ---- the triangle hand: three arrowheads on a ring ----
  { g = part(5, 0.085, { id: 'hand' }); const T = (r) => [0, 1, 2].map((i) => pol(r, TAU / 6 + i * TAU / 3)), ring = [circle(0, 0, 1.985, 160)], hole = [circle(0, 0, 1.93, 160)];
    let V = cut(cut([T(2.90)], [T(2.52)]), ring); V = cut(join(V, ring), hole); put(g, V, 0, 0.075, PAL.main, 0.026, 0.09);
    for (let i = 0; i < 3; i++) { const F = at(0, TAU / 6 + i * TAU / 3); put(g, [poly(F, [[0, 2.30], [.055, 2.18], [0, 2.02], [-.055, 2.18]])], 0, 0.06, PAL.frame, 0.018); put(g, stroke([poly(F, [[0, 2.0], [0, 2.36]])], .022), 0, 0.045, PAL.main, 0.006); disc(g, ...F(0, 2.72), 0.075, .036, .03, PAL.pale, 14); } }
  // ---- the orb and its gimbal ----
  g = part(6, -0.06, { id: 'gimbal', tilt: 0.45 }); band(g, 1.865, 1.925, 0, 0.12, PAL.brass, 180); for (const s of [-1, 1]) { rod(g, [s * 1.80, 0, .06], [s * 1.99, 0, .06], .055, PAL.pale); for (let i = 0; i < 24; i++) screw(g, ...pol(1.895, (i + .5) / 24 * TAU), 0.12, 0.02); }
  g = part(7, -0.10, { tilt: 1 }); band(g, 1.70, 1.83, 0, 0.20, PAL.main, 200); band(g, 1.735, 1.755, 0.20, 0.02, PAL.frame, 200); for (let i = 0; i < 72; i++) put(g, [poly(at(1.79, i / 72 * TAU), [[-.012, -.024], [.012, -.024], [.012, .024], [-.012, .024]])], 0.19, 0.022, i % 6 ? PAL.cast : PAL.frame, 0.004); band(g, 1.40, 1.70, -0.02, 0.06, PAL.second, 160); for (let i = 0; i < 26; i++) screw(g, ...pol(1.64, i / 26 * TAU), 0.04, 0.022);
  around(blade(), 7, 0.13, 26, BL, 0, { id: 'blade', tilt: 1, dim: true });
  around(claw(), 8, 0.03, 3, R, 0, { id: 'claw', tilt: 1 });
  // the bowl behind the glass, dark with gold ribs
  g = part(6, 0, { tilt: 1 }); { const prof = [[1.80, -.08]]; for (let i = 0; i <= 14; i++) { const t = i / 14 * TAU / 4; prof.push([1.78 * Math.cos(t), -.10 - 1.42 * Math.sin(t)]); } prof.push([0, -1.45], [1.6, -.10]); lathe(g, prof, PAL.under, { axis: 'z', seg: 72 });
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, pts = []; for (let k = 0; k <= 10; k++) { const t = k / 10 * 1.35; pts.push([...pol(1.79 * Math.cos(t), a + .10 * Math.sin(k / 10 * TAU)), -.10 - 1.43 * Math.sin(t)]); } pipe(g, pts, .028, PAL.main, 40, 8); }
    for (const t of [.45, .95]) lathe(g, [[1.80 * Math.cos(t), -.06 - 1.43 * Math.sin(t)], [1.80 * Math.cos(t) + .02, -.10 - 1.43 * Math.sin(t)], [1.80 * Math.cos(t), -.14 - 1.43 * Math.sin(t)], [1.72 * Math.cos(t), -.10 - 1.4 * Math.sin(t)]], PAL.main, { axis: 'z', seg: 72 });
    lathe(g, [[0, -1.42], [.42, -1.42], [.46, -1.5], [.30, -1.62], [.16, -1.66], [.16, -1.8], [0, -1.8]], PAL.brass, { axis: 'z', seg: 40 }); }
  // ---- the loader at twelve o'clock ----
  g = part(8, 0.16); put(g, [[[-.34, 2.00], [.34, 2.00], [.40, 2.12], [.32, 2.44], [.24, 2.52], [-.24, 2.52], [-.32, 2.44], [-.40, 2.12]]], 0, 0.14, PAL.main, 0.035, 0.07); put(g, [[[-.09, 2.05], [.09, 2.05], [.09, 2.46], [-.09, 2.46]]], 0.14, 0.01, PAL.rubber, 0.003);
  for (const x of [-1, 1]) { put(g, [[[x * .30, 2.14], [x * .14, 2.08], [x * .14, 2.40], [x * .25, 2.38]]], 0.14, 0.012, PAL.under, 0.004); rod(g, [x * .20, 2.42, .10], [x * .20, 2.92, .10], .075, PAL.main, 20); for (const y of [2.44, 2.66, 2.88]) rod(g, [x * .20, y, .10], [x * .20, y + .05, .10], .092, PAL.frame, 20); screw(g, x * .31, 2.10, .14, .032); }
  put(g, [[[0, 1.80], [.095, 1.965], [-.095, 1.965]]], 0.10, 0.05, PAL.accent, 0.012); for (const y of [2.06, 2.50]) rod(g, [0, y, .19], [0, y + .06, .19], .085, PAL.brass, 20);
  g = part(8, 0.16, { id: 'plunger' }); for (const x of [-1, 1]) rod(g, [x * .20, 2.55, .10], [x * .20, 3.12, .10], .04, PAL.pale, 14);
  put(g, [[[-.30, 3.06], [.30, 3.06], [.34, 3.16], [.27, 3.30], [.18, 3.21], [-.18, 3.21], [-.27, 3.30], [-.34, 3.16]]], 0.05, 0.12, PAL.main, 0.028, 0.06); rod(g, [0, 3.02, .19], [0, 3.20, .19], .085, PAL.brass, 20); for (const x of [-.24, .24]) screw(g, x, 3.13, .17, .03);
  // ---- slow wheels seen through the open work ----
  { const bag = new Bag(); put(bag, gear(.52, 30, .06, .06, 5, .12), 0, .07, PAL.tooth, .012, .12); disc(bag, 0, 0, .07, .09, .05, PAL.main, 18); around(bag, 0, -0.62, 7, 2.72, 0, { id: 'slow' }); }
  // ---- the frame behind ----
  g = part(0, -0.98); put(g, cut([circle(0, 0, 2.92, 160)], [circle(0, 0, 2.50, 160)]), 0, .16, PAL.main, .03, .14); band(g, 2.68, 2.74, .16, .02, PAL.under, 160);
  for (let i = 0; i < 7; i++) { rod(g, [...pol(TRAIN.carrier, (i + .5) / 7 * TAU), .1], [...pol(TRAIN.carrier, (i + .5) / 7 * TAU), .8], .06, PAL.pale); rod(g, [...pol(2.72, i / 7 * TAU), .1], [...pol(2.72, i / 7 * TAU), .4], .045, PAL.pale); }
  return parts;
}
