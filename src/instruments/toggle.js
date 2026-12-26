import { FuiElement, define, injectCSS } from '../core/base.js';
import { METAL } from '../core/metal.js';

const CSS = `
fui-toggle{display:inline-grid;justify-items:center;gap:8px;${METAL};color:var(--fui-ink);font:600 13px/1 var(--fui-font-display)}
fui-toggle button{all:unset;box-sizing:border-box;cursor:pointer;position:relative;width:44px;height:70px;border-radius:22px;background:var(--m0);box-shadow:inset 0 0 8px var(--m0),0 0 0 1px var(--m3),0 0 0 3px var(--m1)}
fui-toggle i{position:absolute;left:5px;top:31px;width:34px;height:34px;border-radius:50%;background:radial-gradient(circle at 35% 28%,var(--m4),var(--m1) 75%);transition:top .18s cubic-bezier(.3,1.4,.5,1),background .18s}
fui-toggle [aria-checked=true] i{top:5px;background:radial-gradient(circle at 35% 28%,var(--fui-signal),color-mix(in srgb,var(--fui-signal) 45%,var(--m0)) 78%)}
fui-toggle button:focus-visible{outline:2px solid var(--fui-signal);outline-offset:4px}
@media (prefers-reduced-motion:reduce){fui-toggle i{transition:none}}
`;
/** Fires fui-change {on}. */
export class FuiToggle extends FuiElement {
  static meta = {
    tag: 'fui-toggle',
    category: 'instrument',
    job: 'choose',
    summary: 'A two-position ball switch. The ball rises and lights in the signal colour when it is on.',
    example: '<fui-toggle label="Power" on></fui-toggle>',
    props: {
      on: { type: 'boolean', default: false, summary: 'Whether it is on.' },
      label: { type: 'string', default: 'Switch', summary: 'Name shown under the switch and read aloud.' },
    },
  };
  mount() {
    injectCSS('toggle', CSS);
    this.innerHTML = '<button type="button" role="switch"><i></i></button><span></span>';
    this.firstElementChild.addEventListener('click', () => {
      this.on = !this.get('on');
      this.emit('fui-change', { on: this.get('on') });
    });
  }
  update() {
    const b = this.firstElementChild;
    b.setAttribute('aria-checked', String(this.get('on')));
    b.setAttribute('aria-label', this.get('label'));
    this.lastElementChild.textContent = this.get('label');
  }
}
define(FuiToggle);
