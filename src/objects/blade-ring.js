import { define } from '../core/base.js';
import { oldDial } from '../instruments/dial.js';

export class FuiBladeRing extends oldDial({ tag: 'fui-blade-ring', look: 'blade', category: 'object' }) {}
define(FuiBladeRing);
