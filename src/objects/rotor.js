import { FuiElement, define, injectCSS } from '../core/base.js';
import { frame, still } from '../core/loop.js';
import { tokens, rgba } from '../core/theme.js';
import { watchVisible, TAU, clamp } from '../core/svg.js';
import { seed } from '../core/seed.js';

const CSS = `
fui-rotor{display:block;position:relative;width:var(--fui-rotor-width,min(92vw,720px));aspect-ratio:var(--fui-rotor-ratio,16/9);overflow:hidden;outline:none;cursor:pointer}
fui-rotor:focus-visible{outline:2px solid var(--fui-signal);outline-offset:4px}
fui-rotor canvas{display:block;width:100%;height:100%}`;
const COUNT = 14,
  LOBE = 0.115,
  CORNER = 1 + LOBE - 0.045;

/** The frames, deepest first: how far out each reaches, how close it is to the viewer (0 is the far end), and how far it is turned. */
const FRAMES = Array.from({ length: COUNT }, (_, i) => ({
  i,
  R: 42 * 1.275 ** i,
  z: (i / (COUNT - 1)) ** 2.4,
  turn: 0.16 * i - 0.35,
}));

/** The rounded three-cornered outline, at radius R, moved out by u. The corners sit at 0, 120 and 240 degrees. */
const point = (t, R, u = 0) => {
  const r = R * (1 + LOBE * Math.cos(3 * t)),
    d = -3 * R * LOBE * Math.sin(3 * t),
    c = Math.cos(t),
    s = Math.sin(t),
    nx = d * s + r * c,
    ny = r * s - d * c,
    l = Math.hypot(nx, ny) || 1;
  return [r * c + (nx / l) * u, r * s + (ny / l) * u];
};
const run = (x, R, u, t0, t1) => {
  const n = Math.max(2, Math.ceil((t1 - t0) * 24));
  for (let k = 0; k <= n; k++) x.lineTo(...point(t0 + ((t1 - t0) * k) / n, R, u));
};
/** A line that follows the outline. */
const line = (x, R, u, w, color, t0 = 0, t1 = TAU) => {
  x.beginPath();
  run(x, R, u, t0, t1);
  if (t1 - t0 >= TAU) x.closePath();
  x.lineWidth = w;
  x.strokeStyle = color;
  x.stroke();
};
/** A piece of the frame, from u0 to u1 across it and t0 to t1 along it. */
const piece = (x, R, u0, u1, t0, t1, fill, edge, w = 1) => {
  const n = Math.max(2, Math.ceil((t1 - t0) * 24));
  x.beginPath();
  run(x, R, u1, t0, t1);
  for (let k = n; k >= 0; k--) x.lineTo(...point(t0 + ((t1 - t0) * k) / n, R, u0));
  x.closePath();
  if (fill) {
    x.fillStyle = fill;
    x.fill();
  }
  if (edge) {
    x.lineWidth = w;
    x.strokeStyle = edge;
    x.stroke();
  }
};
const ticks = (x, R, u0, u1, t0, t1, n, w, color) => {
  x.beginPath();
  for (let k = 0; k <= n; k++) {
    const t = t0 + ((t1 - t0) * k) / n;
    x.moveTo(...point(t, R, u0));
    x.lineTo(...point(t, R, u1));
  }
  x.lineWidth = w;
  x.strokeStyle = color;
  x.stroke();
};

