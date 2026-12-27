import { FuiElement, define, injectCSS } from '../core/base.js';
import { play, halt, sample } from '../core/play.js';
import { BOTTOM } from '../gen/select-motion.js';

const CSS = `
fui-prompt{display:inline-block;color:var(--fui-ink)}
fui-prompt button{all:unset;display:flex;align-items:center;gap:14px;min-height:44px;cursor:pointer;font:400 14px/1.2 var(--fui-font-mono);-webkit-tap-highlight-color:transparent}
fui-prompt button:focus-visible{outline:2px solid var(--fui-signal);outline-offset:5px}
fui-prompt i{flex:none;display:grid;place-items:center;width:34px;height:34px;border:1px solid var(--fui-ink);border-radius:50%;background:color-mix(in srgb,var(--fui-ink) 5%,transparent)}
fui-prompt i::after{content:"";width:16px;height:16px;border-radius:50%;transform:scale(var(--at,0));background:var(--fui-ink)}
fui-prompt[filled]:not([filled=false]) i{--at:1}
fui-prompt button:hover i{border-color:var(--fui-signal)}
fui-prompt button:hover i::after{background:var(--fui-signal)}
fui-prompt[state=idle]{color:var(--fui-dim)}
fui-prompt[state=alert] i{border-color:var(--fui-signal)}
`;
export class FuiPrompt extends FuiElement {
  static meta = {
    tag: 'fui-prompt',
    category: 'instrument',
    job: 'choose',
    summary:
      'A button prompt: a ring with the words beside it. Filled marks the main action. A press makes the dot jump.',
    example: '<fui-prompt filled label="Confirm"></fui-prompt>',
    props: {
      label: { type: 'string', default: 'Confirm', summary: 'What the button does.' },
      filled: { type: 'boolean', default: false, summary: 'A dot in the ring, for the main action.' },
    },
  };
  mount() {
    injectCSS('prompt', CSS);
    if (this.firstChild) return;
    this.innerHTML = '<button type="button"><i></i><span></span></button>';
    this.firstChild.addEventListener('click', () => {
      this.pulse();
      this.emit('fui-select', { label: this.get('label') });
    });
  }
  unmount() {
    halt(this);
    this.style.transform = '';
  }
  update() {
    this.querySelector('span').textContent = this.get('label');
  }
  pulse() {
    const dot = this.querySelector('i');
    const rest = this.get('filled') ? 1 : 0;
    this.style.transform = '';
    return play(this, 11, (f) => {
      if (f < 11) dot.style.setProperty('--at', rest + 0.7 * Math.sin((f / 11) * Math.PI));
      else dot.style.removeProperty('--at');
    });
  }
  /** Rise from the bottom edge. */
  arrive() {
    return play(this, BOTTOM.length - 1, (f) => {
      const y = sample(BOTTOM, f);
      this.style.transform = y ? `translateY(${y}px)` : '';
    });
  }
}
define(FuiPrompt);
