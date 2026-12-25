import { define, injectCSS } from '../core/base.js';
import { FuiPlot } from '../core/plot.js';
import { frame } from '../core/loop.js';
import { h, pol, clamp, watchVisible } from '../core/svg.js';

const CSS = `
fui-range-ring{display:block;width:var(--fui-dial-size,min(70vw,320px));aspect-ratio:1;color:var(--fui-ink);outline:none;touch-action:none;cursor:ew-resize}
fui-range-ring:focus-visible{outline:2px solid var(--fui-signal);outline-offset:6px}
fui-range-ring .g{fill:none;stroke:currentColor;stroke-width:var(--fui-stroke-hair)}
fui-range-ring .on{stroke:currentColor;stroke-width:6}
fui-range-ring .off{stroke:currentColor;stroke-width:6;opacity:.12}
fui-range-ring .hot{stroke:var(--fui-signal)}
fui-range-ring text{fill:currentColor;font:400 10px var(--fui-font-mono);letter-spacing:.18em;text-anchor:middle}
fui-range-ring .v{font:900 54px var(--fui-font-numeral);letter-spacing:0}
fui-range-ring .rg{fill:var(--fui-signal);font-weight:500}
`;
export class FuiRangeRing extends FuiPlot {
  static square = true;
  static view = '-160 -160 320 320';
  static drive = 'value';
  static meta = {
    tag: 'fui-range-ring',
    category: 'instrument',
    job: 'read',
    summary:
      'A loading ring of 72 short strokes with a region readout in the middle. The value fills the ring clockwise; the readout names which third you are in. Drag across it or use the arrow keys.',
    example: '<fui-range-ring value=".62"></fui-range-ring>',
    props: {
      value: { type: 'number', min: 0, max: 1, step: 0.01, default: 0.62, summary: 'Fill, 0 to 1.' },
      regions: {
        type: 'string',
        default: 'NEAR,MID,FAR',
        summary: 'Comma-separated region names, split evenly across the range.',
      },
      auto: { type: 'boolean', default: false, summary: 'Fill and empty on its own.' },
    },
  };
  mount() {
    injectCSS('range-ring', CSS);
    this.tabIndex = 0;
    this.setAttribute('role', 'slider');
    this.setAttribute('aria-label', 'Range');
    super.mount();
    this._see ||= watchVisible(this);
    if (this._wired) {
      this._go?.();
      return;
    }
    this._wired = true;
    const at = (e) => {
      const b = this.getBoundingClientRect();
      return clamp((e.clientX - b.left) / b.width);
    };
    this.addEventListener('pointerdown', (e) => {
      this.setPointerCapture(e.pointerId);
      this._d = true;
      this._set(at(e));
    });
    this.addEventListener('pointermove', (e) => {
      if (this._d) this._set(at(e));
    });
    for (const n of ['pointerup', 'pointercancel'])
      this.addEventListener(n, () => {
        this._d = false;
      });
    this.addEventListener('keydown', (e) => {
      const s = e.shiftKey ? 0.1 : 0.02;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        e.preventDefault();
        this._set(this.get('value') - s);
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        e.preventDefault();
        this._set(this.get('value') + s);
      }
      if (e.key === 'Home' || e.key === 'End') {
        e.preventDefault();
        this._set(e.key === 'End' ? 1 : 0);
      }
    });
    this._go = () => {
      this._stop = frame((t) => {
        if (this._see.on && this.get('auto') && !this._d) {
          this.put('value', 0.5 + 0.5 * Math.sin(t * 0.0006));
        }
      });
    };
    this._go();
  }
  gone() {
    this._stop?.();
  }
  _set(v) {
    this.value = +clamp(v).toFixed(3);
    this.emit('fui-input', { value: this.get('value') });
  }
  draw(svg) {
    const v = this.get('value'),
      N = 72,
      names = this.get('regions')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      ri = Math.min(names.length - 1, Math.floor(v * names.length));
    h('circle', { r: 150, class: 'g', opacity: 0.5 }, svg);
    h('circle', { r: 112, class: 'g', opacity: 0.5 }, svg);
    for (let i = 0; i < N; i++) {
      const a = (i * 360) / N,
        [x0, y0] = pol(138, a),
        [x1, y1] = pol(124, a),
        on = i / N < v;
      h(
        'line',
        {
          x1: x0,
          y1: y0,
          x2: x1,
          y2: y1,
          class: (on ? 'on' : 'off') + (on && i / N > v - (1 / N) * 1.5 ? ' hot' : ''),
        },
        svg,
      );
    }
    for (let i = 0; i < names.length; i++) {
      const a = (i / names.length) * 360,
        [x0, y0] = pol(156, a),
        [x1, y1] = pol(146, a);
      h('line', { x1: x0, y1: y0, x2: x1, y2: y1, class: 'g' }, svg);
    }
    h('text', { class: 'v', y: 14 }, svg).textContent = String(Math.round(v * 100)).padStart(2, '0');
    h('text', { y: 34, opacity: 0.6 }, svg).textContent = 'PERCENT';
    h('text', { class: 'rg', y: -34 }, svg).textContent = names[ri] || '';
    this.setAttribute('aria-valuenow', Math.round(v * 100));
  }
}
define(FuiRangeRing);
