import { FuiElement, define, injectCSS } from '../core/base.js';
import { tokens, rgba } from '../core/theme.js';
import { frame, still } from '../core/loop.js';
import { rng, hash } from '../core/seed.js';
import { watchVisible } from '../core/svg.js';

const CSS = `fui-halo{display:block;width:var(--fui-halo-size,min(80vw,520px));aspect-ratio:1}fui-halo canvas{width:100%;height:100%;display:block}`;
/** Smooth value noise on a circle (periodic in angle) with a slow third axis. */
function noiser(seed) { const r = rng(seed), g = Array.from({ length: 64 * 16 }, () => r()), at = (i, k) => g[((i % 64 + 64) % 64) * 16 + ((k % 16) + 16) % 16], s = (t) => t * t * (3 - 2 * t); return (a, z) => { const u = a * 64 / (Math.PI * 2), i = Math.floor(u), f = s(u - i), k = Math.floor(z), q = s(z - k); const l = (j) => at(i, j) * (1 - f) + at(i + 1, j) * f; return l(k) * (1 - q) + l(k + 1) * q; }; }
export class FuiHalo extends FuiElement {
  static meta = {
    tag: 'fui-halo', category: 'object',
    summary: 'Concentric rings and contour lines traced through a warped noise field, faded to the outside like a graphite halo. The field drifts slowly.',
    example: '<fui-halo rings="5" contours="22"></fui-halo>',
    props: {
      rings: { type: 'number', min: 0, max: 12, step: 1, default: 5, summary: 'Clean concentric rings.' },
      contours: { type: 'number', min: 4, max: 48, step: 1, default: 22, summary: 'Noise contour lines.' },
      warp: { type: 'number', min: 0, max: 1, step: .02, default: .5, summary: 'How far the contours depart from circles.' },
      seed: { type: 'string', default: 'FUI', summary: 'Seeds the noise.' },
      drift: { type: 'number', min: 0, max: 3, step: .1, default: 1, summary: 'Speed the field moves. 0 freezes it.' },
    },
  };
  mount() {
    injectCSS('halo', CSS); this._cv = document.createElement('canvas'); this._cv.setAttribute('aria-hidden', 'true'); this.append(this._cv); this._vis = watchVisible(this); this._z = 0;
    this._ro = new ResizeObserver(() => { const d = Math.min(2, devicePixelRatio || 1), w = Math.max(2, Math.round(this.clientWidth * d)); this._cv.width = this._cv.height = w; this._draw(); }); this._ro.observe(this);
    this._off = frame((t) => { if (!this._vis.on || !this.get('drift')) return; this._z += .004 * this.get('drift'); this._draw(); }); if (still()) this._draw();
  }
  unmount() { this._off?.(); this._ro?.disconnect(); this._vis?.stop(); }
  propChanged(n) { if (n === 'seed') this._n = null; } themeChanged() { this._c = null; } update() { this._draw(); }
  _draw() {
    const cv = this._cv, W = cv.width; if (!W) return; const x = cv.getContext('2d'), c = this._c ||= tokens(this, { ink: 'ink', signal: 'signal' }), n = this._n ||= noiser(hash(this.get('seed'))), cx = W / 2, R = W * .46, s = W / 500, C = this.get('contours'), wp = this.get('warp'), z = this._z;
    x.clearRect(0, 0, W, W); x.lineWidth = s * .8;
    for (let k = 0; k < this.get('rings'); k++) { x.strokeStyle = rgba(c.ink, .55 - k * .06); x.beginPath(); x.arc(cx, cx, R * (1 - k * .045), 0, 7); x.stroke(); }
    for (let i = 0; i < C; i++) {
      const base = .12 + .72 * i / C, fade = 1 - Math.pow(i / C, 2.2) * .7; x.strokeStyle = rgba(c.ink, .75 * fade); x.lineWidth = s * (i % 5 === 0 ? 1.4 : .7); x.beginPath();
      for (let j = 0; j <= 180; j++) { const a = j / 180 * Math.PI * 2, d = (n(a, z + i * .35) - .5) * 2 * wp * .22 + (n(a * 2 % (Math.PI * 2), z * .6 + i * .1) - .5) * wp * .1, r = R * (base + d) ; j ? x.lineTo(cx + Math.cos(a) * r, cx + Math.sin(a) * r) : x.moveTo(cx + Math.cos(a) * r, cx + Math.sin(a) * r); }
      x.closePath(); x.stroke();
    }
    x.fillStyle = rgba(c.signal); x.beginPath(); x.arc(cx, cx, 3 * s, 0, 7); x.fill();
  }
}
define(FuiHalo);
