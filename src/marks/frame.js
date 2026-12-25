import { FuiElement, define, injectCSS } from '../core/base.js';

const CSS = `
fui-frame{display:block;position:relative;color:var(--fui-ink)}
fui-frame>svg.fr{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}
fui-frame .fr .c{fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:square}
fui-frame .fr .e{fill:none;stroke:currentColor;stroke-width:.5;opacity:.35}
fui-frame .fr .t{stroke:currentColor;stroke-width:.75;opacity:.6}
fui-frame .fr .hl{stroke:var(--fui-signal)}
fui-frame .fr .tab{fill:currentColor}
fui-frame .fr text{fill:var(--fui-surface);font:500 9px var(--fui-font-mono);letter-spacing:.18em}
fui-frame:not([draw=false]) .fr.fresh .c{animation:fui-frame-draw .8s var(--fui-ease) both}
fui-frame[glow]:not([glow=false]) .fr .c{filter:drop-shadow(0 0 3px var(--fui-signal))}
@keyframes fui-frame-draw{from{opacity:0;transform:translate(var(--dx),var(--dy))}}
@media (prefers-reduced-motion:reduce){fui-frame .fr .c{animation:none!important}}
fui-frame>.in{position:relative;padding:var(--fui-frame-pad,32px 28px 28px)}
`;
export class FuiFrame extends FuiElement {
  static meta = {
    tag: 'fui-frame',
    category: 'mark',
    job: 'frame',
    summary:
      'A container frame: chamfered corner brackets, a hairline edge, tick marks along the top and a label tab. The corners draw on at load. Wrap any content in it.',
    example:
      '<fui-frame label="TELEMETRY · 02" style="width:280px;height:180px"><p style="margin:0">Content</p></fui-frame>',
    props: {
      label: { type: 'string', default: '', summary: 'Text on the tab at the top left. Empty hides the tab.' },
      draw: { type: 'boolean', default: true, summary: 'Draw the corners on at load.' },
      glow: { type: 'boolean', default: false, summary: 'A faint signal-colour glow on the corners.' },
      size: { type: 'number', min: 12, max: 120, step: 2, default: 36, summary: 'Corner length in px.' },
    },
  };
  mount() {
    injectCSS('frame', CSS);
    if (!this.querySelector(':scope>.in')) {
      const d = document.createElement('div');
      d.className = 'in';
      d.append(...this.childNodes);
      this.append(d);
    }
    this._ro = new ResizeObserver(() => this.invalidate());
    this._ro.observe(this);
  }
  unmount() {
    this._ro?.disconnect();
  }
  propChanged() {
    this._key = this._key && 'x';
    this.invalidate();
  }
  update() {
    const w = this.clientWidth,
      H = this.clientHeight;
    if (!w || !H) return;
    const key = [w, H, this.get('size'), this.get('label')].join();
    if (key === this._key && this.querySelector(':scope>svg.fr')) return;
    const first = !this._key;
    this._key = key;
    const s = Math.min(this.get('size'), w / 3, H / 3),
      n = s * 0.32,
      p = 0.75,
      NS = 'http://www.w3.org/2000/svg',
      lab = this.get('label');
    this.querySelector(':scope>svg.fr')?.remove();
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', first ? 'fr fresh' : 'fr');
    svg.setAttribute('viewBox', `0 0 ${w} ${H}`);
    svg.setAttribute('aria-hidden', 'true');
    const el = (t, a) => {
      const e = document.createElementNS(NS, t);
      for (const k in a) e.setAttribute(k, a[k]);
      svg.append(e);
      return e;
    };
    el('rect', { x: p, y: p, width: w - 2 * p, height: H - 2 * p, class: 'e' });
    const c = (x, y, sx, sy, hl) => {
      const d = `M${x} ${y + sy * s}V${y + sy * n}L${x + sx * n} ${y}H${x + sx * s}`,
        e = el('path', { d, class: 'c' + (hl ? ' hl' : '') });
      e.style.setProperty('--dx', sx * -6 + 'px');
      e.style.setProperty('--dy', sy * -6 + 'px');
    };
    c(p, p, 1, 1, true);
    c(w - p, p, -1, 1);
    c(p, H - p, 1, -1);
    c(w - p, H - p, -1, -1);
    const tw0 = lab ? lab.length * 6.6 + 18 : 0,
      t0 = lab ? s + 6 + tw0 + 8 : s + 12,
      t1 = w - s - 12;
    for (let x = t0, i = 0; x <= t1; x += 8, i++)
      el('line', { x1: x, y1: p, x2: x, y2: p + (i % 5 ? 3 : 6), class: 't' });
    if (lab) {
      const tw = lab.length * 6.6 + 18;
      el('path', { d: `M${s + 6} ${p}h${tw}l-8 14h-${tw - 8}z`, class: 'tab' });
      el('text', { x: s + 14, y: p + 10 }).textContent = lab;
    }
    this.prepend(svg);
  }
}
define(FuiFrame);
