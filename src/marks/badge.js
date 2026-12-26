import { FuiElement, define, injectCSS } from '../core/base.js';
import { h, pol, arc } from '../core/svg.js';

const CSS = `
fui-badge{display:block;width:var(--fui-badge-size,min(60vw,260px));aspect-ratio:1;color:var(--fui-ink);cursor:pointer;outline:none}
fui-badge:focus-visible{outline:2px solid var(--fui-signal);outline-offset:4px}
fui-badge svg{width:100%;height:100%;overflow:visible}
fui-badge .g{fill:none;stroke:currentColor;stroke-width:1;stroke-linejoin:round}
fui-badge .h{fill:none;stroke:currentColor;stroke-width:.5;opacity:.55}
fui-badge .f{fill:currentColor}
fui-badge .s{fill:var(--fui-signal)}
fui-badge .pl{fill:var(--fui-surface);stroke:currentColor;stroke-width:1}
fui-badge .L{transition:transform .9s var(--fui-ease);transform-box:view-box;transform-origin:center}
fui-badge .lead{stroke:currentColor;stroke-width:.5;opacity:0;transition:opacity .4s}
fui-badge .lab{fill:currentColor;font:400 7px var(--fui-font-mono);letter-spacing:.16em;opacity:0;transition:opacity .4s}
fui-badge[open]:not([open=false]) .lead,fui-badge[open]:not([open=false]) .lab{opacity:1;transition-delay:.45s}
fui-badge .tp{fill:currentColor;font:500 7.5px var(--fui-font-mono);letter-spacing:.32em}
fui-badge .core{animation:fui-badge-pulse 3.2s ease-in-out infinite}
@keyframes fui-badge-pulse{50%{opacity:.5}}
@media (prefers-reduced-motion:reduce){fui-badge .L{transition:none}fui-badge .core{animation:none}}
`;
export class FuiBadge extends FuiElement {
  static meta = {
    tag: 'fui-badge',
    category: 'mark',
    job: 'choose',
    summary:
      'An insignia: a lettered outer ring, a segmented bezel, a plate and a core that pulses. Click it and the layers lift into an exploded isometric stack with a callout for each; click again to close.',
    example: '<fui-badge label="MEMORY ARCHIVE · FUI" code="05"></fui-badge>',
    props: {
      open: { type: 'boolean', default: false, summary: 'Show the exploded stack.' },
      sides: { type: 'number', min: 3, max: 12, step: 1, default: 6, summary: 'Sides of the plate.' },
      label: { type: 'string', default: 'MEMORY ARCHIVE · FUI', summary: 'Text round the outer ring.' },
      code: { type: 'string', default: '05', summary: 'Figure on the core plate.' },
    },
  };
  mount() {
    injectCSS('badge', CSS);
    this.tabIndex = 0;
    this.setAttribute('role', 'button');
    this.setAttribute('aria-label', 'Badge. Press to explode');
    const t = () => {
      this.open = !this.get('open');
      this.emit('fui-toggle', { open: this.get('open') });
    };
    this.addEventListener('click', t);
    this.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        t();
      }
    });
  }
  propChanged(n) {
    if (n === 'open') this._place?.();
    else this._built = false;
    this.invalidate();
  }
  update() {
    if (!this._built) this._build();
    this._place();
    this.setAttribute('aria-pressed', this.get('open'));
  }
  _build() {
    const n = this.get('sides'),
      id = 'fb' + Math.random().toString(36).slice(2, 7),
      poly = (R, rot = 0) => Array.from({ length: n }, (_, i) => pol(R, rot + (i / n) * 360).join(',')).join(' ');
    const svg = h('svg', { viewBox: '-130 -130 260 260', 'aria-hidden': 'true' });
    this._L = [];
    const layer = (name, build) => {
      const g = h('g', { class: 'L' }, svg);
      build(g);
      this._L.push([g, name]);
      return g;
    };
    layer('RING · LETTERED', (g) => {
      h('circle', { r: 104, class: 'g' }, g);
      h('circle', { r: 92, class: 'h' }, g);
      h('path', { id, d: 'M-98 0a98 98 0 1 1 196 0a98 98 0 1 1 -196 0', fill: 'none' }, g);
      const t = h('text', { class: 'tp' }, g);
      const tp = h('textPath', { href: '#' + id, startOffset: '0' }, t);
      tp.textContent = `${this.get('label')} · ${this.get('label')} · `;
      for (let i = 0; i < 72; i++) {
        const [x0, y0] = pol(104, i * 5),
          [x1, y1] = pol(i % 6 ? 108 : 112, i * 5);
        h('line', { x1: x0, y1: y0, x2: x1, y2: y1, class: 'h' }, g);
      }
    });
    layer('BEZEL · SEGMENTED', (g) => {
      for (let i = 0; i < n * 2; i++) {
        const a = (i / (n * 2)) * 360;
        h('path', { d: arc(80, a + 3, a + 360 / (n * 2) - 3), class: 'g', 'stroke-width': i % 2 ? 2 : 6 }, g);
      }
      h('circle', { r: 72, class: 'h' }, g);
    });
    layer('PLATE · ' + n + '-SIDED', (g) => {
      h('polygon', { points: poly(64), class: 'pl' }, g);
      h('polygon', { points: poly(56), class: 'h' }, g);
      for (let i = 0; i < n; i++) {
        const [x0, y0] = pol(30, (i / n) * 360),
          [x1, y1] = pol(54, (i / n) * 360);
        h('line', { x1: x0, y1: y0, x2: x1, y2: y1, class: 'h' }, g);
      }
    });
    layer('CORE · ' + this.get('code'), (g) => {
      h('polygon', { points: poly(26, 180 / n), class: 'pl' }, g);
      h('circle', { r: 15, class: 's core' }, g);
      const t = h(
        'text',
        {
          y: 3.5,
          'text-anchor': 'middle',
          style: 'font:600 10px var(--fui-font-display);fill:var(--fui-surface);letter-spacing:.06em',
        },
        g,
      );
      t.textContent = this.get('code');
    });
    this._lab = this._L.map(([, name], i) => {
      const g = h('g', {}, svg);
      const ln = h('line', { class: 'lead' }, g);
      const t = h('text', { class: 'lab' }, g);
      t.textContent = name;
      return [ln, t];
    });
    this.innerHTML = '';
    this.append(svg);
    this._built = true;
    this._place = () => {
      const o = this.get('open'),
        k = this._L.length;
      this._L.forEach(([g], i) => {
        const dy = (i - (k - 1) / 2) * 46;
        g.style.transform = o ? `translate(-18px,${dy}px) scale(.72,.36) rotate(45deg)` : 'none';
      });
      this._lab.forEach(([ln, t], i) => {
        const dy = (i - (k - 1) / 2) * 46,
          r = [104, 80, 64, 26][i] * 0.72;
        ln.setAttribute('x1', -18 + r * 0.72);
        ln.setAttribute('y1', dy);
        ln.setAttribute('x2', 96);
        ln.setAttribute('y2', dy);
        t.setAttribute('x', 99);
        t.setAttribute('y', dy + 2.5);
      });
    };
  }
}
define(FuiBadge);
