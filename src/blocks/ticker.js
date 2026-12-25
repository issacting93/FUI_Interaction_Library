import { FuiElement, define, injectCSS } from '../core/base.js';
const esc = (s) =>
  String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const CSS = `
fui-ticker{display:block;overflow:hidden;border-block:1px solid var(--fui-line);color:var(--fui-ink);font:400 11px/1 var(--fui-font-mono);letter-spacing:.16em;text-transform:uppercase}
fui-ticker .t{display:flex;width:max-content;animation:fui-tick var(--fui-ticker-dur,40s) linear infinite}
fui-ticker span{padding:10px 22px;white-space:nowrap}fui-ticker span::before{content:"◆";margin-right:22px;color:var(--fui-signal)}
@keyframes fui-tick{to{transform:translateX(-50%)}}
@media (prefers-reduced-motion:reduce){fui-ticker .t{animation:none}}
`;
export class FuiTicker extends FuiElement {
  static meta = {
    tag: 'fui-ticker',
    category: 'block',
    job: 'frame',
    summary: 'A scrolling strip of short facts. Stops under reduced motion.',
    example: '<fui-ticker items=\'["Designer who researches","NYU Tandon MSc","Singapore to New York"]\'></fui-ticker>',
    props: {
      items: {
        type: 'json',
        default: ['Designer who researches', 'NYU Tandon MSc', 'Singapore to New York'],
        summary: 'A list of strings.',
      },
      speed: { type: 'number', min: 0.2, max: 3, step: 0.1, default: 1, summary: 'Scroll speed multiplier.' },
    },
  };
  mount() {
    injectCSS('ticker', CSS);
  }
  update() {
    const it = this.get('items') || [],
      h = it.map((s) => `<span>${esc(s)}</span>`).join('');
    this.style.setProperty('--fui-ticker-dur', 40 / this.get('speed') + 's');
    this.innerHTML = `<div class="t" aria-label="${esc(it.join(', '))}">${h}${h}</div>`;
  }
  propChanged() {
    this.invalidate();
  }
}
define(FuiTicker);
