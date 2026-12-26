import { define, injectCSS } from '../core/base.js';
import { FuiPlot } from '../core/plot.js';
import { h, pol, clamp } from '../core/svg.js';

const CSS = `
fui-helm-dial{display:block;width:var(--fui-dial-size,min(70vw,360px));aspect-ratio:1;color:var(--fui-ink);touch-action:none;cursor:grab;outline:none;user-select:none}
fui-helm-dial:focus-visible{outline:2px solid var(--fui-signal);outline-offset:6px}
fui-helm-dial .g{fill:none;stroke:currentColor;stroke-width:var(--fui-stroke-hair)}
fui-helm-dial .band{fill:none;stroke:currentColor;stroke-width:9;opacity:.14}
fui-helm-dial .p{fill:var(--fui-panel);stroke:currentColor;stroke-width:var(--fui-stroke-regular)}
fui-helm-dial .aim{transition:transform .08s linear}
fui-helm-dial .n{fill:var(--fui-surface);stroke:currentColor;stroke-width:var(--fui-stroke-regular);transition:fill .2s,stroke .2s}
fui-helm-dial .lk .n{fill:var(--fui-signal);stroke:var(--fui-signal)}
fui-helm-dial .lk .ring{stroke:var(--fui-signal)}
fui-helm-dial .tr{stroke:var(--fui-signal);stroke-width:var(--fui-stroke-hair);stroke-dasharray:2 4;fill:none}
fui-helm-dial text{fill:currentColor;font:400 10px var(--fui-font-mono);letter-spacing:.18em;opacity:.7}
fui-helm-dial .lk text.st{fill:var(--fui-signal);opacity:1}
`;
export class FuiHelmDial extends FuiPlot {
  static square = true;
  static view = '-200 -200 400 400';
  static meta = {
    tag: 'fui-helm-dial',
    category: 'instrument',
    job: 'point',
    summary:
      'A cockpit console: a large bezel with a smaller aim assembly set low inside it. Drag the aim about the bezel; when it nears the centre the nucleus lights and the dial reads LOCK.',
    example: '<fui-helm-dial></fui-helm-dial>',
    props: {
      x: { type: 'number', min: -1, max: 1, step: 0.01, default: 0.28, summary: 'Aim offset across, -1 to 1.' },
      y: { type: 'number', min: -1, max: 1, step: 0.01, default: 0.62, summary: 'Aim offset down, -1 to 1.' },
      tolerance: {
        type: 'number',
        min: 0.05,
        max: 0.5,
        step: 0.01,
        default: 0.18,
        summary: 'How close to the centre counts as locked.',
      },
    },
  };
  mount() {
    injectCSS('helm-dial', CSS);
    this.tabIndex = 0;
    this.setAttribute('role', 'application');
    this.setAttribute('aria-label', 'Aim. Arrow keys move it.');
    super.mount();
    if (this._wired) return;
    this._wired = true;
    const at = (e) => {
      const b = this.getBoundingClientRect();
      return [
        clamp(((e.clientX - b.left) / b.width) * 2 - 1, -1, 1),
        clamp(((e.clientY - b.top) / b.height) * 2 - 1, -1, 1),
      ];
    };
    const lim = (x, y) => {
      const m = Math.hypot(x, y);
      return m > 0.78 ? [(x / m) * 0.78, (y / m) * 0.78] : [x, y];
    };
    this.addEventListener('pointerdown', (e) => {
      this.setPointerCapture(e.pointerId);
      this._d = true;
      this._mv(lim(...at(e)));
    });
    this.addEventListener('pointermove', (e) => {
      if (this._d) this._mv(lim(...at(e)));
    });
    for (const n of ['pointerup', 'pointercancel'])
      this.addEventListener(n, () => {
        this._d = false;
      });
    this.addEventListener('keydown', (e) => {
      const s = e.shiftKey ? 0.1 : 0.03,
        k = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[e.key];
      if (k) {
        e.preventDefault();
        this._mv(lim(this.get('x') + k[0], this.get('y') + k[1]));
      }
    });
  }
  _mv([x, y]) {
    this.x = +x.toFixed(3);
    this.y = +y.toFixed(3);
    this.emit('fui-input', { x: this.get('x'), y: this.get('y') });
  }
  draw(svg) {
    const x = this.get('x'),
      y = this.get('y'),
      d = Math.hypot(x, y),
      lock = d < this.get('tolerance'),
      V = 200;
    svg.classList.toggle('lk', lock);
    h('circle', { r: 190, class: 'g' }, svg);
    h('circle', { r: 178, class: 'band' }, svg);
    h('circle', { r: 166, class: 'g' }, svg);
    for (let a = 0; a < 360; a += 3) {
      const L = a % 30 === 0 ? 14 : a % 15 === 0 ? 8 : 4,
        [x0, y0] = pol(166, a),
        [x1, y1] = pol(166 - L, a);
      h('line', { x1: x0, y1: y0, x2: x1, y2: y1, class: 'g', opacity: a % 15 ? 0.5 : 1 }, svg);
    }
    h('line', { x1: -V, x2: V, y1: 0, y2: 0, class: 'g', opacity: 0.25 }, svg);
    h('line', { y1: -V, y2: V, x1: 0, x2: 0, class: 'g', opacity: 0.25 }, svg);
    h('circle', { r: 20, class: 'g', opacity: 0.6, 'stroke-dasharray': '3 3' }, svg);
    const ax = x * V,
      ay = y * V;
    h('line', { x1: 0, y1: 0, x2: ax, y2: ay, class: 'tr' }, svg);
    const g = h('g', { class: 'aim', transform: `translate(${ax} ${ay})` }, svg);
    h('circle', { r: 62, class: 'p ring' }, g);
    h('circle', { r: 50, class: 'g ring' }, g);
    for (let a = 0; a < 360; a += 10) {
      const [x0, y0] = pol(62, a),
        [x1, y1] = pol(a % 90 ? 56 : 50, a);
      h('line', { x1: x0, y1: y0, x2: x1, y2: y1, class: 'g', opacity: 0.8 }, g);
    }
    h('circle', { r: 30, class: 'g' }, g);
    h('circle', { r: 11, class: 'n' }, g);
    h('text', { class: 'st', x: 0, y: -176 + 0, 'text-anchor': 'middle' }, svg).textContent = lock
      ? 'LOCK'
      : `OFFSET ${(d * 100).toFixed(0).padStart(2, '0')}`;
  }
}
define(FuiHelmDial);
