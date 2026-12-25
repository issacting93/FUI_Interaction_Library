/** Theme plumbing. A theme is one attribute (data-fui-theme) on any element; everything inside follows it. */
const subs = new Set();
let obs = null;

export function setTheme(name, el = document.documentElement) {
  el.setAttribute('data-fui-theme', name);
}
export function getTheme(el = document.documentElement) {
  return el.closest('[data-fui-theme]')?.getAttribute('data-fui-theme') || 'ink';
}
/** Call back when any data-fui-theme attribute changes anywhere in the document. Returns an unsubscribe. */
export function onThemeChange(cb) {
  if (!obs && typeof MutationObserver !== 'undefined') {
    obs = new MutationObserver(() => subs.forEach((f) => f()));
    obs.observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['data-fui-theme'] });
  }
  subs.add(cb);
  return () => subs.delete(cb);
}

let cx;
/** Any CSS colour string to [r, g, b, a] (a 0..1). */
export function parseColor(str) {
  cx ||= document.createElement('canvas').getContext('2d');
  cx.fillStyle = '#000';
  cx.fillStyle = str;
  const v = cx.fillStyle;
  if (v[0] === '#') return [parseInt(v.slice(1, 3), 16), parseInt(v.slice(3, 5), 16), parseInt(v.slice(5, 7), 16), 1];
  // a mixed colour comes back as color(srgb r g b / a), with 0 to 1 channels
  const m = v
    .replace(/^color\(\S+/, '')
    .match(/[\d.]+(e-?\d+)?/g)
    .map(Number);
  if (v.startsWith('color(')) return [m[0] * 255, m[1] * 255, m[2] * 255, m[3] ?? 1];
  return [m[0], m[1], m[2], m[3] ?? 1];
}
/** Resolve semantic tokens for canvas and WebGL code: tokens(el, {ink: 'ink', panel: 'panel'}) gives {ink:[r,g,b,a], ...}. */
export function tokens(el, map) {
  const cs = getComputedStyle(el),
    out = {};
  for (const k in map) out[k] = parseColor(cs.getPropertyValue('--fui-' + map[k]).trim() || '#000');
  return out;
}
export const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a * (c[3] ?? 1)})`;
export const num = (el, name, fallback) => {
  const v = parseFloat(getComputedStyle(el).getPropertyValue('--fui-' + name));
  return Number.isFinite(v) ? v : fallback;
};
