import { FuiElement, define, injectCSS } from '../core/base.js';
import { rng, hash } from '../core/seed.js';
import { tokens, rgba } from '../core/theme.js';
import { frame, still } from '../core/loop.js';
import { createGlass, createRoll } from './glass.js';

const CSS = `
fui-orb{display:block;position:relative;width:var(--fui-orb-size,min(60vw,420px));aspect-ratio:1;touch-action:none}
fui-orb canvas{position:absolute;inset:0;width:100%;height:100%;cursor:grab}
fui-orb canvas:active{cursor:grabbing}
`;

/** Seeded contour rings with the record code on a plate (the glyph orb). */
function glyph(w, code, c) {
  const L = document.createElement('canvas');
  L.width = L.height = w;
  const g = L.getContext('2d'),
    r = rng(hash(code)),
    cx = w / 2;
  g.fillStyle = rgba(c.panel);
  g.fillRect(0, 0, w, w);
  g.strokeStyle = rgba(c.ink);
  const k = [(1 + r() * 3) | 0, (2 + r() * 4) | 0, (3 + r() * 5) | 0],
    ph = [r() * 6, r() * 6, r() * 6],
    s = w / 560;
  for (let i = 0; i < 26; i++) {
    const base = w * (0.08 + i * 0.0155);
    g.lineWidth = (i % 5 === 0 ? 2.2 : 0.8) * s;
    g.globalAlpha = 0.25 + 0.6 * (i % 5 === 0);
    g.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.03) {
      const wv =
          Math.sin(a * k[0] + ph[0] + i * 0.12) * 0.09 +
          Math.sin(a * k[1] + ph[1] - i * 0.07) * 0.05 +
          Math.sin(a * k[2] + ph[2]) * 0.03,
        rr = base * (1 + wv);
      a
        ? g.lineTo(cx + Math.cos(a) * rr, cx + Math.sin(a) * rr)
        : g.moveTo(cx + Math.cos(a) * rr, cx + Math.sin(a) * rr);
    }
    g.stroke();
  }
  g.globalAlpha = 1;
  g.fillStyle = rgba(c.panel);
  g.fillRect(cx - w * 0.17, cx - w * 0.08, w * 0.34, w * 0.16);
  g.fillStyle = rgba(c.ink);
  g.font = `700 ${w * 0.11}px "Chakra Petch", sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(code, cx, cx + 2);
  return L;
}

/** An emblem image engraved as ink lines on the plate. */
function emblem(w, img, c) {
  const L = document.createElement('canvas');
  L.width = L.height = w;
  const g = L.getContext('2d');
  g.fillStyle = rgba(c.panel);
  g.fillRect(0, 0, w, w);
  if (img?.complete && img.naturalWidth) {
    const t = document.createElement('canvas');
    t.width = t.height = w;
    const x = t.getContext('2d'),
      h = w * 0.78,
      ww = (h * img.naturalWidth) / img.naturalHeight;
    x.drawImage(img, (w - ww) / 2, (w - h) / 2, ww, h);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = rgba(c.ink);
    x.fillRect(0, 0, w, w);
    g.globalAlpha = 0.9;
    g.drawImage(t, 0, 0);
  }
  return L;
}

export class FuiOrb extends FuiElement {
  static drive = { prop: 'glass', from: 0, to: 2.5 };
  static meta = {
    tag: 'fui-orb',
    category: 'object',
    job: 'hero',
    summary:
      'A glass sphere with a surface texture: seeded contour rings with a record code, or an engraved emblem. Drag to roll.',
    example: '<fui-orb texture="glyph" seed="AROMA"></fui-orb>',
    props: {
      texture: {
        type: 'enum',
        options: ['glyph', 'emblem'],
        default: 'glyph',
        summary: 'Surface texture.',
        heavy: true,
      },
      seed: {
        type: 'string',
        default: 'FUI',
        summary: 'Record code printed on the plate; also seeds the rings.',
        heavy: true,
      },
      emblem: {
        type: 'string',
        default: '',
        summary: 'URL of a white-on-transparent emblem image (texture="emblem").',
        heavy: true,
      },
      glass: { type: 'number', min: 0, max: 2.5, step: 0.01, default: 1, summary: 'Refraction strength.' },
      spin: { type: 'number', min: 0, max: 8, step: 0.1, default: 1, summary: 'Slow turning.' },
      follow: {
        type: 'number',
        min: 0,
        max: 2,
        step: 0.05,
        default: 1,
        summary: 'Cursor and scroll roll. 0 turns it off.',
      },
    },
  };
  mount() {
    injectCSS('orb', CSS);
    this._cv = document.createElement('canvas');
    this._cv.setAttribute('role', 'img');
    this._cv.setAttribute('aria-label', 'Orb');
    this._src = document.createElement('canvas');
    this.append(this._cv);
    this._glass = createGlass(this._cv);
    if (!this._glass) this._flat = this._cv.getContext('2d');
    this._rollc = createRoll(
      this._cv,
      () => this.get('follow'),
      () => this.render(),
    );
    this._ro = new ResizeObserver(() => {
      this._size();
      this.render();
    });
    this._ro.observe(this);
    this._io = new IntersectionObserver((e) => {
      this._vis = e[0].isIntersecting;
    });
    this._io.observe(this);
    this._vis = true;
    this._unloop = frame((t) => {
      if (!this._vis || !this._w) return;
      const dt = Math.min(3, (t - (this._last || t)) / 16.67);
      this._last = t;
      this._rollc.step(dt);
      this._auto = still() ? 0 : t * 0.0004 * this.get('spin');
      this.render();
    });
    this._size();
  }
  unmount() {
    this._unloop?.();
    this._ro?.disconnect();
    this._io?.disconnect();
    this._rollc?.destroy();
    this._glass?.destroy();
    this._cv?.remove();
  }
  _size() {
    const dpr = Math.min(2, devicePixelRatio || 1),
      w = Math.max(2, Math.round(this.clientWidth * dpr));
    if (this._w !== w) {
      this._w = w;
      this._cv.width = this._cv.height = this._src.width = this._src.height = w;
      this._tex = null;
    }
  }
  propChanged(n) {
    if (n === 'seed' || n === 'texture' || n === 'emblem') this._tex = null;
    if (n === 'emblem') {
      this._img = null;
    }
  }
  themeChanged() {
    this._tex = null;
  }
  update() {
    this.render();
  }
  render() {
    if (!this._w || !this.isConnected) return;
    const c = tokens(this, { ink: 'ink', panel: 'panel', sclera: 'panel', edge: 'glass-edge' });
    if (!this._tex) {
      if (this.get('texture') === 'emblem') {
        const url = this.get('emblem');
        if (url && !this._img) {
          this._img = new Image();
          this._img.onload = () => {
            this._tex = null;
            this.invalidate();
          };
          this._img.src = url;
        }
        this._tex = emblem(this._w, this._img, c);
      } else this._tex = glyph(this._w, this.get('seed'), c);
      this._cv.setAttribute('aria-label', 'Orb: ' + this.get('seed'));
    }
    const x = this._src.getContext('2d');
    x.clearRect(0, 0, this._w, this._w);
    x.drawImage(this._tex, 0, 0);
    const roll = { x: this._rollc.roll.x + 0.25 * Math.sin(this._auto || 0), y: this._rollc.roll.y };
    const shine = parseFloat(getComputedStyle(this).getPropertyValue('--fui-glass-shine')) || 1;
    if (this._glass)
      this._glass.draw({
        src: this._src,
        roll,
        refr: this.get('glass'),
        zoom: 0.5,
        shine,
        chroma: parseFloat(getComputedStyle(this).getPropertyValue('--fui-glass-chroma')) || 0,
        bg: c.panel,
        edge: c.edge,
      });
    else {
      this._flat.clearRect(0, 0, this._w, this._w);
      this._flat.drawImage(this._src, 0, 0);
    }
  }
}
define(FuiOrb);
