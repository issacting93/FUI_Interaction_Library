import { FuiElement, define, injectCSS, loadRecords, filterRecords, pad } from '../core/base.js';
import { scrollStage } from '../core/scroll-stage.js';
import { quiet } from '../core/quiet.js';
import { still } from '../core/loop.js';
import '../objects/eye.js';
import '../objects/orb.js';
import '../instruments/reticle.js';
import '../instruments/pitch-scale.js';
import '../blocks/record-sheet.js';
import '../blocks/caption.js';
import '../blocks/adjust-panel.js';

const NS = 'http://www.w3.org/2000/svg';
const KINDS = ['Product', 'System', 'Research', 'Making'];
const S = 180;
const CSS = `
html,body{overflow-x:clip}
fui-fragments-ladder,fui-iris-read{display:block;position:relative;background:var(--fui-surface);color:var(--fui-ink)}
.fui-stage{position:relative}
.fui-stick{position:sticky;top:0;height:100vh;overflow:hidden;--iw:min(54vh,40vw)}
.fui-stick>svg.fui-lad{position:absolute;inset:0;width:100%;height:100%}
.fui-lad .ln{fill:none;stroke:var(--fui-ink)}.fui-lad .fl{fill:var(--fui-ink);stroke:none}.fui-lad .lane{opacity:.4}
.fui-lad .lane.on{stroke:var(--fui-signal);opacity:.95}.fui-lad .hot{fill:var(--fui-signal)}.fui-lad .tx{fill:var(--fui-ink);font-family:var(--fui-font-mono)}
.fui-obj{position:absolute;left:50%;top:47%;transform:translate(-50%,-50%);z-index:2;--fui-eye-size:var(--iw);--fui-orb-size:var(--iw)}
.fui-stick fui-reticle{position:absolute;left:50%;top:47%;transform:translate(-50%,-50%);--fui-reticle-width:calc(var(--iw)*1.59);z-index:3}
.fui-stick fui-pitch-scale{position:absolute;left:50%;top:47%;transform:translate(-50%,-51.3%);--fui-pitch-width:calc(var(--iw)*2.513);z-index:3}
.fui-head{position:absolute;left:28px;top:24px;z-index:4;background:var(--fui-surface);padding:0 12px 10px 0}
.fui-head .mic{font:400 10px/1.4 var(--fui-font-mono);letter-spacing:.16em;text-transform:uppercase;color:var(--fui-dim)}
.fui-head h2{margin:6px 0 0;font:600 clamp(34px,4.4vw,64px)/.9 var(--fui-font-display);text-transform:uppercase;letter-spacing:.02em}
.fui-stick fui-record-sheet[part=subject],.fui-stick fui-record-sheet[part=response]{position:absolute;top:50%;transform:translateY(-50%);z-index:4}
.fui-stick fui-record-sheet[part=subject]{left:4vw}.fui-stick fui-record-sheet[part=response]{right:4vw}
.fui-stick fui-caption{position:absolute;left:50%;bottom:6vh;transform:translateX(-50%);z-index:4}
.fui-stick fui-adjust-panel{position:absolute;right:14px;bottom:12px;z-index:7}
.fui-stops{margin-top:-100vh}.fui-stops>div{height:100vh}
fui-fragments-ladder[quiet]:not([quiet=false]) .fui-lad,fui-iris-read[quiet]:not([quiet=false]) .fui-lad{opacity:.18;transition:opacity .4s}
fui-fragments-ladder[quiet]:not([quiet=false]) .fui-stick.fui-moving .fui-lad,fui-iris-read[quiet]:not([quiet=false]) .fui-stick.fui-moving .fui-lad{opacity:1}
fui-fragments-ladder[quiet]:not([quiet=false]) .fui-stick.fui-moving fui-record-sheet,fui-iris-read[quiet]:not([quiet=false]) .fui-stick.fui-moving fui-record-sheet{opacity:.35}
@media (max-width:900px){
 .fui-stick{--iw:min(56vw,34vh)}
 .fui-obj,.fui-stick fui-reticle,.fui-stick fui-pitch-scale{top:33%}
 .fui-stick fui-record-sheet[part=subject],.fui-stick fui-record-sheet[part=response]{top:calc(42% + 22vw + 8px);transform:none}
 .fui-stick fui-record-sheet[part=subject]{left:12px}.fui-stick fui-record-sheet[part=response]{right:12px}
 .fui-stick fui-record-sheet .yr{font-size:40px}.fui-stick fui-record-sheet .bg{font-size:32px}
 .fui-lad{top:-8vh;height:100vh!important;bottom:auto}
 .fui-head{left:16px;top:14px}.fui-head h2{font-size:28px}.fui-stick fui-caption{bottom:76px}
 .fui-stick fui-adjust-panel{left:8px;right:8px;bottom:8px}
}
`;

