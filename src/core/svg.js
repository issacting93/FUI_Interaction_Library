/** Small SVG helpers shared by the instruments. */
export const NS = 'http://www.w3.org/2000/svg';
export const TAU = Math.PI * 2;
export const rad = (d) => (d * Math.PI) / 180;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const wrap = (d) => ((d % 360) + 360) % 360;
/** Create an SVG element with attributes and append it to a parent. */
export function h(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  parent?.appendChild(e);
  return e;
}
/** Point on a circle, degrees clockwise from 12 o'clock. */
export const pol = (r, a) => [r * Math.sin(rad(a)), -r * Math.cos(rad(a))];
/** SVG arc path between two angles (degrees, clockwise from 12 o'clock). */
export function arc(r, a0, a1) {
  const [x0, y0] = pol(r, a0),
    [x1, y1] = pol(r, a1);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}
/**
 * Tracks whether a piece should be moving: `on` is true while it is on screen. A piece ranked quiet moves only for a moment
 * after something about it changed, then rests.
 */
export function watchVisible(el) {
  let seen = true;
  const io = new IntersectionObserver((e) => {
    seen = e[0].isIntersecting;
  });
  io.observe(el);
  return {
    get on() {
      return seen && (el.getAttribute('rank') !== 'quiet' || performance.now() - (el._woke || 0) < 1500);
    },
    stop: () => io.disconnect(),
  };
}
