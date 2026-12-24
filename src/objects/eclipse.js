import { FuiElement, define, injectCSS } from '../core/base.js';
import { frame, still } from '../core/loop.js';
import { tokens, rgba } from '../core/theme.js';
import { watchVisible, TAU } from '../core/svg.js';
import { seed } from '../core/seed.js';

const CSS = `fui-eclipse{display:block;position:relative;width:var(--fui-eclipse-size,min(80vw,420px));aspect-ratio:1}fui-eclipse canvas{position:absolute;inset:0;width:100%;height:100%}`;
export class FuiEclipse extends FuiElement {
  static drive = 'value';
  static meta = {
    tag: 'fui-eclipse',
    category: 'object',
    job: 'hero',
    summary:
      'A small moon held in two crescents of light, inside a corona of fine radial dashes. value is the phase: the crescents open and close as it moves.',
    example: '<fui-eclipse value=".35" spin></fui-eclipse>',
    props: {
      value: { type: 'number', min: 0, max: 1, step: 0.01, default: 0.35, summary: 'Phase, 0 new to 1 full.' },
      seed: { type: 'string', default: 'E1', summary: 'Craters and the breaks in the corona.' },
      rays: { type: 'number', min: 60, max: 360, step: 6, default: 216, summary: 'Dashes in one ring of the corona.' },
      spin: { type: 'boolean', default: false, summary: 'Let the corona drift.' },
    },
  };
  mount() {
    injectCSS('eclipse', CSS);
    this.setAttribute('aria-hidden', 'true');
    this.innerHTML = '<canvas></canvas>';
    this._ro = new ResizeObserver(() => this.invalidate());
    this._ro.observe(this);
    this._see = watchVisible(this);
  }
  unmount() {
    this._ro.disconnect();
    this._see.stop();
    this._run?.();
    this._run = null;
  }
  update() {
    this._moon = null;
    if (this.get('spin') && !still()) {
      let last = 0;
      this._run ||= frame((t) => {
        if (t - last < 40 || !this._see.on) return;
        last = t;
        this.paint(t / 1000);
      });
    } else {
      this._run?.();
      this._run = null;
    }
    this.paint(0);
  }
  /** The moon: value noise lit from the upper right, drawn once. */
  moon(n, c) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = n;
    const x = cv.getContext('2d'),
      im = x.createImageData(n, n),
      r = seed(this.get('seed') + 'm'),
      G = 32,
      g = Array.from({ length: G * G }, () => r()),
      at = (i, j) => g[(((j % G) + G) % G) * G + (((i % G) + G) % G)],
      s = (v) => v * v * (3 - 2 * v);
    const N = (u, v) => {
        const i = Math.floor(u),
          j = Math.floor(v),
          a = s(u - i),
          b = s(v - j);
        return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
      },
      craters = Array.from({ length: 16 }, () => {
        const a = r() * TAU,
          q = Math.sqrt(r()) * 0.85;
        return [q * Math.cos(a), q * Math.sin(a), 0.05 + r() * 0.16];
      });
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const u = ((i + 0.5) / n) * 2 - 1,
          v = ((j + 0.5) / n) * 2 - 1,
          d = Math.hypot(u, v),
          k = (j * n + i) * 4;
        if (d > 1) continue;
        const z = Math.sqrt(1 - d * d);
        let t = 0.5 * N(u * 3 + 9, v * 3 + 9) + 0.3 * N(u * 8 + 3, v * 8) + 0.2 * N(u * 19, v * 19 + 5);
        for (const [cx, cy, cr] of craters) {
          const q = Math.hypot(u - cx, v - cy) / cr;
          if (q < 1) t -= 0.16 * (1 - q * q);
          else if (q < 1.25) t += 0.1 * (1.25 - q) * 4;
        }
        const l = Math.max(0, 0.42 * u - 0.5 * v + 0.76 * z) * (0.45 + t * 0.95),
          e = Math.min(1, (1 - d) * n * 0.5),
          hot = Math.min(1, l * 1.1) ** 1.5;
        for (let q = 0; q < 3; q++)
          im.data[k + q] = Math.min(255, (c.ink[q] * (1 - hot) + c.hot[q] * hot) * (0.12 + l));
        im.data[k + 3] = 255 * e;
      }
    x.putImageData(im, 0, 0);
    return cv;
  }
  paint(time) {
    const w = this.offsetWidth;
    if (!w) return;
    const d = this.pixelRatio || Math.min(3, Math.max(1.5, devicePixelRatio || 1)),
      W = Math.round(w * d),
      cv = this.firstChild;
    if (cv.width !== W || cv.height !== W) cv.width = cv.height = W;
    const x = cv.getContext('2d'),
      c = (this._tk =
        (time && this._tk) || tokens(this, { ink: 'ink', hot: 'signal-3', deep: 'signal-2', sf: 'surface' })),
      S = W / 1000,
      r = seed(this.get('seed')),
      v = this.get('value'),
      n = this.get('rays');
    x.setTransform(S, 0, 0, S, W / 2, W / 2);
    x.clearRect(-500, -500, 1000, 1000);
    const glow = x.createRadialGradient(0, 0, 60, 0, 0, 330);
    glow.addColorStop(0, rgba(c.ink, 0.34));
    glow.addColorStop(0.5, rgba(c.deep, 0.1));
    glow.addColorStop(1, rgba(c.deep, 0));
    x.fillStyle = glow;
    x.fillRect(-500, -500, 1000, 1000);
    // corona: five rings of dashes, brightness drifting round each
    for (let k = 0; k < 6; k++) {
      const R = 250 + k * 25,
        a0 = r() * TAU + time * (0.02 + k * 0.006) * (k % 2 ? 1 : -1),
        p = r() * TAU;
      for (let b = 0; b < 4; b++) {
        x.beginPath();
        for (let i = 0; i < n; i++) {
          const a = (i * TAU) / n,
            e = 0.5 + 0.5 * Math.sin(a * 2 + p) * Math.cos(a + p * 2);
          if (Math.min(3, Math.floor(e * 4)) !== b) continue;
          const q = a + a0,
            co = Math.cos(q),
            si = Math.sin(q);
          x.moveTo(R * co, R * si);
          x.lineTo((R + 17) * co, (R + 17) * si);
        }
        x.lineWidth = 2.2;
        x.strokeStyle = rgba(b === 3 ? c.hot : c.ink, [0.16, 0.34, 0.6, 0.85][b]);
        x.stroke();
      }
    }
    const arc = (R, a, b, lw, col, al) => {
      x.beginPath();
      x.arc(0, 0, R, a, b);
      x.lineWidth = lw;
      x.strokeStyle = rgba(col, al);
      x.stroke();
    };
    arc(404, 0, TAU, 2.5, c.ink, 0.7);
    arc(414, 0, TAU, 1.2, c.ink, 0.35);
    arc(240, 0, TAU, 1.4, c.ink, 0.5);
    arc(446, -2.3 + v, -0.9 + v, 9, c.ink, 0.95);
    arc(446, 0.7 + v, 2.2 + v, 9, c.ink, 0.95);
    arc(466, 2.5, 5.4, 2, c.ink, 0.4);
    arc(446, 0, TAU, 1, c.ink, 0.25);
    for (let i = 0; i < 180; i++) {
      const a = (i * TAU) / 180,
        L = i % 15 ? 6 : 16;
      x.beginPath();
      x.moveTo(480 * Math.cos(a), 480 * Math.sin(a));
      x.lineTo((480 + L) * Math.cos(a), (480 + L) * Math.sin(a));
      x.lineWidth = i % 15 ? 1.2 : 2.6;
      x.strokeStyle = rgba(c.ink, i % 15 ? 0.4 : 0.9);
      x.stroke();
    }
    // dark body with two crescents; the phase slides the mask that shapes them
    x.beginPath();
    x.arc(0, 0, 222, 0, TAU);
    x.fillStyle = rgba(c.sf, 0.94);
    x.fill();
    const layer = (this._l ||= document.createElement('canvas'));
    if (layer.width !== W || layer.height !== W) layer.width = layer.height = W;
    const y = layer.getContext('2d');
    for (const q of [-1, 1]) {
      y.setTransform(1, 0, 0, 1, 0, 0);
      y.clearRect(0, 0, W, W);
      y.setTransform(S, 0, 0, S, W / 2, W / 2);
      y.rotate(0.5 * q + (q > 0 ? 0.3 : -0.1));
      const R = q > 0 ? 205 : 168,
        off = q * (26 + v * 150),
        lg = y.createLinearGradient(q * R, -R, q * R * 0.2, R);
      lg.addColorStop(0, rgba(c.deep, 0.2));
      lg.addColorStop(0.4, rgba(c.hot, 1));
      lg.addColorStop(0.62, rgba(c.ink, 0.95));
      lg.addColorStop(1, rgba(c.deep, 0));
      y.fillStyle = lg;
      y.beginPath();
      y.arc(0, 0, R, 0, TAU);
      y.fill();
      y.globalCompositeOperation = 'destination-out';
      y.beginPath();
      y.arc(-off, q * -14, R * 1.01, 0, TAU);
      y.fill();
      // fine ribs across the lit part
      y.globalCompositeOperation = 'destination-out';
      y.beginPath();
      for (let k = -R; k < R; k += 7) {
        y.moveTo(-R, k);
        y.lineTo(R, k + 40);
      }
      y.lineWidth = 1.6;
      y.globalAlpha = 0.55;
      y.stroke();
      y.globalAlpha = 1;
      y.globalCompositeOperation = 'source-over';
      x.save();
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.globalCompositeOperation = 'lighter';
      x.drawImage(layer, 0, 0);
      x.restore();
    }
    this._moon ||= this.moon(Math.min(420, Math.round(190 * S * 1.2)), c);
    const mg = x.createRadialGradient(0, 0, 60, 0, 0, 170);
    mg.addColorStop(0, rgba(c.ink, 0.5));
    mg.addColorStop(1, rgba(c.ink, 0));
    x.fillStyle = mg;
    x.beginPath();
    x.arc(0, 0, 170, 0, TAU);
    x.fill();
    x.drawImage(this._moon, -84, -84, 168, 168);
  }
}
define(FuiEclipse);
