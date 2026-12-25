import { define } from '../core/base.js';
import { FuiPlot, f, sw } from '../core/plot.js';
import { arc, pol } from '../core/svg.js';

const P = (r, a) => pol(r, a).map(f).join(' ');
export class FuiFan extends FuiPlot {
  static square = true;
  static drive = 'value';
  static meta = {
    tag: 'fui-fan',
    category: 'instrument',
    job: 'read',
    summary:
      'A sonar wedge: thick arcs stacked on one side of a target, with thin rings all the way round. value lights the arcs from the centre outward; turn aims it.',
    example: '<fui-fan span="180" value=".6" style="width:min(70vw,320px)"></fui-fan>',
    props: {
      value: { type: 'number', min: 0, max: 1, step: 0.01, default: 0.6, summary: 'How many arcs are lit.' },
      span: { type: 'number', min: 40, max: 300, step: 5, default: 180, summary: 'Width of the wedge in degrees.' },
      turn: {
        type: 'number',
        min: 0,
        max: 360,
        step: 1,
        default: 90,
        summary: 'Where it points, clockwise from the top.',
      },
      arcs: { type: 'number', min: 3, max: 12, step: 1, default: 7, summary: 'How many arcs.' },
    },
  };
  plot() {
    const n = this.get('arcs'),
      sp = this.get('span'),
      t = this.get('turn'),
      lit = Math.round(this.get('value') * n),
      g = 300 / n,
      a0 = t - sp / 2,
      a1 = t + sp / 2;
    let s = '';
    for (let i = 0; i < n; i++) {
      const R = 95 + g * (i + 0.5),
        on = i < lit,
        trim = i % 3 === 1 ? sp * 0.07 : 0;
      s += `<path class="${on ? 'k' : 'd'}" opacity="${on ? f(1 - i * 0.05) : 0.3}" ${sw(g * 0.62)} d="${arc(R, a0 + trim, a1 - trim)}"/>`;
    }
    s += `<circle class="k" r="425" opacity=".5"/><circle class="k" r="480" opacity=".28"/><circle class="b" r="425" opacity=".8" stroke-dasharray="2 9"/>`;
    s += `<path class="b" ${sw(9)} d="${arc(452, a0, a1)}"/><path class="k" opacity=".7" d="M${P(0, a0)}L${P(480, a0)}M${P(0, a1)}L${P(480, a1)}"/>`;
    s += `<path class="k" ${sw(16)} d="${arc(62, a1 + 14, a0 + 346)}"/><circle class="b" r="34" ${sw(9)}/><circle class="cf" r="13"/>`;
    return s + `<path class="k" opacity=".45" d="M-500 0H-430M430 0H500M0 -500V-430M0 430V500"/>`;
  }
}
define(FuiFan);
