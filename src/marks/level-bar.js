import { FuiElement, define, injectCSS } from '../core/base.js';

const CSS = `
fui-level-bar{display:block;width:min(100%,var(--fui-level-width,330px));color:var(--fui-ink);font:400 12px/1.3 var(--fui-font-mono)}
fui-level-bar span{display:block;margin-bottom:5px;letter-spacing:.06em;text-transform:uppercase;color:var(--fui-dim)}
fui-level-bar .segs{display:flex;gap:4px}
fui-level-bar i{flex:1;height:var(--fui-level-height,9px);background:var(--fui-line)}
fui-level-bar i.on{background:var(--fui-ink)}
fui-level-bar i.end{background:var(--fui-signal)}
fui-level-bar[rank=quiet] i{height:4px}
fui-level-bar[rank=hero] i{height:14px}
`;
export class FuiLevelBar extends FuiElement {
  static drive = { prop: 'level', from: 0, to: (el) => el.get('count'), snap: true };
  static meta = {
    tag: 'fui-level-bar',
    category: 'mark',
    job: 'read',
    summary: 'A label over a row of segments, filled up to a level. The last filled one carries the signal colour.',
    example: '<fui-level-bar label="Handling" level="4"></fui-level-bar>',
    props: {
      level: { type: 'number', min: 0, max: 20, step: 1, default: 4, summary: 'How many segments are filled.' },
      count: { type: 'number', min: 2, max: 20, step: 1, default: 5, summary: 'How many segments there are.' },
      label: { type: 'string', default: 'Level', summary: 'The word above. Empty leaves only the bar.' },
    },
  };
  mount() {
    injectCSS('level-bar', CSS);
    this.setAttribute('role', 'meter');
    this.setAttribute('aria-valuemin', 0);
  }
  update() {
    const [n, of, label] = ['level', 'count', 'label'].map((k) => this.get(k));
    this.setAttribute('aria-valuemax', of);
    this.setAttribute('aria-valuenow', Math.min(n, of));
    this.setAttribute('aria-label', label || 'Level');
    const bar = document.createElement('div');
    bar.className = 'segs';
    for (let k = 1; k <= of; k++) {
      const seg = document.createElement('i');
      seg.className = k < Math.min(n, of) ? 'on' : k === Math.min(n, of) ? 'on end' : '';
      bar.append(seg);
    }
    const word = document.createElement('span');
    word.textContent = label;
    this.replaceChildren(...(label ? [word] : []), bar);
  }
}
define(FuiLevelBar);
