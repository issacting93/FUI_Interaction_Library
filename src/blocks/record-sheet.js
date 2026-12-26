import { FuiElement, define, injectCSS } from '../core/base.js';
const esc = (s) =>
  String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const CSS = `
fui-record-sheet{display:flex;flex-direction:column;gap:6px;background:var(--fui-surface);color:var(--fui-ink);padding:8px 10px;max-width:22em}
fui-record-sheet .mic{font:400 10px/1.4 var(--fui-font-mono);letter-spacing:.16em;text-transform:uppercase;color:var(--fui-dim)}
fui-record-sheet .yr{font:900 clamp(44px,5vw,80px)/.85 var(--fui-font-numeral)}
fui-record-sheet .cd{font:600 22px var(--fui-font-display);letter-spacing:.2em;color:var(--fui-signal)}
fui-record-sheet .bg{font:600 clamp(36px,4vw,64px)/.9 var(--fui-font-display)}
fui-record-sheet .bl{max-width:18ch}
fui-record-sheet[part=response]{align-items:flex-end;text-align:right}
`;
export class FuiRecordSheet extends FuiElement {
  static meta = {
    tag: 'fui-record-sheet',
    category: 'block',
    job: 'frame',
    summary:
      'The record readout: category and organisation, a big year in dot-matrix numerals and the code; or the headline figure.',
    example: '<fui-record-sheet part="subject"></fui-record-sheet>',
    props: {
      record: {
        type: 'json',
        default: {
          cat: 'Research',
          org: 'NYU Tandon',
          year: '2026',
          code: 'ECO',
          big: 'MAP',
          bigL: 'everyday support, mapped',
        },
        summary: 'A record object (see records/projects.json).',
      },
      part: {
        type: 'enum',
        options: ['subject', 'response'],
        default: 'subject',
        summary: 'Subject: category, year, code. Response: the headline figure.',
      },
    },
  };
  mount() {
    injectCSS('record-sheet', CSS);
    if (!this.hasAttribute('part')) this.setAttribute('part', 'subject');
  }
  update() {
    const r = this.get('record') || {};
    this.innerHTML =
      this.get('part') === 'response'
        ? `<div class="bg">${esc(r.big)}</div><div class="mic bl">${esc(r.bigL)}</div>`
        : `<div class="mic">${esc(r.cat)} · ${esc(r.org)}</div><div class="yr">${esc(r.year)}</div><div class="cd">${esc(r.code)}</div>`;
  }
  propChanged() {
    this.invalidate();
  }
}
define(FuiRecordSheet);
