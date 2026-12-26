import { FuiElement, define, injectCSS } from '../core/base.js';
import { frame, still } from '../core/loop.js';
import { tokens } from '../core/theme.js';
import { watchVisible, clamp } from '../core/svg.js';
import { holoModel, MODELS } from '../gen/holo-models.js';
import { drawHolo } from './holo-engine.js';

const CSS = `
fui-holo{display:block;position:relative;width:var(--fui-holo-size,min(80vw,420px));aspect-ratio:1;outline:none;touch-action:pan-y;cursor:grab}
fui-holo:active{cursor:grabbing}
fui-holo:focus-visible{outline:2px solid var(--fui-signal);outline-offset:4px}
fui-holo canvas{display:block;width:100%;height:100%}
fui-holo[inert-holo]{pointer-events:none}
`;
/** Highlights lean toward the lead accent when it is a brighter tint of the ink; otherwise they stay pale. */
function warm({ ink, sig, pale }) {
  const len = (c) => Math.hypot(c[0], c[1], c[2]) || 1,
    like = (ink[0] * sig[0] + ink[1] * sig[1] + ink[2] * sig[2]) / len(ink) / len(sig),
    lift = sig[1] > ink[1] && like > 0.9 ? 0.5 : 0;
  return pale.map((q, i) => q * (1 - lift) + sig[i] * lift);
}
export class FuiHolo extends FuiElement {
  static drive = { prop: 'explode', from: 0, to: 1 };
  static meta = {
    tag: 'fui-holo',
    category: 'object',
    job: 'hero',
    summary:
      'A lit 3D hologram in the theme colours: a hauler section, a reactor, half a turbine, an optic, a talon craft or a chart plate. Show it solid, x-ray, wire or as points; pull it apart; cut it open. The seed changes the build. Drag or use the arrow keys to turn it.',
    example: '<fui-holo model="reactor" spin></fui-holo>',
    props: {
      model: { type: 'enum', options: Object.keys(MODELS), default: 'reactor', summary: 'Which machine.' },
      seed: { type: 'string', default: 'H1', heavy: true, summary: 'Moves plates, counts and proportions.' },
      look: { type: 'enum', options: ['solid', 'xray', 'wire', 'points'], default: 'solid', summary: 'How it is lit.' },
      yaw: {
        type: 'number',
        min: -180,
        max: 180,
        step: 1,
        default: 0,
        summary: 'Turn from its best view, in degrees.',
      },
      pitch: {
        type: 'number',
        min: -90,
        max: 90,
        step: 1,
        default: 0,
        summary: 'Tilt from its best view, in degrees.',
      },
      roll: { type: 'number', min: -180, max: 180, step: 1, default: 0, summary: 'Roll in the picture plane.' },
      zoom: { type: 'number', min: 0.4, max: 3, step: 0.05, default: 1, summary: 'Size in its box.' },
      explode: { type: 'number', min: 0, max: 1, step: 0.01, default: 0, summary: 'How far the parts fly out.' },
      cut: {
        type: 'number',
        min: 0,
        max: 1,
        step: 0.01,
        default: 1,
        summary: 'Section plane. 1 is whole; lower shows the inside, hatched.',
      },
      spin: { type: 'boolean', default: false, summary: 'Turn slowly.' },
      mirror: { type: 'boolean', default: false, summary: 'Flip it left to right, for matched pairs.' },
    },
  };
  mount() {
    injectCSS('holo', CSS);
    this.innerHTML = '<canvas aria-hidden="true"></canvas>';
    this._c = this.firstChild;
    this._yaw = 0;
    this._tilt = 0;
    if (!this.hasAttribute('inert-holo')) this.tabIndex = 0;
    this.setAttribute('role', 'img');
    this._ro = new ResizeObserver(() => this.invalidate());
    this._ro.observe(this);
    this._see = watchVisible(this);
    if (this._wired) return;
    this._wired = true;
    this.addEventListener('pointerdown', (e) => {
      const x = e.clientX,
        y = e.clientY,
        a = this._yaw,
        b = this._tilt;
      this.setPointerCapture(e.pointerId);
      this._drag = true;
      const mv = (q) => {
          this._yaw = a + (q.clientX - x) * 0.45;
          this._tilt = clamp(b + (q.clientY - y) * 0.3, -80, 80);
          this.invalidate();
        },
        up = () => {
          this._drag = false;
          this.removeEventListener('pointermove', mv);
        };
      this.addEventListener('pointermove', mv);
      this.addEventListener('pointerup', up, { once: true });
      this.addEventListener('pointercancel', up, { once: true });
    });
    this.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -6], ArrowDown: [0, 6] }[e.key];
      if (!d) return;
      e.preventDefault();
      this._yaw += d[0];
      this._tilt = clamp(this._tilt + d[1], -80, 80);
      this.invalidate();
    });
  }
  unmount() {
    this._ro.disconnect();
    this._see.stop();
    this._run?.();
    this._run = null;
  }
  update() {
    if (this.get('spin') && !still()) {
      let last = 0;
      this._run ||= frame((t) => {
        if (t - last < 32 || !this._see.on) return;
        if (!this._drag) this._yaw += Math.min(60, t - last) * 0.009;
        this._time = t / 1000;
        last = t;
        this.paint();
      });
    } else {
      this._run?.();
      this._run = null;
    }
    this.paint();
  }
  paint() {
    const w = this.offsetWidth,
      h = this.offsetHeight;
    if (!w || !h) return;
    const d = this.pixelRatio || Math.min(3, Math.max(1.5, devicePixelRatio || 1)),
      W = Math.round(w * d),
      H = Math.round(h * d),
      m = holoModel(this.get('model'), this.get('seed')),
      g = (n) => this.get(n),
      c = this._c;
    if (c.width !== W || c.height !== H) {
      c.width = W;
      c.height = H;
    }
    this.setAttribute('aria-label', `${m.label}, hologram`);
    const t = tokens(this, { ink: 'ink', pale: 'signal-3', sig: 'signal', deep: 'signal-2' }),
      u = (q, k = 1) => q.slice(0, 3).map((x) => (x / 255) * k),
      flip = g('mirror');
    c.style.transform = flip ? 'scaleX(-1)' : '';
    const okay = drawHolo(c.getContext('2d'), m, W, H, {
      yaw: m.view[0] + g('yaw') + (flip ? -1 : 1) * this._yaw,
      pitch: m.view[1] + g('pitch') + this._tilt,
      roll: g('roll'),
      zoom: m.view[2] * g('zoom'),
      explode: g('explode') * 0.9,
      cut: g('cut'),
      style: g('look'),
      deep: u(t.deep, 0.75),
      ink: u(t.ink, 0.94),
      hot: u(warm(t)),
      px: d,
      time: this._time || 0,
    });
    this.toggleAttribute('data-no-webgl', !okay);
  }
}
define(FuiHolo);
