import { FuiElement, define, injectCSS } from '../core/base.js';
import { frame, still } from '../core/loop.js';
import { tokens, rgba } from '../core/theme.js';
import { watchVisible, TAU, clamp } from '../core/svg.js';
import { seed } from '../core/seed.js';
import { glyphLines } from '../gen/stroke-font.js';

const CSS = `
fui-rotor{display:block;position:relative;width:var(--fui-rotor-width,min(92vw,720px));aspect-ratio:var(--fui-rotor-ratio,16/9);overflow:hidden;outline:none;cursor:pointer}
fui-rotor:focus-visible{outline:2px solid var(--fui-signal);outline-offset:4px}
fui-rotor canvas{display:block;width:100%;height:100%}`;
const DIG = '0123456789';

/** One ring layer: how far out it reaches, how close it is to the viewer (0 is in focus), how fast it turns, and its drawing. */
const LAYERS = [
  { id: 'plates-3', R: 1240, z: 1, turn: -0.012 },
  { id: 'plates-2', R: 800, z: 0.5, turn: 0.016 },
  { id: 'script-2', R: 700, z: 0.34, turn: -0.022 },
  { id: 'plates-1', R: 520, z: 0.16, turn: 0.024 },
  { id: 'script-1', R: 372, z: 0.07, turn: -0.034 },
  { id: 'links', R: 262, z: 0.02, turn: 0.05 },
  { id: 'bright', R: 190, z: 0, turn: -0.07 },
  { id: 'fine', R: 122, z: -0.05, turn: 0.1 },
];
const DRAW = {
  /** Digits set round a circle. */
  script(x, c, r, R, size, a, gap = 0) {
    const n = Math.floor((TAU * R) / (size * 1.02));
    x.beginPath();
    for (let i = 0; i < n; i++) {
      if (gap && Math.sin((i / n) * TAU * 3 + gap) > 0.72) continue;
      const t = (i * TAU) / n,
        co = Math.cos(t),
        si = Math.sin(t),
        s = size / 6;
      for (const p of glyphLines(DIG[Math.floor(r() * 10)]))
        p.forEach(([u, v], k) => {
          const px = (u - 2) * s,
            py = (v - 3) * s - R,
            q = [px * co - py * si, px * si + py * co];
          if (k) x.lineTo(...q);
          else x.moveTo(...q);
        });
    }
    x.lineWidth = Math.max(0.9, size * 0.13);
    x.strokeStyle = rgba(c.ink, a);
    x.stroke();
  },
  ring(x, c, R, w, a, dash) {
    x.beginPath();
    x.setLineDash(dash || []);
    x.arc(0, 0, R, 0, TAU);
    x.lineWidth = w;
    x.strokeStyle = rgba(c, a);
    x.stroke();
    x.setLineDash([]);
  },
  comb(x, c, R0, R1, n, w, a, skip = 0) {
    x.beginPath();
    for (let i = 0; i < n; i++) {
      if (skip && i % skip === 0) continue;
      const t = (i * TAU) / n;
      x.moveTo(R0 * Math.cos(t), R0 * Math.sin(t));
      x.lineTo(R1 * Math.cos(t), R1 * Math.sin(t));
    }
    x.lineWidth = w;
    x.strokeStyle = rgba(c, a);
    x.stroke();
  },
  /** Translucent leaves with a woven texture, white couplings and a wire that hooks round each one. */
  plates(x, c, r, R0, R1, n, amp) {
    const mid = (R0 + R1) / 2,
      half = (TAU / n) * 0.5 * mid;
    for (let i = 0; i < n; i++) {
      const lit = r(),
        a = amp * (lit > 0.62 ? 0.5 + lit * 0.4 : lit > 0.28 ? 0.24 : 0.09),
        W = half * (0.74 + r() * 0.12),
        h = R1 - R0,
        k = h / 100;
      x.save();
      x.rotate((i * TAU) / n + (r() - 0.5) * 0.03);
      x.translate(0, -R0);
      const leaf = () => {
        x.beginPath();
        x.moveTo(-W * 0.5, -6 * k);
        x.lineTo(-W * 0.82, -26 * k);
        x.lineTo(-W * 0.95, -72 * k);
        x.lineTo(-W * 0.55, -96 * k);
        x.lineTo(W * 0.55, -96 * k);
        x.lineTo(W * 0.95, -72 * k);
        x.lineTo(W * 0.82, -26 * k);
        x.lineTo(W * 0.5, -6 * k);
        x.closePath();
      };
      leaf();
      x.fillStyle = rgba(c.ink, a * 0.5);
      x.fill();
      x.save();
      x.clip();
      x.beginPath();
      for (let q = -h; q < h; q += 3.1) {
        x.moveTo(-W, -h + q);
        x.lineTo(W, -h * 0.8 + q);
      }
      x.lineWidth = 0.9;
      x.strokeStyle = rgba(c.sf, 0.5);
      x.stroke();
      x.beginPath();
      for (let q = -W; q < W; q += 3.1) {
        x.moveTo(q, 0);
        x.lineTo(q + W * 0.1, -h);
      }
      x.strokeStyle = rgba(c.sf, 0.35);
      x.stroke();
      if (lit > 0.5)
        for (let q = 0; q < 14; q++) {
          const pw = W * (0.05 + r() * 0.3);
          x.fillStyle = rgba(r() < 0.3 ? c.hot : c.sf, 0.12 + r() * 0.25);
          x.fillRect((r() - 0.5) * W * 1.7, -h * r(), pw, 2 + r() * 5 * k);
        }
      x.restore();
      leaf();
      x.lineWidth = 1.1 + k * 0.3;
      x.strokeStyle = rgba(c.ink, Math.min(1, a * 1.1));
      x.stroke();
      // hooked wire and couplings
      const wr = W * 1.1;
      x.beginPath();
      x.moveTo(-W * 0.3, 8 * k);
      x.lineTo(-W * 0.3, 1 * k);
      x.arcTo(-W * 0.3, -3 * k, -W * 0.6, -3 * k, 5 * k);
      x.lineTo(-wr + 8 * k, -14 * k);
      x.arcTo(-wr, -17 * k, -wr, -30 * k, 8 * k);
      x.lineTo(-wr, -88 * k);
      x.arcTo(-wr, -104 * k, -wr + 16 * k, -104 * k, 10 * k);
      x.lineTo(-W * 0.2, -104 * k);
      x.lineWidth = 1.6 + k * 0.5;
      x.strokeStyle = rgba(c.ink, amp * (0.4 + lit * 0.5));
      x.stroke();
      const on = lit > 0.5;
      for (const [px, py, pw, ph] of [
        [-W * 0.42, -5, W * 0.84, 7],
        [-wr - 3.5 * k, -52, 7 * k, 13],
        [W * 0.1, -106, W * 0.34, 7],
      ]) {
        x.fillStyle = rgba(on ? c.hot : c.ink, amp * (on ? 1 : 0.42));
        x.fillRect(px, py * k, pw, ph * k);
      }
      x.fillStyle = rgba(c.sf, 0.8);
      x.fillRect(-W * 0.3, -3.4 * k, W * 0.6, 1.6 * k);
      x.restore();
    }
  },
  'plates-3'(x, c, r) {
    DRAW.plates(x, c, r, 770, 1150, 16, 0.9);
    DRAW.ring(x, c.ink, 770, 9, 0.5);
    DRAW.ring(x, c.ink, 1180, 26, 0.22, [260, 120, 60, 200]);
  },
  'plates-2'(x, c, r) {
    DRAW.plates(x, c, r, 500, 742, 20, 0.85);
    DRAW.ring(x, c.ink, 762, 3, 0.5);
    DRAW.comb(x, c.ink, 742, 756, 180, 2, 0.4, 6);
    DRAW.ring(x, c.ink, 520, 2, 0.5);
  },
  'script-2'(x, c, r) {
    DRAW.script(x, c, r, 512, 27, 0.85, 1);
    DRAW.script(x, c, r, 644, 23, 0.5, 4);
    DRAW.ring(x, c.ink, 486, 2, 0.7);
    DRAW.ring(x, c.ink, 478, 1.4, 0.4);
    DRAW.ring(x, c.ink, 672, 1.6, 0.4, [90, 14, 6, 14]);
  },
  'plates-1'(x, c, r) {
    DRAW.plates(x, c, r, 326, 476, 22, 0.95);
    DRAW.ring(x, c.ink, 480, 2, 0.5);
    DRAW.comb(x, c.ink, 466, 474, 240, 1.2, 0.5, 5);
  },
  'script-1'(x, c, r) {
    DRAW.script(x, c, r, 346, 19, 0.95, 2);
    DRAW.script(x, c, r, 318, 13, 0.7);
    DRAW.ring(x, c.ink, 332, 1.4, 0.8);
    DRAW.ring(x, c.ink, 304, 1.6, 0.8);
    DRAW.ring(x, c.ink, 298, 1, 0.4);
    DRAW.comb(x, c.ink, 290, 297, 300, 1, 0.5, 5);
    DRAW.script(x, c, r, 274, 11, 0.55, 3);
  },
  links(x, c, r) {
    const n = 32;
    for (let i = 0; i < n; i++) {
      x.save();
      x.rotate((i * TAU) / n);
      const w = 12,
        big = i % 2 === 0,
        top = big ? 258 : 244;
      x.beginPath();
      x.moveTo(-w * 0.55, -190);
      x.lineTo(-w * 0.55, -205);
      x.lineTo(-w, -212);
      x.lineTo(-w, -top + 8);
      x.arcTo(-w, -top, -w + 8, -top, 8);
      x.lineTo(w - 8, -top);
      x.arcTo(w, -top, w, -top + 8, 8);
      x.lineTo(w, -212);
      x.lineTo(w * 0.55, -205);
      x.lineTo(w * 0.55, -190);
      x.lineWidth = 1.8;
      x.strokeStyle = rgba(c.ink, big ? 0.9 : 0.55);
      x.stroke();
      x.beginPath();
      x.moveTo(0, -196);
      x.lineTo(0, -230);
      x.lineWidth = 1.2;
      x.strokeStyle = rgba(c.ink, 0.6);
      x.stroke();
      x.fillStyle = rgba(c.hot, big ? 0.95 : 0.4);
      x.fillRect(-3, -236, 6, 7);
      if (r() < 0.3) {
        x.fillStyle = rgba(c.ink, 0.35);
        x.fillRect(-w + 3, -top + 4, w * 2 - 6, 14);
      }
      x.restore();
    }
    DRAW.ring(x, c.ink, 200, 1.2, 0.5);
  },
  bright(x, c, r) {
    const n = 28;
    for (let i = 0; i < n; i++) {
      x.save();
      x.rotate((i * TAU) / n);
      const on = r() < 0.82;
      x.beginPath();
      x.rect(-13.5, -188, 27, 11);
      x.fillStyle = rgba(on ? c.hot : c.ink, on ? 1 : 0.35);
      x.fill();
      x.fillStyle = rgba(c.sf, 0.9);
      x.fillRect(-6, -184.5, 12, 4);
      x.restore();
    }
    DRAW.ring(x, c.ink, 193, 1.6, 0.9);
    DRAW.ring(x, c.ink, 172, 1.4, 0.8);
    DRAW.comb(x, c.ink, 151, 169, 56, 1.6, 0.8);
    DRAW.ring(x, c.hot, 146, 5, 0.95, [((TAU * 146) / 40) * 0.74, ((TAU * 146) / 40) * 0.26]);
    DRAW.ring(x, c.ink, 138, 1.2, 0.7);
    DRAW.script(x, c, r, 130, 8, 0.7);
  },
  fine(x, c) {
    DRAW.ring(x, c.ink, 118, 1.4, 0.8);
    DRAW.comb(x, c.ink, 104, 116, 120, 1, 0.6);
    DRAW.ring(x, c.ink, 98, 5, 0.3);
    DRAW.ring(x, c.ink, 88, 1.2, 0.8, [4, 4]);
    DRAW.comb(x, c.ink, 62, 82, 48, 2.4, 0.5);
    DRAW.ring(x, c.ink, 58, 1.4, 0.8);
    DRAW.ring(x, c.ink, 46, 4, 0.55, [9, 5]);
    DRAW.comb(x, c.ink, 34, 40, 36, 1.2, 0.7);
  },
};

