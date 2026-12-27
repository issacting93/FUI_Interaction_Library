import { define, injectCSS } from '../core/base.js';
import { FuiPlot } from '../core/plot.js';
import { h, arc, pol } from '../core/svg.js';
import { play, halt, sample, ramp } from '../core/play.js';
import * as M from '../gen/select-motion.js';

const CSS = `
fui-selector-dial{display:block;width:var(--fui-dial-size,min(70vw,280px));aspect-ratio:1;outline:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
fui-selector-dial:focus-visible{outline:2px solid var(--fui-signal);outline-offset:4px}
fui-selector-dial .ring{fill:none;stroke:var(--fui-ink);stroke-width:10;opacity:.1}
fui-selector-dial .dots{stroke-dasharray:2 3}
fui-selector-dial .box{fill:var(--fui-surface)}
fui-selector-dial text{fill:var(--fui-ink);font:400 14px var(--fui-font-mono);letter-spacing:2.4px;text-anchor:middle}
`;
/** The parts the dial and the large sight share: a diamond, a dotted one inside it, a dim ring and the slot at the top. */
function frame(g) {
  const square = (half, rx, cls) =>
    h('rect', { x: -half, y: -half, width: half * 2, height: half * 2, rx, class: cls, transform: 'rotate(45)' }, g);
  square(94.5, 15.5, 'd');
  square(85.8, 16, 'd dots');
  h('circle', { r: 62.8, class: 'ring' }, g);
  h('rect', { x: -4.4, y: -110.2, width: 8.8, height: 27, rx: 4.4, class: 'tn' }, g);
  h('rect', { x: -4.4, y: -110.2, width: 8.8, height: 27, rx: 4.4, class: 'k' }, g);
  h('circle', { cy: -105.7, r: 2, class: 'kf' }, g);
}
export class FuiSelectorDial extends FuiPlot {
  static square = true;
  static view = '-140 -140 280 280';
  static drive = { prop: 'index', from: 0, to: (el) => el.get('count') - 1, snap: true };
  static meta = {
    tag: 'fui-selector-dial',
    category: 'instrument',
    job: 'choose',
    summary:
      'The hub of a select screen: a diamond with a pointer at its top, one tick for each choice and the name of the current one. Each step swings the pointer once round. Click a side or use the arrow keys.',
    example: '<fui-selector-dial count="6" index="1" label="XLR8"></fui-selector-dial>',
    props: {
      index: { type: 'number', min: 0, max: 59, step: 1, default: 0, summary: 'The current choice.' },
      count: { type: 'number', min: 2, max: 60, step: 1, default: 6, summary: 'How many choices there are.' },
      label: { type: 'string', default: '', summary: 'Name of the current choice. Empty hides it.' },
    },
  };
  mount() {
    injectCSS('selector-dial', CSS);
    this.tabIndex = 0;
    this.setAttribute('role', 'slider');
    if (!this.hasAttribute('aria-label')) this.setAttribute('aria-label', 'Choice');
    super.mount();
    if (this._wired) return;
    this._wired = true;
    this.addEventListener('click', (e) => {
      const b = this.getBoundingClientRect();
      this._by(e.clientX < b.left + b.width / 2 ? -1 : 1);
    });
    this.addEventListener('keydown', (e) => {
      const n = this.get('count');
      const to = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
      const end = { Home: 0, End: n - 1 }[e.key];
      if (to === undefined && end === undefined) return;
      e.preventDefault();
      if (to) this._by(to);
      else if (end !== this.get('index')) this._go(end, end ? 1 : -1);
    });
  }
  gone() {
    halt(this);
    this._pose = null;
  }
  propChanged(name) {
    if (name === 'label' && !this._turning) this._word = this.get('label');
  }
  _by(dir) {
    const n = this.get('count');
    this._go((this.get('index') + dir + n) % n, dir);
  }
  _go(index, dir) {
    this.step(dir, index);
    this.emit('fui-step', { index, dir });
  }
  /** Move to the next choice (dir 1) or the one before (-1), with one swing of the pointer. */
  step(dir = 1, index = (this.get('index') + dir + this.get('count')) % this.get('count')) {
    const each = 360 / this.get('count');
    const from = this._ticks ?? -this.get('index') * each;
    this._word ??= this.get('label');
    this._turning = true;
    this.index = index;
    let to = -index * each;
    while ((to - from) * dir > 1e-6) to -= 360 * dir; // the ticks turn the same way as the pointer
    while ((from - to) * dir > 360) to += 360 * dir;
    return play(this, M.TURN, (f) => {
      if (f >= M.CHANGE || f >= M.TURN) {
        this._turning = false;
        this._word = this.get('label');
      }
      const s = sample(M.SPIN, f);
      this._ticks = f >= M.TURN ? undefined : from + (to - from) * (s / 360);
      this._put(
        f >= M.TURN
          ? null
          : { spin: -s * dir, tag: f < M.CHANGE ? sample(M.LABEL_OUT, f) : sample(M.LABEL_IN, f - 12) },
      );
    });
  }
  /** A large sight comes up, turns upright and shrinks into the dial. */
  arrive() {
    this._turning = false;
    this._ticks = undefined;
    return play(this, M.ARRIVE, (f) => this._put(f >= M.ARRIVE ? null : { arrive: f }));
  }
  _put(pose) {
    this._pose = pose;
    this.drawn();
  }
  drawn() {
    const g = this._g;
    if (!g) return;
    const { spin = 0, tag = 0, arrive: f } = this._pose || {};
    const set = (el, t, o = 1) => {
      el.setAttribute('transform', t);
      el.style.opacity = o;
    };
    g.spin.setAttribute('transform', `rotate(${spin})`);
    g.ticks.setAttribute('transform', `rotate(${this._ticks ?? (-this.get('index') * 360) / this.get('count')})`);
    g.text.textContent = this._word ?? this.get('label');
    const on = f === undefined || f >= 18;
    g.sight.style.display = on ? 'none' : '';
    set(
      g.dial,
      on ? '' : `translate(0 ${sample(M.DIAL_Y, f - 9)}) scale(${ramp(f, 9, 14)})`,
      on ? 1 : ramp(f, 9, 12.5),
    );
    if (!on)
      set(
        g.sight,
        `translate(0 ${sample(M.SIGHT_Y, f)}) rotate(${Math.min(0, (f - 11) * 9.2)}) scale(${sample(M.SIGHT_SIZE, f - 11)})`,
        f < 2 ? 0 : sample(M.SIGHT_SHOW, f - 13),
      );
    set(
      g.tag,
      `translate(0 ${f === undefined ? tag : Math.max(0, 27 - f) * 2.3})`,
      f === undefined ? 1 : ramp(f, 18.8, 24),
    );
    g.tag.style.display = g.text.textContent ? '' : 'none';
  }
  draw(svg) {
    const n = this.get('count');
    const i = this.get('index');
    const sight = h('g', {}, svg);
    frame(sight);
    for (const x of [-110, 110])
      h('rect', { x: x - 10.7, y: -3.7, width: 21.4, height: 7.4, rx: 3.7, class: 'k' }, sight);
    h('circle', { r: 17.4, class: 'kh' }, sight);
    h('circle', { r: 9, class: 'd' }, sight);
    h('circle', { r: 5.9, class: 'kf' }, sight);
    h('path', { d: 'M-5.8 -35.5H5.8L0 -25.3ZM-5.8 38.2H5.8L0 28.6Z', class: 'kf' }, sight);
    for (const x of [-175, 175]) h('circle', { cx: x, cy: 7, r: 1, class: 'kf' }, sight);

    const dial = h('g', {}, svg);
    frame(dial);
    const ticks = h('g', {}, dial);
    for (let k = 0; k < n; k++) {
      const a = (k * 360) / n;
      const [x0, y0] = pol(70.5, a);
      const [x1, y1] = pol(k === i ? 78 : 74, a);
      h(
        'path',
        {
          d: `M${x0} ${y0}L${x1} ${y1}`,
          class: k === i ? 'a' : 'd',
          ...(k === i && { style: 'stroke-width:var(--fui-stroke-heavy)' }),
        },
        ticks,
      );
    }
    const spin = h('g', {}, dial);
    h('path', { d: arc(60.3, -90, 90), class: 'kh' }, spin);
    h('path', { d: `${arc(24.8, -90, 90)}${arc(20.3, -90, 90)}`, class: 'k' }, spin);
    h('circle', { cy: -59.7, r: 4, class: 'sf' }, spin);
    h('circle', { cy: -59.7, r: 4, class: 'kh' }, spin);
    h('circle', { cy: -59.7, r: 1, class: 'kf' }, spin);
    h('circle', { cy: -25.2, r: 2, class: 'kf' }, spin);
    h('path', { d: 'M-9.3 -46.8H9.3L0 -30Z', class: 'af' }, spin);
    h('path', { d: 'M20.2 0H117.2M-20.2 0H-123.8', class: 'k' }, dial);
    h('circle', { r: 8.8, class: 'kh' }, dial);

    const label = this.get('label');
    const w = Math.max(48, label.length * 10.8 + 24);
    const tag = h('g', {}, svg);
    h('rect', { x: -w / 2, y: 23.5, width: w, height: 29, class: 'box' }, tag);
    h('rect', { x: -w / 2, y: 23.5, width: w, height: 29, class: 'tn' }, tag);
    h('rect', { x: -w / 2, y: 23.5, width: w, height: 29, class: 'k' }, tag);
    const text = h('text', { x: 1.2, y: 43 }, tag);
    this._g = { sight, dial, ticks, spin, tag, text };
    this.setAttribute('aria-valuemin', 1);
    this.setAttribute('aria-valuemax', n);
    this.setAttribute('aria-valuenow', i + 1);
    this.setAttribute('aria-valuetext', label || `${i + 1} of ${n}`);
  }
}
define(FuiSelectorDial);
