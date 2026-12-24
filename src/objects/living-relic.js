import { define, injectCSS } from '../core/base.js';
import { Fui3D, VIEW, GROUND, sized } from '../core/three-element.js';

export class FuiLivingRelic extends Fui3D {
  static label =
    'A winged machine of hinged armour over muscle and a beating heart. Press Enter to startle it; drag or use the arrow keys to turn it.';
  static piece = () => import('../three/living/piece.js');
  static drive = { prop: 'curl', from: 0, to: 1 };
  static meta = {
    tag: 'fui-living-relic',
    category: 'machine',
    job: 'hero',
    summary:
      'The winged relic as a moving machine: about 690 hinged plates over beams, pistons and muscle, with a beating heart and eyes that follow the pointer. Plates lift under your hand; tap and it flinches. It rests, rouses and opens its chest.',
    example: '<fui-living-relic></fui-living-relic>',
    props: {
      mood: {
        type: 'enum',
        options: ['auto', 'rest', 'rouse', 'open'],
        default: 'auto',
        summary: 'Auto moves through the three. Open shows the heart.',
      },
      skin: {
        type: 'enum',
        options: ['armour', 'clay', 'relic'],
        default: 'armour',
        summary: 'What the plates are made of.',
      },
      curl: { type: 'number', min: 0, max: 1, step: 0.01, default: 0, summary: 'Curl the wings in.' },
      sway: { type: 'number', min: 0, max: 1, step: 0.05, default: 0.5, summary: 'How far it turns by itself.' },
      ground: GROUND,
      ...VIEW,
    },
  };
  mount() {
    injectCSS('living-relic', sized('living-relic', '3/4'));
    super.mount();
  }
  /** Make it flinch. */
  startle() {
    this._live?.startle();
  }
}
define(FuiLivingRelic);
