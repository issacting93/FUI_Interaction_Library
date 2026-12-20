import { FuiElement, define, injectCSS } from '../core/base.js';
import { tokens, rgba } from '../core/theme.js';
import { frame, still } from '../core/loop.js';
import { watchVisible } from '../core/svg.js';

const CSS = `fui-aperture{display:block;width:var(--fui-aperture-size,min(70vw,360px));aspect-ratio:1;touch-action:none}fui-aperture canvas{width:100%;height:100%;display:block}`;
export class FuiAperture extends FuiElement {
  static meta = {
    tag: 'fui-aperture', category: 'object',
    summary: 'A lens diaphragm of overlapping blades. It opens wide when nothing is near and stops down to a pinhole as the cursor comes close, as if it were looking back.',
    example: '<fui-aperture blades="9"></fui-aperture>',
    props: {
      blades: { type: 'number', min: 5, max: 16, step: 1, default: 9, summary: 'Number of blades.' },
      reach: { type: 'number', min: .2, max: 3, step: .05, default: 1.2, summary: 'How far away the cursor is felt, in widths of the element.' },
      twitch: { type: 'number', min: 0, max: 1, step: .05, default: .3, summary: 'Small random flutter of the blades.' },
    },
  };
  mount() {
    injectCSS('aperture', CSS); this._cv = document.createElement('canvas'); this._cv.setAttribute('aria-hidden', 'true'); this.append(this._cv); this._vis = watchVisible(this); this._o = 1; this._near = 0;
    this._ro = new ResizeObserver(() => { const d = Math.min(2, devicePixelRatio || 1), w = Math.max(2, Math.round(this.clientWidth * d)); this._cv.width = this._cv.height = w; this._draw(0); }); this._ro.observe(this);
    this._mv = (e) => { const b = this.getBoundingClientRect(), d = Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) / b.width; this._near = Math.max(0, 1 - d / this.get('reach')); }; addEventListener('pointermove', this._mv, { passive: true });
    this._off = frame((t) => { if (!this._vis.on) return; this._o += ((1 - this._near * .88) - this._o) * .1; this._draw(t); }); if (still()) this._draw(0);
  }
  unmount() { removeEventListener('pointermove', this._mv); this._off?.(); this._ro?.disconnect(); this._vis?.stop(); }
  themeChanged() { this._c = null; } update() { this._draw(0); }
  _draw(t) {
    const cv = this._cv, W = cv.width; if (!W) return; const x = cv.getContext('2d'), c = this._c ||= tokens(this, { ink: 'ink', surface: 'surface', signal: 'signal' }), N = this.get('blades'), R = W * .44, cx = W / 2, open = this._o, tw = this.get('twitch');
    x.clearRect(0, 0, W, W); x.lineWidth = W / 300; x.strokeStyle = rgba(c.ink); x.fillStyle = rgba(c.ink, .06);
    x.beginPath(); x.arc(cx, cx, R, 0, 7); x.stroke(); x.beginPath(); x.arc(cx, cx, R * .93, 0, 7); x.stroke();
    for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2 + (1 - open) * .9 + Math.sin(t * .002 + i) * tw * .02, r0 = R * .9, hole = R * .08 + R * .62 * open;
      const p = (rr, aa) => [cx + Math.cos(aa) * rr, cx + Math.sin(aa) * rr];
      const a0 = p(r0, a - .1), a1 = p(r0, a + Math.PI * 2 / N + .25), tip = p(hole, a + Math.PI / 2.4 + (1 - open) * .4);
      x.beginPath(); x.moveTo(...a0); x.quadraticCurveTo(...p(r0 * .55, a + .5), ...tip); x.lineTo(...a1); x.closePath(); x.fill(); x.stroke();
    }
    x.fillStyle = rgba(c.signal); x.beginPath(); x.arc(cx, cx, Math.max(2, R * .03), 0, 7); x.fill();
  }
}
define(FuiAperture);
