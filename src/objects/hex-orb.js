import { define, injectCSS } from '../core/base.js';
import { Fui3D, VIEW, GROUND, sized } from '../core/three-element.js';
import { ARCHIVE } from './archive-codes.js';

export class FuiHexOrb extends Fui3D {
  static label =
    'A glass memory orb in a black marble and gold ring of fourteen records. Press Enter for the next record; drag or use the arrow keys to turn it.';
  static piece = () => import('../three/hexorb/piece.js');
  static drive = { prop: 'record', list: ARCHIVE };
  static accents = false;
  static ownLight = true;
  static meta = {
    tag: 'fui-hex-orb',
    category: 'machine',
    job: 'hero',
    summary:
      'The memory orb in a cleaner, Arcane-like style: black veined marble, pale gold tracery, a floating triangle, blades that part as it unlocks and needles that close over the orb.',
    example: '<fui-hex-orb></fui-hex-orb>',
    props: {
      view: {
        type: 'enum',
        options: ['front', 'angle', 'side', 'orb'],
        default: 'front',
        summary: 'Where the camera stands.',
      },
      record: { type: 'string', default: 'REL', summary: 'Code of the record inside the orb, from records/all.json.' },
      run: { type: 'boolean', default: false, summary: 'Load the next record every few seconds.' },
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
    injectCSS('hex-orb', sized('hex-orb'));
    super.mount();
  }
  /** Move on by n places. Emits fui-change. */
  advance(n = 1) {
    this._live?.advance(n);
  }
}
define(FuiHexOrb);
