import { FuiElement, define, injectCSS } from '../core/base.js';
import { play, halt, ramp } from '../core/play.js';
import { SLIDE } from '../gen/select-motion.js';

const CSS = `
fui-showcase{display:block;position:relative;overflow:hidden;container-type:inline-size;width:100%;height:var(--fui-showcase-height,320px);color:var(--fui-ink);outline:none;touch-action:pan-y}
fui-showcase:focus-visible{outline:2px solid var(--fui-signal);outline-offset:-2px}
fui-showcase[floor]:not([floor=false]){background:linear-gradient(to right,transparent,var(--fui-ink),transparent) 0 100%/100% 2px no-repeat,linear-gradient(transparent 70%,color-mix(in srgb,var(--fui-ink) 10%,transparent))}
fui-showcase>*{position:absolute;inset:0;margin:auto}
fui-showcase{--fui-dial-size:min(92cqw,calc(var(--fui-showcase-height,320px) - 40px))}
fui-showcase>:not(img){width:var(--fui-dial-size)}
fui-showcase>img{width:100%;height:100%;object-fit:contain}
fui-showcase>:not([data-on]){display:none!important}
`;
export class FuiShowcase extends FuiElement {
  static drive = { prop: 'index', from: 0, to: (el) => (el.count || 1) - 1, snap: true };
  static meta = {
    tag: 'fui-showcase',
    category: 'block',
    job: 'choose',
    summary:
      'A stage that shows one thing at a time: pictures, or other pieces. The next one pushes the last one off the side. Arrow keys or a swipe move it.',
    example:
      '<fui-showcase floor><fui-aperture></fui-aperture><fui-halo></fui-halo><fui-karbandi></fui-karbandi></fui-showcase>',
    props: {
      index: { type: 'number', min: 0, max: 99, step: 1, default: 0, summary: 'Which child is on the stage.' },
      floor: { type: 'boolean', default: false, summary: 'A pale floor and a line of light along the bottom.' },
      label: { type: 'string', default: 'Showcase', summary: 'Its name for screen readers.' },
    },
  };
  get count() {
    return this.childElementCount;
  }
  mount() {
    injectCSS('showcase', CSS);
    if (!this.hasAttribute('tabindex')) this.tabIndex = 0;
    this.setAttribute('role', 'group');
    this.setAttribute('aria-roledescription', 'carousel');
    this._mo = new MutationObserver(() => this.invalidate());
    this._mo.observe(this, { childList: true });
    if (this._wired) return;
    this._wired = true;
    this.addEventListener('keydown', (e) => {
      const dir = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!dir || e.target !== this) return;
      e.preventDefault();
      this._by(dir);
    });
    let from = null;
    this.addEventListener('pointerdown', (e) => {
      from = e.isPrimary && e.pointerType !== 'mouse' ? e.clientX : null;
    });
    this.addEventListener('pointerup', (e) => {
      const by = from === null ? 0 : e.clientX - from;
      from = null;
      if (Math.abs(by) > 45) this._by(by < 0 ? 1 : -1);
    });
  }
  unmount() {
    halt(this);
    this._mo?.disconnect();
    this._pair = null;
  }
  _by(dir) {
    if (this.count < 2) return;
    this.step(dir);
    this.emit('fui-step', { index: this.get('index'), dir });
  }
  update() {
    this.setAttribute('aria-label', this.get('label'));
    if (this._pair) return;
    [...this.children].forEach((el, i) => {
      const on = i === this.get('index');
      el.toggleAttribute('data-on', on);
      el.style.translate = '';
    });
  }
  /** Bring in the next one from the right (dir 1) or the one before from the left (-1). */
  async step(dir = 1, index = (this.get('index') + dir + this.count) % this.count) {
    const all = this.children;
    const last = this._pair ? this._pair[1] : all[this.get('index')];
    const next = all[index];
    halt(this);
    this.index = index;
    if (!next || next === last) return true;
    for (const el of all) el.toggleAttribute('data-on', el === next || el === last);
    this._pair = [last, next];
    const pair = this._pair;
    const whole = await play(this, SLIDE[1], (f) => {
      const go = ramp(f, ...SLIDE) * 100;
      last.style.translate = `${-go * dir}cqw`;
      next.style.translate = `${(100 - go) * dir}cqw`;
    });
    if (this._pair === pair) {
      this._pair = null;
      this.update();
    }
    return whole;
  }
}
define(FuiShowcase);
