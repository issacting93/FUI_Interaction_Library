import { FuiElement, define, injectCSS } from '../core/base.js';
const CSS = `fui-chevrons{display:block;color:var(--fui-ink);width:var(--fui-chevrons-width,160px)}fui-chevrons svg{display:block;width:100%;height:auto}fui-chevrons path{fill:none;stroke:currentColor;stroke-width:var(--fui-stroke-regular);stroke-linecap:square}fui-chevrons path:last-child{stroke:var(--fui-signal)}`;
export class FuiChevrons extends FuiElement {
  static meta = {
    tag: 'fui-chevrons',
    category: 'mark',
    job: 'frame',
    summary: 'A rail of chevrons pointing one way; the last one is in the signal colour.',
    example: '<fui-chevrons count="6"></fui-chevrons>',
    props: {
      count: { type: 'number', min: 1, max: 16, step: 1, default: 6, summary: 'Number of chevrons.' },
      dir: { type: 'enum', options: ['right', 'left'], default: 'right', summary: 'Direction.' },
    },
  };
  mount() {
    injectCSS('chevrons', CSS);
  }
  update() {
    const n = this.get('count'),
      L = this.get('dir') === 'left';
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = i * 14;
      s += L ? `<path d="M${x + 9} 2 l-7 7 l7 7"/>` : `<path d="M${x + 2} 2 l7 7 l-7 7"/>`;
    }
    this.innerHTML = `<svg viewBox="0 0 ${n * 14 + 4} 18" aria-hidden="true">${s}</svg>`;
  }
  propChanged() {
    this.invalidate();
  }
}
define(FuiChevrons);
