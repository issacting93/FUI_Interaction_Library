/* The blade wheel: a hex core, medallions, two rings of digits and a wheel of cells, one of them lit. */
import { pol } from '../../core/svg.js';

const f = (x) => +x.toFixed(2);
const P = (r, a) => pol(r, a).map(f).join(' ');
/** Annular sector between radii r0..r1 and angles a0..a1 (degrees clockwise from the top). */
const sector = (r0, r1, a0, a1) =>
  `M${P(r0, a0)}L${P(r1, a0)}A${r1} ${r1} 0 0 1 ${P(r1, a1)}L${P(r0, a1)}A${r0} ${r0} 0 0 0 ${P(r0, a0)}Z`;
const n2 = (x) => String(x).padStart(2, '0');
export default {
  note: 'A dense mechanical wheel with a number in its hex core. Cells sit between T-headed spokes, and one is lit.',
  uses: ['count', 'spin'],
  css: `
[data-look=blade]{width:var(--fui-blade-size,var(--fui-dial-size,min(90vw,600px)))}
[data-look=blade] .k{fill:none;stroke:currentColor;stroke-width:var(--fui-stroke-hair)}
[data-look=blade] .kf{fill:currentColor;stroke:none}
[data-look=blade] .af{fill:var(--fui-signal);stroke:none}
[data-look=blade] .cell{fill:currentColor;fill-opacity:.09;stroke:currentColor;stroke-width:.8;cursor:pointer;transition:fill .25s,fill-opacity .25s}
[data-look=blade] .cell:hover{fill-opacity:.2}
[data-look=blade] .on .cell{fill:var(--fui-signal);fill-opacity:.9;stroke:var(--fui-signal)}
[data-look=blade] .on .gem{fill:var(--fui-surface)}
[data-look=blade] .gem{fill:currentColor;opacity:.55;pointer-events:none}
[data-look=blade] text{fill:currentColor;font:400 9px var(--fui-font-mono);text-anchor:middle}
[data-look=blade] .dg{opacity:.6}
[data-look=blade] .num{font:600 22px var(--fui-font-mono);letter-spacing:.04em}
[data-look=blade] .cap{font-size:11px;letter-spacing:.2em}
[data-look=blade] .sp{transform-box:view-box;transform-origin:0 0;animation:fui-blade-spin 200s linear infinite}
[data-look=blade] .sp2{animation-duration:140s;animation-direction:reverse}
[data-look=blade][data-still] .sp{animation:none}
@keyframes fui-blade-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){[data-look=blade] .sp{animation:none}}
`,
  /** Four-fold symmetric, so the count is a multiple of four. */
  size: (el) => Math.min(48, Math.max(12, Math.round((el.get('count') || 24) / 4) * 4)),
  key: (el) => String(el.size),
  build(el) {
    const N = el.size,
      pitch = 360 / N;
    let s = '';
    // outer rings and the forked stem at each cardinal point
    s += `<circle class="k" r="440" stroke-dasharray="1 9" opacity=".5"/><circle class="k" r="346" opacity=".45"/><circle class="k" r="326" stroke-dasharray="2 5" opacity=".5"/>`;
    for (const a of [0, 90, 180, 270])
      s += `<g transform="rotate(${a})"><path class="k" d="M0 -300V-372M0 -372L-16 -392V-410M0 -372L16 -392V-410" stroke-width="1.2"/><path class="k" d="M-14 -430V-410H14V-430" opacity=".8"/><rect class="kf" x="-8" y="-446" width="16" height="10"/><path class="k" d="M-26 -372H26M-18 -360H18" opacity=".6"/></g>`;
    // hex nodes on the diagonals
    for (const a of [45, 135, 225, 315]) {
      const [x, y] = pol(346, a);
      s += `<g transform="translate(${f(x)} ${f(y)})"><path class="k" fill="var(--fui-surface)" d="M0 -12L10.4 -6V6L0 12L-10.4 6V-6Z"/><circle class="kf" r="3"/></g>`;
    }
    // beaded rim
    s += `<circle class="k" r="300" stroke-width="2"/><circle class="k" r="296" opacity=".5"/><circle class="k" r="264" opacity=".7"/>`;
    for (let i = 0; i < 4 * N; i++) {
      const a = (i * 90) / N;
      s += `<rect class="${i % 4 === 0 ? 'kf' : 'k'}" x="-3" y="-292" width="6" height="${i % 4 === 0 ? 20 : 12}" rx="2" transform="rotate(${f(a)})" ${i % 4 ? 'opacity=".6"' : ''}/>`;
    }
    // cell wheel: a lit cell, panel cells, T-headed spokes between them
    s += '<g class="wheel">';
    for (let i = 0; i < N; i++) {
      const a = i * pitch;
      s += `<g data-i="${i}"><path class="cell" d="${sector(186, 258, a - pitch / 2 + 2.6, a + pitch / 2 - 2.6)}"/><g transform="rotate(${f(a)})"><path class="gem" d="M0 -208L7 -222L0 -236L-7 -222Z"/><path class="k" d="M0 -190V-206M0 -238V-254" opacity=".5"/></g></g>`;
    }
    for (let i = 0; i < N; i++)
      s += `<path class="kf" transform="rotate(${f(i * pitch + pitch / 2)})" d="M-8 -184L8 -184L4.5 -194V-244L10 -250V-262H-10V-250L-4.5 -244V-194Z"/>`;
    s += '</g>';
    // digit rings, one each way
    const ringTxt = (r, str, cls) => {
      let t = `<g class="${cls}">`;
      for (let k = 0; k < str.length; k++)
        t += `<text class="dg" transform="rotate(${f((k * 360) / str.length)}) translate(0 ${-r})">${str[k]}</text>`;
      return t + '</g>';
    };
    s +=
      ringTxt(152, '0123456789'.repeat(10).slice(0, 96), 'sp') + ringTxt(170, '0123456789ABCDEF'.repeat(7), 'sp sp2');
    s += `<circle class="k" r="178" opacity=".6"/><circle class="k" r="140" opacity=".6"/><circle class="k" r="126" stroke-width="1.6"/>`;
    // medallion ring: twelve cells with a nested ring each
    for (let i = 0; i < 12; i++) {
      const a = i * 30,
        [x, y] = pol(101, a);
      s += `<g transform="translate(${f(x)} ${f(y)}) rotate(${a})"><circle class="k" r="17"/><circle class="k" r="10" opacity=".7"/><path class="k" d="M0 -17V-10M-4 -4H4M-4 4H4" opacity=".7"/><circle class="kf" r="2.2"/></g>`;
    }
    s += `<circle class="k" r="76" stroke-width="1.6"/><circle class="k" r="68" stroke-dasharray="3 4" opacity=".7"/>`;
    for (let i = 0; i < 48; i++) {
      const a = i * 7.5,
        [x0, y0] = pol(62, a),
        [x1, y1] = pol(i % 4 ? 58 : 55, a);
      s += `<path class="k" opacity=".7" d="M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}"/>`;
    }
    // hex core and readout
    s += `<circle class="k" r="48" opacity=".6"/><path class="k" fill="var(--fui-surface)" stroke-width="1.6" d="M0 -36L31.2 -18V18L0 36L-31.2 18V-18Z"/><path class="k" opacity=".6" d="M0 -29L25 -14.5V14.5L0 29L-25 14.5V-14.5Z"/>`;
    s += `<text class="num" y="8"></text>`;
    s += '<path class="af" data-mark d="M0 -8L7 4H-7Z"/><text class="cap" x="0" y="470" opacity=".7"></text>';
    return { box: '-480 -480 960 960', svg: s };
  },
  move(el, i) {
    const a = (i * 360) / el.size;
    const [x, y] = pol(318, a);
    el.querySelectorAll('g[data-i]').forEach((g, k) => g.classList.toggle('on', k === i));
    el.querySelector('[data-mark]').setAttribute('transform', `translate(${f(x)} ${f(y)}) rotate(${f(a)})`);
    el.querySelector('.num').textContent = n2(i + 1);
    el.querySelector('.cap').textContent = `${n2(i + 1)} / ${n2(el.size)}`;
  },
};
