import { FuiElement, define, injectCSS } from '../core/base.js';
import { cinema, PLATE } from '../gen/cinema.js';
import '../marks/stencil.js';
import '../marks/rail.js';
import '../marks/node.js';
import '../marks/data-block.js';
import '../marks/bar-stack.js';
import '../marks/lattice.js';
import '../instruments/fan.js';
import '../instruments/chrono.js';
import '../instruments/constellation.js';
import '../instruments/waveform.js';
import '../objects/holo.js';
import '../objects/eclipse.js';
import '../objects/rotor.js';
import '../atmospheres/lens.js';

const CSS = `
fui-cinema{display:block;position:relative;width:100%;overflow:hidden;background:var(--fui-surface);isolation:isolate}
fui-cinema .cn-stage{position:absolute;left:0;top:0;transform-origin:0 0;display:flex}
fui-cinema .cn-stage.stack{flex-direction:column}
fui-cinema .cn-plate{position:relative;flex:none;width:${PLATE[0]}px;height:${PLATE[1]}px;overflow:hidden}
fui-cinema .cn-wide{position:relative;flex:none;width:1920px;height:1080px}
fui-cinema .cn-stage section>*{position:absolute;aspect-ratio:auto;pointer-events:none}
fui-cinema .cn-stage :is(fui-holo,fui-rotor){pointer-events:auto}
fui-cinema .cn-ink{inset:0}
`;
export class FuiCinema extends FuiElement {
  static meta = {
    tag: 'fui-cinema',
    category: 'scene',
    job: 'screen',
    summary:
      'A film-title HUD: three tall instrument plates side by side, one plate alone, or the deep rotor full bleed. Six plate designs (survey, specimen, reactor, eclipse, chrono, optics) are built from the library, and the seed fills them. On a narrow screen the plates stack.',
    example: '<fui-cinema seed="V-01" panels="survey,specimen,reactor"></fui-cinema>',
    props: {
      seed: {
        type: 'string',
        default: 'V-01',
        summary: 'Decides the plates, machines and data. The same seed gives the same screen.',
      },
      layout: {
        type: 'enum',
        options: ['triptych', 'single', 'rotor'],
        default: 'triptych',
        summary: 'Three plates, one plate or the rotor.',
      },
      panels: {
        type: 'string',
        default: '',
        summary: 'Name the plates, with an optional seed each: survey:A1,chrono,optics.',
      },
      gap: {
        type: 'number',
        min: 0,
        max: 200,
        step: 4,
        default: 0,
        summary: 'Space between plates, in design pixels.',
      },
      live: { type: 'boolean', default: false, summary: 'Let holograms, rings and signals move.' },
      lens: { type: 'boolean', default: true, summary: 'Bloom, soft corners and shade over the screen.' },
    },
  };
  mount() {
    injectCSS('cinema', CSS);
    this._ro = new ResizeObserver(() => this.fit());
    this._ro.observe(this);
  }
  unmount() {
    this._ro.disconnect();
  }
  /** What is being shown; pass its panels back in to draw it again. */
  get plan() {
    return this._plan;
  }
  update() {
    const { html, plan } = cinema(this.get('seed'), {
      layout: this.get('layout'),
      panels: this.get('panels'),
      live: this.get('live'),
      gap: this.get('gap'),
    });
    this._plan = plan;
    this.innerHTML = `<div class="cn-stage" style="gap:${plan.gap}px">${html}</div>${this.get('lens') ? '<fui-lens></fui-lens>' : ''}`;
    this._st = this.firstChild;
    this._st.setAttribute('aria-hidden', 'true');
    this._fit = 0;
    this.fit();
    this.emit('fui-cinema', { plan });
  }
  /** Scale the design to the width there is; stack the plates when each would get too small to read. */
  fit() {
    const w = this.clientWidth,
      p = this._plan;
    if (!w || !p || !this._st) return;
    const stack = w < 720 && p.panels.length > 1,
      n = p.panels.length,
      W = stack ? PLATE[0] : p.w,
      H = stack ? n * PLATE[1] + (n - 1) * p.gap : p.h,
      k = w / W;
    this._st.classList.toggle('stack', stack);
    this._st.style.transform = `scale(${k})`;
    this.style.height = `${H * k}px`;
  }
}
define(FuiCinema);
