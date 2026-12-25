import { FuiElement, define, injectCSS } from '../core/base.js';
const CSS = `fui-bracket{display:block;position:relative;color:var(--fui-ink);--b:var(--fui-bracket-size,14px)}
fui-bracket>i{position:absolute;width:var(--b);height:var(--b);border:0 solid currentColor;pointer-events:none}
fui-bracket>i:nth-of-type(1){left:0;top:0;border-left-width:var(--fui-stroke-regular);border-top-width:var(--fui-stroke-regular)}
fui-bracket>i:nth-of-type(2){right:0;top:0;border-right-width:var(--fui-stroke-regular);border-top-width:var(--fui-stroke-regular)}
fui-bracket>i:nth-of-type(3){left:0;bottom:0;border-left-width:var(--fui-stroke-regular);border-bottom-width:var(--fui-stroke-regular)}
fui-bracket>i:nth-of-type(4){right:0;bottom:0;border-right-width:var(--fui-stroke-regular);border-bottom-width:var(--fui-stroke-regular)}
fui-bracket[signal]>i{color:var(--fui-signal)}`;
export class FuiBracket extends FuiElement {
  static meta = {
    tag: 'fui-bracket',
    category: 'mark',
    job: 'frame',
    summary: 'Four corner brackets around whatever you put inside it.',
    example: '<fui-bracket style="width:220px;height:120px;--fui-bracket-size:18px"></fui-bracket>',
    props: { signal: { type: 'boolean', default: false, summary: 'Draw the corners in the signal colour.' } },
  };
  mount() {
    injectCSS('bracket', CSS);
    if (!this.querySelector(':scope>i')) this.insertAdjacentHTML('beforeend', '<i></i><i></i><i></i><i></i>');
  }
}
define(FuiBracket);
