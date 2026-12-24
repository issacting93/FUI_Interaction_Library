import { define, injectCSS } from '../core/base.js';
import { FuiPlot } from '../core/plot.js';
import { turning } from '../core/turn.js';
import { h, pol, arc, watchVisible, wrap } from '../core/svg.js';

const CSS = `
fui-luopan{display:block;width:var(--fui-dial-size,min(70vw,360px));aspect-ratio:1;color:var(--fui-ink);touch-action:none;cursor:grab;outline:none}
fui-luopan:focus-visible{outline:2px solid var(--fui-signal);outline-offset:6px}
fui-luopan .g{fill:none;stroke:currentColor;stroke-width:var(--fui-stroke-hair)}
fui-luopan .y{stroke:currentColor;stroke-width:3.2;stroke-linecap:butt}
fui-luopan .s{stroke:var(--fui-signal)}
fui-luopan .f{fill:var(--fui-signal)}
fui-luopan .w{fill:var(--fui-panel);stroke:currentColor;stroke-width:var(--fui-stroke-hair)}
fui-luopan text{fill:currentColor;font:500 11px "Noto Serif CJK SC","Noto Serif SC","Songti SC",serif;text-anchor:middle;dominant-baseline:middle}
fui-luopan .m{font:400 9px var(--fui-font-mono);letter-spacing:.18em;opacity:.65}
fui-luopan .r{font:500 12px var(--fui-font-mono);letter-spacing:.14em}
`;
// Later Heaven order clockwise from north; bits bottom to top, 1 = solid line.
const TRI = [
  ['坎', '010'],
  ['艮', '001'],
  ['震', '100'],
  ['巽', '110'],
  ['離', '101'],
  ['坤', '000'],
  ['兌', '011'],
  ['乾', '111'],
];
const MTN = [...'子癸丑艮寅甲卯乙辰巽巳丙午丁未坤申庚酉辛戌乾亥壬'];
export class FuiLuopan extends FuiPlot {
  static square = true;
  static view = '-200 -200 400 400';
  static drive = { prop: 'facing', from: 0, to: 359, snap: true };
  static meta = {
    tag: 'fui-luopan',
    category: 'instrument',
    job: 'read',
    summary:
      'A Chinese geomantic compass. The plate carries the eight trigrams and the 24 mountains and turns under a fixed hairline; the readout names the mountain you are facing and the one you sit on. Drag to turn it.',
    example: '<fui-luopan facing="172"></fui-luopan>',
    props: {
      facing: {
        type: 'number',
        min: 0,
        max: 359,
        step: 1,
        default: 172,
        summary: 'Facing direction in degrees (向). Sitting (坐) is the opposite.',
      },
      auto: { type: 'boolean', default: false, summary: 'Drift slowly on its own.' },
    },
  };
  mount() {
    injectCSS('luopan', CSS);
    this.tabIndex = 0;
    this.setAttribute('role', 'slider');
    this.setAttribute('aria-label', 'Facing direction');
    super.mount();
    this._see ||= watchVisible(this);
    this._turning ||= turning(this, { prop: 'facing', hand: -1, drift: (v) => v + 0.12, see: () => this._see });
    this._turning.start();
  }
  gone() {
    this._turning.stop();
  }
  draw(svg) {
    const f = this.get('facing'),
      sit = wrap(f + 180),
      name = (a) => MTN[Math.floor(wrap(a + 7.5) / 15) % 24];
    h('circle', { r: 192, class: 'g' }, svg);
    const plate = h('g', { transform: `rotate(${-f})` }, svg);
    h('circle', { r: 186, class: 'w' }, plate);
    for (const r of [166, 128, 88, 40]) h('circle', { r, class: 'g' }, plate);
    for (let a = 0; a < 360; a += 1) {
      const L = a % 15 === 7 || a % 15 === 8 ? 0 : a % 5 === 0 ? 8 : 4;
      if (!L) continue;
      const [x0, y0] = pol(186, a),
        [x1, y1] = pol(186 - L, a);
      h('line', { x1: x0, y1: y0, x2: x1, y2: y1, class: 'g', opacity: 0.7 }, plate);
    }
    for (let i = 0; i < 24; i++) {
      const a = i * 15;
      const [x0, y0] = pol(166, a + 7.5),
        [x1, y1] = pol(128, a + 7.5);
      h('line', { x1: x0, y1: y0, x2: x1, y2: y1, class: 'g' }, plate);
      const [x, y] = pol(147, a);
      h('text', { x, y, transform: `rotate(${a} ${x} ${y})`, class: i % 3 === 0 ? 's' : '' }, plate).textContent =
        MTN[i];
    }
    TRI.forEach(([nm, bits], i) => {
      const a = i * 45,
        g = h('g', { transform: `rotate(${a})` }, plate);
      for (let k = 0; k < 3; k++) {
        const y = -(118 - k * 7);
        if (bits[k] === '1') h('line', { x1: -13, x2: 13, y1: y + 0, y2: y, class: 'y' }, g);
        else {
          h('line', { x1: -13, x2: -3, y1: y, y2: y, class: 'y' }, g);
          h('line', { x1: 3, x2: 13, y1: y, y2: y, class: 'y' }, g);
        }
      }
      const [x, y] = pol(70, a);
      h('text', { x, y, transform: `rotate(${a} ${x} ${y})`, style: 'font-size:15px' }, plate).textContent = nm;
    });
    for (const [l, a] of [
      ['N', 0],
      ['E', 90],
      ['S', 180],
      ['W', 270],
    ]) {
      const [x, y] = pol(176, a + 0);
      h('text', { x, y, class: 'm', transform: `rotate(${a} ${x} ${y})` }, plate).textContent = l;
    }
    h('circle', { r: 28, class: 'g' }, plate);
    // fixed hairline and pointers
    h('line', { x1: 0, y1: -200, x2: 0, y2: 200, class: 'g s', opacity: 0.9 }, svg);
    h('path', { d: 'M0 -202 l7 -12 h-14 z', class: 'f' }, svg);
    h('path', { d: 'M0 202 l7 12 h-14 z', fill: 'currentColor' }, svg);
    h('circle', { r: 20, class: 'w' }, svg);
    h('circle', { r: 3, class: 'f' }, svg);
    const hd = h('text', { class: 'r', y: -40, style: 'text-anchor:middle' }, svg);
    hd.textContent = `${name(f)}  ${String(Math.round(f)).padStart(3, '0')}°`;
    h('text', { class: 'm', y: -52 }, svg).textContent = '向 FACING';
    const sd = h('text', { class: 'r', y: 44 }, svg);
    sd.textContent = `${name(sit)}  ${String(Math.round(sit)).padStart(3, '0')}°`;
    h('text', { class: 'm', y: 56 }, svg).textContent = '坐 SITTING';
    this.setAttribute('aria-valuenow', f);
  }
}
define(FuiLuopan);
