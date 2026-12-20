import { FuiElement, define, injectCSS } from '../core/base.js';
import { frame } from '../core/loop.js';
import { h, pol, arc, watchVisible } from '../core/svg.js';
import { rng } from '../core/seed.js';

const CSS = `
fui-cyberpunk-dial{display:block;width:var(--fui-dial-size,min(70vw,420px));aspect-ratio:1;color:var(--fui-ink)}
fui-cyberpunk-dial svg{width:100%;height:100%;overflow:visible}
fui-cyberpunk-dial .g{fill:none;stroke:currentColor;stroke-width:var(--fui-stroke-hair)}
fui-cyberpunk-dial .b{fill:none;stroke:currentColor;stroke-width:6}
fui-cyberpunk-dial .s{fill:none;stroke:var(--fui-signal);stroke-width:var(--fui-stroke-bold,2)}
fui-cyberpunk-dial text{fill:currentColor;font:400 9px var(--fui-font-mono);letter-spacing:.12em}
fui-cyberpunk-dial .glitch{transform:translate(3px,0)}
`;
export class FuiCyberpunkDial extends FuiElement {
  static meta = {
    tag: 'fui-cyberpunk-dial', category: 'instrument',
    summary: 'A multi-ring dial: each ring turns at its own rate, with a readout of the value in degrees. Set value to take it over from the auto-rotation. An occasional glitch nudges one ring.',
    example: '<fui-cyberpunk-dial rings="4"></fui-cyberpunk-dial>',
    props: {
      rings: { type: 'number', min: 2, max: 6, step: 1, default: 4, summary: 'Number of rings.' },
      value: { type: 'number', min: -1, max: 360, step: 1, default: -1, summary: 'Heading in degrees. -1 keeps the auto-rotation.' },
      glitch: { type: 'boolean', default: true, summary: 'Occasional one-frame offset on a ring.' },
      seed: { type: 'string', default: 'FUI', summary: 'Seeds the ring patterns.' },
    },
  };
  mount() { injectCSS('cyberpunk-dial', CSS); this._a = 0; this._vis = watchVisible(this); this._off = frame((t) => { if (!this._vis.on) return; const v = this.get('value'); this._a = v >= 0 ? v : this._a + .15; this._turn(t); }); }
  unmount() { this._off?.(); this._vis?.stop(); }
  propChanged() { this._built = false; }
  _turn(t) {
    if (!this._g) return; const gl = this.get('glitch') && Math.sin(t * .0007) > .995;
    this._g.forEach((g, i) => { const dir = i % 2 ? -1 : 1; g.setAttribute('transform', `rotate(${this._a * dir * (1 + i * .5)})`); g.classList.toggle('glitch', gl && i === 1); });
    if (this._rd) this._rd.textContent = String(Math.round(((this._a % 360) + 360) % 360)).padStart(3, '0') + '°';
  }
  update() {
    const N = this.get('rings'), r = rng(this.get('seed').split('').reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7)), svg = h('svg', { viewBox: '-200 -200 400 400', 'aria-hidden': 'true' });
    this._g = [];
    for (let i = 0; i < N; i++) {
      const R = 180 - i * (130 / N), g = h('g', {}, svg); h('circle', { r: R, class: 'g' }, g);
      const n = 24 + (r() * 3 | 0) * 12; for (let k = 0; k < n; k++) { const a = k / n * 360, L = k % 4 === 0 ? 9 : 4, [x0, y0] = pol(R, a), [x1, y1] = pol(R - L, a); h('line', { x1: x0, y1: y0, x2: x1, y2: y1, class: 'g' }, g); }
      for (let k = 0; k < 2 + (r() * 3 | 0); k++) { const a = r() * 360; h('path', { d: arc(R - 12, a, a + 20 + r() * 50), class: 'b', opacity: .85 - i * .1 }, g); }
      if (i === 0) for (let k = 0; k < 12; k++) { const [x, y] = pol(R + 14, k * 30); h('text', { x, y, 'text-anchor': 'middle', 'dominant-baseline': 'middle' }, g).textContent = String(k * 30).padStart(3, '0'); }
      this._g.push(g);
    }
    h('path', { d: 'M0 -196 l7 -12 h-14 z', fill: 'var(--fui-signal)' }, svg);
    h('path', { d: arc(34, -60, 60), class: 's' }, svg);
    this._rd = h('text', { y: 4, 'text-anchor': 'middle', style: 'font-size:16px;font-weight:600' }, svg);
    this.innerHTML = ''; this.append(svg); this._turn(0);
  }
}
define(FuiCyberpunkDial);
