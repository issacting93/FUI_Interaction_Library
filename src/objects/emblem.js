import { FuiElement, define, injectCSS } from '../core/base.js';
import { art } from '../core/art.js';
import * as ART from '../art/emblem.js';

const CSS = `
fui-emblem{display:block;width:var(--fui-emblem-size,min(90vw,640px));aspect-ratio:910/810;color:var(--fui-ink)}
fui-emblem .l-arm,fui-emblem .l-brackets,fui-emblem .l-ring,fui-emblem .spin-cw{transform-box:view-box;transform-origin:1775.5px 1913.05px;transition:transform var(--fui-emblem-ms,.75s) var(--fui-ease),opacity var(--fui-emblem-ms,.75s) var(--fui-ease)}
fui-emblem .l-arm{transform-origin:1775.5px 1810px}
fui-emblem .l-collar{color:var(--fui-signal)}
fui-emblem[engaged]:not([engaged=false]) .l-arm{transform:scaleY(.32);opacity:.7}
fui-emblem[engaged]:not([engaged=false]) .l-brackets{transform:scale(.8);opacity:.1}
fui-emblem[engaged]:not([engaged=false]):not([spin=false]) .spin-cw{animation:fui-emblem-spin 42s linear infinite}
@keyframes fui-emblem-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){fui-emblem .l-arm,fui-emblem .l-brackets,fui-emblem .l-ring{transition:none}fui-emblem .spin-cw{animation:none!important}}
`;
export class FuiEmblem extends FuiElement {
  static drive = { prop: 'step', from: 0, to: 5, snap: true };
  static meta = {
    drawn: 'imported',
    tag: 'fui-emblem',
    category: 'object',
    job: 'choose',
    summary:
      'The mech crest at full detail, from its source paths rather than a redraw: mirrored antenna arms, angular wing brackets, a ticked ring, an accent collar and a core. Engaged, the arms fold down, the brackets fade, the collar turns and the ring steps 60° per record.',
    example: '<fui-emblem engaged step="2" style="--fui-emblem-size:420px"></fui-emblem>',
    props: {
      engaged: { type: 'boolean', default: false, summary: 'Fold the arms and brackets in, ready to frame a reticle.' },
      step: {
        type: 'number',
        min: 0,
        max: 5,
        step: 1,
        default: 0,
        summary: 'Which record: turns the ring 60° each step (when engaged).',
      },
      spin: { type: 'boolean', default: true, summary: 'Turn the collar slowly while engaged.' },
    },
  };
  mount() {
    injectCSS('emblem', CSS);
    this.innerHTML = art(ART, 'Emblem');
    this._ring = this.querySelector('.l-ring');
    this._apply();
  }
  propChanged() {
    this._apply();
  }
  _apply() {
    if (this._ring) this._ring.style.transform = this.get('engaged') ? `rotate(${-this.get('step') * 60}deg)` : 'none';
  }
}
define(FuiEmblem);
