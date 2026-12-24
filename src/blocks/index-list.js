import { FuiElement, define, injectCSS, pad, readRecords } from '../core/base.js';
const esc = (s) =>
  String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const CSS = `
fui-index-list{display:block;color:var(--fui-ink);font:400 12px var(--fui-font-mono)}
fui-index-list button{all:unset;box-sizing:border-box;display:grid;grid-template-columns:3em 1fr auto;gap:12px;align-items:baseline;width:100%;min-height:44px;padding:10px 8px;border-bottom:1px solid var(--fui-line);cursor:pointer}
fui-index-list button:hover,fui-index-list button[aria-current=true]{background:var(--fui-panel)}
fui-index-list button[aria-current=true] b{color:var(--fui-signal)}
fui-index-list button:focus-visible{outline:2px solid var(--fui-signal);outline-offset:-2px}
fui-index-list b{font:600 14px var(--fui-font-display);letter-spacing:.1em}
fui-index-list small{color:var(--fui-dim);letter-spacing:.14em}
`;
export class FuiIndexList extends FuiElement {
  static drive = { prop: 'index', from: 0, to: (el) => (el.count || 1) - 1, snap: true };
  static meta = {
    tag: 'fui-index-list',
    category: 'block',
    job: 'choose',
    summary: 'A numbered list of records. Selecting one fires fui-select.',
    example: '<fui-index-list records="#projects"></fui-index-list>',
    props: {
      records: { type: 'json', default: [], summary: 'A JSON array, or a #selector of a JSON script.' },
      index: { type: 'number', min: 0, max: 99, step: 1, default: 0, summary: 'Current record.' },
    },
  };
  mount() {
    injectCSS('index-list', CSS);
    this.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-i]');
      if (b) {
        this.index = +b.dataset.i;
        this.emit('fui-select', { index: +b.dataset.i });
      }
    });
  }
  update() {
    const raw = this.getAttribute('records'),
      list = raw && raw[0] === '#' ? readRecords(this, raw) : this.get('records') || [];
    this.count = list.length;
    this.innerHTML = list
      .map(
        (r, i) =>
          `<button data-i="${i}" aria-current="${i === this.get('index')}"><small>${pad(i + 1)}</small><span><b>${esc(r.code)}</b> ${esc(r.title)}</span><small>${esc(r.year)}</small></button>`,
      )
      .join('');
  }
  propChanged() {
    this.invalidate();
  }
}
define(FuiIndexList);
