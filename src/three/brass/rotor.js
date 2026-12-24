// Brass rotor. Sizes are read off the concept image: 1 unit = 100 px of its 1024 px frame. +z faces the viewer.
import * as THREE from '../../vendor/three.module.min.js';
import { Bag, PAL, solid, stud, circle, stroke, cut, join, off, pieces, BOLT, rng } from '../machines/panel.js';
import { tube, turned } from '../machines/solid.js';
export const TAU = Math.PI * 2;
const none = () => [0, 0, 0];
// angles are measured clockwise from twelve o'clock, like the drawing
export const pol = (r, a) => [r * Math.sin(a), r * Math.cos(a)];
const flat = (z) => (u, v, h) => [u, v, z + h];
const put = (g, loops, z, T, slot, c = Math.min(0.02, T * 0.35), L = 0.09) => { for (const pc of pieces(loops)) solid(g, pc, { P: flat(z), bind: none, T, c, slot, L, floor: false }); };
const disc = (g, x, y, z, r, T, slot, seg = 24) => stud(g, flat(z), x, y, 0, [[r, 0], [r, T * 0.7], [r * 0.82, T], [0.0001, T]], seg, slot, none);
const ringStud = (g, x, y, z, r0, r1, T, slot, seg = 40) => stud(g, flat(z), x, y, 0, [[r1, 0], [r1, T * 0.7], [r1 - (r1 - r0) * 0.2, T], [r0 + (r1 - r0) * 0.2, T], [r0, T * 0.7], [r0, 0]], seg, slot, none);
const band = (g, r0, r1, z, T, slot, seg = 180) => ringStud(g, 0, 0, z, r0, r1, T, slot, seg);
const screw = (g, x, y, z, r, slot = PAL.brass) => { stud(g, flat(z), x, y, 0, BOLT(r), 14, slot, none); put(g, [[[x - r * 0.45, y - r * 0.09], [x + r * 0.45, y - r * 0.09], [x + r * 0.45, y + r * 0.09], [x - r * 0.45, y + r * 0.09]]], z + r * 0.45, 0.004, PAL.rubber, 0.001, 0.3); };
// a local frame at angle a, radius r: x across, y outward
const at = (r, a) => { const [cx, cy] = pol(r, a), c = Math.cos(a), s = Math.sin(a); return (x, y) => [cx + x * c + y * s, cy - x * s + y * c]; };
const poly = (F, pts) => pts.map(([x, y]) => F(x, y));
const rrect = (x0, y0, x1, y1, r) => { const p = []; for (const [cx, cy, a] of [[x1 - r, y1 - r, 0], [x0 + r, y1 - r, 1], [x0 + r, y0 + r, 2], [x1 - r, y0 + r, 3]]) for (let i = 0; i <= 4; i++) { const t = (a + i / 4) * Math.PI / 2; p.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); } return p; };

export function gear(r, teeth, depth, rim, spokes, hub, ph = 0) {
  const out = []; for (let i = 0; i < teeth; i++) { const a = ph + i / teeth * TAU, w = TAU / teeth; for (const [t, q] of [[0, r - depth], [0.16, r], [0.46, r], [0.62, r - depth]]) out.push(pol(q, a + t * w)); }
  let holes = []; const inner = r - depth - rim;
  if (spokes && inner > hub + 0.02) for (let i = 0; i < spokes; i++) { const a = ph + i / spokes * TAU, da = TAU / spokes, g0 = 0.028 / inner, g1 = 0.028 / hub, loop = []; for (let k = 0; k <= 10; k++) loop.push(pol(inner, a + g0 + (da - 2 * g0) * k / 10)); for (let k = 10; k >= 0; k--) loop.push(pol(hub, a + Math.min(g1, da * 0.3) + (da - 2 * Math.min(g1, da * 0.3)) * k / 10)); holes.push(loop); }
  return holes.length ? cut([out], holes) : [out];
}

