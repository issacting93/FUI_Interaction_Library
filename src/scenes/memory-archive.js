import { FuiElement, define, injectCSS, loadRecords, filterRecords, pad, esc } from '../core/base.js';
import { frame, still } from '../core/loop.js';
import { createArchive } from '../archive/state.js';
import { SLOTS, LAYERS, ARCHIVES, DEFAULT, LOOKS, KEYS, resolve, toQuery, fromQuery } from '../archive/options.js';
import { mountFrame } from '../archive/frames.js';
import { NAVS } from '../archive/navs.js';
import { LAYER_PARTS } from '../archive/layers.js';
import '../objects/orb.js';
import '../instruments/key.js';

const EMBLEM = new URL('../../assets/emblem.png', import.meta.url).href;
const H = 'fui-memory-archive';
const CSS = `
${H}{display:block;position:relative;background:var(--fui-surface);color:var(--fui-ink);font:400 16px/1.5 var(--fui-font-mono)}
${H} .view{position:sticky;top:0;overflow:hidden;height:var(--fui-memory-archive-height,100svh);min-height:600px}
${H} .stage{position:absolute;left:50%;top:var(--cy,46%);width:0;height:0;z-index:2;transition:transform .8s var(--fui-ease),opacity .5s}
${H} .stage>*{position:absolute;left:0;top:0;translate:-50% -50%}
${H} .stage>.core{width:var(--orb);height:var(--orb);transition:scale .22s ease-in}
${H} .stage>.core.gone{scale:0}
${H} .stage>.core>fui-orb{position:absolute;left:50%;top:50%;translate:-50% -50%;--fui-orb-size:calc(var(--orb)/.63)}
${H} .stage.enter>:not(.rec,.rungs,.flyer){animation:fui-ma-in 1s var(--fui-ease) both}
@keyframes fui-ma-in{from{opacity:0;scale:.7}}
${H} .rail{border:1px dashed var(--fui-line);border-radius:50%;pointer-events:none}
${H} .rec{all:unset;box-sizing:border-box;cursor:pointer;position:absolute;left:0;top:0;translate:-50% -50%;width:48px;height:48px;display:grid;place-items:center;border-radius:50%;font:600 13px/1 var(--fui-font-display);opacity:0;transition:opacity .4s;pointer-events:none;isolation:isolate}
${H} .rec::before{content:"";position:absolute;inset:3px;border-radius:50%;background:var(--fui-panel);border:1px solid var(--fui-dim);z-index:-1}
${H}.live .rec{opacity:1;pointer-events:auto}
${H} .rec[aria-current=true]::before{border:2px solid var(--fui-signal);inset:0}
${H} .rec:hover::before{background:var(--fui-surface)}
${H} .rail.solid{border:1px solid var(--fui-dim)}
${H} .stage.undocked fui-orb{visibility:hidden!important}
${H} .socket{width:calc(var(--ball)*1.34);height:calc(var(--ball)*1.34);min-width:44px;min-height:44px}
${H} .socket::before,${H} .socket[aria-current=true]::before{inset:0;background:var(--fui-surface);border:1.5px solid var(--fui-ink)}
${H} .socket[aria-current=true]::before{border-color:var(--fui-signal)}
${H} .socket::after{content:"";position:absolute;inset:-5px;border-radius:50%;border:1px solid var(--fui-dim);clip-path:polygon(0 0,28% 0,28% 100%,72% 100%,72% 0,100% 0,100% 100%,0 100%)}
${H} .socket span{position:absolute;left:50%;top:50%;transform:translate(calc(-50% + var(--lx)*var(--ball)*1.15),calc(-50% + var(--ly)*var(--ball)*1.02))}
${H} .ball{display:grid;place-items:center;position:relative;width:var(--ball);height:var(--ball);border-radius:50%;background:var(--fui-panel) center/cover;filter:grayscale(1);font-style:normal;transition:opacity .15s}
${H} .ball::after{content:"";position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 36% 27%,#fffffff2 0,#ffffff4d 9%,#fff0 24%),radial-gradient(circle,#0000 52%,#0009 88%,#000d 100%)}
${H} .socket.empty .ball{opacity:0}
${H} .flyer{z-index:2;pointer-events:none;width:var(--ball);height:var(--ball)}
${H} .rungs{width:min(1100px,94vw);height:0}
${H} .rungs button{all:unset;box-sizing:border-box;cursor:pointer;position:absolute;left:0;right:0;top:-24px;min-height:48px;display:grid;grid-template-columns:auto 1fr auto;gap:14px;align-items:center;font:400 15px/1.2 var(--fui-font-mono)}
${H} .rungs i{height:1px;background:linear-gradient(90deg,var(--fui-ink),transparent 22%,transparent 78%,var(--fui-ink))}
${H} .rungs b{font:600 17px/1.1 var(--fui-font-display);max-width:11em;text-align:right}
${H} .rungs [aria-current=true] span{color:var(--fui-signal)}
${H} :is(button,a):focus-visible{outline:2px solid var(--fui-signal);outline-offset:3px}
${H} .back{position:absolute;inset:0;z-index:0;pointer-events:none}
${H} .top{position:absolute;left:var(--rim);right:var(--rim);top:var(--rim);padding:20px 24px;display:flex;justify-content:space-between;gap:20px;z-index:3;pointer-events:none;transition:opacity .3s}
${H} .top b{font:600 18px/1.2 var(--fui-font-display)}${H} .top span{color:var(--fui-dim);font-size:15px}
${H} .name{position:absolute;z-index:3;left:calc(50% + var(--clear) + 24px);top:var(--cy,46%);transform:translateY(-50%);width:min(300px,calc(50% - var(--clear) - 24px - var(--side)));transition:opacity .3s}
${H}[data-nav=ladder] .name{left:50%;top:auto;bottom:104px;transform:translateX(-50%);width:min(90%,480px);text-align:center}
${H} h2{margin:4px 0 6px;font:600 clamp(24px,2.4vw,36px)/1.05 var(--fui-font-display)}
${H} p{margin:0}${H} .dim{color:var(--fui-dim);font-size:15px}
${H} .bar{position:absolute;z-index:4;left:0;right:0;bottom:calc(var(--rim) + 20px);display:flex;justify-content:center;gap:14px;transition:opacity .3s}
${H} .rim{position:absolute;inset:0;z-index:3;pointer-events:none}
${H} .panel{position:absolute;z-index:4;top:50%;transform:translateY(-50%);display:grid;gap:26px;justify-items:center;width:84px;transition:opacity .3s}
${H} .panel.left{left:calc(var(--rim) + 14px)}${H} .panel.right{right:calc(var(--rim) + 14px)}
${H}{--rim:0px;--side:24px}${H}[data-hardware=on]{--rim:28px;--side:148px}
${H} fui-archive-settings{position:absolute;z-index:6;left:calc(var(--rim) + 24px);top:calc(var(--rim) + 60px);width:min(330px,calc(100% - 2*var(--rim) - 48px));pointer-events:none}
${H} fui-archive-settings>*{pointer-events:auto}
${H} .sheet{position:absolute;z-index:7;box-sizing:border-box;inset:0 0 0 auto;width:min(480px,100%);overflow:auto;padding:32px;background:var(--fui-panel);border-left:1px solid var(--fui-line);transform:translateX(100%);visibility:hidden;transition:transform .5s var(--fui-ease),visibility 0s .5s}
${H}.reading .sheet{transform:none;visibility:visible;transition:transform .5s var(--fui-ease) .25s,visibility 0s}
${H}.reading .stage{transform:scale(3.2);opacity:.16;pointer-events:none}
${H}.reading :is(.name,.bar,.panel,fui-archive-settings),${H}:not(.live) .name{opacity:0;pointer-events:none}
${H} .sheet:focus{outline:none}
${H} .sheet :is(img,video){display:block;width:100%;aspect-ratio:16/10;object-fit:cover;margin:0 0 20px}
${H} .sheet .big{font:600 56px/1 var(--fui-font-display);margin:22px 0 4px}
${H} .sheet dl{margin:22px 0;display:grid;gap:12px}${H} .sheet dt{font:600 15px/1.3 var(--fui-font-display)}${H} .sheet dd{margin:0}
${H} .sheet .row{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-top:24px}${H} .sheet a{color:inherit}
${H} .list{position:relative;max-width:1000px;margin:0 auto;padding:72px 24px 96px}
@media (max-width:820px){
 ${H},${H}[data-hardware=on]{--rim:0px;--side:20px}${H} .panel,${H} .rim{display:none}
 ${H} .name,${H}[data-nav=ladder] .name{left:20px;right:20px;top:calc(var(--cy) + var(--clear) + 16px);bottom:auto;transform:none;width:auto;text-align:center}
 ${H} .rungs{width:92vw}${H} .rungs b{display:none}
 ${H} .sheet{inset:auto 0 0;width:100%;max-height:78%;border-left:0;border-top:1px solid var(--fui-line);transform:translateY(100%);padding:24px 20px}
 ${H} fui-archive-settings{--fui-archive-settings-height:46svh}
}
@media (prefers-reduced-motion:reduce){${H} *{transition:none!important;animation:none!important}}
`;
const slot = (k, what) => ({
  type: 'enum',
  options: ['', ...Object.keys(SLOTS[k].options)],
  default: '',
  summary: `${what} Empty follows the preset.`,
});
const layer = (what) => ({
  type: 'enum',
  options: ['', 'on', 'off'],
  default: '',
  summary: `${what} Empty follows the preset.`,
});

