import { define, injectCSS } from '../core/base.js';
import { FuiPlot, f, sw } from '../core/plot.js';
import { arc, pol } from '../core/svg.js';
import { rng } from '../core/seed.js';
import { gearPath, planets } from '../gen/gear.js';
import { textArc, arcSpan } from '../gen/stroke-font.js';
import { chatter } from '../gen/noise.js';

const CSS = `
fui-geared-reticle{display:block;width:var(--fui-reticle-size,min(70vw,420px));aspect-ratio:1;cursor:pointer}
fui-geared-reticle .pawl{fill:var(--fui-ink);opacity:.4;transition:transform .25s ease-out;transform:translateY(-34px)}
fui-geared-reticle[locked]:not([locked=false]) .pawl{fill:var(--fui-signal);opacity:1;transform:none}
fui-geared-reticle .lockmark{transition:opacity .25s;opacity:0}
fui-geared-reticle[locked]:not([locked=false]) .lockmark{opacity:1}
@media (prefers-reduced-motion:reduce){fui-geared-reticle :is(.pawl,.lockmark){transition:none}}
`;
const P = (r, a) => pol(r, a).map(f).join(' '),
  hole = (r) => `M${f(r)} 0A${f(r)} ${f(r)} 0 1 0 ${f(-r)} 0A${f(r)} ${f(r)} 0 1 0 ${f(r)} 0Z`;
/** A window through a wheel: a slot between two radii. */
const slot = (r0, r1, a0, a1) =>
  `M${P(r0, a0)}L${P(r1, a0)}A${r1} ${r1} 0 0 1 ${P(r1, a1)}L${P(r0, a1)}A${r0} ${r0} 0 0 0 ${P(r0, a0)}Z`;
