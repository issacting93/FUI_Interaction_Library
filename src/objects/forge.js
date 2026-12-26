import { define } from '../core/base.js';
import { oldDial } from '../instruments/dial.js';
import { planOf } from '../instruments/dial/forge.js';

export class FuiForge extends oldDial({
  tag: 'fui-forge',
  look: 'forge',
  category: 'object',
  defaults: { seed: 'FORGE-01' },
}) {
  /** The plan being drawn (from spec, or from seed, fold and density). */
  get plan() {
    return planOf(this);
  }
}
define(FuiForge);