/** One frame: a channelled ring, a knuckle at each corner, and what the seed hangs on its sides. */
function drawFrame(x, c, r, { R, i }) {
  const w = R * 0.125,
    fine = Math.max(0.9, R * 0.0042),
    ink = (a) => rgba(c.ink, a);
  piece(x, R, -w, 0, 0, TAU, ink(0.1));
  line(x, R, 0, fine * 1.8, ink(0.85));
  line(x, R, -w * 0.26, fine, ink(0.4));
  line(x, R, -w * 0.68, fine, ink(0.4));
  line(x, R, -w, w * 0.12, ink(0.55));
  for (let k = 0; k < 3; k++) {
    const corner = (k * TAU) / 3,
      side = corner + TAU / 6;
    // studs in the channel, and a comb outside on every third frame
    ticks(x, R, -w * 0.6, -w * 0.34, side - 0.72, side + 0.72, 14 + (i % 3) * 8, fine * 1.5, ink(0.5));
    if (i % 3 === 1) ticks(x, R, w * 0.08, w * 0.26, side - 0.62, side + 0.62, 48, fine, ink(0.55));
    // plates along the side, some hatched, some solid
    let t = side - 0.6;
    while (t < side + 0.46) {
      const l = 0.05 + r() * 0.2,
        kind = r();
      if (kind < 0.24) piece(x, R, -w * 0.66, -w * 0.28, t, t + l, ink(0.5));
      else if (kind < 0.44) ticks(x, R, -w * 0.66, -w * 0.28, t, t + l, Math.ceil(l * 90), fine * 1.2, ink(0.6));
      t += l + 0.03 + r() * 0.12;
    }
    // now and then a carriage rides the frame
    if (r() < 0.55) {
      const q = side + (r() - 0.5) * 0.7,
        h = 0.07 + r() * 0.08;
      x.save();
      x.globalCompositeOperation = 'destination-out';
      piece(x, R, -w * 1.12, w * 0.34, q - h, q + h, '#000');
      x.restore();
      piece(x, R, -w * 1.12, w * 0.34, q - h, q + h, ink(0.16), ink(0.9), fine * 1.5);
      for (let j = 0; j < 4; j++) {
        const e = q + (j - 1.5) * h * 0.42;
        piece(x, R, -w * 0.82, w * 0.06, e - h * 0.11, e + h * 0.11, j ? ink(0.6) : rgba(c.hot, 0.95));
      }
    }
    // a wire carried outside, clipped to the frame at both ends
    line(x, R, w * 0.62, fine * 1.3, ink(0.45), side - 0.56, side + 0.56);
    for (const e of [-0.56, 0.56]) ticks(x, R, 0, w * 0.72, side + e, side + e, 1, fine * 2.4, ink(0.6));
    // the knuckle
    x.save();
    x.globalCompositeOperation = 'destination-out';
    piece(x, R, -w * 1.2, w * 0.2, corner - 0.16, corner + 0.16, '#000');
    x.restore();
    piece(x, R, -w * 1.2, w * 0.2, corner - 0.16, corner + 0.16, ink(0.3), ink(0.95), fine * 1.8);
    piece(x, R, -w * 0.86, -w * 0.12, corner - 0.095, corner + 0.095, ink(0.28), ink(0.6), fine);
    piece(x, R, -w * 0.64, -w * 0.34, corner - 0.028, corner + 0.028, rgba(c.hot, 1));
  }
}
/** The same frame's light: its inner edge, broken at the corners. */
function drawLight(x, c, r, { R }) {
  const w = R * 0.125;
  for (let k = 0; k < 3; k++) {
    const side = ((k + 0.5) * TAU) / 3;
    line(x, R, -w * 0.9, w * 0.62, rgba(c.hot, 0.14), side - 0.84, side + 0.84);
    line(x, R, -w * 0.96, w * 0.26, rgba(c.hot, 1), side - 0.84, side + 0.84);
  }
}