export class FuiGearedReticle extends FuiPlot {
  static square = true;
  static drive = { prop: 'speed', from: 0, to: 4 };
  static modes = { locked: 'locked' };
  static meta = {
    tag: 'fui-geared-reticle',
    category: 'instrument',
    job: 'point',
    summary:
      'A crosshair inside a working gear train: a toothed ring, four planet wheels and a sun gear that mesh and turn at their true ratios. Click or set locked to stop it; four pawls drop into the rim.',
    example: '<fui-geared-reticle teeth="24" speed="1"></fui-geared-reticle>',
    props: {
      teeth: {
        type: 'number',
        min: 8,
        max: 48,
        step: 1,
        default: 24,
        summary: 'Teeth on the outer rim. The wheels inside follow it.',
      },
      speed: { type: 'number', min: 0, max: 4, step: 0.05, default: 1, summary: 'Turning speed. 0 stops it.' },
      locked: { type: 'boolean', default: false, summary: 'Stop and drop the pawls.' },
    },
  };
  mount() {
    injectCSS('geared-reticle', CSS);
    this._a ??= 0;
    super.mount();
  }
  ready() {
    if (this._click) return;
    this._click = () => {
      this.locked = !this.get('locked');
      this.emit('fui-lock', { locked: this.get('locked') });
    };
    this.addEventListener('click', this._click);
  }
  plot() {
    const T = this.get('teeth'),
      small = this._w < 250,
      r = rng(T * 97 + 11),
      ring = T * Math.max(small ? 2 : 3, Math.ceil((small ? 44 : 60) / T)),
      z = Math.max(5, Math.round(ring * 0.19)),
      sun = ring - 2 * z,
      u = 372 / ring,
      Rs = u * sun,
      Rz = u * z,
      orbit = Rs + Rz;
    this._train = planets(ring, sun, 4);
    let s = '',
      d = '';
    // the ring: castle teeth outside, fine teeth inside
    const p = 360 / T;
    for (let i = 0; i < T; i++) {
      const a = i * p;
      d += `${i ? 'L' : 'M'}${P(436, a - p * 0.5)}A436 436 0 0 1 ${P(436, a - p * 0.27)}L${P(466, a - p * 0.2)}A466 466 0 0 1 ${P(466, a + p * 0.2)}L${P(436, a + p * 0.27)}`;
    }
    d += `A436 436 0 0 1 ${P(436, 359.99 - p * 0.5)}Z`;
    let marks = '',
      codes = '',
      bolts = '';
    for (let i = 0; i < T; i++) marks += `M${P(428, (i + 0.5) * p)}L${P(416, (i + 0.5) * p)}`;
    if (!small)
      for (let k = 0; k < 4; k++) {
        const t = chatter(r, 16),
          sz = 15,
          a0 = k * 90 + 14;
        codes += textArc(t, { r: 400, from: a0, size: sz });
        const e = a0 + arcSpan(t, { r: 400, size: sz }) + 4;
        if (e < k * 90 + 70) codes += `M${P(407, e)}A407 407 0 0 1 ${P(407, k * 90 + 74)}`;
      }
    for (let k = 0; k < 4; k++)
      bolts += `<circle class="sf" r="13" transform="rotate(${k * 90}) translate(0 -410)"/><circle class="k" r="13" transform="rotate(${k * 90}) translate(0 -410)"/><circle class="kf" r="5" transform="rotate(${k * 90}) translate(0 -410)"/>`;
    s += `<g data-g="ring"><path class="kf" fill-rule="evenodd" opacity=".13" d="${d}${gearPath(ring, 372, { inside: true })}"/><path class="kh" d="${d}"/><path class="k" d="${gearPath(ring, 372, { inside: true })}"/><circle class="k" r="430" opacity=".5"/><path class="k" opacity=".7" d="${marks}"/><path class="k" ${sw(2.4)} opacity=".85" d="${codes}"/>${bolts}</g>`;
    // the planets: solid wheels, each with its own windows
    const zg = gearPath(z, Rz),
      cut = [0, 1, 2].map((k) => slot(f(Rz * 0.3), f(Rz * 0.62), k * 120 + 16, k * 120 + 104)).join('');
    this._train.at.forEach((q, i) => {
      const [x, y] = pol(orbit, q.a);
      s += `<g transform="translate(${f(x)} ${f(y)})"><g data-g="planet" data-i="${i}"><path class="kf" fill-rule="evenodd" opacity=".9" d="${zg}${cut}"/><circle class="sf" r="${f(Rz * 0.13)}"/></g></g>`;
    });
    // the carrier: arcs that hold the planets, still
    let arms = '';
    this._train.at.forEach((q, i) => {
      const n = this._train.at[(i + 1) % 4].a + (i === 3 ? 360 : 0),
        g = (Rz / orbit) * 57.3 + 7;
      if (n - q.a > g * 2 + 4) arms += arc(f(orbit), q.a + g, n - g);
    });
    s += `<path class="k" ${sw(small ? 16 : 12)} opacity=".22" d="${arms}"/><path class="k" d="${arms}"/>`;
    // the sun: an open wheel around the sight
    const Ri = Rs * 0.66,
      win = Array.from({ length: 6 }, (_, k) => slot(f(Rs * 0.74), f(Rs * 0.86), k * 60 + 8, k * 60 + 52)).join('');
    s += `<g data-g="sun"><path class="kf" fill-rule="evenodd" opacity=".3" d="${gearPath(sun, Rs)}${win}${hole(Ri)}"/><path class="k" d="${gearPath(sun, Rs)}${win}"/><circle class="kh" r="${f(Ri)}"/></g>`;
    // the sight
    let mil = '';
    for (const a of [0, 90, 180, 270])
      for (let k = 1; k < 6; k++) {
        const [x, y] = pol(Ri * (0.3 + k * 0.1), a),
          L = k % 2 ? 5 : 10;
        mil += a % 180 ? `M${f(x)} ${f(y - L)}v${2 * L}` : `M${f(x - L)} ${f(y)}h${2 * L}`;
      }
    s += `<path class="c" d="M${f(-Ri * 0.92)} 0H${f(-Ri * 0.22)}M${f(Ri * 0.22)} 0H${f(Ri * 0.92)}M0 ${f(-Ri * 0.92)}V${f(-Ri * 0.22)}M0 ${f(Ri * 0.22)}V${f(Ri * 0.92)}"/>${small ? '' : `<path class="k" opacity=".7" d="${mil}"/>`}<circle class="k" r="${f(Ri * 0.56)}" opacity=".35" stroke-dasharray="1 5"/>`;
    s += `<path class="a" ${sw(9)} d="${arc(f(Ri * 0.8), -32, 32)}${arc(f(Ri * 0.8), 148, 212)}"/><circle class="cf" r="8"/><circle class="lockmark a" r="24" ${sw(6)}/>`;
    for (let k = 0; k < 4; k++)
      s += `<g transform="rotate(${k * 90 + 45})"><path class="pawl" d="M-24 -496H24L11 -447H-11Z"/></g>`;
    return s;
  }
  drawn() {
    this._parts = [...this.querySelectorAll('[data-g]')];
    this._turn();
    this._last = 0;
    this.runWhile(
      !this.get('locked') && this.get('speed') > 0,
      (t) => {
        const dt = this._last ? Math.min(80, t - this._last) : 16;
        this._last = t;
        this._a += dt * 0.012 * this.get('speed');
        this._turn();
      },
      60,
    );
  }
  _turn() {
    const t = this._train.turn(this._a);
    for (const g of this._parts) {
      const k = g.dataset.g;
      g.setAttribute(
        'transform',
        `rotate(${f((k === 'planet' ? this._train.at[g.dataset.i].turn + t.planet : k === 'ring' ? this._train.ring + t.ring : t.sun) % 360)})`,
      );
    }
  }
}
define(FuiGearedReticle);
