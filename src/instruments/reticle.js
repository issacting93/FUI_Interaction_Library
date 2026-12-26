import { FuiElement, define, injectCSS } from '../core/base.js';
import { h } from '../core/svg.js';
import { RETICLE_SVG } from './reticle-svg.js';

const CSS = `
fui-reticle{display:block;position:relative;color:var(--fui-ink);width:var(--fui-reticle-width,100%);aspect-ratio:824/594;pointer-events:none}
fui-reticle>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
fui-reticle:not([quiet=false])>svg>g>*:not(.core){opacity:0;transition:opacity .45s var(--fui-ease)}
fui-reticle:not([quiet=false]).fui-scan>svg>g>*:not(.core),fui-reticle:not([quiet=false])[reveal]:not([reveal=false])>svg>g>*:not(.core){opacity:1}
fui-reticle .fill{fill:none;stroke:var(--fui-signal);stroke-width:4;transition:stroke-dasharray .3s var(--fui-ease)}
@media (prefers-reduced-motion:reduce){fui-reticle>svg>g>*{transition:none!important}}
`;
export class FuiReticle extends FuiElement {
  static drive = { prop: 'fill', from: 0, to: 1 };
  static meta = {
    drawn: 'imported',
    tag: 'fui-reticle',
    category: 'instrument',
    job: 'point',
    summary: 'Circular reticle frame. Quiet at rest: only the ring, arcs and crosshair show until a scan or reveal.',
    example: '<fui-reticle quiet reveal style="--fui-reticle-width:420px"></fui-reticle>',
    props: {
      quiet: { type: 'boolean', default: true, summary: 'Show only the core marks until scan or reveal.' },
      reveal: { type: 'boolean', default: false, summary: 'Force the full frame to show.' },
      fill: {
        type: 'number',
        min: 0,
        max: 1,
        step: 0.01,
        default: 0,
        summary: 'How far the lit arc runs round the ring. 0 hides it.',
      },
    },
  };
  mount() {
    injectCSS('reticle', CSS);
    if (!this.querySelector('svg')) {
      this.insertAdjacentHTML('afterbegin', RETICLE_SVG);
      this.querySelector('svg').setAttribute('aria-hidden', 'true');
    }
    // the lit arc sits on the ring of the drawing and starts at the top
    this._arc = h(
      'circle',
      { class: 'core fill', cx: 412, cy: 297.007, r: 168, pathLength: 1, transform: 'rotate(-90 412 297.007)' },
      this.querySelector('svg>g') || this.querySelector('svg'),
    );
  }
  propChanged() {
    this.invalidate();
  }
  update() {
    this._arc.style.strokeDasharray = `${this.get('fill')} 2`;
    this._arc.style.opacity = this.get('fill') > 0 ? 1 : 0;
  }
  /** Show the full frame for a moment. */
  scan() {
    this.classList.add('fui-scan');
    clearTimeout(this._t);
    this._t = setTimeout(() => this.classList.remove('fui-scan'), 1600);
  }
}
define(FuiReticle);
