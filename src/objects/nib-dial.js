import { define } from '../core/base.js';
import { oldDial } from '../instruments/dial.js';

export class FuiNibDial extends oldDial({
  tag: 'fui-nib-dial',
  look: 'nib',
  category: 'object',
  defaults: { label: 'BLADE' },
}) {}
define(FuiNibDial);
