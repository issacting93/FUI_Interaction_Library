import { define } from '../core/base.js';
import { oldDial } from './dial.js';

export class FuiCyberpunkDial extends oldDial({
  tag: 'fui-cyberpunk-dial',
  look: 'strata',
  category: 'instrument',
  defaults: { index: -1, glitch: true },
}) {}
define(FuiCyberpunkDial);
