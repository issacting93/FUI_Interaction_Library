import { define, injectCSS } from '../core/base.js';
import { Fui3D, VIEW, GROUND, sized } from '../core/three-element.js';
import { ARCHIVE } from './archive-codes.js';

export class FuiClockworkOrb extends Fui3D {
  static label =
    'A glass memory orb in a brass clockwork wheel of fourteen records. Press Enter for the next record; drag or use the arrow keys to turn it.';
  static piece = () => import('../three/clockwork/piece.js');
  static drive = { prop: 'record', list: ARCHIVE };
  static accents = false;
  static ownLight = true;
  static meta = {
    tag: 'fui-clockwork-orb',
    category: 'machine',
    job: 'hero',
    summary:
      'Memory orb in steampunk clockwork: fourteen records on a brass wheel of gears, walnut and dial rows. Tap a record and the machine unlocks, turns, locks and loads it into the orb. Tap the orb to look inside.',
    example: '<fui-clockwork-orb></fui-clockwork-orb>',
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
    injectCSS('clockwork-orb', sized('clockwork-orb'));
    super.mount();
  }
  /** Move on by n places. Emits fui-change. */
  advance(n = 1) {
    this._live?.advance(n);
  }
}
define(FuiClockworkOrb);
