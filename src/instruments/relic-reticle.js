import { FuiElement, define, injectCSS } from '../core/base.js';
import { RELIC_SVG } from './relic-reticle-svg.js';

const CSS = `
fui-relic-reticle{display:block;position:relative;color:var(--fui-ink);width:var(--fui-relic-size,min(86vw,640px));aspect-ratio:1;pointer-events:none}
fui-relic-reticle>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
fui-relic-reticle .orig-stroke{fill:none;stroke:currentColor}
fui-relic-reticle .orig-fill{fill:currentColor;stroke:none}
fui-relic-reticle .orig-cap{fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round}
fui-relic-reticle .orig-tag{font-family:var(--fui-font-mono);fill:currentColor}
fui-relic-reticle .rs{fill:none;stroke:url(#fui-rl-metal);stroke-linecap:round;stroke-linejoin:round}
fui-relic-reticle .g-rel{transition:opacity .5s var(--fui-ease)}
fui-relic-reticle .micro-detail{transition:opacity .6s var(--fui-ease)}
fui-relic-reticle:not([quiet=false]) .g-rel:not(#fui-rl-reticle):not(#fui-rl-core){opacity:0}
fui-relic-reticle:not([quiet=false]).fui-scan .g-rel,fui-relic-reticle:not([quiet=false])[reveal]:not([reveal=false]) .g-rel{opacity:1!important}
fui-relic-reticle .micro-detail{opacity:.35}
fui-relic-reticle.fui-scan .micro-detail,fui-relic-reticle[locked]:not([locked=false]) .micro-detail{opacity:1}
fui-relic-reticle .rl-ind{animation:fui-rl-pulse 1.15s ease-in-out infinite alternate}
@keyframes fui-rl-pulse{from{opacity:.4}to{opacity:1}}
@media (prefers-reduced-motion:reduce){fui-relic-reticle .rl-ind{animation:none}fui-relic-reticle .g-rel{transition:none}}
`;
export class FuiRelicReticle extends FuiElement {
  static modes = { locked: 'locked' };
  static renamed = { value: 'reading' };
  static meta = {
    drawn: 'imported',
    tag: 'fui-relic-reticle',
    category: 'instrument',
    job: 'point',
    summary:
      "Zac's Relic Telemetry Reticle HUD: scrolls, lobes, a notched frame, a gear-ringed reticle and a lens core, with live readouts. Quiet at rest (reticle and core only); scan() or reveal brings up the rest.",
    example: '<fui-relic-reticle code="ARC-01 · PSC" year="2025"></fui-relic-reticle>',
    props: {
      code: { type: 'string', default: 'ARC-01', summary: 'Top-left readout.' },
      year: { type: 'string', default: '2025', summary: 'Top-right readout and the side labels.' },
      role: { type: 'string', default: 'ROLE', summary: 'Bottom-left readout.' },
      reading: { type: 'string', default: '7', summary: 'Bottom-right readout.' },
      index: { type: 'string', default: '01', summary: 'Small index on the upper left of the frame.' },
      lock: { type: 'string', default: 'LOCK 16% · Δ +0.42°', summary: 'Line under the reticle.' },
      quiet: { type: 'boolean', default: true, summary: 'Show only the reticle and core until scan or reveal.' },
      reveal: { type: 'boolean', default: false, summary: 'Force the full HUD to show.' },
      locked: { type: 'boolean', default: false, summary: 'Brighten the micro-detail and pulse the indicators.' },
    },
  };
  mount() {
    injectCSS('relic-reticle', CSS);
    this.setAttribute('aria-hidden', 'true');
  }
  scan() {
    this.classList.add('fui-scan');
    clearTimeout(this._t);
    this._t = setTimeout(() => this.classList.remove('fui-scan'), 1600);
  }
  propChanged() {
    this.invalidate();
  }
  update() {
    const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const m = {
      T1: `${this.get('code')}`,
      T2: this.get('year'),
      T3: this.get('role'),
      T4: this.get('reading'),
      N: this.get('index'),
      LOCK: this.get('lock'),
    };
    const svg = RELIC_SVG.replace(/@@(\w+)@@/g, (_, k) => esc(m[k]));
    this.innerHTML = `<svg viewBox="0 0 700 700">${svg}</svg>`;
  }
}
define(FuiRelicReticle);