// one outer clamp in pieces that move: a black shield, two jaws, and the strap that bolts into the ring.
// Drawn pointing outward along +y about its own centre.
export const JAW = [.24, -.41];   // where a jaw pivots
function clampBase() {
  const g = new Bag(), shield = [[-.40, -.56], [.40, -.56], [.62, -.34], [.67, .30], [.50, .56], [-.50, .56], [-.67, .30], [-.62, -.34]];
  put(g, [shield], 0, 0.20, PAL.second, 0.05); for (const pc of [off([shield], -0.045)]) put(g, cut(pc, off(pc, -0.022)), 0.20, 0.025, PAL.frame, 0.006);
  put(g, [rrect(-.20, -.38, .20, .38, .04)], 0.20, 0.03, PAL.cast, 0.008);   // what shows when the jaws part
  for (const x of [-.135, .135]) put(g, [rrect(x - .014, -.30, x + .014, .32, .01)], 0.23, 0.015, PAL.glow, 0.003);
  for (let i = 0; i < 6; i++) put(g, [rrect(-.10, -.26 + i * .10, .10, -.22 + i * .10, .008)], 0.23, 0.02, PAL.brass, 0.004);
  return g;
}
// the same part for the other hand
function mirrored(a) { const g = new Bag(); for (let i = 0; i < a.p.length; i += 9) for (const q of [0, 6, 3]) { const k = i + q; g.p.push(-a.p[k], a.p[k + 1], a.p[k + 2]); g.n.push(-a.n[k], a.n[k + 1], a.n[k + 2]); g.t.push(a.t[k], a.t[k + 1], a.t[k + 2]); g.b.push(0, 0, 0); } return g; }
function clampJaw() {
  const g = new Bag();
  const win = [[[.40, .34], [.14, .34], [.14, .02], [.26, -.04], [.42, .12]], [[.30, -.20], [.15, -.14], [.15, -.34]]], half = [[.008, -.43], [.30, -.43], [.47, -.25], [.50, .26], [.39, .42], [.008, .42]];
  put(g, cut([half], win), 0.20, 0.11, PAL.main, 0.035, 0.07); put(g, cut(off([win[0]], 0.035), [win[0]]), 0.31, 0.02, PAL.frame, 0.006);
  for (const [x, y] of [[.40, -.22], [.43, .34]]) screw(g, x, y, 0.31, 0.045); screw(g, JAW[0], JAW[1], 0.31, 0.034, PAL.frame);
  return g;
}
function clampStrap() {
  const g = new Bag();
  put(g, [rrect(-.11, -.72, .11, .24, .06)], 0.32, 0.10, PAL.main, 0.03); put(g, [rrect(-.045, -.52, .045, .06, .03)], 0.42, 0.025, PAL.frame, 0.008);
  g.add(tube([[-.22, -.55, .40], [.22, -.55, .40]], 0.052, { seg: 2, sides: 14 }), PAL.brass, none); for (const x of [-.22, .22]) g.add(tube([[x - .02, -.55, .40], [x + .02, -.55, .40]], 0.072, { seg: 1, sides: 14 }), PAL.frame, none);
  put(g, [rrect(-.17, .20, .17, .36, .04)], 0.31, 0.09, PAL.main); screw(g, 0, .28, 0.40, 0.045); screw(g, 0, -.38, 0.42, 0.045);
  return g;
}
// the keeper on the board: a black seat, the gold U that lifts, and its latch
function keeperSeat() { const g = new Bag(); put(g, [rrect(-.31, -.34, .31, .34, .07)], 0, 0.07, PAL.second, 0.02); put(g, [rrect(-.16, -.16, .16, .18, .03)], 0.07, 0.02, PAL.cast, 0.006); for (const x of [-.09, .09]) put(g, [rrect(x - .02, -.09, x + .02, .11, .015)], 0.09, 0.02, PAL.glow, 0.004); return g; }
function keeperTop() {
  const g = new Bag(), slots = [[[-.13, .14], [-.05, .14], [-.05, -.12], [-.13, -.12]], [[.13, .14], [.05, .14], [.05, -.12], [.13, -.12]]];
  put(g, cut([[[-.26, -.22], [-.16, -.31], [.16, -.31], [.26, -.22], [.26, .25], [.17, .30], [-.17, .30], [-.26, .25]]], slots), 0.07, 0.10, PAL.main, 0.032, 0.06);
  for (const [x, y] of [[-.2, .23], [.2, .23], [0, .22]]) screw(g, x, y, 0.17, 0.030);
  return g;
}
function latch() { const g = new Bag(); put(g, [rrect(-.11, -.27, .11, -.18, .03)], 0.17, 0.035, PAL.brass, 0.01); put(g, [rrect(-.02, -.20, .02, -.02, .012)], 0.17, 0.03, PAL.pale, 0.008); return g; }
// a black circuit carrier; its four keys are pressed one after another
function chip() { const g = new Bag(); put(g, [rrect(-.13, -.36, .13, .36, .03)], 0, 0.09, PAL.second, 0.018);
  for (let i = 0; i < 4; i++) { const y = -.26 + i * .165; for (const x of [-1, 1]) for (let k = -1; k <= 1; k++) put(g, [rrect(x * .098 - .018, y + k * .028 - .007, x * .098 + .018, y + k * .028 + .007, .003)], 0.09, 0.012, PAL.brass, 0.002); }
  screw(g, 0, .33, 0.09, 0.024); screw(g, 0, -.33, 0.09, 0.024); return g; }
