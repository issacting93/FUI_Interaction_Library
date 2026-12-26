import { FuiElement, define, injectCSS } from '../core/base.js';
import { METAL } from '../core/metal.js';

const CSS = `
fui-knob{display:inline-grid;justify-items:center;gap:8px;${METAL};color:var(--fui-ink);font:600 13px/1 var(--fui-font-display);user-select:none}
fui-knob .k{all:unset;box-sizing:border-box;cursor:ns-resize;touch-action:none;position:relative;width:var(--fui-knob-size,64px);aspect-ratio:1;border-radius:50%;background:repeating-conic-gradient(var(--m2) 0 3deg,var(--m1) 3deg 6deg);box-shadow:0 0 0 2px var(--m0),0 0 0 3px var(--m3),0 5px 9px color-mix(in srgb,var(--m0) 45%,transparent);transition:transform .28s cubic-bezier(.3,1.5,.5,1)}
fui-knob .k::before{content:"";position:absolute;inset:17%;border-radius:50%;background:radial-gradient(circle at 35% 28%,var(--m3),var(--m1) 70%);box-shadow:0 0 0 1px var(--m0)}
fui-knob .k::after{content:"";position:absolute;left:50%;top:7%;width:3px;height:24%;margin-left:-1.5px;border-radius:2px;background:var(--fui-signal)}
fui-knob .k:focus-visible{outline:2px solid var(--fui-signal);outline-offset:5px}
fui-knob output{font:400 14px/1 var(--fui-font-mono)}
@media (prefers-reduced-motion:reduce){fui-knob .k{transition:none}}
`;
/** Fires fui-input {stop, option}, and fui-change like every piece. Drag up or down, scroll, tap, or use the arrow keys. */
export class FuiKnob extends FuiElement {
  static drive = {
    prop: 'stop',
    from: 0,
    to: (el) => (el.get('options')?.length || el.get('stops')) - 1,
    snap: true,
  };
  static meta = {
    tag: 'fui-knob',
    category: 'instrument',
    job: 'choose',
    summary:
      'A knurled metal knob that clicks between stops. Drag up or down, scroll, tap to step, or use the arrow keys.',
    example: '<fui-knob label="Year" options=\'["2023","2024","2025","2026"]\' stop="3"></fui-knob>',
    props: {
      stop: { type: 'number', min: 0, max: 100, step: 1, default: 0, summary: 'Current stop, counted from 0.' },
      stops: {
        type: 'number',
        min: 2,
        max: 101,
        step: 1,
        default: 8,
        summary: 'How many stops, when there are no named options.',
      },
      options: { type: 'json', default: [], summary: 'Names for the stops, as a JSON array.' },
      sweep: {
        type: 'number',
        min: 60,
        max: 340,
        step: 5,
        default: 270,
        summary: 'Degrees between the first and last stop.',
      },
      label: { type: 'string', default: 'Level', summary: 'Name shown under the knob and read aloud.' },
    },
  };
  mount() {
    injectCSS('knob', CSS);
    this.innerHTML = '<output></output><button type="button" class="k" role="slider"></button><span></span>';
    const k = this.querySelector('.k');
    let hold = null;
    k.addEventListener('pointerdown', (e) => {
      hold = { y: e.clientY, v: this.get('stop'), far: 0 };
      k.setPointerCapture(e.pointerId);
    });
    k.addEventListener('pointermove', (e) => {
      if (!hold) return;
      hold.far = Math.max(hold.far, Math.abs(e.clientY - hold.y));
      this._go(hold.v + Math.round((hold.y - e.clientY) / 16));
    });
    k.addEventListener('pointerup', () => {
      if (hold && hold.far < 5) this._go((this.get('stop') + 1) % this._n());
      hold = null;
    });
    k.addEventListener('pointercancel', () => {
      hold = null;
    });
    k.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this._go(this.get('stop') - Math.sign(e.deltaY));
      },
      { passive: false },
    );
    k.addEventListener('keydown', (e) => {
      const v = this.get('stop'),
        to = { ArrowUp: v + 1, ArrowRight: v + 1, ArrowDown: v - 1, ArrowLeft: v - 1, Home: 0, End: this._n() - 1 }[
          e.key
        ];
      if (to === undefined) return;
      e.preventDefault();
      this._go(to);
    });
  }
  _n() {
    return this.get('options')?.length || this.get('stops');
  }
  _go(v) {
    v = Math.max(0, Math.min(this._n() - 1, v));
    if (v === this.get('stop')) return;
    this.stop = v;
    this.emit('fui-input', { stop: v, option: this.get('options')?.[v] });
  }
  update() {
    const n = this._n(),
      v = Math.max(0, Math.min(n - 1, this.get('stop'))),
      name = this.get('options')?.[v] ?? v,
      k = this.querySelector('.k'),
      sw = this.get('sweep');
    k.style.transform = `rotate(${(n > 1 ? v / (n - 1) : 0.5) * sw - sw / 2}deg)`;
    for (const [a, b] of Object.entries({
      label: this.get('label'),
      valuemin: 0,
      valuemax: n - 1,
      valuenow: v,
      valuetext: name,
    }))
      k.setAttribute('aria-' + a, b);
    this.querySelector('output').textContent = name;
    this.querySelector('span').textContent = this.get('label');
  }
}
define(FuiKnob);
