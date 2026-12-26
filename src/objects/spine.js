import { define, injectCSS } from '../core/base.js';
import { Fui3D, VIEW, GROUND, sized } from '../core/three-element.js';

export class FuiSpine extends Fui3D {
  static label =
    'A mechanical spine of seven segments. Press Enter to lock or unlock it; drag or use the arrow keys to turn it.';
  static piece = () => import('../three/spine/piece.js');
  static drive = { prop: 'progress', from: 0, to: 1 };
  static meta = {
    tag: 'fui-spine',
    category: 'machine',
    job: 'hero',
    summary:
      'The spine unlock: seven flat brackets lock together, the drawing becomes a body with cord, muscle and shells, and the shells open from the middle out. Tap to play it either way, or drive progress yourself, for example from scroll.',
    example: '<fui-spine></fui-spine>',
    props: {
      progress: {
        type: 'number',
        min: 0,
        max: 1,
        step: 0.005,
        default: 1,
        summary: '0 is the flat drawing, about .45 is the body coming in, 1 is fully open.',
      },
      play: { type: 'boolean', default: false, summary: 'Run from the drawing to open when it first appears.' },
      closeup: {
        type: 'number',
        min: 0,
        max: 7,
        step: 1,
        default: 0,
        summary: 'Move in on one segment, C1 to C7. 0 shows them all.',
      },
      ground: GROUND,
      ...VIEW,
    },
  };
  mount() {
    injectCSS('spine', sized('spine', '3/4'));
    super.mount();
  }
  /** Play from the start. */
  replay() {
    this._live?.play();
  }
  /** Lock or unlock. */
  toggle() {
    this._live?.press();
  }
}
define(FuiSpine);
