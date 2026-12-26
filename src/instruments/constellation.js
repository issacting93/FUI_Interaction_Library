import { define } from '../core/base.js';
import { FuiPlot, f, sw } from '../core/plot.js';
import { pol } from '../core/svg.js';
import { seed } from '../core/seed.js';

export class FuiConstellation extends FuiPlot {
  static square = true;
  static drive = { prop: 'corner', from: 0, to: (el) => el.get('sides') - 1, snap: true };
  static meta = {
    tag: 'fui-constellation',
    category: 'instrument',
    job: 'choose',
    summary:
      'A polygon of linked stations around whatever sits inside it. Corners are ring nodes with a scatter of sparks, sides carry smaller nodes, and one corner is live. Put a dial or a hologram in the middle.',
    example: '<fui-constellation sides="5" corner="2" style="width:min(80vw,420px)"></fui-constellation>',
    props: {
      sides: { type: 'number', min: 3, max: 10, step: 1, default: 5, summary: 'How many corners.' },
      corner: { type: 'number', min: 0, max: 9, step: 1, default: 0, summary: 'Which corner is live.' },
      seed: { type: 'string', default: 'K1', summary: 'Scatter of the sparks.' },
      sparks: { type: 'number', min: 0, max: 14, step: 1, default: 5, summary: 'Sparks at each corner.' },
      inner: { type: 'boolean', default: true, summary: 'A second polygon inside, turned half a step.' },
    },
  };
  plot() {
    const n = this.get('sides'),
      on = this.get('corner') % n,
      r = seed(this.get('seed')),
      at = (R, a) => pol(R, a).map(f),
      R = 430,
      step = 360 / n,
      V = Array.from({ length: n }, (_, i) => i * step),
      ap = R * Math.cos(Math.PI / n);
    const poly = (q, o = 0) => 'M' + V.map((a) => at(q, a + o).join(' ')).join('L') + 'Z';
    let s = `<path class="k" d="${poly(R)}" ${sw(4)}/><path class="k" opacity=".4" d="${poly(R - 26)}"/>`;
    if (this.get('inner'))
      s += `<path class="b" opacity=".75" stroke-dasharray="7 5" d="${poly(ap * 0.985, step / 2)}"/>`;
    for (const a of V)
      for (const t of [0.24, 0.5, 0.76]) {
        const p = at(R, a),
          q = at(R, a + step),
          x = f(p[0] + (q[0] - p[0]) * t),
          y = f(p[1] + (q[1] - p[1]) * t),
          m = t === 0.5;
        s += `<circle class="sf" cx="${x}" cy="${y}" r="${m ? 15 : 8}"/><circle class="k" cx="${x}" cy="${y}" r="${m ? 15 : 8}" ${sw(4)}/>${m ? `<circle class="kf" cx="${x}" cy="${y}" r="4"/>` : ''}`;
      }
    V.forEach((a, i) => {
      const [x, y] = at(R, a),
        L = i === on;
      let sp = '';
      for (let j = 0; j < this.get('sparks'); j++) {
        const [dx, dy] = at(48 + r() * 46, a + (r() - 0.5) * 230),
          q = 4 + r() * 7;
        sp += `<circle class="af" opacity=".18" cx="${dx}" cy="${dy}" r="${f(q * 2.1)}"/><circle class="${r() < 0.4 ? 'cf' : 'af'}" cx="${dx}" cy="${dy}" r="${f(q)}"/>`;
      }
      s += `<g transform="translate(${x} ${y})">${sp}<circle class="sf" r="34"/><circle class="${L ? 'c' : 'k'}" r="34" ${sw(L ? 9 : 5)}/><circle class="b" r="20" ${sw(5)}/><circle class="${L ? 'cf' : 'kf'}" r="${L ? 10 : 6}"/>${L ? `<circle class="a" r="50" ${sw(4)}/>` : ''}</g>`;
    });
    return s;
  }
}
define(FuiConstellation);
