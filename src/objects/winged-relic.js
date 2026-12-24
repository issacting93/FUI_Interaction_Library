import { define, injectCSS } from '../core/base.js';
import { Fui3D, VIEW, GROUND, sized } from '../core/three-element.js';

export class FuiWingedRelic extends Fui3D {
  static label =
    'A winged, clawed relic in copper, bone and jade. Press Enter to change its finish; drag or use the arrow keys to turn it.';
  static piece = () => import('../three/winged/piece.js');
  static drive = { prop: 'fold', from: 0, to: 1 };
  static accents = false;
  static meta = {
    tag: 'fui-winged-relic',
    category: 'machine',
    job: 'hero',
    summary:
      'A sculpture grown from a flat drawing: seen from the front it is the drawing exactly, and everything behind it is relief, ribs and a lit core. Four finishes, wings that fold, and a relief you can press flat. Tap for the next finish.',
    example: '<fui-winged-relic></fui-winged-relic>',
    props: {
      finish: {
        type: 'enum',
        options: ['blend', 'bone', 'armour', 'jade'],
        default: 'blend',
        summary: 'Blend mixes all three materials.',
      },
      fold: { type: 'number', min: 0, max: 1, step: 0.01, default: 0, summary: 'Fold the wings back.' },
      relief: {
        type: 'number',
        min: 0,
        max: 1,
        step: 0.01,
        default: 1,
        summary: 'Depth. 0 presses it back into the flat drawing.',
      },
      sway: { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5, summary: 'How far it turns by itself.' },
      ground: GROUND,
      ...VIEW,
    },
  };
  mount() {
    injectCSS('winged-relic', sized('winged-relic', '3/4'));
    super.mount();
  }
}
define(FuiWingedRelic);
