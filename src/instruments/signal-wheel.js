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
    // likelihood rings, labelled up the spine
    [.25, .5, .75, 1].forEach((k) => { h('circle', { r: 160 * k, class: 'g', opacity: k === 1 ? 1 : .4, 'stroke-dasharray': k === 1 ? '' : '2 4' }, svg); if (k < 1) h('text', { x: 4, y: -160 * k - 3, style: 'font-size:7px;opacity:.6' }, svg).textContent = k.toFixed(2); });
    // polarity scale on the outer ring: -1 at the left end, +1 at the right, 0 at the top
    for (let a = -150; a <= 150; a += 5) { const big = a % 30 === 0, [x0, y0] = pol(160, a), [x1, y1] = pol(big ? 172 : 166, a); h('line', { x1: x0, y1: y0, x2: x1, y2: y1, class: 'g', 'stroke-width': big ? 1.2 : .6 }, svg); if (a % 75 === 0) { const [tx, ty] = pol(184, a); h('text', { x: tx, y: ty + 3, 'text-anchor': 'middle' }, svg).textContent = (a > 0 ? '+' : '') + (a / 150).toFixed(1); } }
    h('path', { d: arc(160, 150, 210), class: 'g', 'stroke-dasharray': '1 5', opacity: .5 }, svg);
    h('text', { x: -128, y: 120, 'text-anchor': 'middle', style: 'opacity:.55' }, svg).textContent = 'NEG'; h('text', { x: 128, y: 120, 'text-anchor': 'middle', style: 'opacity:.55' }, svg).textContent = 'POS';
    const a = p * 150, R = l * 160, [x, y] = pol(R, a);
    h('path', { d: arc(196, Math.min(0, a), Math.max(0, a) + .001), class: 'fill' }, svg);
    h('path', { d: `M0 0L${pol(160, Math.min(0, a))[0]} ${pol(160, Math.min(0, a))[1]}A160 160 0 0 1 ${pol(160, Math.max(0, a) + .001)[0]} ${pol(160, Math.max(0, a) + .001)[1]}Z`, fill: 'var(--fui-signal)', opacity: .07 }, svg);
    h('circle', { r: R, class: 'g', stroke: 'var(--fui-signal)', opacity: .6 }, svg);
    h('line', { x1: 0, y1: 0, x2: x, y2: y, class: 'g', 'stroke-width': 1.4 }, svg);
    h('path', { d: `M${x - 22} ${y}h10M${x + 12} ${y}h10M${x} ${y - 22}v10M${x} ${y + 12}v10`, class: 'g' }, svg);
    h('circle', { cx: x, cy: y, r: 5, class: 's' }, svg); h('circle', { cx: 0, cy: 0, r: 2.5, fill: 'currentColor' }, svg);
    const tag = h('g', { transform: `translate(${x + (x > 60 ? -96 : 16)} ${y + (y < -120 ? 18 : -26)})` }, svg); h('rect', { width: 80, height: 16, fill: 'var(--fui-surface)', stroke: 'currentColor', 'stroke-width': .6 }, tag); h('text', { x: 6, y: 11 }, tag).textContent = `${p >= 0 ? '+' : ''}${p.toFixed(2)} · ${l.toFixed(2)}`;
    h('text', { x: -196, y: 196 }, svg).textContent = 'POLARITY · LIKELIHOOD';
    this.setAttribute('aria-valuetext', `polarity ${p.toFixed(2)}, likelihood ${l.toFixed(2)}`);
    this.innerHTML = ''; this.append(svg);
  }
}
define(FuiSignalWheel);
