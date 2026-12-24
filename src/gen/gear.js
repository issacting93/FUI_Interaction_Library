/**
 * Gears that really mesh. Every wheel in a train shares one module (pitch radius / teeth), so teeth keep their size.
 *
 *   gearPath(44, 232)                         closed outline of a wheel, tooth 0 at 12 o'clock
 *   gearPath(72, 380, { inside: true })       the same for a ring gear, teeth pointing in
 *   planets(72, 44, 4)                        where planets fit between a ring and a sun, and how to turn each part
 */
import { pol } from '../core/svg.js';
const at = (r, a) =>
  pol(r, a)
    .map((v) => +v.toFixed(2))
    .join(' ');

export function gearPath(n, r, { inside = false } = {}) {
  const m = (2 * r) / n,
    p = 360 / n,
    q = inside ? -1 : 1,
    root = r - q * m * 1.05,
    tip = r + q * m * 0.85;
  let d = '';
  for (let i = 0; i < n; i++) {
    const a = i * p;
    d += `${i ? 'L' : 'M'}${at(root, a - p * 0.3)}L${at(tip, a - p * 0.15)}L${at(tip, a + p * 0.15)}L${at(root, a + p * 0.3)}`;
  }
  return d + 'Z';
}
/** Planets sit only where both meshes line up, so the spacing is as even as the tooth counts allow. */
export function planets(ring, sun, count) {
  const z = (ring - sun) / 2,
    sum = ring + sun,
    first = 180 - 180 / z;
  return {
    z,
    ring: (((first * z) / 360 - 0.5) * 360) / ring,
    at: Array.from({ length: count }, (_, k) => {
      const a = (Math.round((k / count) * sum) / sum) * 360;
      return { a, turn: a + 180 - ((0.5 - (a * sun) / 360) * 360) / z };
    }),
    /** Turn of each part when the sun has turned by s degrees and the carrier stands still. */
    turn: (s) => ({ sun: s, planet: (-s * sun) / z, ring: (-s * sun) / ring }),
  };
}
