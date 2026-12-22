import { FuiElement, define, injectCSS } from '../core/base.js';
import { pad } from '../core/base.js';

const NS = 'http://www.w3.org/2000/svg';
const CSS = `
fui-dial{display:block;width:var(--fui-dial-size,min(70vw,420px));aspect-ratio:1;color:var(--fui-ink)}
fui-dial svg{width:100%;height:100%;overflow:visible}
fui-dial .ring{transition:transform .7s var(--fui-ease)}
fui-dial .mk{cursor:pointer;outline:none}
fui-dial .mk circle{fill:var(--fui-surface);stroke:currentColor;stroke-width:var(--fui-stroke-regular)}
fui-dial .mk.on circle{fill:var(--fui-signal);stroke:var(--fui-signal)}
fui-dial .mk:focus-visible circle{stroke:var(--fui-signal);stroke-width:3}
fui-dial text{fill:currentColor;font:400 9px var(--fui-font-mono);letter-spacing:.12em}
fui-dial .hair{stroke:var(--fui-line);fill:none;stroke-width:var(--fui-stroke-hair)}
fui-dial .tick{stroke:currentColor;stroke-width:var(--fui-stroke-hair)}
@media (prefers-reduced-motion:reduce){fui-dial .ring{transition:none}}
`;
export class FuiDial extends FuiElement {
  static meta = {
    tag: 'fui-dial', category: 'instrument',
    summary: 'A rotating record dial. Markers sit on the ring; the selected one turns to the top. Click or use arrow keys to select.',
    example: '<fui-dial count="8" index="2"></fui-dial>',
    props: {
      count: { type: 'number', min: 2, max: 24, step: 1, default: 8, summary: 'Number of markers.' },
      index: { type: 'number', min: 0, max: 23, step: 1, default: 0, summary: 'Selected marker.' },
      labels: { type: 'json', default: [], summary: 'Optional labels, one per marker.' },
    },
  };
  mount() { injectCSS('dial', CSS); this.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); this.select((this.get('index') + (e.key === 'ArrowRight' ? 1 : -1) + this.get('count')) % this.get('count')); } }); }
  select(i) { this.index = i; this.emit('fui-select', { index: i }); }
  update() {
    const n = this.get('count'), idx = this.get('index'), labels = this.get('labels'), R = 150;
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '-200 -200 400 400'); svg.setAttribute('role', 'listbox'); svg.setAttribute('aria-label', 'Records');
    const h = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); (p || svg).appendChild(e); return e; };
    h('circle', { r: R, class: 'tick', fill: 'none', 'stroke-width': 1.6 }); h('circle', { r: R - 34, class: 'hair' }); h('circle', { r: R - 17, class: 'tick', fill: 'none', 'stroke-width': 22, opacity: .06 }); h('circle', { r: R - 44, class: 'tick', fill: 'none', 'stroke-dasharray': '1 6', opacity: .6 });
    for (let i = 0; i < n; i++) { const a0 = (i + .5) / n * Math.PI * 2 - Math.PI / 2; h('line', { class: 'tick', opacity: .5, x1: Math.cos(a0) * (R - 34), y1: Math.sin(a0) * (R - 34), x2: Math.cos(a0) * R, y2: Math.sin(a0) * R }, null); }
    for (let k = 0; k < 120; k++) { const a = k / 120 * Math.PI * 2, L = k % 5 === 0 ? 8 : 4; h('line', { class: 'tick', opacity: k % 5 === 0 ? 1 : .5, x1: Math.cos(a) * (R + 10), y1: Math.sin(a) * (R + 10), x2: Math.cos(a) * (R + 10 + L), y2: Math.sin(a) * (R + 10 + L) }); }
    h('path', { d: 'M0 -176 l7 -12 h-14 z', fill: 'var(--fui-signal)' });
    const ring = h('g', { class: 'ring', style: `transform:rotate(${-idx / n * 360}deg)` });
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 - Math.PI / 2, g = h('g', { class: 'mk' + (i === idx ? ' on' : ''), role: 'option', 'aria-selected': i === idx, tabindex: i === idx ? 0 : -1, transform: `translate(${Math.cos(a) * R} ${Math.sin(a) * R})` }, ring);
      h('circle', { r: i === idx ? 8 : 5 }, g);
      const t = h('text', { 'text-anchor': 'middle', transform: `translate(${-Math.cos(a) * 30} ${-Math.sin(a) * 30}) rotate(${idx / n * 360}) translate(0 3)` }, g); t.textContent = labels[i] ?? pad(i + 1);
      g.addEventListener('click', () => this.select(i)); g.addEventListener('focus', () => {});
    }
    const old = this.querySelector('svg'); old ? old.replaceWith(svg) : this.append(svg);
  }
  propChanged() { this.invalidate(); }
}
define(FuiDial);
