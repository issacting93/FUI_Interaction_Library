import { FuiElement, define, injectCSS } from '../core/base.js';
import { frame } from '../core/loop.js';
import { h, pol, watchVisible, wrap, rad } from '../core/svg.js';

const CSS = `
fui-bearing-stack{display:block;width:var(--fui-dial-size,min(80vw,420px));aspect-ratio:1;color:var(--fui-ink);touch-action:none;cursor:grab;outline:none}
fui-bearing-stack:focus-visible{outline:2px solid var(--fui-signal);outline-offset:6px}
fui-bearing-stack svg{width:100%;height:100%;overflow:visible}
fui-bearing-stack .g{fill:none;stroke:currentColor;stroke-width:var(--fui-stroke-hair)}
fui-bearing-stack .f{fill:var(--fui-signal)}
fui-bearing-stack .s{stroke:var(--fui-signal);fill:none}
fui-bearing-stack text{fill:currentColor;font:400 10px var(--fui-font-mono);letter-spacing:.16em}
fui-bearing-stack .k{opacity:.6}
fui-bearing-stack .b{font:500 13px var(--fui-font-mono)}
`;
/** Initial great-circle bearing and distance in km (haversine). */
function geo(la1, lo1, la2, lo2) {
  const p1 = rad(la1), p2 = rad(la2), dl = rad(lo2 - lo1);
  const y = Math.sin(dl) * Math.cos(p2), x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
  const a = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return { brg: wrap(Math.atan2(y, x) * 180 / Math.PI), km: 12742 * Math.asin(Math.min(1, Math.sqrt(a))) };
}
export class FuiBearingStack extends FuiElement {
  static drive = { prop: 'heading', from: 0, to: 359, snap: true };
  static meta = {
    tag: 'fui-bearing-stack', category: 'instrument',
    summary: 'A stack of light rings seen in perspective, with real navigation arithmetic: magnetic heading becomes true heading through the declination, and the great-circle bearing and distance to a waypoint sit on the top ring. Drag to turn.',
    example: '<fui-bearing-stack heading="40" declination="-13"></fui-bearing-stack>',
    props: {
      heading: { type: 'number', min: 0, max: 359, step: 1, default: 40, summary: 'Magnetic heading in degrees.' },
      declination: { type: 'number', min: -30, max: 30, step: 1, default: -13, summary: 'Magnetic declination in degrees (east positive).' },
      lat: { type: 'number', min: -90, max: 90, step: .01, default: 40.73, summary: 'Your latitude.' },
      lon: { type: 'number', min: -180, max: 180, step: .01, default: -73.99, summary: 'Your longitude.' },
      wlat: { type: 'number', min: -90, max: 90, step: .01, default: 1.35, summary: 'Waypoint latitude.' },
      wlon: { type: 'number', min: -180, max: 180, step: .01, default: 103.82, summary: 'Waypoint longitude.' },
      wlabel: { type: 'string', default: 'SIN', summary: 'Waypoint label.' },
      auto: { type: 'boolean', default: false, summary: 'Drift slowly on its own.' },
    },
  };
  mount() {
    injectCSS('bearing-stack', CSS); this.tabIndex = 0; this.setAttribute('role', 'slider'); this.setAttribute('aria-label', 'Magnetic heading'); this._vis = watchVisible(this);
    const ang = (e) => { const b = this.getBoundingClientRect(); return Math.atan2(e.clientX - b.left - b.width / 2, -(e.clientY - b.top - b.height / 2) / .34) * 180 / Math.PI; };
    this.addEventListener('pointerdown', (e) => { this.setPointerCapture(e.pointerId); this._p = ang(e); });
    this.addEventListener('pointermove', (e) => { if (this._p == null) return; const a = ang(e); let d = a - this._p; if (d > 180) d -= 360; if (d < -180) d += 360; this._p = a; this._set(this.get('heading') + d); });
    this.addEventListener('pointerup', () => { this._p = null; });
    this.addEventListener('keydown', (e) => { const s = e.shiftKey ? 15 : 3; if (e.key === 'ArrowLeft') { e.preventDefault(); this._set(this.get('heading') - s); } if (e.key === 'ArrowRight') { e.preventDefault(); this._set(this.get('heading') + s); } });
    this._off = frame(() => { if (this._vis.on && this.get('auto') && this._p == null) { this.put('heading', wrap(this.get('heading') + .15)); } });
  }
  unmount() { this._off?.(); this._vis?.stop(); }
  _set(v) { this.heading = Math.round(wrap(v)); this.emit('fui-input', { heading: this.get('heading') }); }
  propChanged() { this.invalidate(); }
  update() {
    const mag = this.get('heading'), dec = this.get('declination'), tru = wrap(mag + dec), w = geo(this.get('lat'), this.get('lon'), this.get('wlat'), this.get('wlon')), rel = wrap(w.brg - tru);
    const svg = h('svg', { viewBox: '-200 -200 400 400', 'aria-hidden': 'true' }), K = .34, R = 168;
    const ring = (r, y, cls = 'g', op = 1) => h('ellipse', { rx: r, ry: r * K, cy: y, class: cls, opacity: op }, svg);
    // lower rings fade, a column of light joins them
    [[R * .55, 78, .2], [R * .75, 52, .3], [R * .9, 26, .45]].forEach(([r, y, o]) => ring(r, y, 'g', o));
    for (const a of [0, 90, 180, 270]) { const [x, y] = pol(R, a); h('line', { x1: x * .55 / 1, y1: y * K * .55 + 78, x2: x, y2: y * K, class: 'g', opacity: .15 }, svg); }
    ring(R + 14, 0, 'g', .35); ring(R, 0);
    // top ring card turns with magnetic heading; north mark follows declination
    const card = h('g', {}, svg);
    for (let a = 0; a < 360; a += 5) { const A = a - mag, L = a % 30 === 0 ? 12 : 6, [x0, y0] = pol(R, A), [x1, y1] = pol(R - L, A); h('line', { x1: x0, y1: y0 * K, x2: x1, y2: y1 * K, class: 'g', opacity: a % 30 === 0 ? 1 : .55 }, card); }
    for (const [l, a] of [['N', 0], ['E', 90], ['S', 180], ['W', 270]]) { const [x, y] = pol(R - 26, a - mag); h('text', { x, y: y * K, 'text-anchor': 'middle', 'dominant-baseline': 'middle', class: 'b', opacity: y > 0 ? .55 : 1 }, card).textContent = l; }
    // true north tick (declination offset) in signal colour
    { const [x0, y0] = pol(R + 14, -mag + dec), [x1, y1] = pol(R - 4, -mag + dec); h('line', { x1: x0, y1: y0 * K, x2: x1, y2: y1 * K, class: 's', 'stroke-width': 2 }, svg); h('text', { x: x0 * 1.0, y: y0 * K - 8, 'text-anchor': 'middle', class: 'k' }, svg).textContent = 'TN'; }
    // waypoint on the ring at its relative bearing
    { const [x, y] = pol(R, rel), [ox, oy] = pol(R + 22, rel); h('line', { x1: 0, y1: 0, x2: x, y2: y * K, class: 's', 'stroke-dasharray': '2 4', opacity: .8 }, svg); h('circle', { cx: x, cy: y * K, r: 5, class: 'f' }, svg); h('text', { x: ox, y: oy * K + 3, 'text-anchor': 'middle' }, svg).textContent = this.get('wlabel'); }
    // lubber pointer at the front (bottom of the ellipse = viewer)
    h('path', { d: `M0 ${R * K + 8} l7 12 h-14 z`, fill: 'currentColor' }, svg);
    // readouts
    const rows = [['MAG', String(Math.round(mag)).padStart(3, '0') + '°'], ['TRU', String(Math.round(tru)).padStart(3, '0') + '°'], ['BRG', String(Math.round(w.brg)).padStart(3, '0') + '°'], ['DST', Math.round(w.km).toLocaleString('en-US') + ' KM']];
    rows.forEach(([k, v], i) => { h('text', { x: -190, y: 120 + i * 18, class: 'k' }, svg).textContent = k; h('text', { x: -150, y: 120 + i * 18, class: 'b' }, svg).textContent = v; });
    h('text', { x: 190, y: 138, 'text-anchor': 'end', class: 'k' }, svg).textContent = `DECL ${dec > 0 ? '+' : ''}${dec}°`;
    this.setAttribute('aria-valuenow', mag); this.innerHTML = ''; this.append(svg);
  }
}
define(FuiBearingStack);
