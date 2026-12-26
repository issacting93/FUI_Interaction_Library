import { FuiElement, define, injectCSS } from '../core/base.js';
const esc = (s) =>
  String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const CSS = `
fui-caption{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;width:min(560px,90vw);max-width:100%;color:var(--fui-ink)}
fui-caption h3{margin:0;max-width:100%;overflow-wrap:anywhere;font:600 clamp(26px,2.8vw,40px)/.95 var(--fui-font-display);text-transform:uppercase;background:var(--fui-surface);padding:0 14px}
fui-caption p{margin:0;max-width:100%;font:400 14px/1.5 var(--fui-font-mono);background:var(--fui-surface);padding:0 10px}
fui-caption a,fui-caption .nl{margin-top:6px;min-height:44px;display:inline-flex;align-items:center;padding:0 16px;background:var(--fui-ink);color:var(--fui-surface);text-decoration:none;font:600 12px var(--fui-font-display);letter-spacing:.18em;text-transform:uppercase}
fui-caption .nl{background:transparent;color:var(--fui-dim);border:1px solid var(--fui-line)}
fui-caption a:focus-visible{outline:2px solid var(--fui-signal);outline-offset:3px}
`;
export class FuiCaption extends FuiElement {
  static meta = {
    tag: 'fui-caption',
    category: 'block',
    job: 'frame',
    summary: 'Title, one line and a case-study link (or a quiet "notes only" tag when there is none).',
    example: '<fui-caption></fui-caption>',
    props: {
      record: {
        type: 'json',
        default: {
          title: 'Ecomapping the Uprooted',
          line: 'How technology and AI shape the everyday social support people rely on.',
        },
        summary: 'A record object.',
      },
    },
  };
  mount() {
    injectCSS('caption', CSS);
    this.setAttribute('aria-live', 'polite');
  }
  update() {
    const r = this.get('record') || {};
    this.innerHTML =
      `<h3>${esc(r.title)}</h3><p>${esc(r.line)}</p>` +
      (r.url
        ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">Case study ↗</a>`
        : '<span class="nl">Notes only · no case study yet</span>');
  }
  propChanged() {
    this.invalidate();
  }
}
define(FuiCaption);