export class FuiFragmentsLadder extends FuiElement {
  static meta = {
    tag: 'fui-fragments-ladder',
    category: 'scene',
    job: 'screen',
    summary:
      'The Fragments pitch ladder: a sticky stage that steps through records as you scroll, with an object in the middle, lit lanes by kind and readouts.',
    example: '<fui-fragments-ladder records="#projects" filter="tier:secondary" object="orb"></fui-fragments-ladder>',
    props: {
      records: { type: 'json', default: [], summary: 'A JSON array, or a #selector of a JSON script.' },
      src: { type: 'string', default: '', summary: 'URL of a records JSON file.' },
      filter: { type: 'string', default: '', summary: 'key:value, for example tier:secondary.' },
      object: { type: 'enum', options: ['orb', 'eye'], default: 'orb', summary: 'The object in the middle.' },
      reticle: { type: 'boolean', default: false, summary: 'Frame the object with the reticle.' },
      scale: { type: 'boolean', default: false, summary: 'Add the SYS | TRG pitch scale.' },
      adjust: { type: 'boolean', default: false, summary: 'Show the adjust panel for the object.' },
      quiet: { type: 'boolean', default: false, summary: 'Dim the ladder at rest; it lights up while scrolling.' },
      heading: { type: 'string', default: 'Fragments', summary: 'Large heading.' },
      kicker: { type: 'string', default: 'Fragments · secondary work', summary: 'Small line above the heading.' },
    },
  };

  mount() {
    injectCSS('ladder', CSS);
    this._build();
    if (!this._list?.length && !this.get('src'))
      addEventListener('DOMContentLoaded', () => this._build(), { once: true });
  }
  unmount() {
    this._stage?.destroy();
    this._quiet?.destroy();
    this._onResize && removeEventListener('resize', this._onResize);
  }
  propChanged(n) {
    if (
      this.isConnected &&
      ['records', 'src', 'filter', 'object', 'reticle', 'scale', 'adjust', 'heading', 'kicker'].includes(n)
    ) {
      clearTimeout(this._rb);
      this._rb = setTimeout(() => this._build(), 0);
    }
  }

