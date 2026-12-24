import { define, injectCSS } from '../core/base.js';
import { Fui3D, VIEW, GROUND, sized } from '../core/three-element.js';

export class FuiDataLadder extends Fui3D {
  static label =
    'Counts shown as a cone where one mark is one thing. Press Enter for the next level; drag or use the arrow keys to turn it.';
  static piece = () => import('../three/ladder/piece.js');
  static drive = { prop: 'level', from: 1, to: (el) => el.get('levels').length, snap: true };
  static meta = {
    tag: 'fui-data-ladder',
    category: 'machine',
    job: 'read',
    summary:
      'A log scale you can see: two to six counts, each a layer of a cone where one mark is one thing, from eight up to a hundred thousand. Tap for the next level; point at a mark and it lifts. Emits fui-step when it lands on a level and fui-point for the mark under the pointer.',
    example: '<fui-data-ladder level="3"></fui-data-ladder>',
    props: {
      levels: {
        type: 'json',
        default: [
          { n: 8, name: 'Role states' },
          { n: 13, name: 'Datasets' },
          { n: 293, name: 'Papers coded' },
          { n: 7515, name: 'Conversations' },
          { n: 99872, name: 'Turns' },
        ],
        rebuild: true,
        summary: 'Counts from 2 to 100,000, as numbers or as { n, name }. The default is the AROMA study.',
      },
      level: {
        type: 'number',
        min: 1,
        max: 6,
        step: 0.01,
        default: 3,
        summary: 'Where it stands. 2.5 is halfway between the second and third.',
      },
      tour: { type: 'boolean', default: false, summary: 'Move through the levels by itself.' },
      ground: GROUND,
      ...VIEW,
    },
  };
  mount() {
    injectCSS('data-ladder', sized('data-ladder', '4/3'));
    super.mount();
  }
  /** The count at the place it stands now, as it moves. */
  get count() {
    return Math.round(this._live?.count() ?? 0);
  }
}
define(FuiDataLadder);
