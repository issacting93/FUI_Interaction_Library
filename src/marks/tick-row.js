import { FuiElement, define, injectCSS } from '../core/base.js';
const CSS = `fui-tick-row{display:block;color:var(--fui-ink);width:var(--fui-tick-width,100%)}fui-tick-row svg{display:block;width:100%;height:var(--fui-tick-height,auto);overflow:visible}fui-tick-row svg{aspect-ratio:400/14}fui-tick-row[vertical]:not([vertical=false]) svg{aspect-ratio:14/400}fui-tick-row line{stroke:currentColor;stroke-width:var(--fui-stroke-hair);vector-effect:non-scaling-stroke}`;
export class FuiTickRow extends FuiElement {
  static meta = {
    tag: 'fui-tick-row',
    category: 'mark',
    job: 'frame',
    summary: 'A row of ticks with a taller tick every few steps, like a ruler.',
    example: '<fui-tick-row count="41" major="5"></fui-tick-row>',
    props: {
      count: { type: 'number', min: 3, max: 121, step: 1, default: 41, summary: 'Number of ticks.' },
      major: { type: 'number', min: 1, max: 20, step: 1, default: 5, summary: 'Every nth tick is tall.' },
      vertical: { type: 'boolean', default: false, summary: 'Draw top to bottom.' },
    },
  };
  mount() {
    injectCSS('tick-row', CSS);
  }
  update() {
    const n = this.get('count'),
      m = this.get('major'),
      v = this.get('vertical');
    let s = '';
    for (let i = 0; i < n; i++) {
      const p = (i / (n - 1)) * 400,
        L = i % m === 0 ? 14 : 7;
      s += v ? `<line x1="0" y1="${p}" x2="${L}" y2="${p}"/>` : `<line x1="${p}" y1="0" x2="${p}" y2="${L}"/>`;
    }
    this.innerHTML = `<svg viewBox="${v ? '0 0 14 400' : '0 0 400 14'}" preserveAspectRatio="none" aria-hidden="true">${s}</svg>`;
  }
  propChanged() {
    this.invalidate();
  }
}
define(FuiTickRow);
