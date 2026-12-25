import { define } from '../core/base.js';
import { FuiPlot, f } from '../core/plot.js';
import { seed } from '../core/seed.js';
import { textPath } from '../gen/stroke-font.js';
import { chatter } from '../gen/noise.js';

export class FuiRail extends FuiPlot {
  static box = 'width:100%;height:44px';
  static drive = 'value';
  static meta = {
    tag: 'fui-rail',
    category: 'mark',
    job: 'frame',
    summary:
      'A long instrument edge: a hairline with bright runs, hollow couplings, ticks and ring nodes at its ends. Use it to frame a panel or to divide two. Long side sets the direction.',
    example: '<fui-rail seed="A7" ends="both" ticks labels style="width:min(84vw,640px);height:44px"></fui-rail>',
    props: {
      seed: { type: 'string', default: 'RAIL', summary: 'Places the runs and couplings.' },
      ends: {
        type: 'enum',
        options: ['none', 'start', 'end', 'both'],
        default: 'none',
        summary: 'Which ends carry a ring node.',
      },
      ticks: { type: 'boolean', default: false, summary: 'Fine divisions along one side.' },
      labels: { type: 'boolean', default: false, summary: 'Small codes above the line.' },
      density: { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5, summary: 'How many runs and couplings.' },
      value: {
        type: 'number',
        min: 0,
        max: 1,
        step: 0.01,
        default: 0,
        summary: 'A marker along the line. 0 hides it.',
      },
      flip: { type: 'boolean', default: false, summary: 'Put ticks and labels on the other side.' },
    },
  };
  plot(w, h) {
    const v = h > w,
      L = v ? h : w,
      T = v ? w : h,
      r = seed(this.get('seed')),
      m = T / 2,
      side = this.get('flip') ? -1 : 1,
      P = (a, b) => (v ? `${f(b)} ${f(a)}` : `${f(a)} ${f(b)}`),
      R = (a, b, la, lb, c) => {
        const [x, y, ww, hh] = v ? [b, a, lb, la] : [a, b, la, lb];
        return `<rect class="${c}" x="${f(x)}" y="${f(y)}" width="${f(ww)}" height="${f(hh)}"/>`;
      };
    const ends = this.get('ends'),
      A = ends === 'both' || ends === 'start' ? 13 : 0,
      B = L - (ends === 'both' || ends === 'end' ? 13 : 0),
      n = Math.round((L / 70) * (0.3 + this.get('density') * 1.6));
    let s = `<path class="k" opacity=".5" d="M${P(A, m)}L${P(B, m)}"/>`;
    for (let i = 0; i < n; i++) {
      const at = A + ((B - A) * (i + 0.15 + r() * 0.7)) / n,
        k = r();
      if (k < 0.3) s += `<path class="c" opacity=".85" d="M${P(at, m)}L${P(Math.min(B, at + 10 + r() * 34), m)}"/>`;
      else if (k < 0.5) s += R(at - 5, m - 2.5, 10, 5, 'sf') + R(at - 5, m - 2.5, 10, 5, 'c');
      else if (k < 0.64) s += R(at - 7, m - 1.25, 14, 2.5, 'cf');
      else if (k < 0.8) s += R(at - 1.5, m - 1.5, 3, 3, 'cf');
      else if (k < 0.92) s += R(at, m - 1.5, 6, 3, 'bf') + R(at + 8, m - 1.5, 3, 3, 'bf');
      else s += `<path class="k" d="M${P(at, m - 5)}L${P(at, m + 5)}M${P(at + 3, m - 3)}L${P(at + 3, m + 3)}"/>`;
    }
    if (this.get('ticks')) {
      let d = '',
        D = '';
      for (let i = 0, a = A + 6; a < B - 6; a += 6, i++) {
        const big = i % 10 === 0,
          q = `M${P(a, m + side * 5)}L${P(a, m + side * (big ? 12 : 8))}`;
        if (big) D += q;
        else d += q;
      }
      s += `<path class="k" opacity=".4" d="${d}"/><path class="k" d="${D}"/>`;
    }
    if (this.get('labels')) {
      const k = Math.max(1, Math.floor(L / 130));
      for (let i = 0; i < k; i++) {
        const a = A + (A ? 14 : 4) + ((B - A) * i) / k,
          t = chatter(r, 13),
          c = i % 3 === 1 ? 'c' : 'k',
          d = textPath(t, { size: 6, x: 0, y: 0 });
        s += v
          ? `<path class="${c}" transform="translate(${f(side > 0 ? m - 14 : m + 8)} ${f(a)}) rotate(90)" d="${d}"/>`
          : `<path class="${c}" transform="translate(${f(a)} ${f(m - side * 9 + (side < 0 ? 6 : 0))})" d="${d}"/>`;
      }
    }
    const node = (a) => {
      const [x, y] = v ? [m, a] : [a, m];
      return `<circle class="sf" cx="${f(x)}" cy="${f(y)}" r="12"/><circle class="b" cx="${f(x)}" cy="${f(y)}" r="12"/><circle class="b" opacity=".55" cx="${f(x)}" cy="${f(y)}" r="7"/><circle class="cf" cx="${f(x)}" cy="${f(y)}" r="2"/><path class="k" opacity=".6" d="M${f(x - 17)} ${f(y)}H${f(x - 9)}M${f(x + 9)} ${f(y)}H${f(x + 17)}M${f(x)} ${f(y - 17)}V${f(y - 9)}M${f(x)} ${f(y + 9)}V${f(y + 17)}"/>`;
    };
    if (A) s += node(A);
    if (B < L) s += node(B);
    const val = this.get('value');
    if (val > 0) {
      const a = A + (B - A) * val;
      s += `<path class="af" d="M${P(a, m - side * 3)}L${P(a - 5, m - side * 11)}L${P(a + 5, m - side * 11)}Z"/>`;
    }
    return s;
  }
}
define(FuiRail);
