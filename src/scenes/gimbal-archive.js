import { FuiElement, define, injectCSS, loadRecords, filterRecords, pad } from '../core/base.js';
import { frame, still } from '../core/loop.js';
import { TAU } from '../core/svg.js';
import { RING_RADIUS, HALF_WIDTH } from '../objects/gimbal-motion.js';
import '../objects/gimbal.js';
import '../objects/orb.js';
import '../instruments/key.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CSS = `
fui-gimbal-archive{display:block;position:relative;overflow:hidden;height:var(--fui-gimbal-archive-height,100svh);min-height:600px;background:var(--fui-surface);color:var(--fui-ink);font:400 16px/1.5 var(--fui-font-mono)}
fui-gimbal-archive .stage{position:absolute;left:50%;top:var(--cy,46%);width:var(--g);height:var(--g);transform:translate(-50%,-50%);transition:transform .8s var(--fui-ease),opacity .5s}
fui-gimbal-archive .stage fui-gimbal{--fui-gimbal-size:var(--g)}
fui-gimbal-archive .rail{position:absolute;left:50%;top:50%;width:var(--rail);height:var(--rail);transform:translate(-50%,-50%);border:1px dashed var(--fui-line);border-radius:50%;pointer-events:none}
fui-gimbal-archive .rec{all:unset;box-sizing:border-box;cursor:pointer;position:absolute;left:50%;top:50%;width:48px;height:48px;margin:-24px 0 0 -24px;display:grid;place-items:center;border-radius:50%;font:600 13px/1 var(--fui-font-display);opacity:0;transition:opacity .4s;pointer-events:none}
fui-gimbal-archive .rec::before{content:"";position:absolute;inset:3px;border-radius:50%;background:var(--fui-panel);border:1px solid var(--fui-dim);z-index:-1}
fui-gimbal-archive.live .rec{opacity:1;pointer-events:auto}
fui-gimbal-archive .rec[aria-current=true]::before{border:2px solid var(--fui-signal);inset:0}
fui-gimbal-archive .rec:hover::before{background:var(--fui-surface)}
fui-gimbal-archive button:focus-visible,fui-gimbal-archive a:focus-visible{outline:2px solid var(--fui-signal);outline-offset:3px}
fui-gimbal-archive .name{position:absolute;left:calc(50% + var(--rail)/2 + 64px);top:var(--cy,46%);transform:translateY(-50%);width:min(300px,calc(50% - var(--rail)/2 - 84px));transition:opacity .3s}
fui-gimbal-archive h2{margin:4px 0 6px;font:600 clamp(24px,2.4vw,36px)/1.05 var(--fui-font-display)}
fui-gimbal-archive p{margin:0}fui-gimbal-archive .dim{color:var(--fui-dim);font-size:15px}
fui-gimbal-archive .bar{position:absolute;left:0;right:0;bottom:24px;display:flex;justify-content:center;gap:14px;transition:opacity .3s}
fui-gimbal-archive .sheet{position:absolute;box-sizing:border-box;inset:0 0 0 auto;width:min(480px,100%);overflow:auto;padding:32px;background:var(--fui-panel);border-left:1px solid var(--fui-line);transform:translateX(100%);visibility:hidden;transition:transform .5s var(--fui-ease),visibility 0s .5s}
fui-gimbal-archive.reading .sheet{transform:none;visibility:visible;transition:transform .5s var(--fui-ease) .25s,visibility 0s}
fui-gimbal-archive.reading .stage{transform:translate(-50%,-50%) scale(3.2);opacity:.16;pointer-events:none}
fui-gimbal-archive.reading .name,fui-gimbal-archive.reading .bar,fui-gimbal-archive:not(.live) .name{opacity:0;pointer-events:none}
fui-gimbal-archive .sheet:focus{outline:none}
fui-gimbal-archive .sheet img,fui-gimbal-archive .sheet video{display:block;width:100%;aspect-ratio:16/10;object-fit:cover;margin:0 0 20px}
fui-gimbal-archive .sheet .big{font:600 56px/1 var(--fui-font-display);margin:22px 0 4px}
fui-gimbal-archive .sheet dl{margin:22px 0;display:grid;gap:12px}fui-gimbal-archive .sheet dt{font:600 15px/1.3 var(--fui-font-display)}fui-gimbal-archive .sheet dd{margin:0}
fui-gimbal-archive .sheet .row{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-top:24px}
@media (max-width:820px){fui-gimbal-archive .name{left:20px;right:20px;top:calc(var(--cy) + var(--rail)/2 + 40px);transform:none;width:auto;text-align:center}fui-gimbal-archive .sheet{inset:auto 0 0;width:100%;max-height:78%;border-left:0;border-top:1px solid var(--fui-line);transform:translateY(100%);padding:24px 20px}}
@media (prefers-reduced-motion:reduce){fui-gimbal-archive *{transition:none!important}}
`;
/**
 * Fires fui-select {index, record} when the record changes, fui-read {record} and fui-close.
 * Left and right arrows turn it, Enter reads, Escape closes.
 */
export class FuiGimbalArchive extends FuiElement {
  static meta = {
    tag: 'fui-gimbal-archive', category: 'scene',
    summary: 'The Memory Archive with the 3D gimbal: it loads, spins up and opens onto a memory orb. Records ride its ring; changing record shuts it, turns the rings and opens it on the next.',
    example: '<fui-gimbal-archive records="#projects" intro></fui-gimbal-archive>',
    props: {
      records: { type: 'json', default: [], summary: 'A JSON array, or a #selector of a JSON script.' },
      src: { type: 'string', default: '', summary: 'URL of a records JSON file.' },
      filter: { type: 'string', default: '', summary: 'key:value filter, for example tier:hero.' },
      index: { type: 'number', min: 0, max: 99, step: 1, default: 0, summary: 'Current record.' },
      intro: { type: 'boolean', default: false, summary: 'Play the full opening on load.' },
      wire: { type: 'boolean', default: false, summary: 'Draw the gimbal as lines only.' },
      base: { type: 'string', default: '', summary: 'Prefix for the records’ image and video paths.' },
    },
  };
  mount() {
    injectCSS('gimbal-archive', CSS); this._build();
    this._ro = new ResizeObserver(() => this._layout()); this._ro.observe(this);
    this._keys = (e) => this._key(e); addEventListener('keydown', this._keys);
    this._off = frame(() => this._ride());
  }
  unmount() { this._ro?.disconnect(); this._off?.(); removeEventListener('keydown', this._keys); }
  propChanged(n) { if (!this._list?.length) { if (this.isConnected && n !== 'index') this._build(); return; } if (n === 'wire') this._g?.toggleAttribute('wire', this.get('wire')); else if (n === 'index') this._go(this.get('index')); else if (['records', 'src', 'filter'].includes(n)) this._build(); }

  async _build() {
    const run = this._run = (this._run || 0) + 1, list = filterRecords(await loadRecords(this), this.get('filter')).slice(0, 12);
    if (run !== this._run || !this.isConnected) return;
    this._list = list; if (!list.length) { this.textContent = 'No records.'; return; }
    this._at = this._turn = Math.min(this.get('index'), list.length - 1);
    this.innerHTML = `<div class="stage"><div class="rail"></div><fui-gimbal${this.get('intro') ? ' intro' : ''}${this.get('wire') ? ' wire' : ''} open turn="${this._turn}"><fui-orb follow="0" seed="${esc(list[this._at].code)}"></fui-orb></fui-gimbal>${list.map((r, i) => `<button type="button" class="rec" data-i="${i}" aria-label="${esc(r.title)}, ${esc(r.year)}">${esc(r.code)}</button>`).join('')}</div>
      <div class="name" aria-live="polite"></div>
      <div class="bar"><fui-key label="Previous" data-d="-1"></fui-key><fui-key label="Open" lit data-read></fui-key><fui-key label="Next" data-d="1"></fui-key></div>
      <aside class="sheet" aria-label="Record" tabindex="-1"></aside>`;
    this._g = this.querySelector('fui-gimbal'); this._recs = [...this.querySelectorAll('.rec')];
    this._recs.forEach((b) => b.addEventListener('click', () => (+b.dataset.i === this._at ? this.read() : this._pick(+b.dataset.i))));
    this.querySelectorAll('[data-d]').forEach((k) => k.addEventListener('fui-press', () => this.step(+k.dataset.d)));
    this.querySelector('[data-read]').addEventListener('fui-press', () => this.read());
    this._g.addEventListener('fui-select', (e) => { e.stopPropagation(); this.read(); });
    this._g.addEventListener('fui-open', () => this.classList.add('live'));
    this._layout(); this._name(); this._mark();
  }
  _layout() {
    if (!this._g) return;
    const w = this.clientWidth, h = this.clientHeight, small = w <= 820;
    // the record buttons sit just outside the ring, so the ring plus a button must fit
    const reach = small ? Math.min(w / 2 - 30, h * .27) : Math.min(h * .4 - 24, w * .29), g = reach / RING_RADIUS * HALF_WIDTH * 2;
    this.style.setProperty('--g', g.toFixed(1) + 'px'); this.style.setProperty('--rail', (reach * 2).toFixed(1) + 'px'); this.style.setProperty('--cy', small ? '36%' : '45%');
    this._reach = reach; this._shown = null; this._ride();
  }
  /** Seat the records on the ring. They travel with the rings, the current one at the top. */
  _ride() {
    if (!this._recs) return; const turn = still() ? this._turn : this._g.shownTurn, n = this._list.length; if (turn === this._shown) return; this._shown = turn;
    this._recs.forEach((b, i) => {
      let a = (i - turn) / n * TAU;
      if (n === 4) { let d = (((i - turn) % 4) + 4) % 4; if (d > 2) d -= 4; const q = Math.abs(d); a = Math.sign(d) * (q < 1 ? q * 62 : 62 + (q - 1) * 118) * Math.PI / 180; } // keep clear of the side pivots
      b.style.transform = `translate(${(Math.sin(a) * this._reach).toFixed(1)}px,${(-Math.cos(a) * this._reach).toFixed(1)}px)`;
    });
  }
  _pick(i) { this.index = i; this.emit('fui-select', { index: i, record: this._list[i] }); }
  step(d) { const n = this._list.length; this._pick((this._at + d + n) % n); }
  async _go(i) {
    const n = this._list.length; i = Math.max(0, Math.min(n - 1, i)); if (i === this._at) return;
    let d = (i - this._at + n) % n; if (d > n / 2) d -= n; // the short way round
    this._at = i; this._turn += d; this._g.turn = this._turn; this._mark();
    const job = this._job = (this._job || 0) + 1; await this._g.swap(() => { if (job === this._job) { this.querySelector('fui-orb').setAttribute('seed', this._list[this._at].code); this._name(); } });
    if (still()) { this._shown = null; this._ride(); }
  }
  _mark() { this._recs.forEach((b, i) => b.setAttribute('aria-current', i === this._at)); }
  _name() { const r = this._list[this._at]; this.querySelector('.name').innerHTML = `<p class="dim">${pad(this._at + 1)} of ${pad(this._list.length)}, ${esc(r.year)}</p><h2>${esc(r.title)}</h2><p class="dim">${esc(r.big)} ${esc(r.bigL)}</p>`; }
  read() {
    if (this.classList.contains('reading')) return; const r = this._list[this._at], base = this.get('base'), sheet = this.querySelector('.sheet');
    const media = r.vid && !still() ? `<video src="${esc(base + r.vid)}" autoplay muted loop playsinline></video>` : r.img ? `<img src="${esc(base + r.img)}" alt="">` : '';
    sheet.innerHTML = `${media}<p class="dim">${esc(r.org)}, ${esc(r.year)}</p><h2>${esc(r.title)}</h2><p>${esc(r.line)}</p><p class="big">${esc(r.big)}</p><p class="dim">${esc(r.bigL)}</p>${r.beats ? `<dl>${r.beats.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>` : ''}<div class="row"><fui-key label="Close"></fui-key>${r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">Case study</a>` : ''}</div>`;
    sheet.querySelector('fui-key').addEventListener('fui-press', () => this.close());
    this.classList.add('reading'); sheet.focus({ preventScroll: true }); this.emit('fui-read', { record: r });
  }
  close() { if (!this.classList.contains('reading')) return; this.classList.remove('reading'); this.querySelector('.sheet video')?.pause(); this._recs[this._at].focus({ preventScroll: true }); this.emit('fui-close'); }
  _key(e) {
    if (!this._recs || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    const b = this.getBoundingClientRect(); if (b.bottom < innerHeight * .4 || b.top > innerHeight * .6) return;
    const reading = this.classList.contains('reading');
    if (e.key === 'Escape') this.close(); else if (reading) return;
    else if (e.key === 'ArrowRight') this.step(1); else if (e.key === 'ArrowLeft') this.step(-1);
    else if (e.key === 'Enter' && !e.target.closest?.('button,a')) this.read(); else return;
    e.preventDefault();
  }
}
define(FuiGimbalArchive);
