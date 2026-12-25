import { define, injectCSS } from '../core/base.js';
import { Fui3D, VIEW, sized } from '../core/three-element.js';

export class FuiMemoryRotor extends Fui3D {
  static label =
    'A six-lens memory gimbal in the mouth of a deep, twisting well of frames. Press Enter for the next lens; drag or use the arrow keys to turn it.';
  static piece = () => import('../three/rotor/piece.js');
  static drive = { prop: 'number', from: 0, to: 99, snap: true };
  static meta = {
    tag: 'fui-memory-rotor',
    category: 'machine',
    job: 'hero',
    summary:
      'The deep rotor in true 3D: a well of eighteen three-lobed steel frames, each turned a little further than the last, with a six-lens memory gimbal in its mouth. Light climbs the frames as number rises. Drag the lens ring and the deep frames turn with it; tap to advance. The project view throws the memory into the air as light. Set core to hub for the well alone.',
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
        summary: 'The memory gimbal, or the open well.',
      },
      spread: {
        type: 'number',
        min: 0,
        max: 1,
        step: 0.01,
        default: 0,
        summary: 'Pull the frames apart along the axis.',
      },
      lens: {
        type: 'number',
        min: 0,
        max: 1,
        step: 0.01,
        default: 0.5,
        summary: 'Focus of the memory. The middle is sharp.',
      },
      spin: { type: 'number', min: 0, max: 5, step: 0.1, default: 1, summary: 'How fast the well turns.' },
      run: { type: 'boolean', default: false, summary: 'Advance through the lenses without stopping.' },
      number: { type: 'number', min: 0, max: 99, step: 1, default: 55, summary: 'How far up the light has climbed.' },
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
