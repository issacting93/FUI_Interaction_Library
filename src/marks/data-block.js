import { define } from '../core/base.js';
import { FuiPlot, f } from '../core/plot.js';
import { seed } from '../core/seed.js';
import { textPath, textWidth, textAdvance } from '../gen/stroke-font.js';
import { chatter } from '../gen/noise.js';

export class FuiDataBlock extends FuiPlot {
  static box = 'width:min(100%,220px);height:90px';
  static drive = { prop: 'lit', from: 0, to: 1 };
  static meta = {
    tag: 'fui-data-block',
    category: 'mark',
    job: 'frame',
    summary:
      'A block of very small instrument text with highlighted runs. Give it your own lines (put *stars* around a run to highlight it) or let the seed fill it. Drawn as strokes, so it stays crisp in a render.',
    example:
      '<fui-data-block lines="*ARCHIVE*|0.5573 0456 023|DRIFT *LOCKED*|REV 12  0.35364|TR __ 23 0.3" size="8" style="width:220px;height:110px"></fui-data-block>',
    props: {
      lines: { type: 'string', default: '', summary: 'Text, one line per | sign. Empty fills it from the seed.' },
      seed: { type: 'string', default: 'D1', summary: 'Picks the filler when there are no lines.' },
      size: { type: 'number', min: 3, max: 24, step: 0.5, default: 5, summary: 'Letter height in pixels.' },
      lit: {
        type: 'number',
        min: 0,
        max: 1,
        step: 0.05,
        default: 0.35,
        summary: 'How often filler lines carry a highlight.',
      },
      align: { type: 'enum', options: ['start', 'end'], default: 'start', summary: 'Which side the lines hang from.' },
      tone: {
        type: 'enum',
        options: ['ink', 'signal-2', 'signal-3'],
        default: 'ink',
        summary: 'Colour of the plain text.',
      },
    },
  };
  plot(w, h) {
    const z = this.get('size'),
      lead = z * 1.75,
      r = seed(this.get('seed')),
      end = this.get('align') === 'end',
      o = { size: z, track: 1.7, cut: 0.6 },
      cols = Math.max(4, Math.floor(w / ((z * 5.7) / 6))),
      rows = Math.max(1, Math.floor((h + z * 0.7) / lead)),
      own = this.get('lines');
    const src = own
      ? own.split('|')
      : Array.from({ length: rows }, (_, i) => {
          const t = chatter(r, Math.max(5, Math.floor(cols * (0.35 + r() * 0.65))));
          if (r() > this.get('lit') && i) return t;
          const g = t.split(' '),
            k = Math.floor(r() * g.length);
          g[k] = `*${g[k]}*`;
          return g.join(' ');
        });
    let plain = '',
      bars = '',
      inv = '';
    src.slice(0, rows).forEach((ln, i) => {
      const bare = ln.replace(/\*/g, ''),
        y = z + i * lead;
      let x = end ? w - textWidth(bare, o) : 0;
      ln.split('*').forEach((run, k) => {
        if (!run) return;
        const wd = textWidth(run, o);
        if (k % 2) {
          bars += `M${f(x - z * 0.3)} ${f(y - z * 1.25)}H${f(x + wd + z * 0.3)}V${f(y + z * 0.25)}H${f(x - z * 0.3)}Z`;
          inv += textPath(run, { ...o, x, y });
        } else plain += textPath(run, { ...o, x, y });
        x += textAdvance(run, o);
      });
    });
    const thin = Math.max(0.7, z * 0.13);
    return `<path class="${{ ink: 'k', 'signal-2': 'b', 'signal-3': 'c' }[this.get('tone')]}" style="stroke-width:${thin}" d="${plain}"/><path class="cf" d="${bars}"/><path class="k" style="stroke:var(--fui-surface);stroke-width:${thin * 1.15}" d="${inv}"/>`;
  }
}
define(FuiDataBlock);
