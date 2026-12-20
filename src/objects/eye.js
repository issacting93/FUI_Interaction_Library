import { FuiElement, define, injectCSS } from '../core/base.js';
import { frame } from '../core/loop.js';
import { watchVisible, clamp } from '../core/svg.js';

const CSS = `
fui-eye{display:block;position:relative;width:var(--fui-eye-width,min(50vw,240px));aspect-ratio:1.5;--ex:0;--ey:0}
fui-eye .lid{position:absolute;inset:0;overflow:hidden;background:var(--fui-sclera);border-radius:50%/50%;border:var(--fui-stroke-regular) solid var(--fui-ink);clip-path:ellipse(50% calc(var(--open,1)*50%) at 50% 50%);}
fui-eye .iris{position:absolute;width:44%;aspect-ratio:1;left:calc(28% + var(--ex)*1%);top:calc(50% - 22%*1.5 + var(--ey)*1%);border-radius:50%;background:radial-gradient(circle,var(--fui-iris-ground) 0 26%,transparent 27%),repeating-conic-gradient(var(--fui-fibre) 0 1.5deg,var(--fui-iris-ground) 1.5deg 4deg);box-shadow:inset 0 0 0 3px var(--fui-iris-ground)}
fui-eye .iris::after{content:"";position:absolute;width:16%;aspect-ratio:1.2;left:22%;top:18%;border-radius:50%;background:radial-gradient(ellipse at 40% 30%,var(--fui-glass-shine-color,#fff),transparent 65%)}
fui-eye .lid::after{content:"";position:absolute;inset:0;background:linear-gradient(to bottom,rgba(0,0,0,.14),transparent 30%);pointer-events:none}
`;
export class FuiEye extends FuiElement {
  static meta = {
    tag: 'fui-eye', category: 'object',
    summary: 'A flat eye whose iris follows the cursor, drawn with the theme colours. Cheap and CSS-only: use it where the glass iris is too heavy. It blinks now and then.',
    example: '<fui-eye></fui-eye>',
    props: {
      follow: { type: 'number', min: 0, max: 2, step: .05, default: 1, summary: 'How far the iris travels. 0 keeps it still.' },
      blink: { type: 'boolean', default: true, summary: 'Blink every few seconds.' },
    },
  };
  mount() {
    injectCSS('eye', CSS); this.innerHTML = '<div class="lid"><div class="iris"></div></div>'; this._vis = watchVisible(this); this._t = { x: 0, y: 0 }; this._p = { x: 0, y: 0 };
    this._mv = (e) => { const b = this.getBoundingClientRect(), dx = (e.clientX - b.left - b.width / 2) / innerWidth, dy = (e.clientY - b.top - b.height / 2) / innerHeight, k = this.get('follow'); this._t.x = clamp(dx * 60, -1, 1) * 14 * k; this._t.y = clamp(dy * 60, -1, 1) * 8 * k; };
    addEventListener('pointermove', this._mv, { passive: true });
    this._off = frame((t) => { if (!this._vis.on) return; this._p.x += (this._t.x - this._p.x) * .15; this._p.y += (this._t.y - this._p.y) * .15; this.style.setProperty('--ex', this._p.x.toFixed(2)); this.style.setProperty('--ey', this._p.y.toFixed(2)); const ph = (t % 5200); this.style.setProperty('--open', this.get('blink') && ph < 160 ? (Math.abs(ph - 80) / 80).toFixed(2) : 1); });
  }
  unmount() { removeEventListener('pointermove', this._mv); this._off?.(); this._vis?.stop(); }
}
define(FuiEye);
