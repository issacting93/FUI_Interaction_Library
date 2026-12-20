import { FuiElement, define, injectCSS } from '../core/base.js';
import { tokens, rgba } from '../core/theme.js';
import { frame } from '../core/loop.js';
import { watchVisible, wrap } from '../core/svg.js';

const CSS = `fui-heading-tape{display:block;width:100%;height:var(--fui-tape-height,84px);touch-action:pan-y;cursor:ew-resize;outline:none}fui-heading-tape:focus-visible{outline:2px solid var(--fui-signal);outline-offset:2px}fui-heading-tape canvas{width:100%;height:100%;display:block}`;
export class FuiHeadingTape extends FuiElement {
  static meta = {
    tag: 'fui-heading-tape', category: 'instrument',
    summary: 'A horizontal heading tape: ticks and cardinal letters slide under a fixed signal mark, with a barcode band along the bottom. Drag or use the arrow keys. Fires fui-input.',
    example: '<fui-heading-tape heading="312"></fui-heading-tape>',
    props: {
      heading: { type: 'number', min: 0, max: 359, step: 1, default: 0, summary: 'Current heading in degrees.' },
      auto: { type: 'boolean', default: false, summary: 'Drift slowly on its own.' },
    },
  };
  mount() {
    injectCSS('heading-tape', CSS); this.tabIndex = 0; this.setAttribute('role', 'slider'); this.setAttribute('aria-label', 'Heading'); this.setAttribute('aria-valuemin', 0); this.setAttribute('aria-valuemax', 359);
    this._cv = document.createElement('canvas'); this.append(this._cv); this._vis = watchVisible(this);
    this._ro = new ResizeObserver(() => { const d = Math.min(2, devicePixelRatio || 1); this._cv.width = Math.max(2, this.clientWidth * d); this._cv.height = Math.max(2, this.clientHeight * d); this.invalidate(); }); this._ro.observe(this);
    this.addEventListener('pointerdown', (e) => { this.setPointerCapture(e.pointerId); this._x = e.clientX; });
    this.addEventListener('pointermove', (e) => { if (this._x == null) return; this._set(this.get('heading') - (e.clientX - this._x) * .4); this._x = e.clientX; });
    this.addEventListener('pointerup', () => { this._x = null; });
    this.addEventListener('keydown', (e) => { const s = e.shiftKey ? 15 : 3; if (e.key === 'ArrowLeft') { e.preventDefault(); this._set(this.get('heading') - s); } if (e.key === 'ArrowRight') { e.preventDefault(); this._set(this.get('heading') + s); } });
    this._off = frame(() => { if (this._vis.on && this.get('auto') && this._x == null) { this._h = (this._h ?? this.get('heading')) + .12; this._v.heading = wrap(this._h); this.invalidate(); } });
  }
  unmount() { this._off?.(); this._ro?.disconnect(); this._vis?.stop(); }
  _set(v) { this._h = undefined; this.heading = Math.round(wrap(v)); this.emit('fui-input', { heading: this.get('heading') }); }
  propChanged() { this.invalidate(); } themeChanged() { this._c = null; }
  update() {
    const cv = this._cv, W = cv.width, H = cv.height; if (!W) return; const x = cv.getContext('2d'), c = this._c ||= tokens(this, { ink: 'ink', signal: 'signal' }), s = H / 84, hd = this.get('heading'), ppd = W / 90;
    x.clearRect(0, 0, W, H); x.fillStyle = rgba(c.ink); x.strokeStyle = rgba(c.ink); x.textAlign = 'center'; x.font = `${11 * s}px "IBM Plex Mono", monospace`;
    for (let d = Math.floor(hd - 46); d <= hd + 46; d++) { const px = W / 2 + (d - hd) * ppd, dd = wrap(d); if (dd % 5 === 0) { const L = dd % 15 === 0 ? 22 : 12; x.lineWidth = s; x.beginPath(); x.moveTo(px, 22 * s); x.lineTo(px, (22 + L) * s); x.stroke(); }
      if (dd % 45 === 0) x.fillText({ 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' }[dd], px, 16 * s); else if (dd % 15 === 0) { x.globalAlpha = .6; x.fillText(String(dd).padStart(3, '0'), px, 62 * s); x.globalAlpha = 1; } }
    for (let d = Math.floor(hd - 46) * 2; d <= (hd + 46) * 2; d++) { const px = W / 2 + (d / 2 - hd) * ppd, k = (Math.abs(d) * 2654435761 >>> 0) % 7; if (k < 3) continue; x.globalAlpha = .55; x.fillRect(px, 72 * s, (k - 2) * s, 8 * s); x.globalAlpha = 1; }
    x.fillStyle = rgba(c.signal); x.beginPath(); x.moveTo(W / 2, 20 * s); x.lineTo(W / 2 - 6 * s, 6 * s); x.lineTo(W / 2 + 6 * s, 6 * s); x.fill();
    this.setAttribute('aria-valuenow', hd);
  }
}
define(FuiHeadingTape);
