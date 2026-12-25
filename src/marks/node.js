import { define } from '../core/base.js';
import { FuiPlot, f, sw } from '../core/plot.js';
import { arc, pol } from '../core/svg.js';
import { seed } from '../core/seed.js';

const P = (r, a) => pol(r, a).map(f).join(' ');
export class FuiNode extends FuiPlot {
  static square = true;
  static drive = 'value';
  static meta = {
    tag: 'fui-node',
    category: 'mark',
    job: 'read',
    summary:
      'A small round marker with five characters: ring (a corner node), ripple (uneven rings), burst (a light with rays), cell (a target in a tabbed square) and slot (a framed corner dial). value lights it.',
    example: '<fui-node kind="cell" style="width:min(40vw,190px)"></fui-node>',
    props: {
      kind: {
        type: 'enum',
        options: ['ring', 'ripple', 'burst', 'cell', 'slot'],
        default: 'ripple',
        summary: 'Its character.',
      },
      seed: { type: 'string', default: 'N1', summary: 'Breaks the rings and rays differently.' },
      value: { type: 'number', min: 0, max: 1, step: 0.01, default: 0.7, summary: 'How far the lit arc runs.' },
      tone: { type: 'enum', options: ['ink', 'signal', 'signal-2'], default: 'ink', summary: 'Colour of the rings.' },
    },
  };
  plot() {
    const k = this.get('kind'),
      r = seed(this.get('seed')),
      v = this.get('value'),
      t = { ink: 'k', signal: 'a', 'signal-2': 'b' }[this.get('tone')],
      tf = { k: 'kf', a: 'af', b: 'bf' }[t],
      lit = v >= 1 ? 359.9 : v * 360;
    const ring = (R, w, a = 1, c = t) => `<circle class="${c}" r="${R}" opacity="${a}" ${w ? sw(w) : ''}/>`,
      seg = (R, w, a, b, c = t, o = 1) => `<path class="${c}" opacity="${o}" ${sw(w)} d="${arc(R, a, b)}"/>`;
    if (k === 'ring')
      return (
        ring(420, 22) +
        ring(250, 14, 0.6) +
        `<circle class="cf" r="62"/><path class="k" opacity=".7" d="M-500 0H-340M340 0H500M0 -500V-340M0 340V500"/>` +
        (v > 0 ? seg(335, 26, 0, lit, 'c', 0.9) : '')
      );
    if (k === 'ripple') {
      const o = r() * 360;
      let s = ring(470, 9, 0.4) + ring(60, 30) + `<circle class="cf" r="26"/>`;
      s +=
        seg(400, 26, o, o + lit * 0.98) +
        ring(400, 6, 0.35) +
        seg(310, 44, o + 120, o + 120 + 210, t, 0.85) +
        ring(230, 14, 0.7) +
        seg(150, 34, o + 250, o + 250 + 250, t, 0.95);
      return (
        s +
        `<path class="${t}" ${sw(12)} opacity=".7" d="M${P(470, o + 90)}L${P(400, o + 90)}M${P(470, o + 270)}L${P(400, o + 270)}"/>`
      );
    }
    if (k === 'burst') {
      let ray = '',
        dim = '';
      for (let i = 0; i < 72; i++) {
        const a = i * 5 + r() * 3,
          R = 150 + r() ** 2 * 320 * (0.4 + v * 0.7);
        if (i % 3) dim += `M${P(120, a)}L${P(R, a)}`;
        else ray += `M${P(95, a)}L${P(R * 0.8, a)}`;
      }
      return (
        `<circle class="${tf}" r="250" opacity=".07"/><circle class="${tf}" r="170" opacity=".16"/><path class="${t}" opacity=".45" ${sw(7)} d="${dim}"/><path class="c" ${sw(12)} opacity=".85" d="${ray}"/><circle class="cf" r="${f(60 + v * 55)}"/>` +
        ring(300, 9, 0.6) +
        ring(395, 5, 0.3) +
        `<circle class="${t}" r="350" opacity=".6" ${sw(12).replace('"', '"stroke-dasharray:4 26;')}/>`
      );
    }
    const tab = (a) =>
      `<g transform="rotate(${a})"><path class="${t}" ${sw(14)} d="M-470 -330V-440L-440 -470H-330"/><rect class="${tf}" x="-60" y="-488" width="120" height="30"/><rect class="sf" x="-34" y="-481" width="68" height="16"/><path class="${tf}" d="M-488 -488h40v40h-40Z"/></g>`;
    let s =
      [0, 90, 180, 270].map(tab).join('') +
      `<rect class="${t}" opacity=".4" x="-470" y="-470" width="940" height="940"/>`;
    if (k === 'cell')
      s +=
        `<path class="${t}" opacity=".35" d="M-470 0H-320M320 0H470M0 -470V-320M0 320V470"/>` +
        ring(300, 10, 0.55) +
        seg(300, 26, 0, lit, 'b') +
        ring(215, 26, 0.9) +
        ring(140, 9, 0.6) +
        ring(80, 22, 0.9, 'b') +
        `<circle class="cf" r="26"/><path class="${t}" ${sw(8)} opacity=".8" d="M-120 -120L-60 -60M120 -120L60 -60M-120 120L-60 60M120 120L60 60"/>`;
    else
      s += `<g transform="translate(90 90)">${ring(250, 10, 0.5)}${seg(250, 40, -90, -90 + lit * 0.75)}${ring(150, 12, 0.8)}<circle class="cf" r="34"/></g><path class="${t}" opacity=".6" d="M-470 -230H-120L-60 -170M-230 -470V-120"/>`;
    return s;
  }
}
define(FuiNode);
