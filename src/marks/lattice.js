import { define } from '../core/base.js';
import { FuiPlot, f } from '../core/plot.js';
import { seed } from '../core/seed.js';
import { pol } from '../core/svg.js';

export class FuiLattice extends FuiPlot {
  static box = 'width:100%;height:180px';
  static drive = { prop: 'level', from: 0, to: 1 };
  static meta = {
    tag: 'fui-lattice',
    category: 'mark',
    job: 'mood',
    summary:
      'The field behind an instrument: dots, plus signs, a ruled grid, slats, or contours that echo a polygon outward from the centre. hole keeps the middle clear. level lights points from the seed.',
    example:
      '<fui-lattice kind="contour" sides="5" hole=".34" style="width:min(80vw,460px);height:340px"></fui-lattice>',
    props: {
      kind: {
        type: 'enum',
        options: ['dots', 'plus', 'grid', 'slats', 'contour'],
        default: 'dots',
        summary: 'What fills the field.',
      },
      step: { type: 'number', min: 4, max: 120, step: 1, default: 16, summary: 'Spacing in pixels.' },
      sides: { type: 'number', min: 3, max: 12, step: 1, default: 5, summary: 'Corners of the contour.' },
      hole: {
        type: 'number',
        min: 0,
        max: 1.2,
        step: 0.02,
        default: 0,
        summary: 'Radius kept clear, as a share of half the short side.',
      },
      level: {
        type: 'number',
        min: 0,
        max: 1,
        step: 0.02,
        default: 0.12,
        summary: 'How many points are lit, or for a contour how far out it glows.',
      },
      seed: { type: 'string', default: 'F1', summary: 'Which points are lit.' },
      turn: { type: 'number', min: 0, max: 360, step: 1, default: 0, summary: 'Turns a contour, in degrees.' },
    },
  };
  plot(w, h) {
    const k = this.get('kind'),
      st = this.get('step'),
      hole = (this.get('hole') * Math.min(w, h)) / 2,
      lv = this.get('level'),
      r = seed(this.get('seed')),
      cx = w / 2,
      cy = h / 2;
    if (k === 'contour') {
      const id = `lc${(FuiLattice.n = (FuiLattice.n || 0) + 1)}`,
        n = this.get('sides'),
        far = Math.hypot(cx, cy) / Math.cos(Math.PI / n),
        t = this.get('turn');
      let s = '',
        i = 0;
      for (let R = Math.max(st, hole); R < far; R += st, i++) {
        const near = 1 - (R - hole) / (far - hole),
          d = Array.from({ length: n }, (_, j) =>
            pol(R, (j * 360) / n + t)
              .map((q, z) => f(q + (z ? cy : cx)))
              .join(' '),
          ).join('L');
        s += `<path class="${i % 6 === 5 ? 'kh' : 'k'}" opacity="${f(0.22 + 0.6 * near ** 1.5 * (0.4 + lv))}" d="M${d}Z"/>`;
      }
      return `<clipPath id="${id}"><rect width="${w}" height="${h}"/></clipPath><g clip-path="url(#${id})">${s}</g>`;
    }
    const nx = Math.floor((w - 2) / st),
      ny = Math.floor((h - 2) / st),
      ox = (w - nx * st) / 2,
      oy = (h - ny * st) / 2;
    let a = '',
      b = '',
      c = '';
    if (k === 'grid') {
      for (let i = 0; i <= nx; i++) {
        const d = `M${f(ox + i * st)} 0V${h}`;
        if (i % 4) a += d;
        else b += d;
      }
      for (let i = 0; i <= ny; i++) {
        const d = `M0 ${f(oy + i * st)}H${w}`;
        if (i % 4) a += d;
        else b += d;
      }
      for (let i = 0; i <= nx; i += 4)
        for (let j = 0; j <= ny; j += 4) if (r() < lv * 3) c += `M${f(ox + i * st - 3)} ${f(oy + j * st)}h6m-3 -3v6`;
      return `<path class="l" opacity=".45" d="${a}"/><path class="l" d="${b}"/><path class="k" d="${c}"/>`;
    }
    if (k === 'slats') {
      for (let i = 0; i <= ny; i++) {
        const d = `M0 ${f(oy + i * st)}H${w}`;
        if (r() < lv) c += d;
        else a += d;
      }
      return `<path class="k" opacity=".32" d="${a}"/><path class="k" opacity=".85" d="${c}"/>`;
    }
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const x = ox + i * st,
          y = oy + j * st;
        if (hole && Math.hypot(x - cx, y - cy) < hole) continue;
        const on = r() < lv;
        if (k === 'plus') {
          const q = on ? 3.5 : 2,
            d = `M${f(x - q)} ${f(y)}h${2 * q}M${f(x)} ${f(y - q)}v${2 * q}`;
          if (on) b += d;
          else a += d;
        } else {
          const q = on ? 1.5 : 0.8,
            d = `M${f(x - q)} ${f(y - q)}h${2 * q}v${2 * q}h${-2 * q}Z`;
          if (on) b += d;
          else a += d;
        }
      }
    return k === 'plus'
      ? `<path class="k" opacity=".4" d="${a}"/><path class="b" d="${b}"/>`
      : `<path class="kf" opacity=".42" d="${a}"/><path class="bf" d="${b}"/>`;
  }
}
define(FuiLattice);
