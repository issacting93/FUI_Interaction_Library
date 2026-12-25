import { FuiElement, define, injectCSS } from '../core/base.js';
import { art } from '../core/art.js';
import * as ART from '../art/wing-reticle.js';

const CSS = `
fui-wing-reticle{display:block;width:var(--fui-wing-size,min(80vw,560px));aspect-ratio:749.8/670.9;color:var(--fui-ink)}
fui-wing-reticle .wing{transition:transform .8s var(--fui-ease)}
fui-wing-reticle .wing .ka,fui-wing-reticle .wing .fa{transition:opacity .8s var(--fui-ease)}
fui-wing-reticle[open=false] .wing.l{transform:translateX(26px)}
fui-wing-reticle[open=false] .wing.r{transform:translateX(-26px)}
fui-wing-reticle[open=false] .wing .ka,fui-wing-reticle[open=false] .wing .fa{opacity:.15}
fui-wing-reticle .mx>*{animation:fui-wing-pulse 3.2s ease-in-out infinite;animation-delay:calc(var(--r)*.16s)}
fui-wing-reticle[pulse=false] .mx>*{animation:none}
@keyframes fui-wing-pulse{0%,100%{opacity:.3}50%{opacity:1}}
@media (prefers-reduced-motion:reduce){fui-wing-reticle .mx>*{animation:none}fui-wing-reticle .wing{transition:none}}
`;
export class FuiWingReticle extends FuiElement {
  static meta = {
    drawn: 'imported',
    tag: 'fui-wing-reticle',
    category: 'instrument',
    job: 'point',
    summary:
      'A symmetrical winged visor HUD at full detail, imported from its source SVG: crescent wings either side of a lens with a dot matrix, a top crown and a bottom stem. Accents use the signal colour. Close it and the wings slide in and dim.',
    example: '<fui-wing-reticle style="--fui-wing-size:480px"></fui-wing-reticle>',
    props: {
      open: { type: 'boolean', default: true, summary: 'Wings out. Off slides them in and dims the accents.' },
      pulse: { type: 'boolean', default: true, summary: 'Slow ripple through the dot matrix.' },
    },
  };
  mount() {
    injectCSS('wing-reticle', CSS);
    this.innerHTML = art(ART);
    // source layout: [ [left wing, right wing], crown and stem, lens ]; the lens ends with the dot matrix group
    const top = this.querySelector('svg>g>g');
    if (!top) return;
    const [wings, , lens] = top.children;
    wings?.children[0]?.classList.add('wing', 'l');
    wings?.children[1]?.classList.add('wing', 'r');
    const mx = lens?.querySelector('g');
    if (mx) {
      mx.classList.add('mx');
      [...mx.children].forEach((d, i) => d.style.setProperty('--r', Math.floor(i / 8)));
    }
  }
  propChanged() {}
}
define(FuiWingReticle);
