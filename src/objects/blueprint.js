import { FuiElement, define, injectCSS } from '../core/base.js';
import { frame, still } from '../core/loop.js';
import { PARTS } from './blueprint-parts.js';

const CSS = `
fui-blueprint{display:block;width:var(--fui-blueprint-size,min(80vw,420px));color:var(--fui-ink)}
fui-blueprint svg{display:block;width:100%;height:auto;overflow:visible}
fui-blueprint svg *{vector-effect:non-scaling-stroke}
fui-blueprint .hull,fui-blueprint .prim,fui-blueprint .sec,fui-blueprint .fine,fui-blueprint .axis,fui-blueprint .dash,fui-blueprint .dim,fui-blueprint .ghost{fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round}
fui-blueprint .hull{stroke-width:2}fui-blueprint .prim{stroke-width:1.3}fui-blueprint .sec{stroke-width:.8;stroke-opacity:.8}fui-blueprint .fine{stroke-width:.5;stroke-opacity:.5}
fui-blueprint .axis{stroke-width:.6;stroke-opacity:.45;stroke-dasharray:12 4 2 4}fui-blueprint .dash,fui-blueprint .ghost{stroke-width:.8;stroke-opacity:.6;stroke-dasharray:6 4}fui-blueprint .dim{stroke-width:.7;stroke-opacity:.65}
fui-blueprint .bg,fui-blueprint .paper{fill:var(--fui-surface)}
fui-blueprint .hatch{stroke:currentColor;stroke-width:1;fill:var(--hatch)}fui-blueprint .hatch.back{fill:var(--hatch-back)}
fui-blueprint .live{fill:var(--fui-signal);stroke:none}
fui-blueprint text{fill:currentColor;font-family:var(--fui-font-mono)}
fui-blueprint .lbl{font-size:11px;font-weight:600}fui-blueprint .num{font-size:11px;fill-opacity:.85}fui-blueprint .mic{font-size:10px;fill-opacity:.7}
fui-blueprint[part=gripper] .lbl,fui-blueprint[part=gripper] .num{font-size:17px}
fui-blueprint[notes=false] .notes{display:none}
`;
let uid = 0;
const DEFS = `<defs><pattern id="__ID__hatch" width="6" height="6" patternTransform="rotate(45)" patternUnits="userSpaceOnUse"><path d="M0 0V6" class="fine"/></pattern><pattern id="__ID__back" width="6" height="6" patternTransform="rotate(-45)" patternUnits="userSpaceOnUse"><path d="M0 0V6" class="fine"/></pattern><marker id="__ID__arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 2L8 5L0 8z" fill="currentColor"/></marker></defs>`;

export class FuiBlueprint extends FuiElement {
  static drive = { prop: 'amount', from: 0, to: 1 };
  static meta = {
    drawn: 'imported',
    tag: 'fui-blueprint',
    category: 'object',
    job: 'hero',
    summary:
      'Technical drawings of the Orbital Iris Core and the Gripper Claw, one part at a time. Several parts move: blades turn, rods extend, jaws close.',
    example: '<fui-blueprint part="blades" amount="0.5"></fui-blueprint>',
    props: {
      part: { type: 'enum', options: Object.keys(PARTS), default: 'blades', summary: 'Which drawing to show.' },
      amount: {
        type: 'number',
        min: 0,
        max: 1,
        step: 0.01,
        default: 0,
        summary: 'How far the part has moved. Parts with nothing to move ignore it.',
      },
      notes: { type: 'boolean', default: true, summary: 'Show dimensions and callouts.' },
    },
  };
  mount() {
    injectCSS('blueprint', CSS);
    this._id = 'bp' + ++uid;
    if (!this.hasAttribute('part')) this.setAttribute('part', this.get('part'));
    this._shown = this.get('amount');
  }
  unmount() {
    this._off?.();
    this._off = null;
  }
  /** Ease to the new amount instead of jumping, unless motion is reduced. */
  update() {
    this._paint();
    if (still()) {
      this._shown = this.get('amount');
      this._paint();
      return;
    }
    this._off ||= frame(() => {
      const d = this.get('amount') - this._shown;
      if (Math.abs(d) < 0.002) {
        this._shown = this.get('amount');
        this._paint();
        this._off?.();
        this._off = null;
      } else {
        this._shown += d * 0.16;
        this._paint();
      }
    });
  }
  _paint() {
    const name = PARTS[this.get('part')] ? this.get('part') : 'blades',
      p = PARTS[name],
      key = name + (p.moves ? this._shown.toFixed(4) : '');
    if (key === this._key) return;
    this._key = key;
    this.innerHTML =
      `<svg viewBox="${p.box}" role="img" aria-label="${p.title}" style="--hatch:url(#__ID__hatch);--hatch-back:url(#__ID__back)">${DEFS}${p.draw(this._shown)}</svg>`.replaceAll(
        '__ID__',
        this._id,
      );
  }
}
define(FuiBlueprint);
