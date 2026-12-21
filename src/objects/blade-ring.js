import { FuiElement, define, injectCSS } from '../core/base.js';
import { frame } from '../core/loop.js';
import { pol, watchVisible } from '../core/svg.js';

const CSS = `
fui-blade-ring{display:block;width:var(--fui-blade-size,min(90vw,600px));aspect-ratio:1;color:var(--fui-ink);outline:none}
fui-blade-ring:focus-visible{outline:2px solid var(--fui-signal);outline-offset:6px}
fui-blade-ring svg{width:100%;height:100%;overflow:visible}
fui-blade-ring .k{fill:none;stroke:currentColor;stroke-width:var(--fui-stroke-hair)}
fui-blade-ring .kf{fill:currentColor;stroke:none}
fui-blade-ring .af{fill:var(--fui-signal);stroke:none}
fui-blade-ring .cell{fill:currentColor;fill-opacity:.09;stroke:currentColor;stroke-width:.8;cursor:pointer;transition:fill .25s,fill-opacity .25s}
fui-blade-ring .cell:hover{fill-opacity:.2}
fui-blade-ring .on .cell{fill:var(--fui-signal);fill-opacity:.9;stroke:var(--fui-signal)}
fui-blade-ring .on .gem{fill:var(--fui-surface)}
fui-blade-ring .gem{fill:currentColor;opacity:.55;pointer-events:none}
fui-blade-ring text{fill:currentColor;font:400 9px var(--fui-font-mono);text-anchor:middle}
fui-blade-ring .dg{opacity:.6}
fui-blade-ring .num{font:600 22px var(--fui-font-mono);letter-spacing:.04em}
fui-blade-ring .cap{font-size:11px;letter-spacing:.2em}
fui-blade-ring .sp{transform-box:view-box;transform-origin:0 0;animation:fui-blade-spin 200s linear infinite}
fui-blade-ring .sp2{animation-duration:140s;animation-direction:reverse}
fui-blade-ring[spin=false] .sp{animation:none}
@keyframes fui-blade-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){fui-blade-ring .sp{animation:none}}
`;
const f = (x) => +x.toFixed(2);
const P = (r, a) => pol(r, a).map(f).join(' ');
/** Annular sector between radii r0..r1 and angles a0..a1 (degrees clockwise from the top). */
const sector = (r0, r1, a0, a1) => `M${P(r0, a0)}L${P(r1, a0)}A${r1} ${r1} 0 0 1 ${P(r1, a1)}L${P(r0, a1)}A${r0} ${r0} 0 0 0 ${P(r0, a0)}Z`;
let uid = 0;
export class FuiBladeRing extends FuiElement {
  static meta = {
    tag: 'fui-blade-ring', category: 'object',
    summary: 'A dense mechanical wheel in concentric bands: a hex core with a number, a ring of medallions, two rings of fine digits, a wheel of cells divided by T-headed spokes, and a beaded rim, with a forked stem at each cardinal point. Four-fold symmetric. One cell is lit; click a cell or use the arrow keys to move it.',
    example: '<fui-blade-ring value="5"></fui-blade-ring>',
    props: {
      value: { type: 'number', min: 0, max: 47, step: 1, default: 0, summary: 'Which cell is lit, 0 based.' },
      count: { type: 'number', min: 12, max: 48, step: 4, default: 24, summary: 'Number of cells (a multiple of four keeps it symmetric).' },
      spin: { type: 'boolean', default: true, summary: 'Turn the digit rings slowly, in opposite directions.' },
      auto: { type: 'boolean', default: false, summary: 'Step round the cells on its own.' },
    },
  };
  mount() {
    injectCSS('blade-ring', CSS); this._id = 'fbr' + (++uid); this.tabIndex = 0; this.setAttribute('role', 'slider'); this.setAttribute('aria-label', 'Cell'); this._vis = watchVisible(this); this._t = 0;
    this.addEventListener('click', (e) => { const g = e.target.closest('g[data-i]'); if (g) this._set(+g.dataset.i); });
    this.addEventListener('keydown', (e) => { const n = this.get('count'), v = this.get('value'); if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); this._set((v + 1) % n); } if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); this._set((v - 1 + n) % n); } });
    this._off = frame((t) => { if (this._vis.on && this.get('auto') && t - this._t > 1100) { this._t = t; this._set((this.get('value') + 1) % this.get('count'), true); } });
  }
  unmount() { this._off?.(); this._vis?.stop(); }
  _set(i, quiet) { this.value = i; if (!quiet) this.emit('fui-input', { value: i }); }
  propChanged() { this.invalidate(); }
  update() {
    const N = this.get('count'), v = this.get('value') % N, id = this._id, pitch = 360 / N, n2 = (x) => String(x).padStart(2, '0');
    let s = `<svg viewBox="-480 -480 960 960" aria-hidden="true">`;
    // outer rings and the forked stem at each cardinal point
    s += `<circle class="k" r="440" stroke-dasharray="1 9" opacity=".5"/><circle class="k" r="346" opacity=".45"/><circle class="k" r="326" stroke-dasharray="2 5" opacity=".5"/>`;
    for (const a of [0, 90, 180, 270]) s += `<g transform="rotate(${a})"><path class="k" d="M0 -300V-372M0 -372L-16 -392V-410M0 -372L16 -392V-410" stroke-width="1.2"/><path class="k" d="M-14 -430V-410H14V-430" opacity=".8"/><rect class="kf" x="-8" y="-446" width="16" height="10"/><path class="k" d="M-26 -372H26M-18 -360H18" opacity=".6"/></g>`;
    // hex nodes on the diagonals
    for (const a of [45, 135, 225, 315]) { const [x, y] = pol(346, a); s += `<g transform="translate(${f(x)} ${f(y)})"><path class="k" fill="var(--fui-surface)" d="M0 -12L10.4 -6V6L0 12L-10.4 6V-6Z"/><circle class="kf" r="3"/></g>`; }
    // beaded rim
    s += `<circle class="k" r="300" stroke-width="2"/><circle class="k" r="296" opacity=".5"/><circle class="k" r="264" opacity=".7"/>`;
    for (let i = 0; i < 4 * N; i++) { const a = i * 90 / N; s += `<rect class="${i % 4 === 0 ? 'kf' : 'k'}" x="-3" y="-292" width="6" height="${i % 4 === 0 ? 20 : 12}" rx="2" transform="rotate(${f(a)})" ${i % 4 ? 'opacity=".6"' : ''}/>`; }
    // cell wheel: a lit cell, panel cells, T-headed spokes between them
    s += '<g class="wheel">';
    for (let i = 0; i < N; i++) {
      const a = i * pitch;
      s += `<g data-i="${i}" class="${i === v ? 'on' : ''}"><path class="cell" d="${sector(186, 258, a - pitch / 2 + 2.6, a + pitch / 2 - 2.6)}"/><g transform="rotate(${f(a)})"><path class="gem" d="M0 -208L7 -222L0 -236L-7 -222Z"/><path class="k" d="M0 -190V-206M0 -238V-254" opacity=".5"/></g></g>`;
    }
    for (let i = 0; i < N; i++) s += `<path class="kf" transform="rotate(${f(i * pitch + pitch / 2)})" d="M-8 -184L8 -184L4.5 -194V-244L10 -250V-262H-10V-250L-4.5 -244V-194Z"/>`;
    s += '</g>';
    // digit rings, one each way
    const ringTxt = (r, str, cls) => { let t = `<g class="${cls}">`; for (let k = 0; k < str.length; k++) t += `<text class="dg" transform="rotate(${f(k * 360 / str.length)}) translate(0 ${-r})">${str[k]}</text>`; return t + '</g>'; };
    s += ringTxt(152, '0123456789'.repeat(10).slice(0, 96), 'sp') + ringTxt(170, '0123456789ABCDEF'.repeat(7), 'sp sp2');
    s += `<circle class="k" r="178" opacity=".6"/><circle class="k" r="140" opacity=".6"/><circle class="k" r="126" stroke-width="1.6"/>`;
    // medallion ring: twelve cells with a nested ring each
    for (let i = 0; i < 12; i++) { const a = i * 30, [x, y] = pol(101, a); s += `<g transform="translate(${f(x)} ${f(y)}) rotate(${a})"><circle class="k" r="17"/><circle class="k" r="10" opacity=".7"/><path class="k" d="M0 -17V-10M-4 -4H4M-4 4H4" opacity=".7"/><circle class="kf" r="2.2"/></g>`; }
    s += `<circle class="k" r="76" stroke-width="1.6"/><circle class="k" r="68" stroke-dasharray="3 4" opacity=".7"/>`;
    for (let i = 0; i < 48; i++) { const a = i * 7.5, [x0, y0] = pol(62, a), [x1, y1] = pol(i % 4 ? 58 : 55, a); s += `<path class="k" opacity=".7" d="M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}"/>`; }
    // hex core and readout
    s += `<circle class="k" r="48" opacity=".6"/><path class="k" fill="var(--fui-surface)" stroke-width="1.6" d="M0 -36L31.2 -18V18L0 36L-31.2 18V-18Z"/><path class="k" opacity=".6" d="M0 -29L25 -14.5V14.5L0 29L-25 14.5V-14.5Z"/>`;
    s += `<text class="num" y="8">${n2(v + 1)}</text>`;
    // marker on the rim for the lit cell, tab and caption at the foot of the bottom stem
    const [mx, my] = pol(318, v * pitch); s += `<path class="af" transform="translate(${f(mx)} ${f(my)}) rotate(${f(v * pitch)})" d="M0 -8L7 4H-7Z"/>`;
    s += `<text class="cap" x="0" y="470" opacity=".7">${n2(v + 1)} / ${n2(N)}</text></svg>`;
    this.innerHTML = s; this.setAttribute('aria-valuenow', v); this.setAttribute('aria-valuemax', N - 1);
  }
}
define(FuiBladeRing);
