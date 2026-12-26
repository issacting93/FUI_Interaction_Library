import { FuiElement, define, injectCSS } from '../core/base.js';
const esc = (s) =>
  String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const CSS = `
fui-proof-tile{display:flex;flex-direction:column;justify-content:space-between;gap:12px;min-height:150px;padding:14px;border:1px solid var(--fui-line);background:var(--fui-panel);color:var(--fui-ink);position:relative;overflow:hidden}
fui-proof-tile .k{font:400 10px/1.4 var(--fui-font-mono);letter-spacing:.16em;text-transform:uppercase;color:var(--fui-dim)}
fui-proof-tile .v{font:900 clamp(40px,5vw,64px)/.9 var(--fui-font-numeral)}
fui-proof-tile .c{font:500 20px/1.2 var(--fui-font-aside);font-style:italic}
fui-proof-tile img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:grayscale(1) contrast(1.1)}
fui-proof-tile[kind=media]{padding:0;min-height:200px}
fui-proof-tile[kind=media] .k{position:absolute;left:10px;bottom:8px;background:var(--fui-surface);padding:2px 6px}
`;
export class FuiProofTile extends FuiElement {
  static renamed = { value: 'figure' };
  static meta = {
    tag: 'fui-proof-tile',
    category: 'block',
    job: 'frame',
    summary: 'A tile for the proof wall: a headline stat, a one-line claim, or a media image.',
    example: '<fui-proof-tile kind="stat" figure="27→0" label="minutes of research per client"></fui-proof-tile>',
    props: {
      kind: { type: 'enum', options: ['stat', 'claim', 'media'], default: 'stat', summary: 'Tile type.' },
      figure: { type: 'string', default: '180', summary: 'The big figure (stat).' },
      label: { type: 'string', default: 'days of UX, ops and research', summary: 'Caption.' },
      text: { type: 'string', default: 'Designer who researches.', summary: 'Claim text.' },
      src: { type: 'string', default: '', summary: 'Image URL (media).' },
    },
  };
  mount() {
    injectCSS('proof-tile', CSS);
  }
  update() {
    const k = this.get('kind');
    this.innerHTML =
      k === 'media'
        ? `${this.get('src') ? `<img src="${esc(this.get('src'))}" alt="">` : ''}<div class="k">${esc(this.get('label'))}</div>`
        : k === 'claim'
          ? `<div class="c">${esc(this.get('text'))}</div><div class="k">${esc(this.get('label'))}</div>`
          : `<div class="k">${esc(this.get('label'))}</div><div class="v">${esc(this.get('figure'))}</div>`;
  }
  propChanged() {
    this.invalidate();
  }
}
define(FuiProofTile);
