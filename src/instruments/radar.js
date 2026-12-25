import { define, injectCSS } from '../core/base.js';
import { FuiPlot, f, sw } from '../core/plot.js';
import { still } from '../core/loop.js';
import { rng } from '../core/seed.js';
import { TAU, arc, pol } from '../core/svg.js';
import { textPath, textArc, arcSpan } from '../gen/stroke-font.js';

const CSS = `fui-radar{display:block;width:var(--fui-radar-size,min(70vw,380px));aspect-ratio:1}`;
const P = (r, a) => pol(r, a).map(f).join(' '),
  R = 410,
  deg = (a) => (a * 360) / TAU + 90;
export class FuiRadar extends FuiPlot {
  static square = true;
  static drive = { prop: 'blips', from: 0, to: 24, snap: true };
  static meta = {
    tag: 'fui-radar',
    category: 'instrument',
    job: 'read',
    summary:
      'A plan position radar: terrain contours under range rings, a sweep with a smooth fading trail, and tracked contacts that flare as it passes. The nearest contacts carry a leader and a code.',
    example: '<fui-radar blips="9" speed="1"></fui-radar>',
    props: {
      blips: { type: 'number', min: 0, max: 40, step: 1, default: 8, summary: 'Number of targets.' },
      speed: { type: 'number', min: 0, max: 4, step: 0.1, default: 1, summary: 'Sweep speed. 0 stops it.' },
      seed: { type: 'string', default: 'FUI', summary: 'Where the targets and the terrain sit.' },
    },
  };
  mount() {
    injectCSS('radar', CSS);
    this._a ??= -0.62;
    super.mount();
  }
  plot() {
    const small = this._w < 250,
      key = [...this.get('seed')].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) | 0, 3),
      r = rng(key),
      g = rng(key ^ 0x5bd1);
    let s = '',
      names = '';
    this._pts = Array.from({ length: this.get('blips') }, () => ({ a: r() * TAU, d: 0.15 + r() * 0.8 }));
    // terrain: nested wobbling loops, broken where they leave the scope
    let land = '';
    for (let k = 0; k < (small ? 2 : 4); k++) {
      const a = g() * TAU,
        q = R * (0.35 + g() * 0.5),
        cx = q * Math.cos(a),
        cy = q * Math.sin(a),
        ph = [g() * 6, g() * 6, g() * 6],
        big = 90 + g() * 90,
        n = small ? 3 : 6;
      for (let j = 1; j <= n; j++) {
        let pen = false;
        for (let i = 0; i <= 90; i++) {
          const t = (i / 90) * TAU,
            w =
              ((big * j) / n) *
              (1 +
                0.24 * Math.sin(2 * t + ph[0]) +
                0.15 * Math.sin(3 * t + ph[1] + j * 0.16) +
                0.07 * Math.sin(7 * t + ph[2] + j * 0.3)),
            x = cx + w * Math.cos(t),
            y = cy + w * Math.sin(t);
          if (Math.hypot(x, y) > R - 3) {
            pen = false;
            continue;
          }
          land += `${pen ? 'L' : 'M'}${f(x)} ${f(y)}`;
          pen = true;
        }
      }
    }
    s += `<circle class="kf" r="${R}" opacity=".05"/><path class="k" opacity=".3" d="${land}"/>`;
    // range
    for (const [k, o, dash] of [
      [0.25, 0.5, ''],
      [0.5, 0.75, ''],
      [0.75, 0.5, ''],
    ])
      s += `<circle class="k" r="${f(R * k)}" opacity="${o}" ${dash}/>`;
    if (!small)
      for (const k of [0.125, 0.375, 0.625, 0.875])
        s += `<circle class="k" r="${f(R * k)}" opacity=".32" stroke-dasharray="1 6"/>`;
    let ray = '';
    for (let a = 0; a < 360; a += 30) ray += `M${P(a % 90 ? R * 0.5 : 26, a)}L${P(R, a)}`;
    s += `<path class="k" opacity=".4" d="${ray}"/><path class="c" d="M-16 0H16M0 -16V16"/>`;
    // the sweep: wedges that share one edge, so the trail builds up without seams
    const n = 44,
      span = 96;
    let trail = '';
    for (let i = 1; i <= n; i++)
      trail += `<path class="af" opacity=".017" d="M0 0L${P(R, -span * (i / n) ** 1.25)}A${R} ${R} 0 0 1 ${P(R, 0)}Z"/>`;
    s += `<g data-sweep>${trail}<path class="a" ${sw(small ? 8 : 5)} d="M0 0V-${R}"/><path class="af" d="M-11 -${R + 34}H11L0 -${R + 8}Z"/></g>`;
    // contacts
    const named = small
      ? []
      : [...this._pts.keys()]
          .sort((a, b) => this._pts[a].d - this._pts[b].d)
          .filter((i) => this._pts[i].d > 0.3)
          .slice(0, 3);
    this._pts.forEach((p, i) => {
      const x = R * p.d * Math.cos(p.a),
        y = R * p.d * Math.sin(p.a),
        v = g() * 360,
        len = 26 + g() * 40,
        id = named.indexOf(i),
        q = small ? 15 : 10;
      s += `<g transform="translate(${f(x)} ${f(y)})">${small ? '' : `<path class="k" opacity=".6" stroke-dasharray="3 3" d="M0 0L${P(len, v)}"/>`}<g data-b="${i}"><circle class="af" r="${q * 2.6}" opacity=".16"/><circle class="af" r="${q}"/></g>`;
      if (id >= 0) {
        const side = x > 90 ? -1 : 1,
          t = `T-${String(i + 1).padStart(2, '0')}`,
          u = p.d.toFixed(2),
          al = side > 0 ? 'start' : 'end';
        names += `<g transform="translate(${f(x)} ${f(y)})"><rect class="sf" opacity=".78" x="${side > 0 ? 44 : -134}" y="-78" width="90" height="62"/><path class="c" d="M-22 -12V-22H-12M12 -22H22V-12M22 12V22H12M-12 22H-22V12"/><path class="c" d="M${22 * side} -22L${44 * side} -44H${130 * side}"/><path class="k" ${sw(3)} d="${textPath(t, { x: 48 * side, y: -52, size: 19, align: al })}"/><path class="k" ${sw(2.4)} d="${textPath(u, { x: 48 * side, y: -22, size: 15, align: al })}"/></g>`;
      }
      s += '</g>';
    });
    // the bezel
    let t1 = '',
      t2 = '',
      lb = '';
    for (let i = 0; i < (small ? 72 : 180); i++) {
      const a = i * (small ? 5 : 2);
      a % 10 ? (t1 += `M${P(R + 10, a)}L${P(R + 20, a)}`) : (t2 += `M${P(R + 10, a)}L${P(R + (a % 30 ? 26 : 34), a)}`);
    }
    for (let a = 0; a < 360; a += small ? 90 : 30) {
      const t = String(a).padStart(3, '0'),
        o = { r: R + 46, size: small ? 36 : 22 };
      lb += textArc(t, { ...o, from: a - arcSpan(t, o) / 2 + arcSpan('0', o) / 2 });
    }
    s += `<circle class="kx" r="${R}"/><path class="k" opacity=".55" d="${t1}"/><path class="kh" d="${t2}"/><path class="k" ${sw(small ? 5 : 3.2)} d="${lb}"/>`;
    if (!small) {
      let rl = '';
      for (const k of [0.25, 0.5, 0.75]) rl += textPath(String(k * 80), { x: 8, y: f(R * k - 9), size: 15 });
      s += `<path class="k" ${sw(2.4)} opacity=".85" d="${rl}"/>`;
      for (const a of [15, 105, 195, 285])
        s += `<path class="k" ${sw(7)} opacity=".8" d="${arc(R + 57, a - 5, a + 5)}"/>`;
    }
    return s + names;
  }
  drawn() {
    this._sw = this.querySelector('[data-sweep]');
    this._b = [...this.querySelectorAll('[data-b]')];
    this._last = 0;
    this._turn();
    this.runWhile(
      this.get('speed') > 0,
      (t) => {
        const dt = this._last ? Math.min(80, t - this._last) : 16;
        this._last = t;
        this._a = (this._a + dt * 0.0011 * this.get('speed')) % TAU;
        this._turn();
      },
      60,
    );
  }
  _turn() {
    this._sw.setAttribute('transform', `rotate(${f(deg(this._a))})`);
    this._b.forEach((e, i) => {
      const age = (((this._a - this._pts[i].a) % TAU) + TAU) % TAU;
      e.setAttribute('opacity', f(still() ? Math.max(0.6, 1 - age / 6) : Math.max(0.22, 1 - age / 4.6)));
      e.setAttribute('transform', `scale(${f(1 + 0.7 * Math.max(0, 1 - age / 0.5))})`);
    });
  }
}
define(FuiRadar);
