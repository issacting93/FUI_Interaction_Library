import { FuiElement, define, injectCSS } from '../core/base.js';
import { RETICLE_SVG } from './reticle-svg.js';

const CSS = `
fui-reticle{display:block;position:relative;color:var(--fui-ink);width:var(--fui-reticle-width,100%);aspect-ratio:824/594;pointer-events:none}
fui-reticle>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
fui-reticle:not([quiet=false])>svg>g>*:not(.core){opacity:0;transition:opacity .45s var(--fui-ease)}
fui-reticle:not([quiet=false]).fui-scan>svg>g>*:not(.core),fui-reticle:not([quiet=false])[reveal]:not([reveal=false])>svg>g>*:not(.core){opacity:1}
@media (prefers-reduced-motion:reduce){fui-reticle>svg>g>*{transition:none!important}}
`;
export class FuiReticle extends FuiElement {
  static meta = { drawn: 'imported',
    tag: 'fui-reticle', category: 'instrument',
    summary: 'Circular reticle frame. Quiet at rest: only the ring, arcs and crosshair show until a scan or reveal.',
    example: '<fui-reticle quiet reveal style="--fui-reticle-width:420px"></fui-reticle>',
    props: {
      quiet: { type: 'boolean', default: true, summary: 'Show only the core marks until scan or reveal.' },
      reveal: { type: 'boolean', default: false, summary: 'Force the full frame to show.' },
    },
  };
  mount() {
    injectCSS('reticle', CSS);
    if (!this.querySelector('svg')) { this.insertAdjacentHTML('afterbegin', RETICLE_SVG); this.querySelector('svg').setAttribute('aria-hidden', 'true'); }
  }
  /** Show the full frame for a moment. */
  scan() { this.classList.add('fui-scan'); clearTimeout(this._t); this._t = setTimeout(() => this.classList.remove('fui-scan'), 1600); }
}
define(FuiReticle);
