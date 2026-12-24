import { define, injectCSS } from '../core/base.js';
import { Fui3D, VIEW, GROUND, sized } from '../core/three-element.js';

export class FuiBrassRotor extends Fui3D {
  static label =
    'A gold clockwork rotor of fourteen clamps. Press Enter to move it on; drag or use the arrow keys to turn it.';
  static piece = () => import('../three/brass/piece.js');
  static drive = { prop: 'spread', from: 0, to: 1 };
  static accents = false;
  static meta = {
    tag: 'fui-brass-rotor',
    category: 'machine',
    job: 'hero',
    summary:
      'A champagne-gold horological rotor: fourteen black-backed clamps, a gear band, glass ring, numeral dials and a tourbillon centre. It unlocks, moves on one place and locks. Tap a clamp to hold it open.',
    example: '<fui-brass-rotor></fui-brass-rotor>',
    props: {
      view: {
        type: 'enum',
        options: ['front', 'angle', 'side', 'close'],
        default: 'front',
        summary: 'Where the camera stands.',
      },
      run: { type: 'boolean', default: true, summary: 'Index by itself.' },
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
        summary: 'Ticks and clunks. A browser plays them only after a click on the page.',
      },
      ground: GROUND,
      ...VIEW,
    },
  };
  mount() {
    injectCSS('brass-rotor', sized('brass-rotor'));
    super.mount();
  }
  /** Move on by n places. Emits fui-change. */
  advance(n = 1) {
    this._live?.advance(n);
  }
}
define(FuiBrassRotor);