export class FuiRotor extends FuiElement {
  static drive = { prop: 'number', from: 0, to: 99, snap: true };
  static meta = {
    tag: 'fui-rotor',
    category: 'object',
    job: 'hero',
    summary:
      'A twisting well seen from its mouth: fourteen three-lobed frames, each turned a little further than the last, sharp at the bottom and out of focus toward the viewer. Light climbs the frames as number rises. Moving the pointer shifts the depths, and changing number twists the well.',
    example: '<fui-rotor number="55" spin></fui-rotor>',
    props: {
      number: { type: 'number', min: 0, max: 99, step: 1, default: 55, summary: 'How far up the light has climbed.' },
      seed: { type: 'string', default: 'R1', heavy: true, summary: 'What hangs on each frame.' },
      focus: {
        type: 'number',
        min: 0,
        max: 1,
        step: 0.01,
        default: 0,
        summary: 'Which depth is sharp, 0 the bottom to 1 the nearest frame.',
      },
      blur: { type: 'number', min: 0, max: 2, step: 0.05, default: 1, summary: 'How soft the rest gets.' },
      zoom: { type: 'number', min: 0.4, max: 2, step: 0.05, default: 1, summary: 'Size.' },
      spin: { type: 'boolean', default: false, summary: 'Turn the well slowly, with a wave running up the twist.' },
    },
  };
  mount() {
    injectCSS('rotor', CSS);
    this.innerHTML = '<canvas aria-hidden="true"></canvas>';
    this.tabIndex = 0;
    this.setAttribute('role', 'img');
    this._ro = new ResizeObserver(() => this.invalidate());
    this._ro.observe(this);
    this._see = watchVisible(this);
    this._p = [0, 0];
    this._q = 0;
    this._to = [0, 0];
    this._kick = 0;
    this._kv = 0;
    this._tm ||= 0;
    this._lv = this.get('number') / 99;
    if (this._wired) return;
    this._wired = true;
    this.addEventListener('pointermove', (e) => {
      const b = this.getBoundingClientRect();
      this._to = [(e.clientX - b.left) / b.width - 0.5, (e.clientY - b.top) / b.height - 0.5];
      this.wake();
    });
    this.addEventListener('pointerleave', () => {
      this._to = [0, 0];
      this.wake();
    });
    const step = (d) => {
      this.number = (this.get('number') + d * 7 + 100) % 100;
      this.emit('fui-input', { number: this.get('number') });
    };
    this.addEventListener('click', () => step(1));
    this.addEventListener('keydown', (e) => {
      const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
      if (d) {
        e.preventDefault();
        step(d);
      }
    });
  }
  unmount() {
    this._ro.disconnect();
    this._see.stop();
    this._run?.();
    this._run = null;
    this._tex = null;
  }
  themeChanged() {
    this._tex = null;
  }
  propChanged(n) {
    if (['seed', 'blur', 'focus'].includes(n)) this._tex = null;
    if (n !== 'number') return;
    if (this._tex && !still() && !this.pixelRatio) {
      this._kv += 0.05;
      this.wake();
    } else this._lv = this.get('number') / 99;
  }
  update() {
    this.setAttribute('aria-label', `Deep rotor, light at ${this.get('number')} of 99`);
    this.paint();
    if (this.get('spin')) this.wake();
  }
  wake() {
    if (still()) return;
    let last = 0;
    this._run ||= frame((t) => {
      const dt = last ? Math.min(60, t - last) : 16;
      last = t;
      if (!this._see.on) return;
      const sp = this.get('spin');
      if (sp) this._tm += dt / 1000;
      this._kick += this._kv;
      this._kv *= 0.88;
      this._kick *= 0.97;
      const lv = this.get('number') / 99;
      this._lv += (lv - this._lv) * 0.12;
      for (const i of [0, 1]) this._p[i] += (this._to[i] - this._p[i]) * 0.08;
      this.paint();
      if (
        !sp &&
        this._kick < 0.001 &&
        Math.abs(lv - this._lv) < 0.002 &&
        Math.abs(this._to[0] - this._p[0]) + Math.abs(this._to[1] - this._p[1]) < 0.002
      ) {
        this._run();
        this._run = null;
        this._lv = lv;
        this.paint();
      }
    });
  }
  /** Each frame and its light are painted once, at the resolution their blur allows, then only turned. */
  textures(S) {
    const c = tokens(this, { ink: 'ink', hot: 'signal-3', sf: 'surface' }),
      sd = this.get('seed'),
      fc = this.get('focus'),
      bl = this.get('blur');
    return FRAMES.map((L) => {
      const px = Math.abs(L.z - fc) * 10 * bl,
        half = L.R * 1.24,
        res = Math.min(S, S / Math.max(1, (px * S) / 2.2), ((this.pixelRatio > 2 ? 2600 : 1500) / half / 2) * 1.6),
        n = Math.max(8, Math.ceil(half * 2 * res)),
        sheet = () => {
          const cv = document.createElement('canvas');
          cv.width = cv.height = n;
          return [cv, cv.getContext('2d')];
        },
        bake = (draw) => {
          const [cv, x] = sheet();
          x.setTransform(res, 0, 0, res, n / 2, n / 2);
          draw(x, c, seed(sd + L.i), L);
          if (px * res <= 0.4) return cv;
          // a few half-pixel offsets add up to a soft disc, on any browser
          const [out, y] = sheet(),
            k = 16;
          y.globalCompositeOperation = 'lighter';
          y.globalAlpha = 1 / k;
          for (let i = 0; i < k; i++) {
            const q = Math.sqrt((i + 0.5) / k) * px * res,
              a = i * 2.39996;
            y.drawImage(cv, q * Math.cos(a), q * Math.sin(a));
          }
          return out;
        };
      return { ...L, half, cv: bake(drawFrame), lit: bake(drawLight), c };
    });
  }
  paint() {
    const w = this.offsetWidth,
      h = this.offsetHeight;
    if (!w || !h) return;
    const d = this.pixelRatio || Math.min(2.5, Math.max(1.25, devicePixelRatio || 1)),
      W = Math.round(w * d),
      H = Math.round(h * d),
      cv = this.firstChild;
    if (cv.width !== W || cv.height !== H) {
      cv.width = W;
      cv.height = H;
      this._tex = null;
    }
    const S = (Math.max(H, W * 0.5) / 900) * this.get('zoom');
    if (!this._tex || this._S !== S) {
      this._S = S;
      this._tex = this.textures(S);
    }
    const x = cv.getContext('2d'),
      c = this._tex[0].c,
      [px, py] = this._p;
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, W, H);
    const cx = W / 2,
      cy = H * 0.47,
      fog = x.createRadialGradient(cx, cy, 0, cx, cy, W * 0.55);
    fog.addColorStop(0, rgba(c.ink, 0.1));
    fog.addColorStop(0.45, rgba(c.ink, 0.045));
    fog.addColorStop(1, rgba(c.ink, 0));
    x.fillStyle = fog;
    x.fillRect(0, 0, W, H);
    const at = this._tex.map((L) => {
      const k = (L.z * 90 + 12) * S,
        wave = this.get('spin') ? 0.09 * Math.sin(this._tm * 0.5 - L.i * 0.45) : 0;
      return {
        x: cx - px * k,
        y: cy - py * k,
        a: L.turn + this._tm * 0.04 + wave + this._kick * (1 - L.i / COUNT),
      };
    });
    // three cords run up the corners
    for (let i = 0; i < COUNT - 1; i++) {
      const A = at[i],
        B = at[i + 1],
        Ra = FRAMES[i].R * CORNER * S,
        Rb = FRAMES[i + 1].R * CORNER * S;
      x.beginPath();
      for (let k = 0; k < 3; k++)
        for (const o of [-0.05, 0.05]) {
          const t = (k * TAU) / 3 + o;
          x.moveTo(A.x + Ra * Math.cos(A.a + t), A.y + Ra * Math.sin(A.a + t));
          x.lineTo(B.x + Rb * Math.cos(B.a + t), B.y + Rb * Math.sin(B.a + t));
        }
      x.lineWidth = Math.max(1, FRAMES[i].R * 0.012 * S);
      x.strokeStyle = rgba(c.ink, 0.5 - 0.3 * FRAMES[i].z);
      x.stroke();
    }
    x.globalCompositeOperation = 'lighter';
    const level = this._lv * COUNT;
    this._tex.forEach((L, i) => {
      const h = L.half * S,
        lit = clamp(level - i, 0, 1);
      x.save();
      x.translate(at[i].x, at[i].y);
      x.rotate(at[i].a);
      x.drawImage(L.cv, -h, -h, h * 2, h * 2);
      if (lit) {
        x.globalAlpha = lit;
        x.drawImage(L.lit, -h, -h, h * 2, h * 2);
      }
      x.restore();
    });
    // the ember at the bottom
    x.save();
    x.translate(at[0].x, at[0].y);
    x.rotate(at[0].a - 0.16);
    x.scale(S, S);
    const glow = x.createRadialGradient(0, 0, 0, 0, 0, 62);
    glow.addColorStop(0, rgba(c.hot, 0.5));
    glow.addColorStop(1, rgba(c.hot, 0));
    x.fillStyle = glow;
    x.fillRect(-62, -62, 124, 124);
    x.globalCompositeOperation = 'source-over';
    line(x, 25, 0, 2, rgba(c.ink, 0.9));
    piece(x, 14, -14, 0, 0, TAU, rgba(c.hot, 1));
    x.restore();
    // shade: the far corners fall away
    const vg = x.createRadialGradient(cx, cy, H * 0.3, cx, cy, W * 0.62);
    vg.addColorStop(0, rgba(c.sf, 0));
    vg.addColorStop(1, rgba(c.sf, 0.86));
    x.fillStyle = vg;
    x.fillRect(0, 0, W, H);
  }
}
define(FuiRotor);
