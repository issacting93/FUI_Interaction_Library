import { FuiElement, define, injectCSS } from '../core/base.js';
import { tokens, rgba } from '../core/theme.js';
import { frame, still } from '../core/loop.js';
import { rng } from '../core/seed.js';

const NOISE =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .55 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")";
const CSS = `
fui-atmosphere{position:absolute;inset:0;pointer-events:none;z-index:6;display:block;overflow:hidden}
fui-atmosphere canvas{position:absolute;inset:0;width:100%;height:100%}
fui-atmosphere[kind=grain]{background-image:${NOISE};opacity:calc(var(--fui-grain-opacity)*var(--fui-atmos-intensity,1));mix-blend-mode:var(--fui-grain-blend)}
fui-atmosphere[kind=scan]{background:repeating-linear-gradient(0deg,rgba(0,0,0,.5) 0 1px,transparent 1px 3px);opacity:calc((.1 + var(--fui-scanline-opacity))*var(--fui-atmos-intensity,1))}
fui-atmosphere[kind=sweep]::before{content:"";position:absolute;left:0;right:0;height:22%;top:-22%;background:linear-gradient(180deg,transparent,var(--fui-signal),transparent);opacity:calc(.14*var(--fui-atmos-intensity,1));animation:fui-sweep 7s linear infinite}
fui-atmosphere[kind=ink]{mix-blend-mode:multiply;background:radial-gradient(ellipse at 50% 46%,transparent 60%,rgba(0,0,0,calc(.08*var(--fui-atmos-intensity,1))) 100%),repeating-linear-gradient(0deg,rgba(0,0,0,calc(.28*var(--fui-atmos-intensity,1))) 0 1px,transparent 1px 3px)}
/* The ink wash: photographs and video print as greyscale ink on the paper. Opt in with data-fui-ink on any ancestor. */
[data-fui-ink] img,[data-fui-ink] video{filter:grayscale(1) contrast(1.1);mix-blend-mode:multiply}
[data-fui-ink] .fui-invert img,[data-fui-ink] .fui-invert video{filter:grayscale(1) invert(1) contrast(1.25)}
@keyframes fui-sweep{to{transform:translateY(560%)}}
@media (prefers-reduced-motion:reduce){fui-atmosphere[kind=sweep]::before{animation:none;top:40%}}
`;
export class FuiAtmosphere extends FuiElement {
  static meta = {
    tag: 'fui-atmosphere',
    category: 'atmosphere',
    job: 'mood',
    summary:
      'An effect layer over a scene: rain, dust, grain, scanlines, a sweep, slow contour lines, or the ink wash (a vignette and inverted scan that multiply into the paper, with data-fui-ink to print photographs as greyscale ink). It reads the theme for colour and defines none of its own.',
    example:
      '<div style="position:relative;height:260px;background:var(--fui-surface)"><fui-atmosphere kind="rain"></fui-atmosphere></div>',
    props: {
      kind: {
        type: 'enum',
        options: ['rain', 'dust', 'grain', 'scan', 'sweep', 'ink', 'contours'],
        default: 'grain',
        summary: 'Which effect.',
      },
      intensity: { type: 'number', min: 0.2, max: 2, step: 0.05, default: 1, summary: 'How strong.' },
    },
  };
  mount() {
    injectCSS('atmosphere', CSS);
    this._build();
  }
  unmount() {
    this._off?.();
    this._ro?.disconnect();
  }
  propChanged(n) {
    if (!this.isConnected) return;
    if (n === 'kind') this._build();
    this.style.setProperty('--fui-atmos-intensity', this.get('intensity'));
  }
  themeChanged() {
    this._c = null;
  }
  /** Drifting contour lines and a turning ring of binary, drawn at about ten frames a second. */
  _contours() {
    const cv = document.createElement('canvas');
    this.append(cv);
    const x = cv.getContext('2d'),
      r = rng(7),
      waves = Array.from({ length: 5 }, (_, i) => [i + 2, r() * 6.28, 0.5 + r()]),
      bits = Array.from({ length: 96 }, () => (r() > 0.5 ? '1' : '0'));
    let last = -1e9;
    const draw = (ms) => {
      if (ms - last < 95 && ms) return;
      last = ms;
      const d = Math.min(1.5, devicePixelRatio || 1),
        W = this.clientWidth,
        H = this.clientHeight,
        t = ms * 0.00006,
        I = this.get('intensity');
      if (!W) return;
      if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) {
        cv.width = Math.round(W * d);
        cv.height = Math.round(H * d);
      }
      this._c ||= tokens(this, { ink: 'ink', signal: 'signal' });
      x.setTransform(d, 0, 0, d, 0, 0);
      x.clearRect(0, 0, W, H);
      const cx = W / 2,
        cy = H * 0.46,
        R = Math.min(W, H) * 0.5;
      for (let i = 0; i < 7; i++) {
        x.strokeStyle = rgba(this._c.ink, (0.07 + (i % 3 === 0 ? 0.1 : 0)) * I);
        x.lineWidth = 1;
        x.beginPath();
        for (let j = 0; j <= 180; j++) {
          const a = (j / 180) * Math.PI * 2;
          let w = 0;
          for (const [k, p, v] of waves) w += Math.sin(a * k + p + t * v * 6 + i * 0.35) / k;
          const q = R * (0.78 + i * 0.06 + w * 0.16);
          x[j ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * q, cy + Math.sin(a) * q);
        }
        x.stroke();
      }
      x.fillStyle = rgba(this._c.ink, 0.2 * I);
      x.font = `${Math.max(11, R * 0.036)}px ui-monospace,monospace`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      bits.forEach((b, i) => {
        const a = (i / 96) * Math.PI * 2 + t;
        if (i % 24 < 5) return;
        x.save();
        x.translate(cx + Math.cos(a) * R * 1.22, cy + Math.sin(a) * R * 1.22);
        x.rotate(a + Math.PI / 2);
        x.fillText(b, 0, 0);
        x.restore();
      });
    };
    this._ro = new ResizeObserver(() => draw(0));
    this._ro.observe(this);
    this._off = frame(draw);
  }
  _build() {
    this._off?.();
    this._ro?.disconnect();
    this.innerHTML = '';
    this.setAttribute('aria-hidden', 'true');
    this.style.setProperty('--fui-atmos-intensity', this.get('intensity'));
    const k = this.get('kind');
    if (k === 'contours') {
      this._contours();
      return;
    }
    if (k !== 'rain' && k !== 'dust') return;
    const cv = document.createElement('canvas');
    this.append(cv);
    const x = cv.getContext('2d');
    let W = 0,
      H = 0,
      ps = [];
    const size = () => {
      const d = Math.min(2, devicePixelRatio || 1);
      W = cv.width = Math.max(2, this.clientWidth * d);
      H = cv.height = Math.max(2, this.clientHeight * d);
      const n = Math.round(Math.min(k === 'rain' ? 320 : 120, (W * H) / 5200));
      const r = rng(k === 'rain' ? 7 : 11);
      ps = [];
      for (let i = 0; i < n; i++) {
        const z = 0.25 + r() * 0.75;
        ps.push({
          x: r() * W,
          y: r() * H,
          z,
          l: (10 + r() * 26) * z * d,
          v: (k === 'rain' ? 9 + r() * 10 : 0.2 + r() * 0.6) * z * d,
          ph: r() * 6,
        });
      }
    };
    this._ro = new ResizeObserver(() => {
      size();
      draw(0);
    });
    this._ro.observe(this);
    size();
    const draw = (t) => {
      this._c ||= tokens(this, { ink: 'ink', signal: 'signal' });
      const I = this.get('intensity'),
        d = Math.min(2, devicePixelRatio || 1);
      x.clearRect(0, 0, W, H);
      x.lineCap = 'round';
      for (const p of ps) {
        if (k === 'rain') {
          if (!still()) {
            p.y += p.v;
            p.x += p.v * 0.18;
            if (p.y > H) {
              p.y = -p.l;
              p.x = Math.random() * W * 1.1 - W * 0.1;
            }
          }
          x.strokeStyle = rgba(p.z > 0.7 ? this._c.signal : this._c.ink, (0.08 + p.z * 0.16) * I);
          x.lineWidth = p.z * 1.2 * d;
          x.beginPath();
          x.moveTo(p.x, p.y);
          x.lineTo(p.x - p.l * 0.18, p.y - p.l);
          x.stroke();
        } else {
          if (!still()) {
            p.y -= p.v;
            p.x += Math.sin(t * 0.0004 + p.ph) * 0.3;
            if (p.y < 0) {
              p.y = H;
              p.x = Math.random() * W;
            }
          }
          x.fillStyle = rgba(p.z > 0.6 ? this._c.signal : this._c.ink, (0.15 + p.z * 0.35) * I);
          x.beginPath();
          x.arc(p.x, p.y, (0.6 + p.z * 1.6) * d, 0, 7);
          x.fill();
        }
      }
    };
    this._off = frame(draw);
    if (still()) draw(0);
  }
}
define(FuiAtmosphere);
