import { FuiElement, define, injectCSS } from '../core/base.js';
import { frame } from '../core/loop.js';
import { watchVisible } from '../core/svg.js';
import { art } from '../core/art.js';
import * as ART from '../art/nib-dial.js';

const BLADES = 36;
const CSS = `
fui-nib-dial{display:block;position:relative;width:var(--fui-nib-size,min(90vw,640px));aspect-ratio:1;color:var(--fui-ink);outline:none;container-type:inline-size}
fui-nib-dial:focus-visible{outline:2px solid var(--fui-signal);outline-offset:6px}
fui-nib-dial .u{cursor:pointer}
fui-nib-dial .u:hover .pl{fill:var(--fui-line)}
fui-nib-dial .u.on .pl{fill:var(--fui-signal)}
fui-nib-dial .ro{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;pointer-events:none}
fui-nib-dial .ro b{font:900 9cqw/1 var(--fui-font-numeral)}
fui-nib-dial .ro span{font:400 max(1.5cqw,8px) var(--fui-font-mono);letter-spacing:.2em;color:var(--fui-dim);margin-top:1cqw}
@container (max-width:340px){fui-nib-dial .ro span{display:none}}
`;
export class FuiNibDial extends FuiElement {
  static meta = { drawn: 'imported',
    tag: 'fui-nib-dial', category: 'object',
    summary: 'The 36-blade nib dial at full detail, imported from its source SVG rather than redrawn: every path is kept and only the paint is mapped to the theme. One blade is lit; click a blade or use the arrow keys to move it.',
    example: '<fui-nib-dial value="8"></fui-nib-dial>',
    props: {
      value: { type: 'number', min: 0, max: 35, step: 1, default: 0, summary: 'Which blade is lit, 0 to 35, clockwise from the top.' },
      label: { type: 'string', default: 'BLADE', summary: 'Caption under the number.' },
      readout: { type: 'boolean', default: true, summary: 'Show the number in the core.' },
      auto: { type: 'boolean', default: false, summary: 'Step round the blades on its own.' },
    },
  };
  mount() {
    injectCSS('nib-dial', CSS); this.innerHTML = art(ART) + '<div class="ro"><b></b><span></span></div>';
    this._u = [...this.querySelectorAll('.u')].slice(0, BLADES); this.tabIndex = 0; this.setAttribute('role', 'slider'); this.setAttribute('aria-label', 'Blade'); this.setAttribute('aria-valuemax', BLADES - 1);
    this.addEventListener('click', (e) => { const g = e.target.closest('.u'); const i = this._u.indexOf(g); if (i >= 0) this._set(i); });
    this.addEventListener('keydown', (e) => { const v = this.get('value'); if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); this._set((v + 1) % BLADES); } if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); this._set((v + BLADES - 1) % BLADES); } });
    this._vis = watchVisible(this); this._t = 0;
    this._off = frame((t) => { if (this._vis.on && this.get('auto') && t - this._t > 1100) { this._t = t; this.value = (this.get('value') + 1) % BLADES; } });
  }
  unmount() { this._off?.(); this._vis?.stop(); }
  _set(i) { this.value = i; this.emit('fui-input', { value: i }); }
  propChanged() { this.invalidate(); }
  update() {
    if (!this._u) return; const v = Math.round(this.get('value')) % BLADES;
    this._u.forEach((g, i) => g.classList.toggle('on', i === v));
    const ro = this.querySelector('.ro'); ro.hidden = !this.get('readout'); ro.style.display = this.get('readout') ? '' : 'none';
    ro.firstChild.textContent = String(v + 1).padStart(2, '0'); ro.lastChild.textContent = `${this.get('label')} / ${BLADES}`;
    this.setAttribute('aria-valuenow', v);
  }
}
define(FuiNibDial);
