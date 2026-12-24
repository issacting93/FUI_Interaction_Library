import { frame } from './loop.js';
import { wrap } from './svg.js';

const RAD = 180 / Math.PI;

/**
 * Let a person turn a round piece: drag round its middle, or use the left and right arrow keys (Shift for bigger steps).
 *
 *   prop    the heading it changes, 0 to 359
 *   hand    1 when the heading follows the hand, -1 when the plate does, so the heading goes the other way
 *   squash  height over width, for a circle seen at an angle
 *   drift   how the heading moves by itself while `auto` is on: (heading, time) => heading
 *
 * Returns { stop, start }. Listeners are added once, however often the piece is moved about the page.
 */
export function turning(el, { prop, hand = 1, squash = 1, drift, see }) {
  let held = null;
  let off = null;
  const set = (v) => {
    el[prop] = Math.round(wrap(v)) % 360;
    el.emit('fui-input', { [prop]: el.get(prop) });
  };
  const angle = (e) => {
    const b = el.getBoundingClientRect();
    return Math.atan2(e.clientX - b.left - b.width / 2, (b.top + b.height / 2 - e.clientY) / squash) * RAD;
  };
  el.addEventListener('pointerdown', (e) => {
    el.setPointerCapture(e.pointerId);
    held = { a: angle(e), to: el.get(prop) };
  });
  el.addEventListener('pointermove', (e) => {
    if (!held) return;
    const a = angle(e);
    held.to += hand * (((a - held.a + 540) % 360) - 180);
    held.a = a;
    set(held.to);
  });
  for (const n of ['pointerup', 'pointercancel'])
    el.addEventListener(n, () => {
      held = null;
    });
  el.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!d || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    set(el.get(prop) + d * (e.shiftKey ? 15 : 3));
  });
  return {
    start() {
      off ||= frame((t) => {
        if (see().on && el.get('auto') && !held) el.put(prop, wrap(drift(el.get(prop), t)));
      });
    },
    stop() {
      off?.();
      off = null;
    },
  };
}
