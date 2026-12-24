import { define } from '../core/base.js';
import { FuiPlot, f } from '../core/plot.js';
import { seed } from '../core/seed.js';

export class FuiBarStack extends FuiPlot {
  static box = 'width:min(100%,200px);height:110px';
  static drive = { prop: 'row', from: 0, to: (el) => (el.get('values')?.length || el.get('rows')) - 1, snap: true };
  static meta = {
    tag: 'fui-bar-stack',
    category: 'mark',
    job: 'read',
    summary:
      'A stack of finely ribbed bars, like a scanned barcode of levels. Values set each length; one row can be lit.',
    example: '<fui-bar-stack rows="9" row="4" style="width:240px;height:150px"></fui-bar-stack>',
    props: {
      seed: { type: 'string', default: 'B1', summary: 'Lengths, when no values are given.' },
      values: { type: 'json', default: [], summary: 'Lengths from 0 to 1, one per row.' },
      rows: {
        type: 'number',
        min: 2,
        max: 40,
        step: 1,
        default: 9,
        summary: 'How many rows, when no values are given.',
      },
      rib: {
        type: 'number',
        min: 2,
        max: 12,
        step: 0.5,
        default: 3,
        summary: 'Width of one rib and its gap, in pixels.',
      },
      row: { type: 'number', min: -1, max: 39, step: 1, default: -1, summary: 'Which row is lit. -1 for none.' },
      flip: { type: 'boolean', default: false, summary: 'Grow from the right.' },
    },
  };
  plot(w, h) {
    const r = seed(this.get('seed')),
      own = this.get('values'),
      base = 0.45 + r() * 0.3,
      V = own?.length
        ? own
        : Array.from({ length: this.get('rows') }, () => Math.min(1, Math.max(0.12, base + (r() - 0.4) * 0.75))),
      p = h / V.length,
      t = Math.max(1, p * 0.72),
      rib = this.get('rib'),
      on = this.get('row'),
      fl = this.get('flip');
    return V.map((v, i) => {
      const n = Math.round((w * v) / rib),
        y = f(i * p),
        hot = Math.round(n * (0.25 + r() * 0.5)),
        part = (a, b, c, o) => {
          let d = '';
          for (let k = a; k < b; k++) {
            const x = fl ? w - (k + 1) * rib : k * rib;
            d += `M${f(x)} ${y}h${f(rib * 0.68)}v${f(t)}h${f(-rib * 0.68)}Z`;
          }
          return `<path class="${c}" opacity="${o}" d="${d}"/>`;
        };
      return i === on ? part(0, n, 'af', 1) : part(0, hot, 'kf', 0.95) + part(hot, n, i % 4 === 2 ? 'bf' : 'kf', 0.62);
    }).join('');
  }
}
define(FuiBarStack);
