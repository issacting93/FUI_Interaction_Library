import { define, injectCSS } from '../core/base.js';
import { Fui3D, VIEW, GROUND, sized } from '../core/three-element.js';

export class FuiEye extends Fui3D {
  static label =
    'A biomechanical eye in a gimbal of vertebrae. Drag or use the arrow keys to turn it; press Enter to lock its gaze.';
  static piece = () => import('../three/eye/piece.js');
  static poster = (el) => (el.get('view') === 'whole' ? 'eye' : 'eye-' + el.get('view'));
  static drive = { prop: 'pupil', from: 0.05, to: 0.85 };
  static modes = { locked: 'lock', idle: 'asleep' };
  static meta = {
    tag: 'fui-eye',
    category: 'machine',
    job: 'hero',
    summary:
      'A living mechanical eye: a globe in a bone socket, eight muscles, rib lids and a ring of 24 vertebrae that reads as a light meter. It wanders, blinks and follows the pointer. Tap to blink, hold to lock on, tap a muscle to pull it, drag round the ring to set the light.',
    example: '<fui-eye></fui-eye>',
    props: {
      view: {
        type: 'enum',
        options: ['whole', 'head', 'core'],
        default: 'whole',
        summary:
          'Whole shows the stand; head is the ring and the eye; core is the eye and its socket alone, for the middle of a reticle.',
      },
      seed: {
        type: 'string',
        default: 'FUI',
        summary: 'Changes the weave and tint of the iris. The default is the original.',
      },
      pupil: {
        type: 'number',
        min: 0,
        max: 0.85,
        step: 0.01,
        default: 0,
        summary: 'Pupil size. 0 lets the light decide.',
      },
      light: {
        type: 'number',
        min: 1,
        max: 24,
        step: 1,
        default: 8,
        summary: 'Light level, lit round the ring. More light closes the pupil.',
      },
      follow: {
        type: 'number',
        min: 0,
        max: 2,
        step: 0.05,
        default: 1,
        summary: 'How strongly the eye follows the pointer. 0 turns it off.',
      },
      lock: { type: 'boolean', default: false, summary: 'Hold the gaze where it is and open the ring.' },
      asleep: { type: 'boolean', default: false, summary: 'Close the lids.' },
      apart: { type: 'number', min: 0, max: 1, step: 0.01, default: 0, summary: 'Pull the parts apart.' },
      ground: GROUND,
      ...VIEW,
    },
  };
  mount() {
    injectCSS('eye', sized('eye'));
    super.mount();
  }
  /** Blink. */
  blink() {
    this._live?.blink();
  }
  /** Blink and look side to side, for when what it is reading changes. */
  scan() {
    this._live?.scan();
  }
  /** One pulse of heat through the iris. */
  flash() {
    this._live?.flash();
  }
  /** Pull one of the eight muscles: 0 is up and right, then clockwise. */
  pull(k) {
    this._live?.tug(k);
  }
}
define(FuiEye);
