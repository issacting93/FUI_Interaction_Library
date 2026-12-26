import { FuiElement, injectCSS } from './base.js';
import { frame, still } from './loop.js';
import { watchVisible, h as node } from './svg.js';

/**
 * Base for pieces drawn as one SVG that fits its box. A subclass has plot(w, h) and returns SVG markup in pixels, so
 * hairlines and small type keep their size while the geometry takes whatever room there is. Set `static square = true`
 * for a radial piece: it draws once in a -500..500 box and scales. `static view = '-200 -200 400 400'` gives it another box.
 * A piece that builds its drawing from elements has draw(svg) instead of plot().
 *
 * Paint is by class, and every class is a token:
 *   k hairline   kh regular   kx heavy   d dim hairline   l faint hairline   (ink strokes)
 *   a / b / c    lead, second and third accent strokes      af bf cf   the same as fills
 *   kf ink fill  df dim fill  lf faint fill  sf surface fill   tn plate tone
 */
const CSS = `
.fui-plot{display:block;position:relative;color:var(--fui-ink)}
.fui-plot>svg{display:block;width:100%;height:100%;overflow:visible}
.fui-plot :is(.k,.kh,.kx,.d,.l,.a,.b,.c){fill:none;stroke:var(--fui-ink);stroke-width:var(--fui-stroke-hair);vector-effect:non-scaling-stroke}
.fui-plot .kh{stroke-width:var(--fui-stroke-regular)}
.fui-plot .kx{stroke-width:var(--fui-stroke-heavy)}
.fui-plot .d{stroke:var(--fui-dim)}
.fui-plot .l{stroke:var(--fui-line)}
.fui-plot .a{stroke:var(--fui-signal)}
.fui-plot .b{stroke:var(--fui-signal-2)}
.fui-plot .c{stroke:var(--fui-signal-3)}
.fui-plot .kf{fill:var(--fui-ink)}.fui-plot .df{fill:var(--fui-dim)}.fui-plot .lf{fill:var(--fui-line)}.fui-plot .sf{fill:var(--fui-surface)}
.fui-plot .af{fill:var(--fui-signal)}.fui-plot .bf{fill:var(--fui-signal-2)}.fui-plot .cf{fill:var(--fui-signal-3)}
.fui-plot .tn{fill:var(--fui-ink);fill-opacity:var(--fui-plate)}
.fui-plot .sp{transform-box:view-box;transform-origin:0 0;animation:fui-plot-spin var(--d,120s) linear infinite var(--dir,normal)}
@keyframes fui-plot-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.fui-plot .sp{animation:none}}
`;

/** Let an element that is not a FuiPlot use the paint classes. */
export function usePaint(el) {
  injectCSS('plot', CSS);
  el.classList.add('fui-plot');
}

export class FuiPlot extends FuiElement {
  static square = false;
  /** Size when the page gives none. */
  static box = 'width:100%;height:120px';
  mount() {
    injectCSS('plot', CSS);
    const C = this.constructor,
      tag = C.meta.tag;
    injectCSS(tag, `${tag}{${Object.hasOwn(C, 'box') || !C.square ? C.box : 'width:min(100%,260px);aspect-ratio:1'}}`);
    this.classList.add('fui-plot');
    if (!this.hasAttribute('role')) this.setAttribute('aria-hidden', 'true');
    this._ro = new ResizeObserver(() => {
      if (this.offsetWidth !== this._w || this.offsetHeight !== this._h) this.invalidate();
    });
    this._ro.observe(this);
    this.ready?.();
  }
  unmount() {
    this._ro?.disconnect();
    this._run?.();
    this._run = null;
    this._see?.stop();
    this._see = null;
    this.gone?.();
  }
  update() {
    const w = (this._w = this.offsetWidth),
      h = (this._h = this.offsetHeight);
    if (!w || !h) return;
    const { square, view } = this.constructor;
    const box = view || (square ? '-500 -500 1000 1000' : `0 0 ${w} ${h}`);
    if (this.draw) {
      const svg = node('svg', { viewBox: box, 'aria-hidden': 'true' });
      this.draw(svg, w, h);
      this.replaceChildren(svg);
    } else
      this.innerHTML = `<svg viewBox="${box}" aria-hidden="true">${square ? this.plot(1000, 1000) : this.plot(w, h)}</svg>`;
    this.drawn?.();
  }
  /** Redraw on the shared loop, at most fps times a second, while on screen. */
  runWhile(on, fn, fps = 24) {
    if (!on || still()) {
      this._run?.();
      this._run = null;
      return;
    }
    if (this._run) return;
    this._see ||= watchVisible(this);
    let last = 0;
    this._run = frame((t) => {
      if (this._see.on && t - last > 1000 / fps) {
        last = t;
        fn(t);
      }
    });
  }
}
/** Stroke width in drawing units, for lines that should scale with the piece. */
export const sw = (n) => `style="stroke-width:${+n.toFixed(2)};vector-effect:none"`;
export const f = (x) => +x.toFixed(2);
