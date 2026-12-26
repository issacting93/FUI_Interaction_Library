import { FuiElement, define, injectCSS } from '../core/base.js';

const at = (n) => new URL(`../../assets/frames/${n}.webp`, import.meta.url).href;
const CSS = `
fui-emblem-frame{display:block;width:var(--fui-emblem-frame-size,min(80vw,520px));aspect-ratio:1;pointer-events:none}
fui-emblem-frame>i{display:block;width:100%;height:100%;background:var(--fui-ink);-webkit-mask:var(--m) center/contain no-repeat;mask:var(--m) center/contain no-repeat;transition:transform 1.1s var(--fui-ease)}
@media (prefers-reduced-motion:reduce){fui-emblem-frame>i{transition:none}}
`;
export class FuiEmblemFrame extends FuiElement {
  static drive = { prop: 'angle', from: 0, to: 360 };
  static meta = {
    drawn: 'imported',
    tag: 'fui-emblem-frame',
    category: 'object',
    job: 'frame',
    summary:
      "Zac's line emblem wrapped round a clear centre: bent into a wreath, mirrored into a four-part crown, or standing straight as a housing.",
    example: '<fui-emblem-frame shape="wreath"></fui-emblem-frame>',
    props: {
      shape: {
        type: 'enum',
        options: ['wreath', 'crown', 'housing'],
        default: 'wreath',
        summary: 'How the emblem is wrapped.',
      },
      angle: {
        type: 'number',
        min: -3600,
        max: 3600,
        step: 1,
        default: 0,
        summary: 'Rotation in degrees. It turns smoothly to a new value.',
      },
    },
  };
  mount() {
    injectCSS('emblem-frame', CSS);
    this.setAttribute('aria-hidden', 'true');
    if (!this.firstElementChild) this.innerHTML = '<i></i>';
  }
  update() {
    const i = this.firstElementChild;
    i.style.setProperty('--m', `url("${at(this.get('shape'))}")`);
    i.style.transform = `rotate(${this.get('angle')}deg)`;
  }
}
define(FuiEmblemFrame);
