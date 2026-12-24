import { define, injectCSS } from '../core/base.js';
import { Fui3D, VIEW, sized } from '../core/three-element.js';

export class FuiMemoryRotor extends Fui3D {
  static label =
    'A six-lens memory gimbal in front of a deep rotor of numeral rings. Press Enter for the next lens; drag or use the arrow keys to turn it.';
  static piece = () => import('../three/rotor/piece.js');
  static drive = { prop: 'number', from: 0, to: 99, snap: true };
  static meta = {
    tag: 'fui-memory-rotor',
    category: 'machine',
    job: 'hero',
    summary:
      'The deep rotor in true 3D: numeral rings, etched leaves and wire hoops at their own depths, driven by a six-lens memory gimbal. Drag the lens ring and every ring turns with it; tap to advance. The project view throws the memory into the air as light. Set core to hub for the rotor alone.',
    example: '<fui-memory-rotor></fui-memory-rotor>',
    props: {
      view: {
        type: 'enum',
        options: ['front', 'angle', 'side', 'gimbal', 'project'],
        default: 'front',
        summary: 'Where the camera stands.',
      },
      core: {
        type: 'enum',
        options: ['memory', 'hub'],
        default: 'memory',
        summary: 'The memory gimbal, or the plain counting hub.',
      },
      spread: {
        type: 'number',
        min: 0,
        max: 1,
        step: 0.01,
        default: 0,
        summary: 'Pull the stages apart along the axis.',
      },
      lens: {
        type: 'number',
        min: 0,
        max: 1,
        step: 0.01,
        default: 0.5,
        summary: 'Focus of the memory. The middle is sharp.',
      },
      spin: { type: 'number', min: 0, max: 5, step: 0.1, default: 1, summary: 'How fast the stages turn.' },
      run: { type: 'boolean', default: false, summary: 'Advance through the lenses without stopping.' },
      number: { type: 'number', min: 0, max: 99, step: 1, default: 55, summary: 'The number on the hub.' },
      ...VIEW,
    },
  };
  mount() {
    injectCSS('memory-rotor', sized('memory-rotor'));
    super.mount();
  }
  /** Turn the lens ring on by n heads. Emits fui-step. */
  advance(n = 1) {
    this._live?.advance(n);
  }
}
define(FuiMemoryRotor);
