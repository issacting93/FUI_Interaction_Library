import { define, injectCSS } from '../core/base.js';
import { FuiPlot, f, sw } from '../core/plot.js';
import { pol, arc, clamp } from '../core/svg.js';
import { textPath, textArc, arcSpan } from '../gen/stroke-font.js';

const CSS = `
fui-signal-wheel{display:block;width:var(--fui-dial-size,min(70vw,360px));aspect-ratio:1;touch-action:none;cursor:grab;outline:none}
fui-signal-wheel:active{cursor:grabbing}
fui-signal-wheel:focus-visible{outline:2px solid var(--fui-signal);outline-offset:6px}
`;
const P = (r, a) => pol(r, a).map(f).join(' '),
  F = 330; // F: radius of the field, likelihood 1
export class FuiSignalWheel extends FuiPlot {
  static square = true;
  static drive = { prop: 'likelihood', from: 0, to: 1 };
  static meta = {
    tag: 'fui-signal-wheel',
    category: 'instrument',
    job: 'point',
    summary:
      'A draggable wheel that reads two things at once: the angle is polarity (-1 to 1), the distance from the centre is likelihood (0 to 1). A field of dots swells around the marker and the rim fills with the polarity. Fires fui-input while you drag. Arrow keys nudge it.',
    example: '<fui-signal-wheel polarity="0.3" likelihood="0.6"></fui-signal-wheel>',
    props: {
      polarity: {
        type: 'number',
        min: -1,
        max: 1,
        step: 0.01,
        default: 0,
        summary: 'Angle of the marker. -1 is the left end, 1 the right end, 0 straight up.',
      },
      likelihood: {
        type: 'number',
        min: 0,
        max: 1,
        step: 0.01,
        default: 0.5,
        summary: 'Distance of the marker from the centre.',
      },
    },
  };
  mount() {
    injectCSS('signal-wheel', CSS);
    this.tabIndex = 0;
    this.setAttribute('role', 'slider');
    this.setAttribute('aria-label', 'Polarity and likelihood');
    const at = (e) => {
      const b = this.getBoundingClientRect(),
        x = e.clientX - b.left - b.width / 2,
        y = e.clientY - b.top - b.height / 2,
        R = (b.width / 1000) * F;
      const a = (Math.atan2(x, -y) * 180) / Math.PI;
      this._set(clamp(a / 150, -1, 1), clamp(Math.hypot(x, y) / R));
    };
    super.mount();
    if (this._wired) return;
    this._wired = true;
    this.addEventListener('pointerdown', (e) => {
      this.setPointerCapture(e.pointerId);
      this._drag = true;
      at(e);
    });
    this.addEventListener('pointermove', (e) => {
      if (this._drag) at(e);
    });
    for (const n of ['pointerup', 'pointercancel'])
      this.addEventListener(n, () => {
        this._drag = false;
      });
    this.addEventListener('keydown', (e) => {
      const s = e.shiftKey ? 0.1 : 0.02,
        p = this.get('polarity'),
        l = this.get('likelihood');
      const m = { ArrowLeft: [p - s, l], ArrowRight: [p + s, l], ArrowUp: [p, l + s], ArrowDown: [p, l - s] }[e.key];
      if (m) {
        e.preventDefault();
        this._set(clamp(m[0], -1, 1), clamp(m[1]));
      }
    });
  }
  _set(p, l) {
    this.polarity = +p.toFixed(3);
    this.likelihood = +l.toFixed(3);
    this.emit('fui-input', { polarity: this.get('polarity'), likelihood: this.get('likelihood') });
  }
  plot() {
    const p = this.get('polarity'),
      l = this.get('likelihood'),
      a = p * 150,
      R = l * F,
      [x, y] = pol(R, a),
      small = this._w < 250,
      lo = Math.min(0, a),
      hi = Math.max(0, a);
    let s = '';
    s += `<path class="kf" opacity=".05" d="M0 0L${P(F + 14, -150)}A${F + 14} ${F + 14} 0 1 1 ${P(F + 14, 150)}Z"/>`;
    // the read sector
    if (hi - lo > 0.5)
      s += `<path class="af" opacity=".1" d="M0 0L${P(F + 14, lo)}A${F + 14} ${F + 14} 0 0 1 ${P(F + 14, hi)}Z"/>`;
    // the field: dots grow with closeness to the marker
    const lv = ['', '', '', '', ''],
      rows = small ? 6 : 11;
    for (let k = 1; k <= rows; k++) {
      const q = (F * k) / rows,
        n = Math.max(3, Math.round((300 * q) / 57.3 / (F / rows)));
      for (let i = 0; i <= n; i++) {
        const b = -150 + (300 * i) / n,
          [u, w] = pol(q, b),
          e = Math.exp(-((u - x) ** 2 + (w - y) ** 2) / 15000);
        lv[Math.min(4, Math.floor(e * 5.6))] += `M${f(u)} ${f(w)}h.01`;
      }
    }
    const z = small ? 1.7 : 1;
    lv.forEach((d, i) => {
      if (d)
        s += `<path class="${i > 2 ? 'c' : 'k'}" style="stroke-width:${f([3.2, 6, 9.5, 13, 17][i] * z)};vector-effect:none;stroke-linecap:round" opacity="${[0.42, 0.6, 0.75, 0.9, 1][i]}" d="${d}"/>`;
    });
    for (const k of [0.5, 1])
      s += `<path class="k" opacity="${k === 1 ? 0.8 : 0.4}" d="${arc(f(F * k + (k === 1 ? 14 : 0)), -150, 150)}"/>`;
    s += `<path class="k" opacity=".5" d="M0 0L${P(F + 14, -150)}M0 0L${P(F + 14, 150)}M0 -30V-${F + 14}"/>`;
    // the rim: cells that fill from zero toward the reading
    const step = small ? 6 : 3;
    let on = '',
      off = '';
    for (let b = -150; b < 150; b += step) {
      const m = b + step / 2,
        g = step * 0.2,
        d = `M${P(366, b + g)}L${P(404, b + g)}A404 404 0 0 1 ${P(404, b + step - g)}L${P(366, b + step - g)}A366 366 0 0 0 ${P(366, b + g)}Z`;
      m > lo && m < hi ? (on += d) : (off += d);
    }
    s += `<path class="kf" opacity=".2" d="${off}"/><path class="af" d="${on}"/>`;
    let tk = '',
      TK = '',
      lb = '';
    for (let b = -150; b <= 150; b += 7.5)
      b % 30 ? (tk += `M${P(414, b)}L${P(423, b)}`) : (TK += `M${P(414, b)}L${P(434, b)}`);
    for (let b = -150; b <= 150; b += small ? 150 : 75) {
      const v = b / 150,
        [u, w] = pol(438, Math.abs(b) === 150 ? b * 0.9 : b),
        z = small ? 30 : 20;
      lb += textPath(`${v > 0 ? '+' : ''}${v.toFixed(1)}`, {
        x: u,
        y: b ? w + z / 2 : w - 4,
        size: z,
        align: b ? (b > 0 ? 'start' : 'end') : 'middle',
      });
    }
    s += `<path class="k" opacity=".6" d="${tk}"/><path class="kh" d="${TK}"/><path class="k" ${sw(small ? 5.5 : 3.4)} d="${lb}"/>`;
    if (!small)
      s += `<path class="k" ${sw(3)} opacity=".7" d="${textArc('NEGATIVE', { r: 450, from: -56, size: 18 })}${textArc('POSITIVE', { r: 450, from: 56 - arcSpan('POSITIV', { r: 450, size: 18 }), size: 18 })}"/>`;
    // the reading
    s += R > 4 ? `<path class="a" opacity=".85" d="${arc(f(R), -150, 150)}"/>` : '';
    s += `<path class="a" ${sw(small ? 9 : 6)} d="M0 0L${f(x)} ${f(y)}"/><circle class="sf" r="15"/><circle class="kh" r="15"/><circle class="kf" r="5"/>`;
    s += `<g transform="translate(${f(x)} ${f(y)})"><circle class="sf" r="27"/><circle class="a" r="27" ${sw(small ? 8 : 5)}/><circle class="af" r="12"/>${small ? '' : '<path class="c" d="M-56 0H-36M36 0H56M0 -56V-36M0 36V56"/><circle class="c" r="46" opacity=".5" stroke-dasharray="2 5"/>'}</g>`;
    // the numbers sit in the gap at the foot, clear of the field
    const pt = `${p < 0 ? '-' : '+'}${Math.abs(p).toFixed(2)}`,
      lt = l.toFixed(2),
      n = small ? 60 : 44;
    s += small
      ? `<path class="k" ${sw(9)} d="${textPath(pt, { x: 0, y: 420, size: n, align: 'middle' })}"/>`
      : `<path class="k" ${sw(6.5)} d="${textPath(pt, { x: -20, y: 412, size: n, align: 'end' })}${textPath(lt, { x: 30, y: 412, size: n })}"/><path class="k" opacity=".5" d="M4 362V446"/><path class="k" ${sw(2.6)} opacity=".8" d="${textPath('POLARITY', { x: -20, y: 442, size: 15, align: 'end' })}${textPath('LIKELIHOOD', { x: 30, y: 442, size: 15 })}"/>`;
    this.setAttribute('aria-valuemin', '-1');
    this.setAttribute('aria-valuemax', '1');
    this.setAttribute('aria-valuenow', p.toFixed(2));
    this.setAttribute('aria-valuetext', `polarity ${p.toFixed(2)}, likelihood ${l.toFixed(2)}`);
    return s;
  }
}
define(FuiSignalWheel);