/**
 * One page, many archives. This element owns the shared state and the layout; frames, navigation and layers are separate parts it
 * loads when they are switched on. Fires fui-select {index, record}, fui-read {record}, fui-close and fui-set {choices}.
 * Left and right arrows step, Enter reads, Escape closes.
 */
export class FuiMemoryArchive extends FuiElement {
  static drive = { prop: 'index', from: 0, to: (el) => (el.count || 1) - 1, snap: true };
  static meta = {
    tag: H,
    category: 'scene',
    job: 'screen',
    summary:
      'The Memory Archive as one page with parts you swap: an orb, the frame round it, a way to move between records, a look, and layers that switch on and off. Presets name the combinations.',
    example: '<fui-memory-archive records="#projects" preset="gimbal"></fui-memory-archive>',
    props: {
      records: { type: 'json', default: [], summary: 'A JSON array, or a #selector of a JSON script.' },
      src: { type: 'string', default: '', summary: 'URL of a records JSON file.' },
      filter: {
        type: 'string',
        default: '',
        summary:
          'key:value filter for the records round the orb, for example tier:hero. The index always lists all of them.',
      },
      base: { type: 'string', default: '', summary: 'Prefix for the records’ image and video paths.' },
      index: { type: 'number', min: 0, max: 99, step: 1, default: 0, summary: 'Current record.' },
      preset: {
        type: 'enum',
        options: Object.keys(ARCHIVES),
        default: DEFAULT,
        summary: 'A named set of choices. See src/archive/options.js.',
      },
      orb: slot('orb', 'Surface of the orb.'),
      frame: slot('frame', 'What stands round it.'),
      nav: slot('nav', 'How to move between records.'),
      look: slot('look', 'Colours.'),
      hardware: layer('Metal border and knobs. Wide screens only.'),
      readouts: layer('Title and record count.'),
      background: layer('Contours and grain.'),
      intro: layer('Play the opening.'),
      list: layer('All projects, under the archive.'),
      fragments: layer('The smaller projects on a ladder, under the archive.'),
      settings: {
        type: 'boolean',
        default: false,
        summary: 'Show the settings panel. For designing, not for visitors.',
      },
      link: {
        type: 'boolean',
        default: false,
        summary: 'Read choices from the page address, and keep the address up to date.',
      },
    },
  };
  mount() {
    injectCSS('memory-archive', CSS);
    this._parts = {};
    if (this.get('link')) {
      const q = fromQuery(location.search);
      for (const k in q) this.setAttribute(k, q[k]);
    }
    this._start();
    this._ro = new ResizeObserver(() => this._layout());
    this._ro.observe(this);
    this._keys = (e) => this._key(e);
    addEventListener('keydown', this._keys);
    this._stop = frame((t) => this._tick(t));
  }
  unmount() {
    this._run_ = (this._run_ || 0) + 1;
    this._ro?.disconnect();
    this._stop?.();
    removeEventListener('keydown', this._keys);
    for (const k in this._parts) this._parts[k].destroy?.();
    this._parts = {};
    this._unsub?.();
    this._frame?.destroy();
    this._s = this._frame = this._nav = null;
  }
  propChanged(n) {
    if (!this.isConnected || !this._parts) return;
    if (n === 'index') {
      const was = this._byProp;
      this._byProp = true;
      this._s?.go(this.get('index'));
      this._byProp = was;
    } else if (['records', 'src', 'filter', 'base'].includes(n)) this._start();
    else if (n === 'preset' || n === 'settings' || KEYS.includes(n)) {
      clearTimeout(this._later);
      this._later = setTimeout(() => this._apply(), 0);
    }
  }
  /** The choices in force: preset plus anything set by hand. */
  get choices() {
    const g = { preset: this.get('preset') };
    for (const k of KEYS) g[k] = this.get(k);
    return resolve(g);
  }
  /** Change choices. A preset clears what was set by hand, so it always looks the way its name says. */
  set(change) {
    if (change.preset) for (const k of KEYS) this.removeAttribute(k);
    for (const k in change) this.setAttribute(k, change[k]);
    if (this.get('link')) {
      const q = toQuery(this.choices);
      try {
        history.replaceState(null, '', location.pathname + (q ? '?' + q : '') + location.hash);
      } catch {
        /* a sandboxed frame may refuse */
      }
    }
    this.emit('fui-set', { choices: this.choices });
  }