function chipKey() { const g = new Bag(); put(g, [rrect(-.075, -.045, .075, .045, .012)], 0, 0.055, PAL.cast, 0.010); put(g, [rrect(-.045, -.012, .045, .012, .006)], 0.055, 0.008, PAL.brass, 0.002); return g; }
function clip() { const g = new Bag(); put(g, [rrect(-.09, -.05, .09, .05, .02)], 0, 0.05, PAL.pale, 0.012); screw(g, -.05, 0, 0.05, 0.022); screw(g, .05, 0, 0.05, 0.022); return g; }
function runner() { const g = new Bag(); put(g, [rrect(-.09, -.035, .09, .035, .02)], 0, 0.08, PAL.main, 0.015); screw(g, 0, 0, 0.08, 0.026, PAL.frame); return g; }
function grip() { const g = new Bag(); put(g, [rrect(-.20, -.075, .20, .075, .05)], 0, 0.10, PAL.main, 0.03); put(g, [rrect(-.13, -.035, .13, .035, .025)], 0.10, 0.03, PAL.pale, 0.012); for (const x of [-.16, .16]) screw(g, x, 0, 0.10, 0.028); return g; }
function sleeper() { const g = new Bag(); put(g, [rrect(-.07, -.10, .07, .10, .02)], 0, 0.07, PAL.second, 0.012); screw(g, 0, .05, 0.07, 0.022); put(g, [rrect(-.03, -.07, .03, -.02, .008)], 0.07, 0.02, PAL.brass, 0.004); return g; }
// a shutter leaf, hung from its pivot at the origin and reaching inward
function leaf() { const g = new Bag(); put(g, [[[-.035, .03], [.035, .03], [.10, -.05], [.13, -.13], [.10, -.19], [-.02, -.185], [-.12, -.16], [-.13, -.08]]], 0, 0.012, PAL.main, 0.004, 0.05); screw(g, 0, 0, 0.012, 0.018); return g; }
const knob = () => { const g = new Bag(); disc(g, 0, 0, 0, .19, .10, PAL.main, 36); ringStud(g, 0, 0, .10, .105, .165, .07, PAL.second, 36); ringStud(g, 0, 0, .10, .055, .085, .09, PAL.brass, 28); disc(g, 0, 0, .10, .05, .06, PAL.rubber); for (let i = 0; i < 4; i++) screw(g, ...pol(.135, i / 4 * TAU + .8), .17, .016); return g; };

