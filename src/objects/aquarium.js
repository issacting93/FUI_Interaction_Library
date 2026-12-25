import { define, injectCSS } from '../core/base.js';
import { Fui3D, VIEW, sized } from '../core/three-element.js';

export class FuiAquarium extends Fui3D {
  static label =
    'A biomechanical koi in a glass vessel, part flesh and part hologram. Press Enter to knock on the glass; drag or use the arrow keys to walk round it.';
  static piece = () => import('../three/koi/piece.js');
  static drive = { prop: 'flesh', from: 0, to: 1 };
  static meta = {
    tag: 'fui-aquarium',
    category: 'machine',
    job: 'hero',
    summary:
      'A cybernetic longfin koi swimming in a glass vessel with a holographic shoal. A scan plane divides it: flesh and armour on one side, projected light on the other. Tap the glass and it turns, comes to you and rears up. It keeps its own dark room.',
    example: '<fui-aquarium></fui-aquarium>',
    props: {
      flesh: {
        type: 'number',
        min: 0,
        max: 1,
        step: 0.01,
        default: 0.62,
        summary: 'How much of it is flesh. 0 is all projection, 1 is fully grown.',
      },
      open: { type: 'boolean', default: false, summary: 'Lift the armour to show the spine.' },
      ...VIEW,
    },
  };
  mount() {
    injectCSS('aquarium', sized('aquarium', '4/3'));
    super.mount();
  }
  /** Knock on the glass, at a place from -1 to 1. */
  knock(x = 0, y = 0) {
    this._live?.tap({ x, y });
  }
}
define(FuiAquarium);
