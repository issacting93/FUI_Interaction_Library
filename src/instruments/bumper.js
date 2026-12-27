import { FuiElement, define, injectCSS } from '../core/base.js';
import { play, halt, ramp } from '../core/play.js';

const CSS = `
fui-bumper{display:inline-block;color:var(--fui-ink)}
fui-bumper button{all:unset;box-sizing:border-box;position:relative;display:flex;align-items:center;width:var(--fui-bumper-width,95px);height:var(--fui-bumper-height,44px);cursor:pointer;-webkit-tap-highlight-color:transparent}
fui-bumper button:focus-visible{outline:2px solid var(--fui-signal);outline-offset:5px;border-radius:99px 4px 4px 99px}
fui-bumper .cap,fui-bumper .hit{position:absolute;inset:0 7px 0 0;border:1.5px solid var(--fui-ink);border-radius:99px 0 0 99px;background:color-mix(in srgb,var(--fui-ink) 10%,transparent)}
fui-bumper .hit{inset:0 12px 0 -5px;background:var(--fui-ink);opacity:0}
fui-bumper button::after{content:"";position:absolute;inset:0 0 0 auto;width:4px;background:var(--fui-ink)}
fui-bumper b{position:relative;margin-left:auto;margin-right:25px;font:500 20px/1 var(--fui-font-display)}
fui-bumper[side=right] button{transform:scaleX(-1)}
fui-bumper[side=right] b{transform:scaleX(-1)}
fui-bumper button:hover .cap{background:color-mix(in srgb,var(--fui-signal) 26%,transparent)}
fui-bumper[state=alert] :is(.cap,.hit),fui-bumper[state=locked] .cap{border-color:var(--fui-signal)}
fui-bumper[state=idle]{color:var(--fui-dim)}
`;
export class FuiBumper extends FuiElement {
  static meta = {
    tag: 'fui-bumper',
    category: 'instrument',
    job: 'choose',
    summary:
      'A shoulder button: a half pill against an upright bar, with its letter on it. A press fills it with light, then it clears at once.',
    example: '<fui-bumper side="left" letter="L"></fui-bumper>',
    props: {
      side: { type: 'enum', options: ['left', 'right'], default: 'left', summary: 'Which way the round end points.' },
      letter: { type: 'string', default: 'L', summary: 'What is written on it.' },
      label: { type: 'string', default: '', summary: 'What it does, for screen readers. Empty reads the letter.' },
    },
  };
  mount() {
    injectCSS('bumper', CSS);
    if (this.firstChild) return;
    this.innerHTML = '<button type="button"><i class="cap"></i><i class="hit"></i><b></b></button>';
    this.firstChild.addEventListener('click', () => {
      this.flash();
      this.emit('fui-input', { side: this.get('side') });
    });
  }
  unmount() {
    halt(this);
    this._pose(22);
  }
  update() {
    this.querySelector('b').textContent = this.get('letter');
    this.firstChild.setAttribute('aria-label', this.get('label') || this.get('letter'));
  }
  _pose(f, light = 0) {
    const away = Math.max(0, 22 - f) * (this.get('side') === 'left' ? 1 : -1);
    this.style.transform = away ? `translateX(${away * 4.6}%)` : '';
    this.style.opacity = f < 18 ? ramp(f, 1, 18) : '';
    this.querySelector('.hit').style.opacity = light;
  }
  /** Fill with light over seven frames, then clear. */
  flash() {
    return play(this, 8, (f) => this._pose(22, f < 8 ? ramp(f, 0, 7) * 0.75 : 0));
  }
  /** Slide outward from the middle of the screen. */
  arrive() {
    return play(this, 22, (f) => this._pose(f));
  }
}
define(FuiBumper);
