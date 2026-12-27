import { FuiElement, define, injectCSS, loadRecords } from '../core/base.js';
import '../marks/top-bar.js';
import '../instruments/bumper.js';
import '../instruments/prompt.js';
import '../instruments/selector-dial.js';
import '../blocks/showcase.js';
import '../blocks/stat-sheet.js';
import '../blocks/tilt-panel.js';

/* --u is one pixel of the 1920 by 1080 screen this was made from */
const CSS = `
fui-select-screen{display:block;container-type:size;position:relative;height:var(--fui-select-height,100svh);min-height:560px;overflow:hidden;background:var(--fui-surface);color:var(--fui-ink)}
fui-select-screen>.all{--u:max(.52px,min(100cqw/1920,100cqh/1080));position:absolute;inset:0;overflow:hidden}
fui-select-screen .all>*{position:absolute}
fui-select-screen fui-showcase{inset:0;height:100%}
fui-select-screen fui-showcase>*{inset:12% 4% 16% 30%;width:66%;height:72%;margin:0}
fui-select-screen fui-top-bar{inset:calc(24*var(--u)) calc(76*var(--u)) auto;width:auto}
fui-select-screen fui-tilt-panel{left:max(40px,96*var(--u));top:calc(50% - 241*var(--u));width:max(270px,445*var(--u));min-height:max(300px,482*var(--u));font-size:max(12px,18*var(--u))}
fui-select-screen fui-stat-sheet{max-width:none}
fui-select-screen .hub{left:50%;bottom:calc(75*var(--u) - 140*var(--k));translate:-50% 0;--k:max(.72px,var(--u));pointer-events:none}
fui-select-screen fui-selector-dial{width:calc(280*var(--k))}
fui-select-screen .keys{left:50%;bottom:calc(75*var(--u) - 22px);width:calc(528*max(.72px,var(--u)));translate:-50% 0;display:flex;justify-content:space-between}
fui-select-screen .keys fui-bumper{--fui-bumper-width:max(74px,95*var(--u))}
fui-select-screen .back{left:calc(80*var(--u));bottom:calc(46*var(--u))}
fui-select-screen .go{right:calc(76*var(--u));bottom:calc(46*var(--u))}
@container (max-width:900px){
fui-select-screen .all>fui-showcase{inset:64px 0 auto;height:42%}
fui-select-screen fui-showcase>*{inset:4%;width:92%;height:92%}
fui-select-screen .all>fui-top-bar{inset:12px 14px auto}
fui-select-screen .all>fui-tilt-panel{left:34px;right:34px;top:calc(64px + 43%);bottom:200px;width:auto;min-height:0;--fui-tilt-pad:14px 18px}
fui-select-screen fui-stat-sheet .rows{grid-template-columns:1fr 1fr;gap:14px 20px}
fui-select-screen fui-stat-sheet h3{margin-bottom:12px}
fui-select-screen .hub{bottom:-14px;--k:.72px}
fui-select-screen .keys{bottom:64px;width:min(92%,400px)}
fui-select-screen .back{left:16px;bottom:10px}
fui-select-screen .go{right:16px;bottom:10px}
}
@container (max-width:900px) and (max-height:660px){fui-select-screen .all>fui-tilt-panel{bottom:120px}fui-select-screen .hub{display:none}}
`;
export class FuiSelectScreen extends FuiElement {
  static drive = { prop: 'index', from: 0, to: (el) => (el.count || 1) - 1, snap: true };
  static meta = {
    tag: 'fui-select-screen',
    category: 'scene',
    job: 'screen',
    summary:
      'Pick one of several things, as in a racing game: a picture on a stage, its qualities on a tilted panel, a dial between two shoulder buttons. The screen assembles itself, and each step moves every part together.',
    example: '<fui-select-screen heading="Pick a machine" src="../demos/select-screen.json"></fui-select-screen>',
    props: {
      records: {
        type: 'json',
        default: [],
        summary: 'A JSON array, or a #selector of a JSON script. Each has title, code, img and levels.',
      },
      src: { type: 'string', default: '', summary: 'URL of a records JSON file. Pictures are found from that file.' },
      index: { type: 'number', min: 0, max: 99, step: 1, default: 0, summary: 'The current record.' },
      heading: { type: 'string', default: 'Pick one', summary: 'The words at the top.' },
      start: { type: 'string', default: '', summary: 'The label at the top left.' },
      end: { type: 'string', default: '', summary: 'The label at the top right.' },
      back: {
        type: 'string',
        default: 'Back',
        summary: 'The words on the way out. Empty hides it. It sends fui-back.',
      },
      confirm: { type: 'string', default: 'Confirm', summary: 'The words on the main action. It sends fui-select.' },
    },
  };
  mount() {
    injectCSS('select-screen', CSS);
    this._build();
    if (this._wired) return;
    this._wired = true;
    // the parts speak through the screen: it answers with one event of its own
    for (const type of ['fui-input', 'fui-select', 'fui-change'])
      this.addEventListener(
        type,
        (e) => {
          if (e.target === this) return;
          e.stopImmediatePropagation();
          const { p } = this;
          if (type === 'fui-input') this._by(e.target === p.left ? -1 : 1);
          else if (type === 'fui-select' && e.target === p.go) this.emit('fui-select', this._now());
          else if (type === 'fui-select') this.emit('fui-back', this._now());
        },
        true,
      );
    this.addEventListener('keydown', (e) => {
      const dir = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!dir || e.defaultPrevented) return;
      e.preventDefault();
      this._by(dir);
    });
  }
  propChanged(name) {
    if (!this.p || !this.isConnected) return;
    if (name === 'records' || name === 'src') this._build();
    else if (name === 'index' && !this._busy) this._show();
  }
  _now() {
    const index = this.get('index');
    return { index, record: this._list[index] };
  }
  async _build() {
    const turn = (this._turn = (this._turn || 0) + 1);
    const list = await loadRecords(this);
    if (turn !== this._turn || !this.isConnected) return;
    this._list = list;
    this.count = list.length;
    this._busy = this._next = null;
    this.innerHTML = `<div class="all"><fui-showcase floor></fui-showcase><fui-top-bar></fui-top-bar>
      <fui-tilt-panel><fui-stat-sheet></fui-stat-sheet></fui-tilt-panel>
      <div class="hub"><fui-selector-dial inert></fui-selector-dial></div>
      <div class="keys"><fui-bumper side="left" letter="L" label="Previous"></fui-bumper><fui-bumper side="right" letter="R" label="Next"></fui-bumper></div>
      <fui-prompt class="back"></fui-prompt><fui-prompt class="go" filled></fui-prompt><p class="fui-sr" aria-live="polite"></p></div>`;
    const $ = (s) => this.querySelector(s);
    this.p = {
      stage: $('fui-showcase'),
      top: $('fui-top-bar'),
      panel: $('fui-tilt-panel'),
      sheet: $('fui-stat-sheet'),
      dial: $('fui-selector-dial'),
      left: $('fui-bumper'),
      right: $('fui-bumper[side=right]'),
      back: $('.back'),
      go: $('.go'),
      said: $('.fui-sr'),
    };
    this.p.stage._by = (dir) => this._by(dir); // keys and swipes on the stage move the whole screen
    const from = this.get('src') ? new URL(this.get('src'), document.baseURI) : document.baseURI;
    for (const r of list) {
      const img = document.createElement('img');
      img.alt = r.alt || r.title || '';
      if (r.img) img.src = new URL(r.img, from);
      this.p.stage.append(img);
    }
    this.p.dial.count = Math.max(2, list.length);
    this._show();
    this.update();
    this.arrive();
  }
  update() {
    const { p } = this;
    if (!p) return;
    for (const k of ['heading', 'start', 'end']) p.top.setAttribute(k, this.get(k));
    p.back.setAttribute('label', this.get('back'));
    p.back.hidden = !this.get('back');
    p.back.style.display = this.get('back') ? '' : 'none';
    p.go.setAttribute('label', this.get('confirm'));
  }
  _words() {
    const { record } = this._now();
    if (!record) return;
    this.p.sheet.record = record;
    this.p.dial.setAttribute('label', record.code || record.title || '');
    this.p.said.textContent = record.title || '';
  }
  _show() {
    this.p.stage.index = this.p.dial.index = this.get('index');
    this._words();
  }
  /** A press during a move waits for its end. Only the last one is kept. */
  _by(dir) {
    if (this.count < 2) return;
    if (this._busy) {
      this._next = dir;
      return;
    }
    this.step(dir);
    this.emit('fui-step', { ...this._now(), dir });
  }
  /** Put the screen together, from an empty stage. */
  arrive() {
    const { top, panel, dial, left, right, back, go } = this.p || {};
    return Promise.all([top, panel, dial, left, right, back, go].map((e) => e?.arrive()));
  }
  /** Move to the next record (dir 1) or the one before (-1). A step made during another one takes over from it. */
  async step(dir = 1) {
    const { stage, panel, dial } = this.p || {};
    if (!stage || this.count < 2) return;
    const index = (this.get('index') + dir + this.count) % this.count;
    const mine = (this._busy = {});
    this.index = index;
    stage.step(dir, index);
    dial.step(dir, index);
    // the new name reaches the dial while its label is out of sight
    dial.setAttribute('label', this._now().record.code || this._now().record.title || '');
    await panel.swap(() => this._words());
    if (this._busy === mine) {
      this._busy = null;
      this._words();
      const next = this._next;
      this._next = null;
      if (next) this._by(next);
    }
  }
}
define(FuiSelectScreen);
