import { FuiElement, define, injectCSS } from '../core/base.js';
import { tokens, rgba } from '../core/theme.js';
import { frame } from '../core/loop.js';
import { watchVisible, wrap } from '../core/svg.js';

const CSS = `fui-heading-tape{display:block;width:100%;height:var(--fui-tape-height,84px);touch-action:pan-y;cursor:ew-resize;outline:none}fui-heading-tape:focus-visible{outline:2px solid var(--fui-signal);outline-offset:2px}fui-heading-tape canvas{width:100%;height:100%;display:block}`;
export class FuiHeadingTape extends FuiElement {
  static drive = { prop: 'heading', from: 0, to: 359, snap: true };
  static meta = {
    tag: 'fui-heading-tape',
    category: 'instrument',
    job: 'read',
    summary:
      'A horizontal heading tape: ticks and cardinal letters slide under a fixed signal mark, with a barcode band along the bottom. Drag or use the arrow keys. Fires fui-input.',
    example: '<fui-heading-tape heading="312"></fui-heading-tape>',
    props: {
      heading: { type: 'number', min: 0, max: 359, step: 1, default: 0, summary: 'Current heading in degrees.' },
      auto: { type: 'boolean', default: false, summary: 'Drift slowly on its own.' },
    },
  };
  mount() {
    injectCSS('heading-tape', CSS);
    this.tabIndex = 0;
    this.setAttribute('role', 'slider');
    this.setAttribute('aria-label', 'Heading');
    this.setAttribute('aria-valuemin', 0);
    this.setAttribute('aria-valuemax', 359);
    this._cv = document.createElement('canvas');
    this.append(this._cv);
    this._vis = watchVisible(this);
    this._ro = new ResizeObserver(() => {
      const d = Math.min(2, devicePixelRatio || 1);
      this._cv.width = Math.max(2, this.clientWidth * d);
      this._cv.height = Math.max(2, this.clientHeight * d);
      this.invalidate();
    });
    this._ro.observe(this);
    this.addEventListener('pointerdown', (e) => {
      this.setPointerCapture(e.pointerId);
      this._x = e.clientX;
    });
    this.addEventListener('pointermove', (e) => {
      if (this._x == null) return;
      this._set(this.get('heading') - (e.clientX - this._x) * 0.4);
      this._x = e.clientX;
    });
    this.addEventListener('pointerup', () => {
      this._x = null;
    });
    this.addEventListener('keydown', (e) => {
      const s = e.shiftKey ? 15 : 3;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        this._set(this.get('heading') - s);
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        this._set(this.get('heading') + s);
      }
    });
    this._off = frame(() => {
      if (this._vis.on && this.get('auto') && this._x == null) {
        this._h = (this._h ?? this.get('heading')) + 0.12;
        this.put('heading', wrap(this._h));
      }
    });
  }
  unmount() {
    this._off?.();
    this._ro?.disconnect();
    this._vis?.stop();
  }
  _set(v) {
    this._h = undefined;
    this.heading = Math.round(wrap(v));
    this.emit('fui-input', { heading: this.get('heading') });
  }
  propChanged() {
    this.invalidate();
  }
  themeChanged() {
    this._c = null;
  }
  update() {
    const cv = this._cv,
      W = cv.width,
      H = cv.height;
    if (!W) return;
    const x = cv.getContext('2d'),
      c = (this._c ||= tokens(this, { ink: 'ink', signal: 'signal', surface: 'surface' })),
      s = H / 84,
      hd = this.get('heading'),
      ppd = W / 90,
      mid = W / 2;
    const CARD = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
    x.clearRect(0, 0, W, H);
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    // edge fade so the tape reads as a window onto a longer scale
    for (let d = Math.floor(hd - 46); d <= hd + 46; d++) {
      const px = mid + (d - hd) * ppd,
        dd = wrap(d),
        fade = Math.max(0, 1 - Math.abs(px - mid) / (W * 0.52));
      if (fade <= 0) continue;
      x.globalAlpha = fade;
      x.strokeStyle = rgba(c.ink);
      x.fillStyle = rgba(c.ink);
      if (dd % 5 === 0) {
        const L = dd % 15 === 0 ? 16 : 8;
        x.lineWidth = (dd % 15 === 0 ? 1.4 : 0.8) * s;
        x.beginPath();
        x.moveTo(px, 30 * s);
        x.lineTo(px, (30 + L) * s);
        x.stroke();
      }
      if (Math.abs(px - mid) > (CARD[dd] ? 44 : 34) * s) {
        if (CARD[dd]) {
          x.font = `600 ${13 * s}px "Chakra Petch", sans-serif`;
          x.fillText(CARD[dd], px, 16 * s);
        } else if (dd % 15 === 0) {
          x.font = `${9.5 * s}px "IBM Plex Mono", monospace`;
          x.globalAlpha = fade * 0.65;
          x.fillText(String(dd).padStart(3, '0'), px, 16 * s);
        }
      }
    }
    x.globalAlpha = 1;
    // barcode band: a fixed pattern per degree, so it scrolls with the tape
    for (let d = Math.floor(hd - 46) * 2; d <= (hd + 46) * 2; d++) {
      const px = mid + (d / 2 - hd) * ppd,
        k = (Math.imul(((d % 720) + 720) % 720, 2654435761) >>> 0) % 7,
        fade = Math.max(0, 1 - Math.abs(px - mid) / (W * 0.52));
      if (k < 3 || !fade) continue;
      x.globalAlpha = 0.5 * fade;
      x.fillStyle = rgba(c.ink);
      x.fillRect(px, 62 * s, (k - 2) * 0.9 * s, 10 * s);
    }
    x.globalAlpha = 1;
    // fixed index: a readout box over the centre and a signal hairline through the scale
    x.fillStyle = rgba(c.surface);
    x.strokeStyle = rgba(c.ink);
    x.lineWidth = s;
    x.fillRect(mid - 26 * s, 4 * s, 52 * s, 22 * s);
    x.strokeRect(mid - 26 * s, 4 * s, 52 * s, 22 * s);
    x.fillStyle = rgba(c.ink);
    x.font = `600 ${13 * s}px "IBM Plex Mono", monospace`;
    x.fillText(String(Math.round(hd)).padStart(3, '0'), mid, 15.5 * s);
    x.strokeStyle = rgba(c.signal);
    x.lineWidth = 1.6 * s;
    x.beginPath();
    x.moveTo(mid, 26 * s);
    x.lineTo(mid, 76 * s);
    x.stroke();
    x.fillStyle = rgba(c.signal);
    x.beginPath();
    x.moveTo(mid, 76 * s);
    x.lineTo(mid - 5 * s, 83 * s);
    x.lineTo(mid + 5 * s, 83 * s);
    x.fill();
    this.setAttribute('aria-valuenow', Math.round(hd));
  }
}
define(FuiHeadingTape);
