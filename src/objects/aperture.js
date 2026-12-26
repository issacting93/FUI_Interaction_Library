import { FuiElement, define, injectCSS } from '../core/base.js';
import { tokens, rgba } from '../core/theme.js';
import { frame, still } from '../core/loop.js';
import { watchVisible } from '../core/svg.js';

const CSS = `fui-aperture{display:block;width:var(--fui-aperture-size,min(70vw,360px));aspect-ratio:1}fui-aperture canvas{width:100%;height:100%;display:block}`;
const TAU = Math.PI * 2,
  STOPS = ['1.4', '2', '2.8', '4', '5.6', '8', '11', '16'];
export class FuiAperture extends FuiElement {
  static drive = { prop: 'open', from: 0, to: 1 };
  static meta = {
    tag: 'fui-aperture',
    category: 'object',
    job: 'hero',
    summary:
      'A lens diaphragm: overlapping blades round a polygon opening, inside an f-stop bezel. It stays open at rest and stops down as the cursor comes close, as if looking back. Set open to drive it yourself.',
    example: '<fui-aperture blades="9"></fui-aperture>',
    props: {
      blades: { type: 'number', min: 5, max: 16, step: 1, default: 9, summary: 'Number of blades.' },
      open: {
        type: 'number',
        min: -1,
        max: 1,
        step: 0.01,
        default: -1,
        summary: 'How open, 0 to 1. -1 lets the cursor drive it.',
      },
      reach: {
        type: 'number',
        min: 0.2,
        max: 3,
        step: 0.05,
        default: 1.2,
        summary: 'How far away the cursor is felt, in widths of the element.',
      },
    },
  };
  mount() {
    injectCSS('aperture', CSS);
    this._cv = document.createElement('canvas');
    this._cv.setAttribute('role', 'img');
    this._cv.setAttribute('aria-label', 'Lens aperture');
    this.append(this._cv);
    this._vis = watchVisible(this);
    this._o = 0.9;
    this._near = 0;
    this._ro = new ResizeObserver(() => {
      const d = Math.min(2, devicePixelRatio || 1),
        w = Math.max(2, Math.round(this.clientWidth * d));
      this._cv.width = this._cv.height = w;
      this._draw();
    });
    this._ro.observe(this);
    this._mv = (e) => {
      const b = this.getBoundingClientRect(),
        d = Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) / b.width;
      this._near = Math.max(0, 1 - d / this.get('reach'));
    };
    addEventListener('pointermove', this._mv, { passive: true });
    this._off = frame(() => {
      if (!this._vis.on) return;
      const want = this.get('open') >= 0 ? this.get('open') : 0.92 - this._near * 0.8;
      if (Math.abs(want - this._o) < 0.001) return;
      this._o += (want - this._o) * 0.12;
      this._draw();
    });
    if (still()) this._draw();
  }
  unmount() {
    removeEventListener('pointermove', this._mv);
    this._off?.();
    this._ro?.disconnect();
    this._vis?.stop();
  }
  themeChanged() {
    this._c = null;
  }
  update() {
    if (this.get('open') >= 0) this._o = this.get('open');
    this._draw();
  }
  propChanged() {
    this.invalidate();
  }
  _draw() {
    const cv = this._cv,
      W = cv.width;
    if (!W) return;
    const x = cv.getContext('2d'),
      c = (this._c ||= tokens(this, { ink: 'ink', surface: 'surface', panel: 'panel', signal: 'signal' }));
    const N = this.get('blades'),
      s = W / 400,
      cx = W / 2,
      Rb = W * 0.47,
      R = W * 0.36,
      o = Math.max(0.04, Math.min(1, this._o)),
      hole = R * (0.1 + 0.82 * o),
      rot = (1 - o) * 1.1;
    x.clearRect(0, 0, W, W);
    x.lineJoin = 'round';
    // bezel with f-stops; the current stop is lit
    x.strokeStyle = rgba(c.ink);
    x.lineWidth = 1.2 * s;
    x.beginPath();
    x.arc(cx, cx, Rb, 0, TAU);
    x.stroke();
    x.lineWidth = 0.6 * s;
    x.beginPath();
    x.arc(cx, cx, R + 8 * s, 0, TAU);
    x.stroke();
    for (let i = 0; i < 120; i++) {
      const a = (i / 120) * TAU,
        L = (i % 10 === 0 ? 8 : 4) * s;
      x.beginPath();
      x.moveTo(cx + Math.cos(a) * (R + 8 * s), cx + Math.sin(a) * (R + 8 * s));
      x.lineTo(cx + Math.cos(a) * (R + 8 * s + L), cx + Math.sin(a) * (R + 8 * s + L));
      x.stroke();
    }
    const cur = Math.round((1 - o) * (STOPS.length - 1));
    x.font = `${10 * s}px "IBM Plex Mono", monospace`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    STOPS.forEach((t, i) => {
      const a = Math.PI * 1.2 + (i / (STOPS.length - 1)) * Math.PI * 0.6,
        rr = Rb - 13 * s;
      x.fillStyle = rgba(i === cur ? c.signal : c.ink, i === cur ? 1 : 0.55);
      x.fillText(t, cx + Math.cos(a) * rr, cx + Math.sin(a) * rr);
    });
    // blades: each is bounded by the outer ring and two edges of the opening polygon, drawn back to front
    x.save();
    x.beginPath();
    x.arc(cx, cx, R, 0, TAU);
    x.clip();
    const v = (k) => {
      const a = rot + (k / N) * TAU;
      return [cx + Math.cos(a) * hole, cx + Math.sin(a) * hole];
    };
    for (let k = 0; k < N; k++) {
      // a blade is the strip outside one edge of the opening, starting at its vertex and running past the ring
      const [ax, ay] = v(k),
        [bx, by] = v(k + 1),
        dx = bx - ax,
        dy = by - ay,
        L = Math.hypot(dx, dy),
        ux = dx / L,
        uy = dy / L;
      let nx = uy,
        ny = -ux;
      if (((ax + bx) / 2 - cx) * nx + ((ay + by) / 2 - cx) * ny < 0) {
        nx = -nx;
        ny = -ny;
      }
      const far = R * 3;
      x.beginPath();
      x.moveTo(ax - ux * L * 0.02, ay - uy * L * 0.02);
      x.lineTo(bx + ux * far, by + uy * far);
      x.lineTo(bx + ux * far + nx * far, by + uy * far + ny * far);
      x.lineTo(ax + nx * far, ay + ny * far);
      x.closePath();
      x.fillStyle = rgba(k % 2 ? c.panel : c.surface, 1);
      x.fill();
      x.strokeStyle = rgba(c.ink, 0.85);
      x.lineWidth = 0.9 * s;
      x.stroke();
      x.strokeStyle = rgba(c.ink, 0.22);
      x.lineWidth = 0.5 * s;
      x.beginPath();
      x.moveTo(ax + nx * 7 * s, ay + ny * 7 * s);
      x.lineTo(bx + ux * far + nx * 7 * s, by + uy * far + ny * 7 * s);
      x.stroke();
    }
    x.restore();
    x.strokeStyle = rgba(c.ink);
    x.lineWidth = 1 * s;
    x.beginPath();
    x.arc(cx, cx, R, 0, TAU);
    x.stroke();
    x.fillStyle = rgba(c.signal);
    x.beginPath();
    x.arc(cx, cx, 2.5 * s, 0, TAU);
    x.fill();
    x.fillStyle = rgba(c.ink, 0.7);
    x.font = `${9 * s}px "IBM Plex Mono", monospace`;
    x.fillText('f/' + STOPS[cur], cx, cx + Rb - 26 * s);
  }
}
define(FuiAperture);