  async _build() {
    const bid = (this._bid = (this._bid || 0) + 1);
    this._stage?.destroy();
    this._quiet?.destroy();
    let list = await loadRecords(this);
    if (bid !== this._bid) return;
    list = filterRecords(list, this.get('filter'));
    this._list = list;
    this.innerHTML = '';
    if (!list.length) {
      this.textContent = 'No records.';
      return;
    }
    const obj = this.get('object'),
      el = (t, c) => {
        const e = document.createElement(t);
        if (c) e.className = c;
        return e;
      };
    const stage = el('section', 'fui-stage');
    stage.setAttribute('aria-label', this.get('heading'));
    const stick = el('div', 'fui-stick');
    stick.setAttribute('data-fui-atmos-host', '');
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'fui-lad');
    svg.setAttribute('aria-hidden', 'true');
    this._svg = svg;
    const o = document.createElement(obj === 'eye' ? 'fui-eye' : 'fui-orb');
    o.className = 'fui-obj';
    o.id = 'fui-obj-' + (this.id || Math.random().toString(36).slice(2, 7));
    if (obj === 'eye') o.setAttribute('view', 'core');
    this._obj = o;
    const head = el('div', 'fui-head');
    head.innerHTML = `<div class="mic">${this.get('kicker')} · <span class="n"></span></div><h2>${this.get('heading')}</h2>`;
    const L = document.createElement('fui-record-sheet'),
      R = document.createElement('fui-record-sheet');
    L.setAttribute('part', 'subject');
    R.setAttribute('part', 'response');
    const cap = document.createElement('fui-caption');
    stick.append(svg, o);
    if (this.get('reticle')) {
      this._ret = document.createElement('fui-reticle');
      stick.append(this._ret);
    } else this._ret = null;
    if (this.get('scale')) {
      this._ps = document.createElement('fui-pitch-scale');
      this._ps.setAttribute('of', list.length);
      stick.append(this._ps);
    } else this._ps = null;
    stick.append(head, L, R, cap);
    if (this.get('adjust')) {
      const ap = document.createElement('fui-adjust-panel');
      stick.append(ap);
      requestAnimationFrame(() => {
        ap.target = o;
      });
    }
    const stops = el('div', 'fui-stops');
    stops.innerHTML = list
      .map((r, i) => `<div><h3 class="fui-sr">${r.year} · ${r.title}</h3><p class="fui-sr">${r.line}</p></div>`)
      .join('');
    stage.append(stick, stops);
    this.append(stage);
    this._el = { stage, stick, L, R, cap, head };
    this._quiet = quiet(stick);
    if (this.get('quiet')) this.setAttribute('quiet', '');
    this._cur = -1;
    this._W = 1600;
    this._draw();
    this._onResize = () => this._draw();
    addEventListener('resize', this._onResize);
    this._stage = scrollStage(stage, {
      steps: list.length,
      onProgress: (p, dp) => {
        this._progress(p);
        if (dp) this._quiet.moving();
      },
      onStep: (i, force) => this._step(i, force),
    });
  }

  _draw() {
    const list = this._list,
      svg = this._svg,
      ar = innerWidth / innerHeight,
      W = Math.max(620, 900 * ar);
    svg.setAttribute('viewBox', `${-W / 2} -450 ${W} 900`);
    svg.innerHTML = '';
    const E = (t, a, p) => {
      const e = document.createElementNS(NS, t);
      for (const k in a) e.setAttribute(k, a[k]);
      (p || svg).appendChild(e);
      return e;
    };
    const LX = Math.min(300, W / 2 - 110),
      FS = W < 900 ? 13 : 15;
    const fixed = E('g', {}),
      lanes = E('g', {}),
      rungs = E('g', {});
    this._lanes = lanes;
    this._rungs = rungs;
    const g = E('g', { class: 'ln' }, fixed);
    E('path', { d: `M${-LX + 40} 0h-40M${LX - 40} 0h40`, 'stroke-width': 3 }, g);
    E('path', { d: `M0 ${-LX + 50}l10 10-10 10-10-10z`, class: 'fl' }, g);
    KINDS.forEach((k, ki) =>
      [-1, 1].forEach((side) => {
        const xa = side * (LX + 100 + ki * 10),
          xb = side * (LX + 152 + ki * 26);
        E(
          'path',
          {
            d: `M${xa} -470V-230L${xb} -110V110L${xa} 230V470`,
            class: 'ln lane',
            'stroke-width': ki === 0 ? 6 : 1.3,
            'data-k': k,
          },
          lanes,
        );
      }),
    );
    list.forEach((r, i) => {
      const y = i * S,
        gg = E('g', { 'data-i': i }, rungs);
      E('path', { d: `M${-LX} ${y}h-60M${LX} ${y}h60`, class: 'ln', 'stroke-width': 2 }, gg);
      for (let j = 1; j < 4 && i < list.length - 1; j++)
        E(
          'path',
          {
            d: `M${-LX} ${y + (j * S) / 4}h-20M${LX} ${y + (j * S) / 4}h20`,
            class: 'ln',
            'stroke-width': 1,
            opacity: 0.6,
          },
          gg,
        );
      E('text', { x: -LX - 68, y: y + 5, 'text-anchor': 'end', 'font-size': FS, class: 'tx' }, gg).textContent = r.year;
      E('text', { x: LX + 68, y: y + 5, 'font-size': FS, class: 'tx' }, gg).textContent = r.code;
      E(
        'rect',
        {
          x: (KINDS.indexOf(r.cat) < 2 ? -1 : 1) * (LX + 10) - 5,
          y: y - 10,
          width: 10,
          height: 20,
          class: 'hot',
          opacity: 0,
        },
        gg,
      );
    });
    this._stage?.update();
  }
  _progress(p) {
    this._rungs?.setAttribute('transform', `translate(0 ${-p * S})`);
    this._rungs?.querySelectorAll('g[data-i]').forEach((g) => {
      const d = Math.abs(+g.dataset.i - p);
      g.style.opacity = Math.max(0.08, 1 - d * 0.28);
      g.querySelector('.hot').setAttribute('opacity', d < 0.5 ? 1 : 0);
    });
    if (this._ps) this._ps.step = p;
  }
  _step(i, force) {
    const r = this._list[i],
      changed = i !== this._cur;
    this._cur = i;
    const { L, R, cap, head } = this._el;
    L.record = r;
    R.record = r;
    cap.record = r;
    head.querySelector('.n').textContent = pad(i + 1) + ' / ' + pad(this._list.length);
    this._lanes.querySelectorAll('path').forEach((pa) => pa.classList.toggle('on', pa.dataset.k === r.cat));
    this._obj.setAttribute('seed', r.code);
    if (this.get('object') === 'eye') this._obj.setAttribute('pupil', (0.2 + 0.055 * i).toFixed(3));
    if (changed && !force) {
      this._quiet.scan();
      this._ret?.scan();
      this._obj.scan?.();
    }
    this.emit('fui-step', { index: i, record: r });
  }
}
define(FuiFragmentsLadder);
