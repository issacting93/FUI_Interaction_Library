import { define, injectCSS } from '../core/base.js';
import { Fui3D, VIEW, GROUND, sized } from '../core/three-element.js';

export class FuiArmouredRotor extends Fui3D {
  static label =
    'The deep rotor in armour plate. Press Enter to step the number on the hub; drag or use the arrow keys to turn it.';
  static piece = () => import('../three/plated/piece.js');
  static drive = 'spread'; // the number on the hub is too small to read as a value
  static meta = {
    tag: 'fui-armoured-rotor',
    category: 'machine',
    job: 'hero',
    summary:
      'The deep rotor rebuilt in hard-surface armour plate, as bone or gilded metal. Rings turn at their own speeds and the hub steps its number on a tap.',
    example: '<fui-armoured-rotor></fui-armoured-rotor>',
    props: {
      view: {
        type: 'enum',
        options: ['front', 'angle', 'side', 'close'],
        default: 'front',
        summary: 'Where the camera stands.',
      },
      finish: {
        type: 'enum',
        options: ['bone', 'gilded'],
        default: 'bone',
        summary: 'White ceramic plate, or gilt openwork with violet inlay.',
      },
      count: { type: 'number', min: 0, max: 99, step: 1, default: 55, summary: 'The number on the hub.' },
      spin: { type: 'number', min: 0, max: 5, step: 0.1, default: 1, summary: 'How fast the rings turn.' },
      spread: {
        type: 'number',
        min: 0,
        max: 1,
        step: 0.01,
        default: 0,
        summary: 'Pull the layers apart along the axis.',
      },
      ground: GROUND,
      ...VIEW,
    },
  };
  mount() {
    injectCSS('armoured-rotor', sized('armoured-rotor'));
    super.mount();
  }
  /** Move on by n places. Emits fui-change. */
  advance(n = 1) {
    this._live?.advance(n);
  }
}
define(FuiArmouredRotor);
