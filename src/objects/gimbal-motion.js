/**
 * How the gimbal moves, with no drawing: gimbalPose() turns three numbers into one matrix per moving group.
 * Axes are the CAD model's: X right, Z up, the viewer at -Y, millimetres.
 *
 * The opening clock t, in seconds:
 *   0.0 drawing   the outline inks itself on, clockwise from 12 o'clock
 *   1.2 solid     shading fades in
 *   2.2 spin up   outer ring, inner ring and core turn on three axes
 *   4.0 lock      each clicks home, one after another, into one plane facing the viewer
 *   4.9 key       the arm rests on the centre port, then parks
 *   5.6 ready     everything after this is `open`, not t
 */
import { mul, rotate, translate, scale, angleTo, times } from '../core/mat4.js';

export const CUES = { drawing: 0, solid: 1.2, spin: 2.2, lock: 4, key: 4.9, ready: 5.6 };
export const CORE_RADIUS = 57; // the memory inside, mm
export const HALF_WIDTH = 196; // centre to the end of a side pivot, mm
export const RING_RADIUS = 178; // where a scene can seat its records, mm

const clamp01 = (x) => Math.max(0, Math.min(1, x));
export const smooth = (a, b, x) => {
  const k = clamp01((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const DEG = Math.PI / 180,
  TAU = Math.PI * 2;

const X = [1, 0, 0],
  Y = [0, 1, 0],
  VIEWER = [0, -1, 0];
const DIAGONAL = [0.70711, 0, -0.70711]; // the inner ring's pivots
const CORE_AXIS = [0.40558, 0.81915, 0.40558]; // the core's axle, as drawn
const RING_NORMAL = [0.57923, -0.57358, 0.57923]; // the inner ring's face, as drawn
const PORT = [0.88565, -0.2424, -0.39606]; // the centre port, on the seam between the two shells
const TILT = angleTo(DIAGONAL, RING_NORMAL, VIEWER);
const ROLL = angleTo(CORE_AXIS, PORT, RING_NORMAL);
const PORT_AT = times(PORT, 60),
  PINION = 85.91347;

/** Spin, coast to just short of home, then click in with a small overshoot. */
function detent(t, from, to, last) {
  const click = to - 0.26;
  if (t < click) return (1 - last) * smooth(from, click, t);
  const k = clamp01((t - click) / 0.24),
    c = 2.2;
  return 1 - last + last * (1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2);
}

/**
 * @param {number} t     opening clock, seconds
 * @param {number} turn  whole turns of the rings; any integer is home
 * @param {number} open  0 shut to 1 open
 * @param {boolean} fly  first opening: the port flies out past the viewer instead of shrinking into the seam
 * @returns {{groups: Object<string, number[]>, hidden: Set<string>, portHot: number, sweep: number, solid: number, camera: [number, number]}}
 */
export function gimbalPose({ t = CUES.ready, turn = 0, open = 0, fly = false }) {
  const outer = rotate(X, -TAU * detent(t, 2.05, 4.3, 0.06) + TAU * turn);
  const inner = mul(outer, rotate(DIAGONAL, (TILT + TAU) * detent(t, 2.15, 4.55, 0.07) - TAU * turn));
  const core = mul(inner, rotate(CORE_AXIS, (ROLL - 2 * TAU) * detent(t, 2, 4.8, 0.05)));
  const lids = (0.05 * clamp01(open * 12) + smooth(0, 1, open)) * 100 * DEG;
  const shA = mul(core, rotate(CORE_AXIS, -lids)),
    shB = mul(core, rotate(CORE_AXIS, lids));
  const groups = { fix: translate([0, 0, 0]), outer, inner, core, shA, shB, port3: shA, port1: shB, port2: core };

  // the trolleys run along the geared quarters; their pinions roll with them
  const run =
    26 *
    DEG *
    (Math.sin((t - 2.2) * 3.1) * smooth(2.2, 2.7, t) * (1 - smooth(3.7, 4.3, t)) + 0.8 * Math.sin(turn * TAU));
  [1, -1].forEach((side, i) => {
    const trolley = mul(outer, rotate(Y, run)),
      at = [side * PINION, 0, side * PINION];
    groups['tr' + i] = trolley;
    groups['pin' + i] = mul(trolley, translate(at), rotate(Y, -run * 14.5), translate(times(at, -1)));
  });
  groups.arm = mul(inner, rotate(DIAGONAL, -74 * DEG * smooth(5.2, 5.6, t)));

  // the centre port unscrews, then either flies out or shrinks into the seam
  const unscrew = fly ? smooth(5.4, 5.6, t) : smooth(0, 0.12, open);
  groups.port0 = fly
    ? mul(
        core,
        translate(times(PORT, unscrew * 9 + (open / 0.4) ** 1.6 * 1450)),
        rotate(PORT, unscrew * 2.4 * Math.PI + open * 2),
      )
    : mul(
        core,
        translate(times(PORT, unscrew * 8)),
        translate(PORT_AT),
        rotate(PORT, unscrew * 2),
        scale(Math.max(0.001, 1 - smooth(0.04, 0.32, open))),
        translate(times(PORT_AT, -1)),
      );

  const hidden = new Set();
  if (open >= (fly ? 0.4 : 0.32)) hidden.add('port0');
  if (open >= 0.05) hidden.add('port2');
  const swing = smooth(1.15, 2.3, t) * (1 - smooth(3.75, 4.75, t));
  return {
    groups,
    hidden,
    portHot: smooth(4.95, 5.1, t) * (fly ? 1 : clamp01(open * 20)),
    sweep: t > 1.1 ? 2 : smooth(0, 1.1, t) * 1.001,
    solid: smooth(CUES.solid, 1.9, t),
    camera: [-38 * DEG * swing, 20 * DEG * swing],
  };
}
