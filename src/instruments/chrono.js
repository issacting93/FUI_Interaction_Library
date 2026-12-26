import { define } from '../core/base.js';
import { FuiPlot, f, sw } from '../core/plot.js';
import { arc, pol } from '../core/svg.js';
import { seed } from '../core/seed.js';
import { textArc, arcSpan } from '../gen/stroke-font.js';
import { chatter } from '../gen/noise.js';

const P = (r, a) => pol(r, a).map(f).join(' ');
export class FuiChrono extends FuiPlot {
  static square = true;
  static drive = 'value';
  static meta = {
    tag: 'fui-chrono',
    category: 'instrument',
    job: 'read',
    summary:
      'A chronograph dial: pale hands on a sparse face, a double bezel, broken arcs and codes set around the rim. value turns the hands and fills the arc.',
    example: '<fui-chrono value=".62" style="width:min(80vw,420px)"></fui-chrono>',
    props: {
      value: {
        type: 'number',
        min: 0,
        max: 1,
        step: 0.001,
        default: 0.62,
        summary: 'Hand position and arc fill, one turn from 0 to 1.',
      },
      seed: { type: 'string', default: 'C1', summary: 'Codes and breaks on the rim.' },
      hands: { type: 'number', min: 0, max: 4, step: 1, default: 2, summary: 'How many hands.' },
      rim: { type: 'boolean', default: true, summary: 'Draw the outer arcs and codes.' },
      gauge: { type: 'boolean', default: false, summary: 'A broad value band beside the bezel.' },
    },
  };
  plot() {
    const v = this.get('value') % 1,
      r = seed(this.get('seed')),
      rim = this.get('rim'),
      k = rim ? 1 : 1.5,
      R = 300 * k;
    let s = '';
    s += `<circle class="kf" r="${f(R)}" opacity=".045"/><circle class="k" r="${f(R)}" ${sw(7 * k)}/><circle class="k" r="${f(R - 20 * k)}" opacity=".6"/><circle class="k" r="${f(R + 14 * k)}" opacity=".45"/>`;
    let tk = '',
      TK = '';
    for (let i = 0; i < 120; i++) {
      const d = `M${P(R - 24 * k, i * 3)}L${P(R - (i % 10 ? 32 : 48) * k, i * 3)}`;
      if (i % 10) tk += d;
      else TK += d;
    }
    s += `<path class="k" opacity=".35" d="${tk}"/><path class="c" d="${TK}"/>`;
    // face: cross of short dashes, as on a gunsight
    for (const a of [0, 90, 180, 270])
      s += `<path class="b" ${sw(6 * k)} d="M${P(R * 0.62, a)}L${P(R * 0.7, a)}"/><path class="k" opacity=".5" d="M${P(R * 0.3, a)}L${P(R * 0.56, a)}"/>`;
    for (let i = 0; i < this.get('hands'); i++) {
      const a = ((v * [1, 12, 4, 7][i]) % 1) * 360,
        L = R * [0.82, 0.55, 0.7, 0.36][i];
      s += `<path class="c" ${sw((i ? 6 : 4) * k)} d="M${P(-R * 0.08, a)}L${P(L, a)}"/>`;
    }
    s += `<circle class="sf" r="${13 * k}"/><circle class="c" r="${13 * k}" ${sw(5 * k)}/>`;
    if (this.get('gauge'))
      s += `<path class="k" opacity=".16" ${sw(34)} d="${arc(R + 44, 20, 200)}"/><path class="b" ${sw(34)} d="${arc(R + 44, 20, 20 + Math.max(0.5, v * 180))}"/>`;
    if (rim) {
      const o = r() * 90;
      s += `<circle class="k" r="352" opacity=".3" stroke-dasharray="1 5"/>`;
      if (!this.get('gauge')) s += `<path class="a" ${sw(12)} d="${arc(352, 0, Math.max(0.5, v * 359))}"/>`;
      let a = o;
      const end = o + 318;
      while (a < end) {
        const t = chatter(r, 6 + Math.floor(r() * 12)),
          sz = 17,
          sp = arcSpan(t, { r: 404, size: sz });
        if (a + sp > end) break;
        s += `<path class="k" ${sw(2.6)} opacity=".9" d="${textArc(t, { r: 398, from: a, size: sz })}"/>`;
        a += sp + 5;
        const g = 8 + r() * 26;
        if (a + g < end) s += `<path class="k" ${sw(3)} opacity=".6" d="${arc(406, a, a + g)}"/>`;
        a += g + 5;
      }
      s += `<path class="k" ${sw(5)} d="${arc(452, o + 20, o + 118)}"/><path class="k" ${sw(5)} d="${arc(452, o + 200, o + 298)}"/><path class="k" opacity=".5" d="${arc(470, o - 30, o + 150)}"/><circle class="k" r="492" opacity=".22"/>`;
      for (const q of [20, 118, 200, 298])
        s += `<circle class="cf" r="6" transform="rotate(${f(o + q)}) translate(0 -452)"/>`;
    }
    return s;
  }
}
define(FuiChrono);
