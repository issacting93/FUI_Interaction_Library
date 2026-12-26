import { FuiElement, define, injectCSS } from '../core/base.js';
const CSS = `fui-tag{display:inline-flex;align-items:center;gap:.6em;padding:5px 8px;border:1px solid var(--fui-line);background:var(--fui-panel);color:var(--fui-ink);font:500 10px/1 var(--fui-font-mono);letter-spacing:.22em;text-transform:uppercase}
fui-tag[signal]{border-color:var(--fui-signal);color:var(--fui-signal)}`;
export class FuiTag extends FuiElement {
  static meta = {
    tag: 'fui-tag',
    category: 'mark',
    job: 'frame',
    summary: 'A small boxed label in spaced capitals.',
    example: '<fui-tag>Iris · ink</fui-tag>',
    props: { signal: { type: 'boolean', default: false, summary: 'Use the signal colour.' } },
  };
  mount() {
    injectCSS('tag', CSS);
  }
}
define(FuiTag);
