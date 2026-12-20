import { FuiElement, define, injectCSS } from '../core/base.js';
import { hash } from '../core/seed.js';
import { tokens, rgba } from '../core/theme.js';
import { frame, still } from '../core/loop.js';
import { quiet } from '../core/quiet.js';
import { createGlass, createRoll } from './glass.js';
import { buildModel, makeLayer } from './iris-patterns.js';

const CSS = `
fui-iris{display:block;position:relative;width:var(--fui-iris-size,min(54vh,40vw));aspect-ratio:1;touch-action:none}
fui-iris canvas{position:absolute;inset:0;width:100%;height:100%}
fui-iris .fui-iris-gl{cursor:grab}fui-iris .fui-iris-gl:active{cursor:grabbing}
fui-iris .fui-iris-ov{pointer-events:none}
`;

export class FuiIris extends FuiElement {
  static meta = {
    tag: 'fui-iris', category: 'object',
    summary: 'A procedural iris on a rolling glass sphere. Every seed draws its own iris; four patterns; drag, cursor and scroll roll it.',
    example: '<fui-iris seed="ECO" pattern="fibre"></fui-iris>',
    props: {
      seed: { type: 'string', default: 'FUI', summary: 'Any string. The same seed always draws the same iris.', heavy: true },
      pattern: { type: 'enum', options: ['fibre', 'wisp', 'burst', 'stroma'], default: 'fibre', summary: 'Texture family.', heavy: true },
      density: { type: 'number', min: .3, max: 2, step: .05, default: 1, summary: 'How many strands.', heavy: true },
      length: { type: 'number', min: .4, max: 1.8, step: .05, default: 1, summary: 'How far strands reach.', heavy: true },
      wave: { type: 'number', min: 0, max: 2.5, step: .05, default: 1, summary: 'How much strands wander.', heavy: true },
      pupil: { type: 'number', min: .1, max: .85, step: .01, default: .3, summary: 'Pupil size as a fraction of the iris.' },
      contrast: { type: 'number', min: .6, max: 2.2, step: .01, default: 1.18, summary: 'Image contrast.' },
      glass: { type: 'number', min: 0, max: 2.5, step: .01, default: 1, summary: 'Refraction strength of the glass.' },
      spin: { type: 'number', min: 0, max: 8, step: .1, default: 1, summary: 'Slow rotation speed.' },
      follow: { type: 'number', min: 0, max: 2, step: .05, default: 1, summary: 'How strongly the eye follows the cursor and scroll. 0 turns it off.' },
    },
  };

  mount() {
    injectCSS('iris', CSS);
    this._gl = document.createElement('canvas'); this._gl.className = 'fui-iris-gl';
    this._ov = document.createElement('canvas'); this._ov.className = 'fui-iris-ov';
    this._ov.setAttribute('aria-hidden', 'true');
    this._gl.setAttribute('role', 'img');
    this._gl.setAttribute('aria-label', 'Iris, generated from ' + this.get('seed'));
    this._src = document.createElement('canvas');
    this.append(this._gl, this._ov);
    this._fx = this._ov.getContext('2d'); this._sx = this._src.getContext('2d');
    this._glass = createGlass(this._gl);
    if (!this._glass) this._flat = this._gl.getContext('2d');
    this._quiet = quiet(this);
    this._rollc = createRoll(this._gl, () => this.get('follow'), () => this.render());
    this._pupil = this.get('pupil'); this._flash = 0; this._vis = true; this._layer = null; this._model = null;
    this._ro = new ResizeObserver(() => { this._size(); this.render(); });
    this._ro.observe(this);
    this._io = new IntersectionObserver((e) => { this._vis = e[0].isIntersecting; });
    this._io.observe(this);
    this._last = 0;
    this._unloop = frame((t) => this._tick(t));
    this._size();
  }
  unmount() { this._unloop?.(); this._ro?.disconnect(); this._io?.disconnect(); this._rollc?.destroy(); this._quiet?.destroy(); this._glass?.destroy(); this._gl?.remove(); this._ov?.remove(); }

  _size() {
    const dpr = Math.min(2, devicePixelRatio || 1), w = Math.max(2, Math.round(this.clientWidth * dpr));
    if (this._w !== w) { this._w = w; this._dpr = dpr; this._gl.width = this._ov.width = this._src.width = this._src.height = w; this._gl.height = this._ov.height = w; this._layer = null; }
  }
  propChanged(name) {
    if (!this._gl) return;
    if (name === 'seed' || name === 'pattern' || name === 'density' || name === 'length' || name === 'wave') this._layer = null;
    if (name === 'seed') { this._pupil = Math.max(.12, this.get('pupil') - .14); this._flash = 1; this.scan(); this._gl.setAttribute('aria-label', 'Iris, generated from ' + this.get('seed')); }
    if (name === 'contrast') this._gl.style.filter = `contrast(${this.get('contrast')})`;
  }
  themeChanged() { this._layer = null; }

  /** Show the full instrument overlay for a moment (sweep, calipers, limb ruler). */
  scan() { this._quiet?.scan(); }
  flash() { this._flash = 1; }

