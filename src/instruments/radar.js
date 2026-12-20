import { FuiElement, define, injectCSS } from '../core/base.js';
import { tokens, rgba } from '../core/theme.js';
import { frame, still } from '../core/loop.js';
import { rng } from '../core/seed.js';
import { watchVisible } from '../core/svg.js';

const CSS = `fui-radar{display:block;width:var(--fui-radar-size,min(70vw,380px));aspect-ratio:1}fui-radar canvas{width:100%;height:100%;display:block}`;
export class FuiRadar extends FuiElement {
  static meta = {
    tag: 'fui-radar', category: 'instrument',
    summary: 'A rotating radar: range rings, a sweep with a fading trail, and blips that light as the sweep passes and fade after.',
    example: '<fui-radar blips="9" speed="1"></fui-radar>',
    props: {
      blips: { type: 'number', min: 0, max: 40, step: 1, default: 8, summary: 'Number of targets.' },
      speed: { type: 'number', min: 0, max: 4, step: .1, default: 1, summary: 'Sweep speed. 0 stops it.' },
      seed: { type: 'string', default: 'FUI', summary: 'Where the targets sit.' },
    },
  };
  mount() {
    injectCSS('radar', CSS); this._cv = document.createElement('canvas'); this._cv.setAttribute('aria-hidden', 'true'); this.append(this._cv); this._a = 0; this._vis = watchVisible(this);
    this._ro = new ResizeObserver(() => { const d = Math.min(2, devicePixelRatio || 1), w = Math.max(2, Math.round(this.clientWidth * d)); this._cv.width = this._cv.height = w; this._draw(); }); this._ro.observe(this);
    this._off = frame((t) => { if (!this._vis.on) return; this._a = (this._a + .02 * this.get('speed')) % (Math.PI * 2); this._draw(); }); if (still()) this._draw();
  }
  unmount() { this._off?.(); this._ro?.disconnect(); this._vis?.stop(); }
  propChanged(n) { if (n !== 'speed') this._pts = null; }
  themeChanged() { this._c = null; }
  update() { this._draw(); }
  _draw() {
    const cv = this._cv, W = cv.width; if (!W) return; const x = cv.getContext('2d'), c = this._c ||= tokens(this, { ink: 'ink', signal: 'signal', line: 'line' }), R = W * .46, cx = W / 2, s = W / 400;
    if (!this._pts) { const r = rng([...this.get('seed')].reduce((a, ch) => a * 31 + ch.charCodeAt(0) | 0, 3)); this._pts = Array.from({ length: this.get('blips') }, () => ({ a: r() * Math.PI * 2, d: .15 + r() * .8 })); }
    x.clearRect(0, 0, W, W); x.strokeStyle = rgba(c.ink, .5); x.lineWidth = s;
    for (const k of [.25, .5, .75, 1]) { x.beginPath(); x.arc(cx, cx, R * k, 0, 7); x.stroke(); }
    x.beginPath(); x.moveTo(cx - R, cx); x.lineTo(cx + R, cx); x.moveTo(cx, cx - R); x.lineTo(cx, cx + R); x.stroke();
    for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2, L = i % 6 === 0 ? 10 : 5; x.beginPath(); x.moveTo(cx + Math.cos(a) * R, cx + Math.sin(a) * R); x.lineTo(cx + Math.cos(a) * (R - L * s), cx + Math.sin(a) * (R - L * s)); x.stroke(); }
    const A = this._a; for (let i = 0; i < 40; i++) { x.strokeStyle = rgba(c.signal, (1 - i / 40) * .35); x.lineWidth = 2 * s; x.beginPath(); x.moveTo(cx, cx); x.lineTo(cx + Math.cos(A - i * .03) * R, cx + Math.sin(A - i * .03) * R); x.stroke(); }
    x.strokeStyle = rgba(c.signal); x.lineWidth = 1.6 * s; x.beginPath(); x.moveTo(cx, cx); x.lineTo(cx + Math.cos(A) * R, cx + Math.sin(A) * R); x.stroke();
    for (const p of this._pts) { const age = ((A - p.a) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2), al = still() ? .8 : Math.max(.12, 1 - age / 4); x.fillStyle = rgba(c.signal, al); x.beginPath(); x.arc(cx + Math.cos(p.a) * R * p.d, cx + Math.sin(p.a) * R * p.d, (2 + 3 * (age < .4)) * s, 0, 7); x.fill(); }
  }
}
define(FuiRadar);
