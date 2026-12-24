import { FuiElement, define, injectCSS } from '../core/base.js';
import { tokens, rgba } from '../core/theme.js';
import { frame, still } from '../core/loop.js';
import { rng, hash } from '../core/seed.js';
import { watchVisible } from '../core/svg.js';

const CSS = `fui-halo{display:block;width:var(--fui-halo-size,min(80vw,520px));aspect-ratio:1}fui-halo canvas{width:100%;height:100%;display:block}`;
const TAU = Math.PI * 2;
/** Smooth noise that wraps round the circle: `cells` lattice points per turn, a slow third axis. */
function noiser(seed, cells) {
  const r = rng(seed),
    K = 32,
    g = Array.from({ length: cells * K }, () => r() * 2 - 1);
  const at = (i, k) => g[(((i % cells) + cells) % cells) * K + (((k % K) + K) % K)],
    s = (t) => t * t * (3 - 2 * t);
  return (a, z) => {
    const u = (a / TAU) * cells,
      i = Math.floor(u),
      f = s(u - i),
      k = Math.floor(z),
      q = s(z - k);
    const l = (j) => at(i, j) * (1 - f) + at(i + 1, j) * f;
    return l(k) * (1 - q) + l(k + 1) * q;
  };
}
export class FuiHalo extends FuiElement {
  static drive = { prop: 'warp', from: 0, to: 1 };
  static meta = {
    tag: 'fui-halo',
    category: 'object',
    job: 'mood',
    summary:
      'A graphite halo: contour lines traced through a slow noise field, held in a ring between clean inner and outer rules, with a tick bezel. The centre stays clear for an object.',
    example: '<fui-halo contours="26"></fui-halo>',
    props: {
      contours: { type: 'number', min: 6, max: 60, step: 1, default: 26, summary: 'Contour lines in the band.' },
      warp: {
        type: 'number',
        min: 0,
        max: 1,
        step: 0.02,
        default: 0.55,
        summary: 'How far the contours wander from circles.',
      },
      inner: {
        type: 'number',
        min: 0.2,
        max: 0.8,
        step: 0.01,
        default: 0.5,
        summary: 'Inner edge of the band, as a share of the radius.',
      },
      seed: { type: 'string', default: 'FUI', summary: 'Seeds the field.' },
      drift: { type: 'number', min: 0, max: 3, step: 0.1, default: 1, summary: 'Speed the field moves. 0 freezes it.' },
    },
  };
  mount() {
    injectCSS('halo', CSS);
    this._cv = document.createElement('canvas');
    this._cv.setAttribute('aria-hidden', 'true');
    this.append(this._cv);
    this._vis = watchVisible(this);
    this._z = 0;
    this._ro = new ResizeObserver(() => {
      const d = Math.min(2, devicePixelRatio || 1),
        w = Math.max(2, Math.round(this.clientWidth * d));
      this._cv.width = this._cv.height = w;
      this._draw();
    });
    this._ro.observe(this);
    this._off = frame(() => {
      if (!this._vis.on || !this.get('drift')) return;
      this._z += 0.0025 * this.get('drift');
      this._draw();
    });
    if (still()) this._draw();
  }
  unmount() {
    this._off?.();
    this._ro?.disconnect();
    this._vis?.stop();
  }
  propChanged(n) {
    if (n === 'seed') this._n = null;
  }
  themeChanged() {
    this._c = null;
  }
  update() {
    this._draw();
  }
  _draw() {
    const cv = this._cv,
      W = cv.width;
    if (!W) return;
    const x = cv.getContext('2d'),
      c = (this._c ||= tokens(this, { ink: 'ink', signal: 'signal' })),
      s = W / 500,
      cx = W / 2,
      R = W * 0.47;
    const n = (this._n ||= [noiser(hash(this.get('seed')), 7), noiser(hash(this.get('seed')) ^ 0x9e37, 13)]);
    const C = this.get('contours'),
      wp = this.get('warp'),
      r0 = this.get('inner'),
      r1 = 0.84,
      z = this._z;
    x.clearRect(0, 0, W, W);
    x.lineCap = 'round';
    x.lineJoin = 'round';
    // bezel: outer rule and ticks
    x.strokeStyle = rgba(c.ink, 0.9);
    x.lineWidth = 1.2 * s;
    x.beginPath();
    x.arc(cx, cx, R, 0, TAU);
    x.stroke();
    for (let i = 0; i < 180; i++) {
      const a = (i / 180) * TAU,
        L = (i % 15 === 0 ? 12 : i % 5 === 0 ? 7 : 3.5) * s;
      x.lineWidth = (i % 15 === 0 ? 1.2 : 0.6) * s;
      x.beginPath();
      x.moveTo(cx + Math.cos(a) * (R - 3 * s), cx + Math.sin(a) * (R - 3 * s));
      x.lineTo(cx + Math.cos(a) * (R - 3 * s - L), cx + Math.sin(a) * (R - 3 * s - L));
      x.stroke();
    }
    // the band: contours fade in from the inner edge and out to the outer edge
    for (let i = 0; i < C; i++) {
      const t = i / (C - 1),
        base = r0 + (r1 - r0) * t,
        fade = Math.sin(Math.PI * t),
        amp = wp * (r1 - r0) * 0.55 * fade;
      x.strokeStyle = rgba(c.ink, 0.12 + 0.7 * fade);
      x.lineWidth = (i % 6 === 0 ? 1.3 : 0.55) * s;
      x.beginPath();
      for (let j = 0; j <= 360; j++) {
        const a = (j / 360) * TAU,
          d = n[0](a, z + t * 1.8) * 0.75 + n[1](a, z * 1.7 + t * 3) * 0.25,
          r = R * (base + d * amp);
        const px = cx + Math.cos(a) * r,
          py = cx + Math.sin(a) * r;
        j ? x.lineTo(px, py) : x.moveTo(px, py);
      }
      x.stroke();
    }
    // inner rule, dashed, and a clear centre with a small cross
    x.strokeStyle = rgba(c.ink, 0.55);
    x.lineWidth = 0.8 * s;
    x.setLineDash([2 * s, 5 * s]);
    x.beginPath();
    x.arc(cx, cx, R * (r0 - 0.04), 0, TAU);
    x.stroke();
    x.setLineDash([]);
    x.strokeStyle = rgba(c.ink, 0.6);
    x.beginPath();
    x.moveTo(cx - 10 * s, cx);
    x.lineTo(cx + 10 * s, cx);
    x.moveTo(cx, cx - 10 * s);
    x.lineTo(cx, cx + 10 * s);
    x.stroke();
    x.fillStyle = rgba(c.signal);
    x.beginPath();
    x.moveTo(cx, cx - R - 2 * s);
    x.lineTo(cx - 6 * s, cx - R - 12 * s);
    x.lineTo(cx + 6 * s, cx - R - 12 * s);
    x.fill();
  }
}
define(FuiHalo);
