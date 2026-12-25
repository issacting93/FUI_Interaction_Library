import { FuiElement, define, injectCSS } from '../core/base.js';
import { h } from '../core/svg.js';

const W = 1301.5,
  H = 563.4,
  CX = W / 2,
  ZY = 263,
  STEP = 42;
const CSS = `
fui-pitch-scale{display:block;position:relative;color:var(--fui-ink);width:var(--fui-pitch-width,100%);aspect-ratio:${W}/${H};pointer-events:none;opacity:.92}
fui-pitch-scale>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
fui-pitch-scale .g{fill:none;stroke:currentColor;stroke-width:1.2}
fui-pitch-scale .sg{fill:none;stroke:var(--fui-signal);stroke-width:2.4}
fui-pitch-scale .fs{fill:var(--fui-signal)!important;opacity:1!important}
fui-pitch-scale .lad{transition:transform .5s var(--fui-ease)}
fui-pitch-scale text{fill:currentColor;font:400 14px var(--fui-font-mono);letter-spacing:.14em}
fui-pitch-scale .hd{font:500 15px var(--fui-font-mono);letter-spacing:.3em}
fui-pitch-scale .ft{font-size:12px;opacity:.6}
fui-pitch-scale:not([quiet=false]){opacity:0;transition:opacity .4s ease}
fui-pitch-scale:not([quiet=false]).fui-moving,fui-pitch-scale:not([quiet=false]).fui-scan,fui-pitch-scale:not([quiet=false])[reveal]:not([reveal=false]){opacity:.92}
@media (prefers-reduced-motion:reduce){fui-pitch-scale .lad{transition:none}}
`;
let uid = 0;
export class FuiPitchScale extends FuiElement {
  static drive = { prop: 'step', from: 0, to: (el) => el.get('of') - 1 };
  static meta = {
    tag: 'fui-pitch-scale',
    category: 'instrument',
    job: 'read',
    summary:
      'A pitch ladder with one rung per step. The twin ladders slide so the current rung sits on the horizon between a pair of brackets, with a SYS | TRG header and a segmented step counter. Quiet until it moves unless told otherwise.',
    example: '<fui-pitch-scale step="3" of="8" reveal style="--fui-pitch-width:640px"></fui-pitch-scale>',
    props: {
      step: {
        type: 'number',
        min: 0,
        max: 20,
        step: 0.05,
        default: 0,
        summary: 'Current step, 0 based. Fractions slide smoothly.',
      },
      of: { type: 'number', min: 1, max: 20, step: 1, default: 8, summary: 'Number of steps (rungs).' },
      left: { type: 'string', default: 'SYS', summary: 'Left header label.' },
      right: { type: 'string', default: 'TRG', summary: 'Right header label.' },
      quiet: { type: 'boolean', default: true, summary: 'Hide until moving or scanning.' },
      reveal: { type: 'boolean', default: false, summary: 'Force visible.' },
    },
  };
  mount() {
    injectCSS('pitch-scale', CSS);
    this._id = 'fps' + ++uid;
    this.setAttribute('aria-hidden', 'true');
  }
  propChanged(n) {
    if (n === 'step' && this._lad) this._slide();
    else this.invalidate();
  }
  _slide() {
    this._lad.style.transform = `translateY(${-this.get('step') * STEP}px)`;
    this._cnt?.forEach((t, i) => t.classList.toggle('fs', i === Math.round(this.get('step'))));
  }
  update() {
    const n = this.get('of'),
      v = this.get('step'),
      id = this._id,
      svg = h('svg', { viewBox: `0 0 ${W} ${H}` });
    const defs = h('defs', {}, svg);
    const gr = h('linearGradient', { id: id + 'g', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    [
      [0, 0],
      [0.22, 1],
      [0.78, 1],
      [1, 0],
    ].forEach(([o, a]) => h('stop', { offset: o, 'stop-color': '#fff', 'stop-opacity': a }, gr));
    const hz = h('linearGradient', { id: id + 'h', x1: 0, y1: 0, x2: 1, y2: 0 }, defs);
    [
      [0, 0],
      [0.18, 1],
      [0.4, 1],
      [0.6, 1],
      [0.82, 1],
      [1, 0],
    ].forEach(([o, a]) => h('stop', { offset: o, 'stop-color': '#fff', 'stop-opacity': a }, hz));
    const mk = h('mask', { id: id + 'm', maskUnits: 'userSpaceOnUse', x: 0, y: ZY - 190, width: W, height: 380 }, defs);
    h('rect', { x: 0, y: ZY - 190, width: W, height: 380, fill: `url(#${id}g)` }, mk);
    const hm = h('mask', { id: id + 'hm', maskUnits: 'userSpaceOnUse', x: 0, y: ZY - 4, width: W, height: 8 }, defs);
    h('rect', { x: 0, y: ZY - 4, width: W, height: 8, fill: `url(#${id}h)` }, hm);
    // horizon, dashed, fading outward, with a gap for the ladders
    h(
      'line',
      { x1: 50, x2: CX - 190, y1: ZY, y2: ZY, class: 'g', 'stroke-dasharray': '14 22', mask: `url(#${id}hm)` },
      svg,
    );
    h(
      'line',
      { x1: CX + 190, x2: W - 50, y1: ZY, y2: ZY, class: 'g', 'stroke-dasharray': '14 22', mask: `url(#${id}hm)` },
      svg,
    );
    // ladders: one rung per step, 42 units apart, minor tick halfway
    const mask = h('g', { mask: `url(#${id}m)` }, svg),
      lad = h('g', { class: 'lad' }, mask);
    this._lad = lad;
    for (let i = 0; i < n; i++)
      for (const s of [-1, 1]) {
        const y = ZY + i * STEP,
          x0 = CX + s * 44,
          x1 = CX + s * 78;
        h('line', { x1: x0, x2: x1, y1: y, y2: y, class: 'g', 'stroke-width': 1.6 }, lad);
        if (i < n - 1)
          h('line', { x1: x0, x2: CX + s * 62, y1: y + STEP / 2, y2: y + STEP / 2, class: 'g', opacity: 0.55 }, lad);
        h('text', { x: CX + s * 94, y: y + 5, 'text-anchor': s < 0 ? 'end' : 'start' }, lad).textContent = String(
          i + 1,
        ).padStart(2, '0');
      }
    // fixed centre: brackets around the current rung, a signal tick each side, tiny centre mark
    for (const s of [-1, 1]) {
      h('path', { d: `M${CX + s * 138} ${ZY - 16}h${-s * 14}v32h${s * 14}`, class: 'g', 'stroke-width': 1.8 }, svg);
      h('path', { d: `M${CX + s * 32} ${ZY}h${s * 10}`, class: 'sg' }, svg);
    }
    h('path', { d: `M${CX} ${ZY - 5} l5 5 l-5 5 l-5 -5z`, class: 'fs' }, svg);
    // header tab
    const L = this.get('left'),
      R = this.get('right'),
      hy = 44,
      hw = 96;
    h(
      'path',
      { d: `M${CX - hw - 24} ${hy + 16}v-16h22 M${CX + hw + 24} ${hy + 16}v-16h-22`, class: 'g', 'stroke-width': 1.8 },
      svg,
    );
    h('line', { x1: CX, x2: CX, y1: hy - 2, y2: hy + 18, class: 'sg', 'stroke-width': 2 }, svg);
    h('text', { x: CX - 22, y: hy + 12, class: 'hd', 'text-anchor': 'end' }, svg).textContent = L;
    h('text', { x: CX + 22, y: hy + 12, class: 'hd' }, svg).textContent = R;
    // step counter
    const cy = ZY + 236,
      gap = 16,
      x0 = CX - ((n - 1) * gap) / 2;
    this._cnt = [];
    for (let i = 0; i < n; i++) {
      const t = h(
        'rect',
        { x: x0 + i * gap - 2, y: cy - 6, width: 4, height: 12, fill: 'currentColor', opacity: 0.5, class: '' },
        svg,
      );
      this._cnt.push(t);
    }
    h('text', { x: CX, y: cy + 30, 'text-anchor': 'middle', class: 'ft' }, svg).textContent =
      `${L} ${String(Math.round(v) + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`;
    this.innerHTML = '';
    this.append(svg);
    this._slide();
    this._cnt.forEach((t) => {
      t.setAttribute('opacity', '');
    });
  }
}
define(FuiPitchScale);