export const CHAIN = { r: 3.34, n: 42, teeth: 20 }, WHEEL = { pitch: 0.885, teeth: 40, pinion: 8 }, STEPS = 14;
// parts: { id, bag, z, layer (for opening), copies: [{ x, y, rot, a }] }; motion.js moves the ones that have an id
export function build() {
  const parts = [];
  const part = (layer, z, o = {}) => { const bag = new Bag(); parts.push({ bag, z, layer, copies: [{ x: 0, y: 0, rot: 0, a: 0 }], ...o }); return bag; };
  const around = (bag, layer, z, n, r, ph = 0, o = {}) => parts.push({ bag, z, layer, copies: Array.from({ length: n }, (_, i) => { const a = ph + i / n * TAU, [x, y] = pol(r, a); return { x, y, rot: -a, a }; }), ...o });
  const N = 14, step = TAU / N, PH = step / 2;
  for (const [id, bag] of [['clampBase', clampBase()], ['jawR', clampJaw()], ['jawL', mirrored(clampJaw())], ['strap', clampStrap()]]) around(bag, 0, -0.55, N, 4.47, PH, { id });
  let g = part(0, -0.5); band(g, 3.70, 3.90, 0, 0.20, PAL.main); band(g, 3.62, 3.69, -0.02, 0.14, PAL.second);
  for (let i = 0; i < 168; i++) if (i % 4) put(g, [poly(at(3.80, i / 168 * TAU), [[-.006, -.04], [.006, -.04], [.006, .04], [-.006, .04]])], 0.20, 0.006, PAL.rubber, 0.001, 0.3);
  for (let i = 0; i < N * 2; i++) screw(g, ...pol(3.80, i / (N * 2) * TAU), 0.20, 0.038);
  // one closed train of 42 equal wheels under the keepers: each really meshes with the next, so neighbours counter-turn
  { const n = N * 3, pitch = CHAIN.r * Math.sin(Math.PI / n), mod = 2 * pitch / CHAIN.teeth;
    for (const odd of [0, 1]) { const bag = new Bag(); put(bag, gear(pitch + mod * 0.85, CHAIN.teeth, mod * 1.9, 0.035, odd ? 6 : 5, 0.075), 0, 0.055, odd ? PAL.frame : PAL.brass, 0.010, 0.2); disc(bag, 0, 0, .055, .055, .035, PAL.main, 16); ringStud(bag, 0, 0, .055, .115, .135, .012, odd ? PAL.brass : PAL.frame, 24); screw(bag, 0, 0, .09, .026);
      around(bag, 1, -0.80, n / 2, CHAIN.r, odd * TAU / n, { id: odd ? 'chainB' : 'chainA' }); } }
  around(keeperSeat(), 2, -0.55, N, 3.35, PH); around(keeperTop(), 2, -0.55, N, 3.35, PH, { id: 'keeper' }); around(latch(), 2, -0.55, N, 3.35, PH, { id: 'latch' });
  around(chip(), 2, -0.60, N, 3.33, 0); { const bag = chipKey(), copies = []; for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) { const a = i * step, [x, y] = at(3.33, a)(0, -.26 + k * .165); copies.push({ x, y, rot: -a, a, k, i }); } parts.push({ bag, z: -0.51, layer: 2, id: 'key', copies }); }
  // the glass ring's metal: gold bed, lit teeth
  g = part(3, -0.36, { id: 'bed' }); band(g, 2.86, 3.04, 0, 0.22, PAL.main); band(g, 2.915, 2.935, 0.22, 0.02, PAL.frame); band(g, 2.62, 2.72, 0, 0.26, PAL.brass); band(g, 2.655, 2.685, 0.26, 0.015, PAL.glow); band(g, 2.71, 2.85, -0.05, 0.08, PAL.second);
  for (let i = 0; i < 150; i++) put(g, [poly(at(2.78, i / 150 * TAU), [[-.022, -.065], [.022, -.065], [.022, .065], [-.022, .065]])], 0.03, 0.06, i % 6 ? PAL.tooth : PAL.glow, 0.008, 0.3);
  around(clip(), 3, -0.13, 12, 2.95, 0.13, { id: 'clip' });
  g = part(3, -0.42); band(g, 2.24, 2.60, -0.04, 0.05, PAL.second); band(g, 2.595, 2.625, 0, 0.09, PAL.main); band(g, 2.415, 2.432, 0, 0.04, PAL.frame); band(g, 2.235, 2.265, 0, 0.09, PAL.main);
  // dark track with gold rails and little sleepers
  g = part(4, -0.62, { id: 'track' }); band(g, 1.76, 2.22, -0.08, 0.05, PAL.under); for (const [r, w, s] of [[1.79, .025, PAL.frame], [1.97, .018, PAL.brass], [2.04, .018, PAL.frame], [2.19, .025, PAL.main]]) band(g, r, r + w, -0.03, 0.06, s);
  around(sleeper(), 4, -0.65, 36, 2.10, 0, { id: 'sleeper' });
  for (let i = 0; i < 72; i++) put(g, [poly(at(1.88, i / 72 * TAU), [[-.018, -.075], [.018, -.075], [.018, .075], [-.018, .075]])], -0.03, 0.045, i % 3 ? PAL.cast : PAL.frame, 0.006, 0.3);
  g = part(5, -0.46); band(g, 1.66, 1.75, 0, 0.14, PAL.tooth); band(g, 1.745, 1.775, 0, 0.10, PAL.main); band(g, 1.625, 1.655, 0, 0.10, PAL.main);
  // the two great wheels
  g = part(6, -0.42, { id: 'great' }); put(g, cut(gear(1.60, 46, 0.14, 0, 0, 0), [circle(0, 0, 1.30, 90)]), 0, 0.02, PAL.under); put(g, cut(gear(1.60, 46, 0.13, 0, 0, 0), [circle(0, 0, 1.30, 90)]), 0.02, 0.11, PAL.main, 0.028, 0.07); band(g, 1.34, 1.38, 0.12, 0.05, PAL.frame);
  g = part(7, -0.54, { id: 'ringwheel' }); put(g, cut(gear(1.27, 54, 0.07, 0, 0, 0), [circle(0, 0, 1.04, 80)]), 0, 0.09, PAL.brass, 0.018, 0.07); for (let i = 0; i < 24; i++) { const [x, y] = pol(1.12, i / 24 * TAU); disc(g, x, y, 0.09, 0.028, 0.025, i % 2 ? PAL.rubber : PAL.main, 10); }
  // the centre wheel and the six pinions it drives, cut to one module so the teeth engage
  { const m = 2 * WHEEL.pitch / WHEEL.teeth, pr = m * WHEEL.pinion / 2; g = part(7, -0.36, { id: 'wheel' }); put(g, gear(WHEEL.pitch + m * 0.85, WHEEL.teeth, m * 1.8, 0.09, 8, 0.56), 0, 0.09, PAL.main, 0.018, 0.07);
    const bag = new Bag(); put(bag, gear(pr + m * 0.85, WHEEL.pinion, m * 1.8, 0.05, 0, 0.04), 0, 0.10, PAL.brass, 0.014, 0.1); disc(bag, 0, 0, .10, .075, .03, PAL.main, 18); screw(bag, 0, 0, .13, .035); around(bag, 8, -0.365, 6, WHEEL.pitch + pr, TAU / 12, { id: 'pinion' }); }
  // the six-arm gimbal
  g = part(9, -0.05, { id: 'gimbal' }); band(g, 0.70, 0.77, 0, 0.09, PAL.main); band(g, 1.30, 1.335, -0.04, 0.07, PAL.main);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, F = at(0, a); for (const x of [-.045, .045]) put(g, [poly(F, [[x - .016, .72], [x + .016, .72], [x + .016, 1.52], [x - .016, 1.52]])], -0.01, 0.07, PAL.main, 0.01);
  }
  { const bag = runner(), copies = []; for (let i = 0; i < 6; i++) for (const k of [0, 1, 2]) { const a = i / 6 * TAU, [x, y] = pol(.90 + k * .21, a); copies.push({ x, y, rot: -a, a, k, i }); } parts.push({ bag, z: -0.05, layer: 9, id: 'runner', copies }); }
  around(knob(), 9, 0.0, 6, 1.58, 0, { id: 'knob' });
  around(grip(), 9, 0.04, 2, 1.12, TAU / 4, { id: 'grip' });
  // centre movement
  g = part(10, -0.34); disc(g, 0, 0, -0.12, 0.70, 0.12, PAL.second, 80); band(g, 0.64, 0.72, 0, 0.14, PAL.brass); for (let i = 0; i < 16; i++) screw(g, ...pol(0.68, i / 16 * TAU), 0.14, 0.024);
  for (const [x, y, r, sp] of [[-.34, .24, .25, .7], [.38, .15, .22, -.8], [.12, -.40, .27, .55], [-.33, -.27, .2, -.9]]) { const bag = new Bag(); put(bag, gear(r, Math.round(r * 110), 0.03, 0.028, 4, r * 0.22), 0, 0.045, PAL.brass, 0.009, 0.12); disc(bag, 0, 0, .045, .035, .05, PAL.pale, 10); parts.push({ bag, z: -0.30 + r * 0.1, layer: 10, id: 'small', rate: sp, copies: [{ x, y, rot: 0 }] }); }
  g = part(11, -0.08, { id: 'balance' }); band(g, 0.47, 0.54, 0, 0.07, PAL.main, 80); for (let i = 0; i < 3; i++) put(g, [poly(at(0, i / 3 * TAU), [[-.022, .1], [.022, .1], [.018, .49], [-.018, .49]])], 0.01, 0.04, PAL.main, 0.008); for (let i = 0; i < 14; i++) screw(g, ...pol(0.505, i / 14 * TAU), 0.07, 0.024, PAL.brass);
  g = part(11, -0.12, { id: 'hairspring' }); for (let j = 0; j < 1; j++) g.add(tube(Array.from({ length: 200 }, (_, i) => { const t = i / 199 * 5 * TAU, r = 0.09 + 0.32 * i / 199; return [...pol(r, t), 0.06]; }), 0.007, { seg: 400, sides: 5 }), PAL.pale, none);
  around(leaf(), 12, 0.03, 10, 0.50, 0, { id: 'leaf' });
  g = part(12, 0.0, { id: 'dome' }); { const dome = [[0.0001, 0]]; for (let i = 8; i >= 0; i--) { const t = i / 8 * Math.PI / 2; dome.push([0.27 * Math.sin(t), 0.21 * Math.cos(t)]); } stud(g, flat(0), 0, 0, 0, dome.reverse(), 44, PAL.pale, none); ringStud(g, 0, 0, 0.19, 0.075, 0.115, 0.035, PAL.pale, 32); ringStud(g, 0, 0, 0, 0.27, 0.33, 0.09, PAL.brass, 56); for (let i = 0; i < 8; i++) screw(g, ...pol(0.30, i / 8 * TAU + 0.2), 0.09, 0.018); }
  g = part(13, 0.20, { id: 'hand' }); { const F = at(0, TAU / 8); put(g, [poly(F, rrect(-.035, -.46, .035, .46, .03))], 0.215, 0.04, PAL.pale, 0.012); for (const y of [-.42, 0, .42]) { disc(g, ...F(0, y), y ? 0.03 : 0.23, y ? .075 : .10, y ? .075 : .05, PAL.brass, 20); screw(g, ...F(0, y), y ? 0.105 : 0.28, y ? 0.04 : 0.045); } }
  g = part(13, 0.02); for (const [a, r] of [[3.9, .55], [1.9, .58], [0.3, .56]]) { const [x, y] = pol(r, a); ringStud(g, x, y, 0, 0.03, 0.075, 0.09, PAL.main, 20); disc(g, x, y, 0, 0.034, 0.10, PAL.accent, 14); put(g, stroke([[pol(r + .05, a), pol(0.70, a + 0.16)]], 0.075, true), -0.02, 0.05, PAL.main, 0.012); }
  return parts;
}