  _colours() {
    return tokens(this, { fibre: 'fibre', hair: 'hair', ground: 'iris-ground', sclera: 'sclera', edge: 'glass-edge', signal: 'signal', ink: 'ink' });
  }
  _tick(t) {
    if (!this._vis || !this._w) return;
    const dt = Math.min(3, (t - (this._last || t)) / 16.67); this._last = t;
    this._pupil += (this.get('pupil') - this._pupil) * Math.min(1, .05 * dt);
    this._flash = Math.max(0, this._flash - .04 * dt);
    this._rollc.step(dt);
    this.render(t);
  }
  update() { this.render(); }

  render(t = performance.now()) {
    if (!this._w || !this.isConnected) return;
    const c = this._col = this._colours(), w = this._w, R = w / 2, ri = R * .6, rp = ri * Math.min(.85, this._pupil), dpr = this._dpr;
    this._gl.style.filter = `contrast(${this.get('contrast')})`;
    if (!this._layer) {
      this._model = buildModel(hash(this.get('seed')));
      this._layer = makeLayer(this.get('pattern'), w, this._model, { density: this.get('density'), length: this.get('length'), wave: this.get('wave') }, { fibre: c.fibre, hair: c.hair, ground: c.ground });
    }
    const M = this._model, x = this._sx, rot = M.rot + (still() ? 0 : t * .00002 * this.get('spin')), br = still() ? 1 : 1 + .006 * Math.sin(t * .0009);
    x.clearRect(0, 0, w, w); x.save(); x.translate(R, R);
    x.save(); x.rotate(rot); x.scale(br, br); x.drawImage(this._layer, -R, -R); x.restore();
    x.lineCap = 'round'; x.lineWidth = .9 * dpr;
    for (const f of M.ruff) { const a = f.a + rot, r1 = rp * (1.02 + f.l * (1.4 - this._pupil) * 2.2); x.strokeStyle = rgba(c.fibre, f.o * .55); x.beginPath(); x.moveTo(Math.cos(a) * rp, Math.sin(a) * rp); x.lineTo(Math.cos(a + f.c) * r1, Math.sin(a + f.c) * r1); x.stroke(); }
    x.fillStyle = rgba(c.ground); x.beginPath(); x.arc(0, 0, rp, 0, 7); x.fill();
    x.strokeStyle = rgba(c.fibre, .5); x.lineWidth = 1.2 * dpr; x.beginPath(); x.arc(0, 0, rp * 1.015, 0, 7); x.stroke();
    if (this._flash > 0) { x.fillStyle = rgba(c.fibre, this._flash * .3); x.beginPath(); x.arc(0, 0, ri, 0, 7); x.fill(); }
    x.restore();
    if (this._glass) {
      this._glass.draw({ src: this._src, roll: this._rollc.roll, refr: this.get('glass'), zoom: .5, shine: parseFloat(getComputedStyle(this).getPropertyValue('--fui-glass-shine')) || 1, chroma: parseFloat(getComputedStyle(this).getPropertyValue('--fui-glass-chroma')) || 0, bg: c.sclera, edge: c.edge });
    } else {
      this._flat.clearRect(0, 0, w, w); this._flat.drawImage(this._src, 0, 0);
    }
    this._overlay(c, R, ri, rp, t, dpr);
  }
  _overlay(c, R, ri, rp, t, dpr) {
    const x = this._fx, w = this._w; x.clearRect(0, 0, w, w);
    if (!this._quiet.scanning) return;
    x.save(); x.translate(R, R);
    const sig = c.signal, r0 = ri * 1.06, fs = Math.max(8 * dpr, R * .042);
    x.font = `500 ${fs}px "IBM Plex Mono",monospace`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 1 * dpr;
    if (!still()) {
      const sa = (t * .0006) % (Math.PI * 2), g = x.createConicGradient ? x.createConicGradient(sa - .6, 0, 0) : null;
      if (g) { g.addColorStop(0, rgba(sig, 0)); g.addColorStop(.095, rgba(sig, .22)); g.addColorStop(.1, rgba(sig, 0)); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r0, 0, 7); x.fill(); }
      x.strokeStyle = rgba(sig, .6); x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(sa) * r0, Math.sin(sa) * r0); x.stroke();
    }
    x.strokeStyle = rgba(sig, .9); const cx0 = ri * .78;
    x.beginPath(); x.moveTo(-rp * .4, -rp); x.lineTo(cx0, -rp); x.moveTo(-rp * .4, rp); x.lineTo(cx0, rp); x.moveTo(cx0 - 4 * dpr, -rp); x.lineTo(cx0 - 4 * dpr, rp); x.stroke();
    x.strokeStyle = rgba(sig, .7); x.beginPath(); x.moveTo(-ri, ri * 1.08); x.lineTo(ri, ri * 1.08); x.moveTo(-ri, ri * 1.03); x.lineTo(-ri, ri * 1.13); x.moveTo(ri, ri * 1.03); x.lineTo(ri, ri * 1.13); x.stroke();
    x.fillStyle = rgba(sig, .9); x.fillText('LIMB ' + (11 + (this._model.seed % 30) / 10).toFixed(1), 0, ri * 1.08 + fs * .9);
    x.restore();
  }
}
define(FuiIris);
