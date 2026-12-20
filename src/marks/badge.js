import { FuiElement, define, injectCSS } from '../core/base.js';
import { h, pol, rad } from '../core/svg.js';

const CSS = `
fui-badge{display:block;width:var(--fui-badge-size,min(60vw,240px));aspect-ratio:1;color:var(--fui-ink);cursor:pointer;outline:none}
fui-badge:focus-visible{outline:2px solid var(--fui-signal);outline-offset:4px}
fui-badge svg{width:100%;height:100%;overflow:visible}
fui-badge .g{fill:none;stroke:currentColor;stroke-width:var(--fui-stroke-regular);stroke-linejoin:round}
fui-badge .p{transition:transform .8s var(--fui-ease)}
fui-badge .s{fill:var(--fui-signal)}
fui-badge .lab{fill:currentColor;font:400 8px var(--fui-font-mono);letter-spacing:.14em;opacity:0;transition:opacity .5s .3s}
fui-badge[open]:not([open=false]) .lab{opacity:1}
fui-badge .core{animation:fui-badge-pulse 3s ease-in-out infinite;transform-origin:center}
@keyframes fui-badge-pulse{50%{opacity:.45}}
@media (prefers-reduced-motion:reduce){fui-badge .p{transition:none}fui-badge .core{animation:none}}
`;
export class FuiBadge extends FuiElement {
  static meta = {
    tag: 'fui-badge', category: 'mark',
    summary: 'A badge that idles with a soft pulse. Click it and its parts fly apart into an exploded schematic with labels; click again to close.',
    example: '<fui-badge sides="6"></fui-badge>',
    props: {
      open: { type: 'boolean', default: false, summary: 'Show the exploded schematic.' },
      sides: { type: 'number', min: 3, max: 12, step: 1, default: 6, summary: 'Sides of the outer plate.' },
      label: { type: 'string', default: 'FUI', summary: 'Text on the core.' },
    },
  };
  mount() { injectCSS('badge', CSS); this.tabIndex = 0; this.setAttribute('role', 'button'); const t = () => { this.open = !this.get('open'); this.emit('fui-toggle', { open: this.get('open') }); }; this.addEventListener('click', t); this.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); t(); } }); }
  propChanged(n) { if (n === 'open') { this._flip?.(); this.setAttribute('aria-pressed', this.get('open')); } else this._built = false; }
  update() {
    const n = this.get('sides'), poly = (R, rot = 0) => Array.from({ length: n }, (_, i) => pol(R, rot + i / n * 360).join(',')).join(' ');
    if (!this._built) {
      const svg = h('svg', { viewBox: '-120 -120 240 240', 'aria-hidden': 'true' }); this._parts = [];
      const part = (dx, dy, lab, build) => { const g = h('g', { class: 'p' }, svg); build(g); this._parts.push([g, dx, dy]); const t = h('text', { class: 'lab', x: dx * 1.7 + (dx < 0 ? -50 : 10), y: dy * 1.7 }, svg); t.textContent = lab; };
      part(0, 0, '', (g) => { h('polygon', { points: poly(100), class: 'g' }, g); });
      part(-34, -34, 'A · RING', (g) => { for (let i = 0; i < n; i++) { const a = i / n * 360; h('path', { d: `M${pol(84, a + 8).join(' ')}A84 84 0 0 1 ${pol(84, a + 360 / n - 8).join(' ')}`, class: 'g', 'stroke-width': 4 }, g); } });
      part(38, -30, 'B · SPOKES', (g) => { for (let i = 0; i < n; i++) h('line', { x1: pol(26, i / n * 360)[0], y1: pol(26, i / n * 360)[1], x2: pol(64, i / n * 360)[0], y2: pol(64, i / n * 360)[1], class: 'g' }, g); });
      part(-30, 40, 'C · PLATE', (g) => { h('polygon', { points: poly(40, 180 / n), class: 'g' }, g); });
      part(34, 38, 'D · CORE', (g) => { h('circle', { r: 14, class: 's core' }, g); });
      const tx = h('text', { y: 4, 'text-anchor': 'middle', style: 'font:600 9px var(--fui-font-display);fill:var(--fui-surface);letter-spacing:.1em', class: 'cl' }, svg); this._tx = tx;
      this.innerHTML = ''; this.append(svg); this._built = true;
      this._flip = () => { const o = this.get('open'); this._parts.forEach(([g, dx, dy]) => { g.style.transform = o ? `translate(${dx}px,${dy}px)` : 'none'; }); this._tx.style.opacity = o ? 0 : 1; };
    }
    this._tx.textContent = this.get('label'); this._flip(); this.setAttribute('aria-pressed', this.get('open'));
  }
}
define(FuiBadge);
