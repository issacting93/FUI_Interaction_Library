import { define, injectCSS } from '../core/base.js';
import { FuiPlot } from '../core/plot.js';
import { turning } from '../core/turn.js';
import { h, pol, arc, watchVisible, wrap } from '../core/svg.js';

const CSS = `
fui-compass{display:block;width:var(--fui-dial-size,min(70vw,360px));aspect-ratio:1;color:var(--fui-ink);touch-action:none;cursor:grab;outline:none}
fui-compass:focus-visible{outline:2px solid var(--fui-signal);outline-offset:6px}
fui-compass .g{fill:none;stroke:currentColor;stroke-width:var(--fui-stroke-hair)}
fui-compass .band{fill:none;stroke:currentColor;stroke-width:8}
fui-compass .n{fill:var(--fui-signal)}
fui-compass text{fill:currentColor;font:500 14px var(--fui-font-display);letter-spacing:.08em}
fui-compass .rd{font:400 11px var(--fui-font-mono);letter-spacing:.2em}
`;
export class FuiCompass extends FuiPlot {
  static square = true;
  static view = '-200 -200 400 400';
  static drive = { prop: 'heading', from: 0, to: 359, snap: true };
  static meta = {
    tag: 'fui-compass',
    category: 'instrument',
    job: 'read',
    summary:
      'A monochrome hardware compass with one signal-coloured needle. The card turns under a fixed lubber line. Drag to steer, or let it hunt on its own.',
    example: '<fui-compass heading="312"></fui-compass>',
    props: {
      heading: { type: 'number', min: 0, max: 359, step: 1, default: 312, summary: 'Heading in degrees.' },
      auto: { type: 'boolean', default: false, summary: 'Hunt about the heading on its own.' },
    },
  };
  mount() {
    injectCSS('compass', CSS);
    this.tabIndex = 0;
    this.setAttribute('role', 'slider');
    this.setAttribute('aria-label', 'Heading');
    super.mount();
    this._see ||= watchVisible(this);
    this._turning ||= turning(this, {
      prop: 'heading',
      drift: (v, t) => v + Math.sin(t * 0.0005) * 0.5 + 0.05,
      see: () => this._see,
    });
    this._turning.start();
  }
  gone() {
    this._turning.stop();
  }
  draw(svg) {
    const hd = this.get('heading');
    h('circle', { r: 186, class: 'g' }, svg);
    h('circle', { r: 176, class: 'band', opacity: 0.12 }, svg);
    const card = h('g', { transform: `rotate(${-hd})` }, svg);
    h('circle', { r: 150, class: 'g' }, card);
    h('circle', { r: 110, class: 'g', opacity: 0.5 }, card);
    for (let a = 0; a < 360; a += 2) {
      const L = a % 30 === 0 ? 16 : a % 10 === 0 ? 10 : 5,
        [x0, y0] = pol(150, a),
        [x1, y1] = pol(150 - L, a);
      h('line', { x1: x0, y1: y0, x2: x1, y2: y1, class: 'g', 'stroke-width': a % 30 === 0 ? 1.6 : 0.8 }, card);
    }
    for (const [l, a] of [
      ['N', 0],
      ['E', 90],
      ['S', 180],
      ['W', 270],
    ]) {
      const [x, y] = pol(124, a);
      h(
        'text',
        { x, y, 'text-anchor': 'middle', 'dominant-baseline': 'middle', transform: `rotate(${a} ${x} ${y})` },
        card,
      ).textContent = l;
    }
    h('path', { d: arc(168, 10, 80) + arc(168, 190, 260).replace('M', 'M'), class: 'band', opacity: 0.8 }, card);
    h('path', { d: 'M0 -190 l8 -14 h-16 z', fill: 'currentColor' }, svg);
    h('path', { d: 'M0 -100 L9 0 L0 14 L-9 0 Z', class: 'n' }, svg);
    h('path', { d: 'M0 100 L9 0 L-9 0 Z', fill: 'none', stroke: 'currentColor' }, svg);
    h('circle', { r: 5, fill: 'var(--fui-surface)', stroke: 'currentColor' }, svg);
    h('text', { class: 'rd', y: 60, 'text-anchor': 'middle' }, svg).textContent =
      String(Math.round(hd)).padStart(3, '0') + '°';
    this.setAttribute('aria-valuenow', hd);
  }
}
define(FuiCompass);
