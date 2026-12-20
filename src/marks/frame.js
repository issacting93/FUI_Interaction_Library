import { FuiElement, define, injectCSS } from '../core/base.js';

const CSS = `
fui-frame{display:block;position:relative;color:var(--fui-ink)}
fui-frame>svg.fr{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}
fui-frame .fr path{fill:none;stroke:currentColor;stroke-width:var(--fui-stroke-regular);stroke-linecap:round}
fui-frame .fr .hl{stroke:var(--fui-signal)}
fui-frame:not([draw=false]) .fr path{stroke-dasharray:1;stroke-dashoffset:1;animation:fui-frame-draw .9s var(--fui-ease) forwards}
fui-frame[glow]:not([glow=false]) .fr{animation:fui-frame-glow 6s ease-in-out infinite}
@keyframes fui-frame-draw{to{stroke-dashoffset:0}}
@keyframes fui-frame-glow{50%{filter:drop-shadow(0 0 5px var(--fui-signal))}}
@media (prefers-reduced-motion:reduce){fui-frame .fr path{animation:none!important;stroke-dashoffset:0!important}fui-frame .fr{animation:none!important}}
fui-frame>.in{position:relative;padding:var(--fui-frame-pad,28px)}
`;
export class FuiFrame extends FuiElement {
  static meta = {
    tag: 'fui-frame', category: 'mark',
    summary: 'Four notched corner brackets drawn round whatever is inside. The lines draw on at load; glow gives a slow pulse.',
    example: '<fui-frame><p>Content</p></fui-frame>',
    props: {
      draw: { type: 'boolean', default: true, summary: 'Draw the corners on at load.' },
      glow: { type: 'boolean', default: false, summary: 'A slow signal-colour pulse.' },
      size: { type: 'number', min: 12, max: 120, step: 2, default: 40, summary: 'Corner length in px.' },
    },
  };
  mount() { injectCSS('frame', CSS); if (!this.querySelector(':scope>.in')) { const d = document.createElement('div'); d.className = 'in'; d.append(...this.childNodes); this.append(d); } this._ro = new ResizeObserver(() => this.invalidate()); this._ro.observe(this); }
  unmount() { this._ro?.disconnect(); }
  propChanged() { this.invalidate(); }
  update() {
    const w = this.clientWidth, hh = this.clientHeight, s = this.get('size'), n = Math.min(14, s / 3), NS = 'http://www.w3.org/2000/svg'; this.querySelector(':scope>svg.fr')?.remove();
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'fr'); svg.setAttribute('viewBox', `0 0 ${w} ${hh}`); svg.setAttribute('aria-hidden', 'true');
    const c = (x, y, sx, sy, hl) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', `M${x} ${y + sy * s}V${y + sy * n}L${x + sx * n} ${y}H${x + sx * s}`); p.setAttribute('pathLength', 1); if (hl) p.setAttribute('class', 'hl'); svg.append(p); };
    c(0, 0, 1, 1, true); c(w, 0, -1, 1); c(0, hh, 1, -1); c(w, hh, -1, -1);
    this.prepend(svg);
  }
}
define(FuiFrame);
