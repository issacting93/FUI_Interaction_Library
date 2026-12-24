import { define, injectCSS } from '../core/base.js';
import { Fui3D, VIEW, sized } from '../core/three-element.js';

export class FuiForgeGimbal extends Fui3D {
  static label =
    'A mechanical iris in a two-axis gimbal. Press Enter to index to the next picture; drag or use the arrow keys to turn it.';
  static piece = () => import('../three/forge/piece.js');
  static drive = { prop: 'iris', from: 0, to: 1 };
  static meta = {
    tag: 'fui-forge-gimbal',
    category: 'machine',
    job: 'hero',
    summary:
      'A mechanical iris built from two Forge dials: eight pistons push rockers, the rockers turn a cam ring, and its slots swing twelve shutter blades. Tap and it closes, indexes the ring and opens on the next of six library pieces. Two finishes, and it comes apart.',
    example: '<fui-forge-gimbal></fui-forge-gimbal>',
    props: {
      iris: { type: 'number', min: 0, max: 1, step: 0.01, default: 0.74, summary: 'How far the shutter is open.' },
      show: {
        type: 'number',
        min: 1,
        max: 6,
        step: 1,
        default: 1,
        summary: 'What is behind it: eye, radar, eclipse, signal wheel, heading or constellation.',
      },
      finish: {
        type: 'enum',
        options: ['machine', 'relic'],
        default: 'machine',
        summary: 'Machine is lit metal; relic is drawn in coral line with teal where it is live.',
      },
      tilt: { type: 'number', min: 0, max: 1, step: 0.01, default: 0.35, summary: 'How far the gimbal swings.' },
      unlatch: { type: 'number', min: 0, max: 1, step: 0.01, default: 0, summary: 'Slide the armour corners out.' },
      explode: {
        type: 'number',
        min: 0,
        max: 1,
        step: 0.01,
        default: 0,
        summary: 'Pull the drive train apart along the axis.',
      },
      run: { type: 'boolean', default: false, summary: 'Keep advancing.' },
      ...VIEW,
    },
  };
  mount() {
    injectCSS('forge-gimbal', sized('forge-gimbal'));
    super.mount();
  }
  /** Close, index by n and open again. Emits fui-step. */
  advance(n = 1) {
    this._live?.advance(n);
  }
}
define(FuiForgeGimbal);
