import { FuiElement, define, injectCSS } from '../core/base.js';
import { frame, still } from '../core/loop.js';
import { h, pol, arc, watchVisible } from '../core/svg.js';

const CSS = `
fui-geared-reticle{display:block;width:var(--fui-reticle-size,min(70vw,420px));aspect-ratio:1;color:var(--fui-ink)}
fui-geared-reticle svg{width:100%;height:100%;overflow:visible}
fui-geared-reticle .g{fill:none;stroke:currentColor;stroke-width:var(--fui-stroke-hair)}
fui-geared-reticle .t{fill:currentColor}
fui-geared-reticle .hit{fill:none;stroke:var(--fui-signal);stroke-width:var(--fui-stroke-regular)}
fui-geared-reticle .lockmark{fill:var(--fui-signal);transition:opacity .3s}
fui-geared-reticle:not([locked]) .lockmark,fui-geared-reticle[locked=false] .lockmark{opacity:0}
`;
export class FuiGearedReticle extends FuiElement {
  static meta = {
    tag: 'fui-geared-reticle', category: 'instrument',
    summary: 'Three counter-rotating gear rings round a crosshair. Each ring turns by the ratio of its teeth, so the pattern drifts and realigns. Lock it to stop and show the signal mark.',
    example: '<fui-geared-reticle teeth="24" speed="1"></fui-geared-reticle>',
    props: {
      teeth: { type: 'number', min: 8, max: 48, step: 1, default: 24, summary: 'Teeth on the outer ring. The inner rings have fewer.' },
      speed: { type: 'number', min: 0, max: 4, step: .05, default: 1, summary: 'Turning speed. 0 stops it.' },
      locked: { type: 'boolean', default: false, summary: 'Stop and show the lock mark.' },
    },
  };
  mount() { injectCSS('geared-reticle', CSS); this._a = 0; this._vis = watchVisible(this); this._off = frame((t) => { if (!this._vis.on || this.get('locked')) return; const d = this._last ? Math.min(50, t - this._last) : 16; this._last = t; this._a += d * .01 * this.get('speed'); this._spin(); }); this.addEventListener('click', () => { this.locked = !this.get('locked'); this.emit('fui-lock', { locked: this.get('locked') }); }); }
  unmount() { this._off?.(); this._vis?.stop(); }
  propChanged(n) { if (n === 'locked') this._last = 0; }
  _spin() { if (!this._rings) return; const T = this.get('teeth'), r = [1, -T / Math.max(8, T - 6), T / Math.max(8, T - 12)]; this._rings.forEach((g, i) => g.setAttribute('transform', `rotate(${this._a * r[i]})`)); }
  update() {
    const T = this.get('teeth'), svg = h('svg', { viewBox: '-200 -200 400 400', 'aria-hidden': 'true' });
    this._rings = [[170, 12, T], [128, 10, Math.max(8, T - 6)], [90, 8, Math.max(8, T - 12)]].map(([R, tooth, n]) => {
      const g = h('g', {}, svg); h('circle', { r: R, class: 'g', 'stroke-width': 1.8 }, g); h('circle', { r: R - tooth, class: 'g', opacity: .5 }, g); h('circle', { r: R - tooth / 2, class: 'g', 'stroke-width': tooth * .5, opacity: .1 }, g); h('circle', { r: R - tooth - 7, class: 'g', 'stroke-dasharray': '1 5', opacity: .6 }, g);
      for (let i = 0; i < n; i += Math.max(1, Math.round(n / 6))) { const [bx, by] = pol(R - tooth / 2, i / n * 360); h('circle', { cx: bx, cy: by, r: tooth * .22, class: 't' }, g); }
      let d = ''; for (let i = 0; i < n; i++) { const a = i / n * 360, w = 180 / n * .5; const [x0, y0] = pol(R, a - w), [x1, y1] = pol(R + tooth, a - w * .6), [x2, y2] = pol(R + tooth, a + w * .6), [x3, y3] = pol(R, a + w); d += `M${x0} ${y0}L${x1} ${y1}L${x2} ${y2}L${x3} ${y3}`; }
      h('path', { d, class: 'g', fill: 'var(--fui-panel)', 'stroke-width': 1.2 }, g); return g;
    });
    const c = h('g', {}, svg); h('path', { d: 'M-60 0H-18M18 0H60M0 -60V-18M0 18V60', class: 'g', 'stroke-width': 1.4 }, c); h('circle', { r: 3, class: 't' }, c);
    h('path', { d: arc(60, -30, 30), class: 'hit' }, c); h('path', { d: arc(60, 150, 210), class: 'hit' }, c);
    h('path', { d: 'M0 -196 l6 -10 h-12 z', class: 't', fill: 'var(--fui-signal)' }, svg);
    h('circle', { r: 10, class: 'lockmark' }, svg);
    this.innerHTML = ''; this.append(svg); this._spin();
  }
}
define(FuiGearedReticle);
