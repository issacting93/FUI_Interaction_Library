import { FuiElement, define, injectCSS } from '../core/base.js';
import { PITCH_SVG } from './reticle-svg.js';

const CSS = `
fui-pitch-scale{display:block;position:relative;color:var(--fui-ink);width:var(--fui-pitch-width,100%);aspect-ratio:1301.5/563.4;pointer-events:none;opacity:.92}
fui-pitch-scale>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
fui-pitch-scale #scale{transition:transform .5s var(--fui-ease)}
fui-pitch-scale #hdr text{font-size:15px}
fui-pitch-scale:not([quiet=false]){opacity:0;transition:opacity .4s ease}
fui-pitch-scale:not([quiet=false]).fui-moving,fui-pitch-scale:not([quiet=false]).fui-scan,fui-pitch-scale:not([quiet=false])[reveal]:not([reveal=false]){opacity:.9}
@media (prefers-reduced-motion:reduce){fui-pitch-scale #scale{transition:none}}
`;
export class FuiPitchScale extends FuiElement {
  static meta = {
    tag: 'fui-pitch-scale', category: 'instrument',
    summary: 'SYS | TRG pitch ladder. The numbered scale slides to the current step; shows only while moving unless quiet is off.',
    example: '<fui-pitch-scale value="3" of="8" reveal style="--fui-pitch-width:640px"></fui-pitch-scale>',
    props: {
      value: { type: 'number', min: 0, max: 20, step: .05, default: 0, summary: 'Current position, 0 based. Fractions slide smoothly.' },
      of: { type: 'number', min: 1, max: 20, step: 1, default: 8, summary: 'Number of steps.' },
      quiet: { type: 'boolean', default: true, summary: 'Hide until moving or scanning.' },
      reveal: { type: 'boolean', default: false, summary: 'Force visible.' },
    },
  };
  mount() {
    injectCSS('pitch-scale', CSS);
    if (!this.querySelector('svg')) { this.insertAdjacentHTML('afterbegin', PITCH_SVG); this.querySelector('svg').setAttribute('aria-hidden', 'true'); }
  }
  update() {
    const sc = this.querySelector('#scale');
    if (sc) sc.style.transform = `translateY(${(this.get('value') - (this.get('of') - 1) / 2) * 42}px)`;
  }
  propChanged(n) { if (n === 'value') this.invalidate(); }
}
define(FuiPitchScale);
