import { FuiElement, define, injectCSS } from '../core/base.js';
import '../marks/level-bar.js';

const CSS = `
fui-stat-sheet{--fui-level-width:100%;display:block;width:100%;max-width:340px;color:var(--fui-ink)}
fui-stat-sheet h3{display:flex;align-items:center;gap:12px;min-height:1.6em;margin:0 0 clamp(18px,3.2em,46px);padding:6px 0;font:300 clamp(24px,2.2em,38px)/1.15 var(--fui-font-display);border-bottom:1px solid var(--fui-dim);background:linear-gradient(to right,var(--fui-ink) calc(100% - 14px),transparent 0 calc(100% - 10px),var(--fui-ink) 0) 0 0/100% 2px no-repeat}
fui-stat-sheet h3 small{margin-left:auto;font:400 12px var(--fui-font-mono);letter-spacing:.1em;color:var(--fui-signal)}
fui-stat-sheet .rows{display:grid;gap:clamp(12px,1.6em,24px)}
`;
export class FuiStatSheet extends FuiElement {
  static meta = {
    tag: 'fui-stat-sheet',
    category: 'block',
    job: 'read',
    summary: 'A name between two rules, a code beside it, and a level bar for each quality.',
    example: `<fui-stat-sheet record='{"title":"XLR 8","code":"01","levels":{"Handling":4,"Speed":3,"Braking":5}}'></fui-stat-sheet>`,
    props: {
      record: {
        type: 'json',
        default: { title: 'XLR 8', code: '', levels: { Handling: 4, Speed: 4, Acceleration: 4, Braking: 4 } },
        summary: 'An object with title, an optional code, and levels: a number for each quality.',
      },
      count: { type: 'number', min: 2, max: 20, step: 1, default: 5, summary: 'Segments in each bar.' },
    },
  };
  mount() {
    injectCSS('stat-sheet', CSS);
  }
  update() {
    const { title = '', code = '', levels = {} } = this.get('record') || {};
    const head = document.createElement('h3');
    head.append(title);
    if (code) {
      const small = document.createElement('small');
      small.textContent = code;
      head.append(small);
    }
    const rows = document.createElement('div');
    rows.className = 'rows';
    for (const [label, level] of Object.entries(levels)) {
      const bar = document.createElement('fui-level-bar');
      bar.setAttribute('label', label);
      bar.setAttribute('count', this.get('count'));
      bar.setAttribute('level', level);
      rows.append(bar);
    }
    this.replaceChildren(head, rows);
  }
}
define(FuiStatSheet);
