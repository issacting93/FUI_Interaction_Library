import { define } from '../core/base.js';
import { FuiPlot, f, sw } from '../core/plot.js';
import { textPath, textWidth, textAdvance } from '../gen/stroke-font.js';

export class FuiStencil extends FuiPlot {
  static box = 'width:100%;height:96px';
  static meta = {
    tag: 'fui-stencil',
    category: 'mark',
    job: 'frame',
    summary:
      'Poster-size display type drawn as vector strokes: squared letters, slashed zero, cut corners. Fits its box, needs no font file. ghost leaves the last letters unlit, slice lets scan gaps through.',
    example: '<fui-stencil text="V.01" style="width:min(80vw,420px);height:130px"></fui-stencil>',
    props: {
      text: { type: 'string', default: 'V.01', summary: 'What it says. Capitals, figures and common signs.' },
      weight: {
        type: 'number',
        min: 0.02,
        max: 0.3,
        step: 0.01,
        default: 0.13,
        summary: 'Stroke thickness, as a share of the letter height.',
      },
      cut: { type: 'number', min: 0, max: 2, step: 0.1, default: 0.7, summary: 'How much is cut off each corner.' },
      wide: { type: 'number', min: 0.6, max: 2, step: 0.05, default: 1.1, summary: 'Letter width.' },
      ghost: { type: 'number', min: 0, max: 8, step: 1, default: 0, summary: 'How many letters at the end are unlit.' },
      slice: {
        type: 'number',
        min: 0,
        max: 4,
        step: 1,
        default: 0,
        summary: 'Thin horizontal gaps cut through the letters.',
      },
      tone: {
        type: 'enum',
        options: ['ink', 'dim', 'signal', 'signal-2', 'signal-3'],
        default: 'ink',
        summary: 'Which colour it is lit in.',
      },
      align: {
        type: 'enum',
        options: ['start', 'middle', 'end'],
        default: 'start',
        summary: 'Where it sits in the box.',
      },
    },
  };
  ready() {
    this.setAttribute('role', 'img');
    this.removeAttribute('aria-hidden');
  }
  plot(w, h) {
    const t = String(this.get('text')),
      wide = this.get('wide'),
      wt = this.get('weight'),
      al = this.get('align'),
      o = { cut: this.get('cut'), wide, track: 1.5 + wt * 5 };
    this.setAttribute('aria-label', t);
    const size = Math.min(h * (1 - wt), w / (textWidth(t, { ...o, size: 1 }) + wt)),
      pad = (size * wt) / 2,
      g = Math.min(t.length, this.get('ghost'));
    const all = textWidth(t, { ...o, size }),
      x = al === 'middle' ? (w - all) / 2 : al === 'end' ? w - all - pad : pad,
      y = (h + size) / 2;
    const cls = { ink: 'k', dim: 'd', signal: 'a', 'signal-2': 'b', 'signal-3': 'c' }[this.get('tone')],
      on = t.slice(0, t.length - g),
      off = t.slice(t.length - g);
    let s = on ? `<path class="${cls}" ${sw(size * wt)} d="${textPath(on, { ...o, size, x, y })}"/>` : '';
    if (off)
      s += `<path class="${cls}" opacity=".3" ${sw(size * wt)} d="${textPath(off, { ...o, size, x: x + textAdvance(on, { ...o, size }), y })}"/>`;
    const n = this.get('slice');
    for (let i = 0; i < n; i++)
      s += `<rect class="sf" x="${f(x - pad)}" y="${f(y - (size * (i + 1)) / (n + 1) - size * 0.012)}" width="${f(all + pad * 2)}" height="${f(size * 0.024)}"/>`;
    return s;
  }
}
define(FuiStencil);