export class FuiRotor extends FuiElement {
  static drive = { prop: 'number', from: 0, to: 99, snap: true };
  static meta = {
    tag: 'fui-rotor',
    category: 'object',
    job: 'hero',
    summary:
      'A deep radial machine seen down its axis: leaf plates, hooked wires, rings of digits and bright couplings, sharp at the hub and out of focus toward the viewer. Moving the pointer shifts the layers; number is the figure at the hub, and changing it kicks every ring round.',
    example: '<fui-rotor number="55" spin></fui-rotor>',
    props: {
      number: { type: 'number', min: 0, max: 99, step: 1, default: 55, summary: 'The number at the hub.' },
      seed: { type: 'string', default: 'R1', heavy: true, summary: 'Which plates are lit, and the digits.' },
      focus: {
        type: 'number',
        min: 0,
        max: 1,
        step: 0.01,
        default: 0,
        summary: 'Which depth is sharp, 0 the hub to 1 the nearest plates.',
      },
      blur: { type: 'number', min: 0, max: 2, step: 0.05, default: 1, summary: 'How soft the rest gets.' },
      zoom: { type: 'number', min: 0.4, max: 2, step: 0.05, default: 1, summary: 'Size.' },
      spin: { type: 'boolean', default: false, summary: 'Turn the rings slowly against each other.' },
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
      this.number = (this.get('number') + d + 100) % 100;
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
    if (n === 'number' && this._tex && !still()) {
      this._kv += 0.11;
      this.wake();
    }
  }
  update() {
    this.setAttribute('aria-label', `Rotor at ${this.get('number')}`);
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
      for (const i of [0, 1]) this._p[i] += (this._to[i] - this._p[i]) * 0.08;
      this.paint();
      if (!sp && this._kv < 0.0005 && Math.abs(this._to[0] - this._p[0]) + Math.abs(this._to[1] - this._p[1]) < 0.002) {
        this._run();
        this._run = null;
      }
    });
  }
  /** Each ring is painted once, at the resolution its blur allows, then only turned. */
  textures(S) {
    const c = tokens(this, { ink: 'ink', hot: 'signal-3', sf: 'surface' }),
      sd = this.get('seed'),
      fc = this.get('focus'),
      bl = this.get('blur');
    return LAYERS.map((L) => {
      const px = Math.abs(L.z - fc) * 11 * bl,
        res = Math.min(S, S / Math.max(1, (px * S) / 2.2), ((this.pixelRatio > 2 ? 2600 : 1500) / L.R / 2) * 1.6),
        n = Math.max(8, Math.ceil(L.R * 2 * res)),
        cv = document.createElement('canvas');
      cv.width = cv.height = n;
      const x = cv.getContext('2d');
      x.setTransform(res, 0, 0, res, n / 2, n / 2);
      const r = seed(sd + L.id);
      DRAW[L.id](x, c, r);
      let out = cv;
      if (px * res > 0.4) {
        // a few half-pixel offsets average into a soft disc, on any browser
        out = document.createElement('canvas');
        out.width = out.height = n;
        const y = out.getContext('2d'),
          k = 16;
        for (let i = 0; i < k; i++) {
          const q = Math.sqrt((i + 0.5) / k) * px * res,
            a = i * 2.39996;
          y.globalAlpha = 1 / (i + 1);
          y.globalCompositeOperation = i ? 'source-over' : 'copy';
          if (i) {
            y.globalCompositeOperation = 'destination-out';
            y.fillRect(0, 0, n, n);
            y.globalCompositeOperation = 'lighter';
          }
          y.drawImage(cv, q * Math.cos(a), q * Math.sin(a));
        }
      }
      return { ...L, cv: out, c };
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
    x.globalCompositeOperation = 'lighter';
    this._tex.forEach((L, i) => {
      const a = this._tm * L.turn + this._kick * (i % 2 ? 1 : -1) * (0.12 + i * 0.03) + i * 0.37,
        k = L.z * 90 * S;
      x.save();
      x.translate(cx - px * k - px * 14 * S, cy - py * k - py * 14 * S);
      x.rotate(a);
      x.globalAlpha = i === 0 ? 0.7 : 1;
      x.drawImage(L.cv, -L.R * S, -L.R * S, L.R * 2 * S, L.R * 2 * S);
      x.restore();
    });
    x.globalCompositeOperation = 'source-over';
    x.save();
    x.translate(cx - px * 10 * S, cy - py * 10 * S);
    x.scale(S, S);
    x.beginPath();
    for (let i = 0; i < 6; i++) x.lineTo(27 * Math.cos((i * TAU) / 6), 25 * Math.sin((i * TAU) / 6));
    x.closePath();
    x.fillStyle = rgba(c.hot, 0.96);
    x.fill();
    x.beginPath();
    x.lineWidth = 2.6;
    x.strokeStyle = rgba(c.sf, 1);
    const t = String(clamp(Math.round(this.get('number')), 0, 99)).padStart(2, '0');
    [...t].forEach((ch, i) => {
      for (const p of glyphLines(ch))
        p.forEach(([u, v], k) => {
          const q = [(i ? 3 : -14) + u * 2.75, (v - 3) * 2.9];
          if (k) x.lineTo(...q);
          else x.moveTo(...q);
        });
    });
    x.stroke();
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
