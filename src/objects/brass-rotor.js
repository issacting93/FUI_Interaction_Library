import { define, injectCSS } from '../core/base.js';
import { Fui3D, VIEW, GROUND, sized } from '../core/three-element.js';

export class FuiBrassRotor extends Fui3D {
  static label =
    'A brass winding weight swinging round an open watch movement. Press Enter to push it; drag or use the arrow keys to turn the view.';
  static piece = () => import('../three/brass/piece.js');
  static drive = { prop: 'spread', from: 0, to: 1 };
  static accents = false;
  static meta = {
    tag: 'fui-brass-rotor',
    category: 'machine',
    job: 'hero',
    summary:
      'The winding weight of a watch, made large: a half-moon of slotted brass swings round an open movement of meshing wheels, blued screws, rubies and a beating balance. Tap to push the weight; it swings and settles, and the wheels wind.',
    example: '<fui-brass-rotor></fui-brass-rotor>',
    props: {
      view: {
        type: 'enum',
        options: ['front', 'angle', 'side', 'close'],
        default: 'front',
        summary: 'Where the camera stands.',
      },
      run: { type: 'boolean', default: true, summary: 'Swing by itself.' },
      spread: {
        type: 'number',
        min: 0,
        max: 1,
        step: 0.01,
        default: 0,
        summary: 'Pull the layers apart along the axis.',
      },
      sound: {
        type: 'boolean',
        default: false,
        summary: 'Ticks and a soft whirr. A browser plays them only after a click on the page.',
      },
      ground: GROUND,
      ...VIEW,
    },
  };
  mount() {
    injectCSS('brass-rotor', sized('brass-rotor'));
    super.mount();
  }
  /** Push the weight, n times as hard. Emits fui-change. */
  advance(n = 1) {
    this._live?.advance(n);
  }
}
define(FuiBrassRotor);
