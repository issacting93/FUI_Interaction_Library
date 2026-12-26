import { FuiElement, define, injectCSS, loadRecords, filterRecords } from '../core/base.js';
import '../objects/orb.js';
import '../instruments/dial.js';
import '../instruments/reticle.js';
import '../instruments/clock.js';
import '../blocks/record-sheet.js';
import '../blocks/caption.js';
import '../blocks/index-list.js';

const esc = (s) =>
  String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const CSS = `
fui-archive-hero{display:block;position:relative;background:var(--fui-surface);color:var(--fui-ink);padding:clamp(16px,3vw,40px)}
fui-archive-hero .top{display:flex;justify-content:space-between;align-items:baseline;gap:16px;border-bottom:1px solid var(--fui-line);padding-bottom:10px}
fui-archive-hero h1{margin:24px 0 0;font:italic 400 clamp(24px,3.2vw,48px)/1.1 var(--fui-font-aside);max-width:22ch}
fui-archive-hero .grid{display:grid;grid-template-columns:1fr auto 1fr;gap:clamp(12px,3vw,48px);align-items:center;margin-top:24px}
fui-archive-hero .mid{position:relative;--fui-dial-size:min(64vw,440px)}
fui-archive-hero .mid fui-orb{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);--fui-orb-size:calc(var(--fui-dial-size)*.95)}
fui-archive-hero .low{display:grid;grid-template-columns:1fr minmax(260px,420px);gap:clamp(12px,3vw,48px);margin-top:24px;align-items:start}
fui-archive-hero fui-record-sheet[part=response]{justify-self:end}
fui-archive-hero .mid fui-reticle{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);--fui-reticle-width:calc(var(--fui-dial-size)*1.3);pointer-events:none}
fui-archive-hero .mid fui-orb.in{--fui-orb-size:calc(var(--fui-dial-size)*.78)}
fui-archive-hero .step{display:flex;gap:8px;justify-content:center;margin-top:8px}
fui-archive-hero .step button{all:unset;cursor:pointer;font:400 10px var(--fui-font-mono);letter-spacing:.16em;text-transform:uppercase;border:1px solid var(--fui-line);padding:8px 12px;min-height:20px}
fui-archive-hero .step button:hover,fui-archive-hero .step button:focus-visible{border-color:var(--fui-signal);color:var(--fui-signal)}
@media (max-width:900px){fui-archive-hero .grid{grid-template-columns:1fr}fui-archive-hero .mid{justify-self:center}fui-archive-hero .low{grid-template-columns:1fr}fui-archive-hero fui-record-sheet[part=response]{justify-self:start;align-items:flex-start;text-align:left}}
`;
export class FuiArchiveHero extends FuiElement {
  static meta = {
    tag: 'fui-archive-hero',
    category: 'scene',
    job: 'screen',
    summary:
      'The Memory Archive hero: a glass orb inside a record dial, the record readouts either side, a caption and the index. Pick a record with the dial, the list or the arrow keys.',
    example: '<fui-archive-hero records="#projects"></fui-archive-hero>',
    props: {
      records: { type: 'json', default: [], summary: 'A JSON array, or a #selector of a JSON script.' },
      src: { type: 'string', default: '', summary: 'URL of a records JSON file.' },
      filter: { type: 'string', default: '', summary: 'key:value filter, for example tier:secondary.' },
      index: { type: 'number', min: 0, max: 99, step: 1, default: 0, summary: 'Current record.' },
      texture: { type: 'enum', options: ['glyph', 'emblem'], default: 'glyph', summary: 'Orb surface.' },
      emblem: { type: 'string', default: '', summary: 'Emblem image URL for texture="emblem".' },
      frame: {
        type: 'enum',
        options: ['dial', 'reticle'],
        default: 'dial',
        summary:
          'Instrument round the orb. A dial turns through records; a reticle frames the orb and the list and arrow keys step.',
      },
      headline: {
        type: 'string',
        default: "If you'd indulge me, I'd like to design the future.",
        summary: 'Opening line.',
      },
    },
  };
  mount() {
    injectCSS('archive-hero', CSS);
    this._build();
    if (!this.get('src'))
      addEventListener(
        'DOMContentLoaded',
        () => {
          if (!this._list?.length) this._build();
        },
        { once: true },
      );
  }
  propChanged(n) {
    if (!this.isConnected || !this._built) return;
    if (n === 'index') this._show();
    else {
      clearTimeout(this._rb);
      this._rb = setTimeout(() => this._build(), 0);
    }
  }
  async _build() {
    const bid = (this._bid = (this._bid || 0) + 1),
      list = filterRecords(await loadRecords(this), this.get('filter'));
    if (bid !== this._bid) return;
    this._list = list;
    if (!list.length) {
      this.textContent = 'No records.';
      return;
    }
    const ret = this.get('frame') === 'reticle';
    this.innerHTML = `<div class="top"><span class="fui-sr">Archive</span><fui-clock></fui-clock><span style="font:400 10px var(--fui-font-mono);letter-spacing:.16em;text-transform:uppercase;color:var(--fui-dim)">Memory Archive</span></div>
      <h1>${esc(this.get('headline'))}</h1>
      <div class="grid"><fui-record-sheet part="subject"></fui-record-sheet>
        <div class="mid">${ret ? '<fui-reticle></fui-reticle>' : `<fui-dial count="${list.length}" labels='${esc(JSON.stringify(list.map((r) => r.code)))}'></fui-dial>`}<fui-orb${ret ? ' class="in"' : ''} texture="${this.get('texture')}" emblem="${esc(this.get('emblem'))}"></fui-orb>${ret ? '<div class="step"><button type="button" data-d="-1">Prev</button><button type="button" data-d="1">Next</button></div>' : ''}</div>
        <fui-record-sheet part="response"></fui-record-sheet></div>
      <div class="low"><fui-caption></fui-caption><fui-index-list></fui-index-list></div>`;
    this._built = true;
    const dial = this.querySelector('fui-dial'),
      idx = this.querySelector('fui-index-list');
    idx.records = list;
    const pick = (e) => {
      e.stopPropagation();
      this.index = e.detail.index;
      this.emit('fui-select', { index: e.detail.index, record: list[e.detail.index] });
    };
    dial?.addEventListener('fui-select', pick);
    idx.addEventListener('fui-select', pick);
    this.querySelectorAll('.step button').forEach((b) =>
      b.addEventListener('click', () => {
        const n = (this.get('index') + +b.dataset.d + list.length) % list.length;
        this.index = n;
        this.emit('fui-select', { index: n, record: list[n] });
      }),
    );
    if (!this._keys) {
      this._keys = true;
      addEventListener('keydown', (e) => {
        if (!this._list || this.get('frame') !== 'reticle' || !this.isConnected) return;
        const r = this.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight * 0.5) return;
        const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (d) {
          const n = (this.get('index') + d + this._list.length) % this._list.length;
          this.index = n;
          this.emit('fui-select', { index: n, record: this._list[n] });
        }
      });
    }
    this._show();
  }
  _show() {
    const list = this._list,
      i = Math.max(0, Math.min(list.length - 1, this.get('index'))),
      r = list[i];
    this.querySelector('fui-record-sheet[part=subject]').record = r;
    this.querySelector('fui-record-sheet[part=response]').record = r;
    this.querySelector('fui-caption').record = r;
    this.querySelector('fui-orb').setAttribute('seed', r.code);
    this.querySelector('fui-reticle')?.scan();
    const dl = this.querySelector('fui-dial');
    if (dl) dl.index = i;
    this.querySelector('fui-index-list').index = i;
  }
}
define(FuiArchiveHero);
