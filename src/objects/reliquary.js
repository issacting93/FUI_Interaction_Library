import { define, injectCSS } from '../core/base.js';
import { Fui3D, VIEW, GROUND, sized } from '../core/three-element.js';

export class FuiReliquary extends Fui3D {
  static label =
    'A winged casket closed by seven seals, inside two wheels of eyes. Press Enter to break the next seal; drag or use the arrow keys to turn it.';
  static piece = () => import('../three/relic/piece.js');
  static drive = { prop: 'seals', from: 0, to: 7, snap: true };
  static meta = {
    tag: 'fui-reliquary',
    category: 'machine',
    job: 'hero',
    summary:
      'The Seraph reliquary: a casket of six wings closed by seven seals, inside two wheels of eyes that watch the pointer. Tap to break the next seal; the seventh opens it and lets the light out. Rest on an eye and it holds your gaze.',
    example: '<fui-reliquary seals="6"></fui-reliquary>',
    props: {
      seals: {
        type: 'number',
        min: 0,
        max: 7,
        step: 1,
        default: 0,
        summary: 'How many seals are broken. Each of the first six opens a wing; the seventh opens the casket.',
      },
      ground: GROUND,
      ...VIEW,
    },
  };
  mount() {
    injectCSS('reliquary', sized('reliquary'));
    super.mount();
  }
}
define(FuiReliquary);
