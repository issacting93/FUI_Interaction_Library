import { define, injectCSS } from '../core/base.js';
import { Fui3D, VIEW, GROUND, sized } from '../core/three-element.js';

export class FuiPlatedDisc extends Fui3D {
  static label =
    'A geared reticle under bone plates. Press Enter to open or close it; drag or use the arrow keys to turn it.';
  static piece = () => import('../three/disc/piece.js');
  static drive = { prop: 'progress', from: 0, to: 1 };
  static modes = { locked: 'lock' };
  static meta = {
    tag: 'fui-plated-disc',
    category: 'machine',
    job: 'hero',
    summary:
      'The geared reticle as a real machine: a 72-tooth ring, four planets and a 44-tooth sun in true mesh, under bone plates that fold back as it unlocks. The sight leans toward the pointer. Tap to open or close it.',
    example: '<fui-plated-disc></fui-plated-disc>',
    props: {
      progress: {
        type: 'number',
        min: 0,
        max: 1,
        step: 0.005,
        default: 1,
        summary: '0 is locked and closed, 1 is open and running.',
      },
      play: { type: 'boolean', default: false, summary: 'Unlock when it first appears.' },
      speed: { type: 'number', min: 0, max: 4, step: 0.1, default: 1, summary: 'How fast the gears run.' },
      lock: { type: 'boolean', default: false, summary: 'Drop the four pawls. The rim first runs on to the next gap.' },
      closeup: {
        type: 'enum',
        options: ['none', 'ring', 'planet', 'sun', 'sight', 'pawl'],
        default: 'none',
        summary: 'Move in on one part.',
      },
      ground: GROUND,
      ...VIEW,
    },
  };
  mount() {
    injectCSS('plated-disc', sized('plated-disc'));
    super.mount();
  }
  /** Play from the start. */
  replay() {
    this._live?.play();
  }
  /** Open or close. */
  toggle() {
    this._live?.press();
  }
}
define(FuiPlatedDisc);
