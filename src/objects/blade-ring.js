import { FuiElement, define, injectCSS } from '../core/base.js';
import { frame } from '../core/loop.js';
import { pol, arc, watchVisible } from '../core/svg.js';

const CSS = `
fui-blade-ring{display:block;width:var(--fui-blade-size,min(90vw,560px));aspect-ratio:1;color:var(--fui-ink);outline:none}
fui-blade-ring:focus-visible{outline:2px solid var(--fui-signal);outline-offset:6px}
fui-blade-ring svg{width:100%;height:100%;overflow:visible}
fui-blade-ring .k{fill:none;stroke:currentColor;stroke-width:var(--fui-stroke-hair)}
fui-blade-ring .kf{fill:currentColor}
fui-blade-ring .a{fill:none;stroke:var(--fui-signal);stroke-width:var(--fui-stroke-hair)}
fui-blade-ring .af{fill:var(--fui-signal)}
fui-blade-ring .bl path.b{fill:var(--fui-surface);stroke:currentColor;stroke-width:var(--fui-stroke-hair);cursor:pointer;transition:fill .25s}
fui-blade-ring .bl g:hover path.b{fill:var(--fui-panel)}
fui-blade-ring .bl g.on path.b{fill:var(--fui-signal);stroke:var(--fui-signal)}
fui-blade-ring .bl g.on .sl{stroke:var(--fui-surface)}
fui-blade-ring .sl{fill:none;stroke:currentColor;stroke-width:.8;opacity:.7;pointer-events:none}
fui-blade-ring text{fill:currentColor;font:400 11px var(--fui-font-mono);letter-spacing:.2em;text-anchor:middle}
fui-blade-ring .num{font:900 64px var(--fui-font-numeral);letter-spacing:0}
fui-blade-ring .sp{transform-box:view-box;transform-origin:0 0;animation:fui-blade-spin 160s linear infinite}
fui-blade-ring[spin=false] .sp{animation:none}
@keyframes fui-blade-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){fui-blade-ring .sp{animation:none}}
`;
const n2 = (v) => String(v + 1).padStart(2, '0');
export class FuiBladeRing extends FuiElement {
  static meta = {
    tag: 'fui-blade-ring', category: 'object',
    summary: 'A ring of 36 nib-shaped blades around an empty core, with four cardinal tabs, a lozenge ring and fine outer rings. Four-fold symmetric. One blade is lit in the signal colour and its number is read out in the centre; click a blade or use the arrow keys to move it.',
    example: '<fui-blade-ring value="8"></fui-blade-ring>',
    props: {
      value: { type: 'number', min: 0, max: 35, step: 1, default: 0, summary: 'Which blade is lit, 0 to 35.' },
      count: { type: 'number', min: 12, max: 48, step: 4, default: 36, summary: 'Number of blades (a multiple of four keeps it symmetric).' },
      label: { type: 'string', default: 'BLADE', summary: 'Small caption under the number.' },
      spin: { type: 'boolean', default: true, summary: 'Turn the outer dashed ring very slowly.' },
      auto: { type: 'boolean', default: false, summary: 'Step round the blades on its own.' },
    },
  };
  mount() {
    injectCSS('blade-ring', CSS); this.tabIndex = 0; this.setAttribute('role', 'slider'); this.setAttribute('aria-label', 'Blade'); this._vis = watchVisible(this); this._t = 0;
    this.addEventListener('click', (e) => { const g = e.target.closest('g[data-i]'); if (g) this._set(+g.dataset.i); });
    this.addEventListener('keydown', (e) => { const n = this.get('count'), v = this.get('value'); if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); this._set((v + 1) % n); } if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); this._set((v - 1 + n) % n); } });
    this._off = frame((t) => { if (this._vis.on && this.get('auto') && t - this._t > 1100) { this._t = t; this._set((this.get('value') + 1) % this.get('count'), true); } });
  }
  unmount() { this._off?.(); this._vis?.stop(); }
  _set(i, quiet) { this.value = i; if (!quiet) this.emit('fui-input', { value: i }); }
  propChanged() { this.invalidate(); }
  update() {
    const N = this.get('count'), v = this.get('value') % N, f = (x) => +x.toFixed(2);
    let s = `<svg viewBox="-480 -480 960 960" aria-hidden="true">`;
    // cross hairlines through the centre, broken near the middle
    s += `<path class="k" opacity=".4" d="M-470 0H-300M300 0H470M0 -470V-300M0 300V470"/>`;
    // outer rings: dotted, segmented, dashed (all repeat every 45deg, so the set is symmetric)
    s += `<circle class="k" r="440" stroke-dasharray="1 9" opacity=".5"/>`;
    for (let i = 0; i < 8; i++) s += `<path class="k" opacity=".55" d="${arc(408, i * 45 + 6, i * 45 + 39)}"/>`;
    s += `<g class="sp"><circle class="k" r="380" stroke-dasharray="3 11" opacity=".55"/></g>`;
    // lozenge ring: 16 nested diamonds, offset so the cardinal tabs sit in clear gaps
    for (let i = 0; i < 16; i++) { const a = i * 22.5 + 11.25, [x, y] = pol(330, a); s += `<g transform="translate(${f(x)} ${f(y)}) rotate(${a})"><path class="k" opacity=".6" d="M0 -26L18 0L0 26L-18 0Z"/><path class="k" opacity=".4" d="M0 -14L9 0L0 14L-9 0Z"/></g>`; }
    s += `<circle class="k" r="300" opacity=".35"/><circle class="k" r="262" opacity=".5"/>`;
    // cardinal tabs
    for (const a of [0, 90, 180, 270]) s += `<g transform="rotate(${a})"><path class="k" fill="var(--fui-surface)" d="M0 -300L14 -286V-262L0 -250L-14 -262V-286Z"/><path class="k" d="M0 -292V-262M-14 -278H14" opacity=".7"/><circle class="kf" cy="-282" r="2"/></g>`;
    // top and bottom housings, mirrored
    for (const sy of [-1, 1]) s += `<g transform="scale(1 ${sy})"><path class="k" d="M-190 -470H-130L-100 -444H-56V-426M190 -470H130L100 -444H56V-426"/><rect class="k" x="-42" y="-452" width="84" height="22"/><path class="k" opacity=".5" d="M-34 -446H34M-34 -441H34M-34 -436H34"/></g>`;
    // inner rings and ticks
    s += `<circle class="k" r="170" stroke-width="2"/><circle class="k" r="160" opacity=".6"/><circle class="a" r="146"/><circle class="k" r="132" stroke-dasharray="5 7" opacity=".7"/>`;
    for (let i = 0; i < 24; i++) { const [x0, y0] = pol(120, i * 15), [x1, y1] = pol(112, i * 15); s += `<path class="k" opacity=".7" d="M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}"/>`; }
    for (const a of [45, 135, 225, 315]) { const [x0, y0] = pol(150, a), [x1, y1] = pol(100, a); s += `<path class="k" opacity=".45" d="M${f(x0)} ${f(y0)}L${f(x1)} ${f(y1)}"/>`; }
    // blades
    s += '<g class="bl">';
    for (let i = 0; i < N; i++) {
      const a = i * 360 / N, wd = Math.min(13, 4 * Math.PI * 205 / N / 2 * .72);
      s += `<g data-i="${i}" class="${i === v ? 'on' : ''}" transform="rotate(${f(a)})"><path class="b" d="M${-wd * .62} -178L${-wd} -204L${-wd * .85} -228L${-wd * .4} -240H${wd * .4}L${wd * .85} -228L${wd} -204L${wd * .62} -178Z"/><path class="sl" d="M0 -184V-228"/><circle class="kf" cy="-216" r="1.4" style="fill:currentColor;opacity:.8"/></g>`;
    }
    s += '</g>';
    // lit blade marker on the inner ring, readout
    const [mx, my] = pol(146, v * 360 / N); s += `<circle class="af" cx="${f(mx)}" cy="${f(my)}" r="4"/>`;
    s += `<text class="num" y="20">${n2(v)}</text><text y="46" opacity=".65">${this.get('label')} / ${String(N).padStart(2, '0')}</text></svg>`;
    this.innerHTML = s; this.setAttribute('aria-valuenow', v); this.setAttribute('aria-valuemax', N - 1);
  }
}
define(FuiBladeRing);
