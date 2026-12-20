import { FuiElement, define, injectCSS } from '../core/base.js';
import { h, pol, arc, clamp, rad } from '../core/svg.js';

const CSS = `
fui-signal-wheel{display:block;width:var(--fui-dial-size,min(70vw,360px));aspect-ratio:1;color:var(--fui-ink);touch-action:none;cursor:grab;outline:none}
fui-signal-wheel:active{cursor:grabbing}
fui-signal-wheel:focus-visible{outline:2px solid var(--fui-signal);outline-offset:6px}
fui-signal-wheel svg{width:100%;height:100%;overflow:visible}
fui-signal-wheel .g{fill:none;stroke:currentColor;stroke-width:var(--fui-stroke-hair)}
fui-signal-wheel .s{fill:var(--fui-signal);stroke:none}
fui-signal-wheel .fill{fill:none;stroke:var(--fui-signal);stroke-width:5}
fui-signal-wheel text{fill:currentColor;font:400 9px var(--fui-font-mono);letter-spacing:.14em}
`;
export class FuiSignalWheel extends FuiElement {
  static meta = {
    tag: 'fui-signal-wheel', category: 'instrument',
    summary: 'A draggable wheel that reads two things at once: the angle is polarity (-1 to 1), the distance from the centre is likelihood (0 to 1). Fires fui-input while you drag. Arrow keys nudge it.',
    example: '<fui-signal-wheel polarity="0.3" likelihood="0.6"></fui-signal-wheel>',
    props: {
      polarity: { type: 'number', min: -1, max: 1, step: .01, default: 0, summary: 'Angle of the marker. -1 is the left end, 1 the right end, 0 straight up.' },
      likelihood: { type: 'number', min: 0, max: 1, step: .01, default: .5, summary: 'Distance of the marker from the centre.' },
    },
  };
  mount() {
    injectCSS('signal-wheel', CSS); this.tabIndex = 0; this.setAttribute('role', 'slider'); this.setAttribute('aria-label', 'Polarity and likelihood');
    const at = (e) => { const b = this.getBoundingClientRect(), x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2, R = b.width / 2 * .85; const a = Math.atan2(x, -y) * 180 / Math.PI; this._set(clamp(a / 150, -1, 1), clamp(Math.hypot(x, y) / R)); };
    this.addEventListener('pointerdown', (e) => { this.setPointerCapture(e.pointerId); this._drag = true; at(e); });
    this.addEventListener('pointermove', (e) => { if (this._drag) at(e); });
    this.addEventListener('pointerup', () => { this._drag = false; });
    this.addEventListener('keydown', (e) => { const s = e.shiftKey ? .1 : .02, p = this.get('polarity'), l = this.get('likelihood'); const m = { ArrowLeft: [p - s, l], ArrowRight: [p + s, l], ArrowUp: [p, l + s], ArrowDown: [p, l - s] }[e.key]; if (m) { e.preventDefault(); this._set(clamp(m[0], -1, 1), clamp(m[1])); } });
  }
  _set(p, l) { this.polarity = +p.toFixed(3); this.likelihood = +l.toFixed(3); this.emit('fui-input', { polarity: this.get('polarity'), likelihood: this.get('likelihood') }); }
  propChanged() { this.invalidate(); }
  update() {
    const p = this.get('polarity'), l = this.get('likelihood'), svg = h('svg', { viewBox: '-200 -200 400 400', 'aria-hidden': 'true' });
    for (const R of [60, 110, 160]) h('circle', { r: R, class: 'g', opacity: R === 160 ? 1 : .5 }, svg);
    for (let a = -150; a <= 150; a += 10) { const [x0, y0] = pol(160, a), [x1, y1] = pol(a % 50 === 0 ? 146 : 152, a); h('line', { x1: x0, y1: y0, x2: x1, y2: y1, class: 'g' }, svg); }
    h('path', { d: 'M0 -160V160M-160 0H160', class: 'g', opacity: .35 }, svg);
    const a = p * 150, R = l * 160, [x, y] = pol(R, a);
    h('path', { d: arc(176, Math.min(0, a), Math.max(0, a)), class: 'fill' }, svg);
    h('line', { x1: 0, y1: 0, x2: x, y2: y, class: 'g', 'stroke-width': 1.4 }, svg);
    h('circle', { cx: x, cy: y, r: 8, class: 's' }, svg); h('circle', { cx: x, cy: y, r: 14, class: 'g' }, svg);
    h('text', { x: -176, y: 190 }, svg).textContent = 'POL ' + (p >= 0 ? '+' : '') + p.toFixed(2);
    h('text', { x: 176, y: 190, 'text-anchor': 'end' }, svg).textContent = 'LKL ' + l.toFixed(2);
    this.setAttribute('aria-valuetext', `polarity ${p.toFixed(2)}, likelihood ${l.toFixed(2)}`);
    this.innerHTML = ''; this.append(svg);
  }
}
define(FuiSignalWheel);