  async _start() {
    const run = (this._run_ = (this._run_ || 0) + 1),
      all = await loadRecords(this),
      list = filterRecords(all, this.get('filter')).slice(0, 12);
    if (run !== this._run_ || !this.isConnected) return;
    for (const k in this._parts) this._parts[k].destroy?.();
    this._parts = {};
    this._unsub?.();
    this._was = {};
    this._frame?.destroy();
    this._frame = this._nav = null;
    if (!list.length) {
      this.textContent = 'No records.';
      return;
    }
    this._all = all;
    this.count = list.length;
    this._s = createArchive(list, this.get('index'));
    this.innerHTML = `<div class="run"><div class="view"><div class="stage"></div><div class="name" aria-live="polite"></div>
      <div class="bar"><fui-key label="Previous" data-d="-1"></fui-key><fui-key label="Open" lit data-read></fui-key><fui-key label="Next" data-d="1"></fui-key></div>
      <aside class="sheet" aria-label="Record" tabindex="-1"></aside></div></div><div class="below"></div>`;
    const $ = (q) => this.querySelector(q);
    Object.assign(this, { _runEl: $('.run'), _view: $('.view'), _stageEl: $('.stage'), _below: $('.below') });
    this.querySelectorAll('[data-d]').forEach((k) => k.addEventListener('fui-press', () => this._s.step(+k.dataset.d)));
    $('[data-read]').addEventListener('fui-press', () => this._s.read());
    // the pieces inside say fui-change too; from outside, only the archive's own counts
    for (const e of this.children) e.addEventListener('fui-change', (ev) => ev.stopPropagation());
    this._unsub = this._s.on((what) => this._heard(what));
    this.classList.remove('live', 'reading');
    this._name();
    await this._apply();
  }
  /** Bring the page in line with the choices, touching only the parts that changed. */
  async _apply() {
    if (!this._s) return;
    const o = this.choices,
      was = this._was,
      job = (this._job = (this._job || 0) + 1),
      stale = () => job !== this._job || !this._s;
    this.setAttribute('data-fui-theme', LOOKS[o.look]);
    this.dataset.nav = o.nav;
    this.dataset.hardware = o.hardware;
    if (was.orb !== o.orb || was.frame !== o.frame || (was.look !== o.look && o.frame === 'gimbal')) {
      const first = !was.frame;
      this._stageEl.querySelectorAll(':scope>:not(.rail,.rec,.rungs,fui-dial)').forEach((e) => e.remove());
      this._stageEl.classList.remove('enter');
      this._frame?.destroy();
      this._orb = document.createElement('fui-orb');
      this._orb.setAttribute('follow', '0');
      this._dress(o);
      this._frame = null;
      const f = await mountFrame(o.frame, { ...o, intro: first ? o.intro : 'off' }, this._s, this._orb, this._stageEl);
      if (stale()) {
        f.destroy();
        f.el.remove();
        this._was = {};
        return this._job === job ? null : undefined;
      }
      this._frame = f;
      was.orb = o.orb;
      was.frame = o.frame;
    }
    was.look = o.look;
    this._dress(o);
    const ctx = {
      stage: this._view,
      state: this._s,
      options: o,
      all: this._all,
      run: this._runEl,
      below: this._below,
      set: (c) => this.set(c),
    };
    const swap = async (name, key, def, make) => {
      if (was[key] === (def ? name : 'off')) return true;
      await def?.load?.();
      if (stale()) return false;
      this._parts[key]?.destroy?.();
      delete this._parts[key];
      if (def) this._parts[key] = def.make(make);
      was[key] = def ? name : 'off';
      return true;
    };
    if (!(await swap(o.nav, 'nav', NAVS[o.nav], { ...ctx, stage: this._stageEl, base: this.get('base') }))) return;
    this._nav = this._parts.nav;
    if (this._frame !== this._carried || this._nav !== this._carrier) {
      this._carried = this._frame;
      this._carrier = this._nav;
      this._frame.carry(this._nav);
    }
    for (const k of Object.keys(LAYERS))
      if (LAYER_PARTS[k] && !(await swap('on', k, o[k] === 'on' ? LAYER_PARTS[k] : null, ctx))) return;
    await this._panel(o);
    if (!stale()) this._layout();
  }
  async _panel(o) {
    const old = this._parts.settings;
    if (!this.get('settings')) {
      old?.destroy();
      delete this._parts.settings;
      return;
    }
    if (old) {
      old.el.choices = o;
      return;
    }
    await import('../blocks/archive-settings.js');
    if (this._parts.settings || !this._s) return;
    const el = document.createElement('fui-archive-settings');
    el.choices = o;
    this._view.append(el);
    el.addEventListener('fui-set', (e) => {
      e.stopPropagation();
      this.set(e.detail.choices);
    });
    this._parts.settings = { el, destroy: () => el.remove() };
  }
  _dress(o = this.choices) {
    const r = this._s.record,
      b = this.get('base'),
      e = this._orb,
      put = (k, v) => (v ? e.setAttribute(k, v) : e.removeAttribute(k));
    put('texture', { glass: 'media', glyph: 'glyph', emblem: 'emblem' }[o.orb]);
    put('seed', r.code);
    put('emblem', o.orb === 'emblem' ? EMBLEM : '');
    put('media', o.orb === 'glass' && r.img ? b + r.img : '');
    put('video', o.orb === 'glass' && r.vid ? b + r.vid : '');
    e.toggleAttribute('invert', !!r.inv && o.look === 'ink');
  }
  _layout() {
    if (!this._frame || !this._nav) return;
    const w = this.clientWidth,
      h = this._view.clientHeight,
      small = w <= 820,
      N = NAVS[this.dataset.nav],
      F = this._frame.fits;
    const reach = N.space(w, h, small),
      half = F.ring && this.dataset.nav === 'ring' ? reach / F.ring : N.inner(reach, F.holds),
      set = (k, v) => this.style.setProperty(k, v);
    this._reach = reach;
    this._frame.size(half * 2 * (F.ring ? 1 : F.width));
    set('--cy', small ? '37%' : '45%');
    set(
      '--clear',
      (this.dataset.nav === 'dial'
        ? reach * 1.27
        : this.dataset.nav === 'ring'
          ? reach + 26
          : this.dataset.nav === 'orbs'
            ? reach * (small ? 1.2 : 1) + 14
            : half * F.width
      ).toFixed(1) + 'px',
    );
    this._shown = null;
    this._tick(this._last || 0);
  }
  _tick(ms) {
    const dt = Math.min(0.05, (ms - (this._last || ms)) / 1000);
    this._last = ms;
    if (!this._frame || !this._nav) return;
    const turn = this._frame.shown(dt);
    if (turn === this._shown) return;
    this._shown = turn;
    this._nav.ride?.(turn, this._reach, this._frame.fits.holds ? 'gimbal' : '');
  }
  _heard(what) {
    const s = this._s;
    if (what === 'record') {
      this.put('index', s.at);
      this._frame?.change(() => {
        this._dress();
        this._name();
      });
      if (still()) {
        this._shown = null;
        this._tick(0);
      }
      this.emit('fui-select', { index: s.at, record: s.record }, !this._byProp);
    }
    if (what === 'live') this.classList.add('live');
    if (what === 'read') this._sheet(s.reading);
    if (what === 'close') {
      this.classList.remove('reading');
      this.querySelector('.sheet video')?.pause();
      this._nav?.focus ? this._nav.focus() : this.querySelector('[data-read] button')?.focus({ preventScroll: true });
      this.emit('fui-close');
    }
    for (const k in this._parts) this._parts[k].change?.(what);
  }
  _name() {
    const s = this._s,
      r = s.record;
    this.querySelector('.name').innerHTML =
      `<p class="dim">${pad(s.at + 1)} of ${pad(s.list.length)}, ${esc(r.year)}</p><h2>${esc(r.title)}</h2><p class="dim">${esc(r.big)} ${esc(r.bigL)}</p>`;
  }
  _sheet(r) {
    const b = this.get('base'),
      sheet = this.querySelector('.sheet');
    const media =
      r.vid && !still()
        ? `<video src="${esc(b + r.vid)}" autoplay muted loop playsinline></video>`
        : r.img
          ? `<img src="${esc(b + r.img)}" alt="">`
          : '';
    sheet.innerHTML = `${media}<p class="dim">${esc(r.org)}, ${esc(r.year)}</p><h2>${esc(r.title)}</h2><p>${esc(r.line)}</p><p class="big">${esc(r.big)}</p><p class="dim">${esc(r.bigL)}</p>${r.beats ? `<dl>${r.beats.map(([a, t]) => `<div><dt>${esc(a)}</dt><dd>${esc(t)}</dd></div>`).join('')}</dl>` : ''}<div class="row"><fui-key label="Close"></fui-key>${r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">Case study</a>` : ''}</div>`;
    sheet.querySelector('fui-key').addEventListener('fui-press', () => this._s.close());
    sheet.scrollTop = 0;
    this.classList.add('reading');
    sheet.focus({ preventScroll: true });
    this.emit('fui-read', { record: r });
  }
  step(d) {
    this._s?.step(d);
  }
  read() {
    this._s?.read();
  }
  close() {
    this._s?.close();
  }
  _key(e) {
    const s = this._s,
      own = e.target.closest?.('fui-archive-settings,fui-knob,fui-dial,.list,fui-fragments-ladder');
    if (
      !s ||
      e.defaultPrevented ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)
    )
      return;
    const b = this._view.getBoundingClientRect();
    if (b.bottom < innerHeight * 0.4 || b.top > innerHeight * 0.6) return;
    if (e.key === 'Escape' && s.reading) s.close();
    else if (s.reading || own) return;
    else if (e.key === 'ArrowRight') s.step(1);
    else if (e.key === 'ArrowLeft') s.step(-1);
    else if (e.key === 'Enter' && !e.target.closest?.('button,a')) s.read();
    else return;
    e.preventDefault();
  }
}
define(FuiMemoryArchive);
