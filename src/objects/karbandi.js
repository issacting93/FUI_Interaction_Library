import { FuiElement, define, injectCSS } from '../core/base.js';
import { h, pol } from '../core/svg.js';
import { frame } from '../core/loop.js';
import { watchVisible } from '../core/svg.js';

const CSS = `
fui-karbandi{display:block;width:var(--fui-karbandi-size,min(80vw,460px));aspect-ratio:1;color:var(--fui-ink);cursor:crosshair}
fui-karbandi svg{width:100%;height:100%;overflow:visible}
fui-karbandi .c{stroke:currentColor;stroke-width:var(--fui-stroke-hair);opacity:.75}
fui-karbandi .o{fill:none;stroke:currentColor;stroke-width:var(--fui-stroke-hair);opacity:.4}
fui-karbandi .p{fill:var(--fui-signal)}
fui-karbandi .sh{fill:none;stroke:currentColor;stroke-width:var(--fui-stroke-regular)}
fui-karbandi text{fill:currentColor;font:400 9px var(--fui-font-mono);letter-spacing:.14em;text-transform:uppercase;opacity:.6}
`;
const PRESETS = [8, 12, 16, 10, 14, 18, 9];
export class FuiKarbandi extends FuiElement {
  static drive = { prop: 'step', from: 1, to: 15, snap: true };
  static meta = {
    tag: 'fui-karbandi',
    category: 'object',
    job: 'choose',
    summary:
      'Karbandi geometry from Persian vaulting: n points on a circle, each joined to the one k steps along, leaving a medallion at the centre. Move across it to change k; it cycles through divisions on its own.',
    example: '<fui-karbandi divisions="16" step="6"></fui-karbandi>',
    props: {
      divisions: { type: 'number', min: 5, max: 30, step: 1, default: 16, summary: 'Points on the circle.' },
      step: {
        type: 'number',
        min: 1,
        max: 15,
        step: 1,
        default: 6,
        summary: 'Each point joins the one this many steps on.',
      },
      cycle: { type: 'boolean', default: false, summary: 'Change divisions every few seconds.' },
      spin: { type: 'number', min: 0, max: 4, step: 0.1, default: 1, summary: 'Slow turning of the whole lattice.' },
    },
  };
  mount() {
    injectCSS('karbandi', CSS);
    this._vis = watchVisible(this);
    this._a = 0;
    this._i = 0;
    this._t0 = 0;
    this.addEventListener('pointermove', (e) => {
      const b = this.getBoundingClientRect(),
        f = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)),
        kM = Math.floor(this.get('divisions') / 2);
      const k = Math.max(1, Math.round(1 + f * (kM - 1)));
      if (k !== this.get('step')) {
        this.step = k;
        this.emit('fui-input', { step: k });
      }
    });
    this._off = frame((t) => {
      if (!this._vis.on) return;
      this._a += 0.004 * this.get('spin');
      if (this._g) this._g.setAttribute('transform', `rotate(${this._a})`);
      if (this.get('cycle')) {
        this._t0 ||= t;
        if (t - this._t0 > 9000) {
          this._t0 = t;
          this._i = (this._i + 1) % PRESETS.length;
          this.divisions = PRESETS[this._i];
        }
      }
    });
  }
  unmount() {
    this._off?.();
    this._vis?.stop();
  }
  propChanged() {
    this.invalidate();
  }
  update() {
    const n = this.get('divisions'),
      k = Math.max(1, Math.min(Math.floor(n / 2), this.get('step'))),
      R = 170,
      svg = h('svg', { viewBox: '-200 -200 400 400', 'aria-hidden': 'true' }),
      g = h('g', {}, svg);
    this._g = g;
    h('circle', { r: R, class: 'o' }, g);
    const pts = Array.from({ length: n }, (_, i) => pol(R, (i / n) * 360));
    for (let i = 0; i < n; i++) {
      const [x1, y1] = pts[i],
        [x2, y2] = pts[(i + k) % n];
      h('line', { x1, y1, x2, y2, class: 'c' }, g);
    }
    for (const [cx, cy] of pts) h('circle', { cx, cy, r: 2.6, class: 'p' }, g);
    const chord = 2 * R * Math.sin((k * Math.PI) / n);
    h('circle', { r: Math.max(0, (R - chord / 2) * 0.6), class: 'sh' }, g);
    h('circle', { r: 3, class: 'p' }, g);
    h('text', { x: -190, y: 196 }, svg).textContent = `${n}-sided · step ${k}`;
    this.innerHTML = '';
    this.append(svg);
  }
}
define(FuiKarbandi);
