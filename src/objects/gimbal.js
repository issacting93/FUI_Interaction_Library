import { FuiElement, define, injectCSS } from '../core/base.js';
import { tokens } from '../core/theme.js';
import { frame, still } from '../core/loop.js';
import { createGimbal, loadModel } from './gimbal-engine.js';
import { gimbalPose, CUES, CORE_RADIUS, HALF_WIDTH } from './gimbal-motion.js';

const MODEL = new URL('../../assets/models/gimbal.json', import.meta.url).href;
const CSS = `
fui-gimbal{display:block;position:relative;width:var(--fui-gimbal-size,min(80vw,520px));aspect-ratio:1;color:var(--fui-ink);touch-action:pan-y}
fui-gimbal>canvas{position:absolute;inset:0;width:100%;height:100%;cursor:grab}
fui-gimbal>canvas:active{cursor:grabbing}
fui-gimbal>.core{position:absolute;left:50%;top:50%;width:var(--fui-gimbal-core,29%);height:var(--fui-gimbal-core,29%);transform:translate(-50%,-50%);visibility:hidden}
fui-gimbal.is-open>.core{visibility:visible}
fui-gimbal>.core>*{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%)}
fui-gimbal>.core>img,fui-gimbal>.core>video{width:100%;height:100%;object-fit:cover;border-radius:50%}
fui-gimbal>.core>fui-orb{--fui-orb-size:calc(var(--fui-gimbal-core,150px)/.63)}
fui-gimbal>.wait{position:absolute;inset:0;width:100%;height:100%}
fui-gimbal>.wait circle{fill:none;stroke:var(--fui-line)}
fui-gimbal>.wait .on{stroke:var(--fui-ink);stroke-width:2}
fui-gimbal>.wait text{fill:var(--fui-ink);font:400 13px var(--fui-font-mono);text-anchor:middle}
`;
const lum = (c) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
const toward = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);

/**
 * Events: fui-progress {value}, fui-ready, fui-open, fui-shut, fui-select (a tap on the memory).
 * Methods: swap(change) shuts the core, calls change(), and opens again.
 */
export class FuiGimbal extends FuiElement {
  static drive = { prop: 'time', from: 0, to: 7 };
  static meta = {
    tag: 'fui-gimbal',
    category: 'object',
    job: 'hero',
    summary:
      'A 3D gyroscope whose core opens like an eye onto whatever you put inside: an orb, a picture, a clip. It draws itself, spins up and locks. Drag to spin it.',
    example: '<fui-gimbal open><fui-orb seed="REL"></fui-orb></fui-gimbal>',
    props: {
      open: { type: 'boolean', default: false, summary: 'Open the core. Turning it off shuts it again.' },
      intro: {
        type: 'boolean',
        default: false,
        summary: 'Play the opening from a bare drawing when it first appears.',
      },
      turn: {
        type: 'number',
        min: -50,
        max: 50,
        step: 1,
        default: 0,
        summary: 'Ring position in whole turns. The rings tumble to a new value and click home.',
      },
      time: {
        type: 'number',
        min: -1,
        max: 7,
        step: 0.01,
        default: -1,
        summary: 'Scrub the opening by hand, in seconds. -1 lets it run.',
      },
      solid: {
        type: 'number',
        min: 0,
        max: 1,
        step: 0.01,
        default: 1,
        summary: 'Shading strength. 0 leaves only the ink lines.',
      },
      wire: {
        type: 'boolean',
        default: false,
        summary: 'Lines only: no fill, no shading. White on black in the blueprint theme.',
      },
      spin: { type: 'boolean', default: true, summary: 'Let a pointer spin it.' },
      src: {
        type: 'string',
        default: '',
        summary: 'URL of another model baked by tools/bake-model.py. Empty uses the built-in one.',
      },
    },
  };
  mount() {
    injectCSS('gimbal', CSS);
    if (!this._core) {
      this._core = document.createElement('div');
      this._core.className = 'core';
      this._core.append(...this.childNodes);
    }
    this._cv = document.createElement('canvas');
    this._cv.setAttribute('role', 'img');
    this._cv.setAttribute('aria-label', 'Gimbal');
    this.append(this._core, this._cv);
    // _t opening clock, _o how open, _rho ring turns shown, _hz static left on the memory
    Object.assign(this, {
      _t: this.get('intro') && !still() ? 0 : CUES.ready,
      _o: 0,
      _rho: this.get('turn'),
      _hz: 1,
      _fly: this.get('intro'),
      _yaw: 0,
      _pitch: 0,
      _vy: 0,
      _vp: 0,
      _look: [0, 0],
      _hold: null,
      _key: '',
      _vis: false,
    });
    this._ro = new ResizeObserver(() => this._size());
    this._ro.observe(this);
    this._size();
    this._io = new IntersectionObserver((e) => {
      this._vis = e[0].isIntersecting;
      if (this._vis) this._load();
    });
    this._io.observe(this);
    this._pointer();
    this._unloop = frame((t) => this._step(t));
  }
  unmount() {
    this._unloop?.();
    this._ro?.disconnect();
    this._io?.disconnect();
    this._ab?.abort();
    this._eng?.destroy();
    this._eng = null;
    this._loading = false;
    this._cv?.remove();
    this._wait?.remove();
    this._wait = null;
  }
  themeChanged() {
    this._col = null;
    this._key = '';
  }
  propChanged(n) {
    this._key = '';
    if (n === 'src' && this._eng) {
      this._eng.destroy();
      this._eng = null;
      this._loading = false;
      this._cv.replaceWith((this._cv = this._cv.cloneNode()));
      this._pointer();
      this._load();
    }
  }
  update() {
    if (still()) this._settle();
  }

  /** Ring position as drawn right now, for scenes that ride along with it. */
  get shownTurn() {
    return this._rho ?? 0;
  }
  /** How open the core is, 0 to 1, and whether the rings have clicked home. */
  get openness() {
    return this._o ?? 0;
  }
  get home() {
    return Math.abs(this.get('turn') - this.shownTurn) < 0.03;
  }
  /** Pixels per millimetre, so a scene can seat things on the ring (see RING_RADIUS in gimbal-motion.js). */
  get pxPerMm() {
    return this._px || 1;
  }
  /** Shut the core, run change() behind it, then open again. Resolves when it is open. */
  async swap(change) {
    if (!this._swaps) this._wasOpen = this.get('open');
    this._swaps = (this._swaps || 0) + 1; // several may overlap: the last one opens it
    this.open = false;
    await this._until(() => this._o === 0);
    await change?.();
    if (--this._swaps) return;
    this.open = this._wasOpen;
    if (this._wasOpen) await this._until(() => this._o === 1);
  }
  _until(test) {
    if (still()) {
      this._settle();
      return Promise.resolve();
    }
    return new Promise((ok) => {
      const off = frame(() => {
        if (test() || !this.isConnected) {
          off();
          ok();
        }
      });
    });
  }

  _size() {
    this._w = this.clientWidth;
    this._h = this.clientHeight;
    this._px = Math.min(this._w, this._h) / (HALF_WIDTH * 2);
    this._core.style.setProperty('--fui-gimbal-core', (CORE_RADIUS * 2 * this._px).toFixed(1) + 'px');
    this._key = '';
    if (still()) this._settle();
  }
  async _load() {
    if (this._loading) return;
    this._loading = true;
    try {
      const model = await loadModel(this.get('src') || MODEL, (p) => this._progress(p));
      if (!this.isConnected) {
        this._loading = false;
        return;
      }
      this._eng = createGimbal(this._cv, model);
      if (!this._eng) throw new Error('WebGL is not available');
      this._progress(1);
      this._key = '';
      this.emit('fui-ready');
      if (still()) this._settle();
    } catch (e) {
      console.warn('fui-gimbal', e);
      this._wait?.remove();
      this.classList.add('is-open');
      this.emit('fui-ready', { error: e });
    }
  }
  _progress(p) {
    this.emit('fui-progress', { value: p });
    if (p >= 1) {
      this._wait?.remove();
      this._wait = null;
      return;
    }
    if (!this._wait) {
      this.insertAdjacentHTML(
        'beforeend',
        '<svg class="wait" viewBox="0 0 392 392" aria-hidden="true"><circle cx="196" cy="196" r="140"/><circle class="on" cx="196" cy="196" r="140" pathLength="100" transform="rotate(-90 196 196)"/><text x="196" y="200"></text></svg>',
      );
      this._wait = this.lastElementChild;
    }
    this._wait.querySelector('.on').setAttribute('stroke-dasharray', `${p * 100} 100`);
    this._wait.querySelector('text').textContent = `${Math.round(p * 100)}%`;
  }
  _pointer() {
    this._ab?.abort();
    this._ab = new AbortController();
    const o = { signal: this._ab.signal },
      cv = this._cv;
    cv.addEventListener(
      'pointerdown',
      (e) => {
        this._hold = { x: e.clientX, y: e.clientY, t: e.timeStamp, far: 0 };
        this._vy = this._vp = 0;
        if (this.get('spin')) cv.setPointerCapture(e.pointerId);
      },
      o,
    );
    cv.addEventListener(
      'pointermove',
      (e) => {
        const b = this.getBoundingClientRect();
        if (e.pointerType === 'mouse')
          this._look = [((e.clientX - b.left) / b.width) * 2 - 1, ((e.clientY - b.top) / b.height) * 2 - 1];
        const d = this._hold;
        if (!d || !this.get('spin')) return;
        const r = 110 * this._px,
          dt = Math.max(8, e.timeStamp - d.t) / 1000,
          y = -(e.clientX - d.x) / r,
          p = (e.clientY - d.y) / r;
        this._yaw += y;
        this._pitch = Math.max(-1.3, Math.min(1.3, this._pitch + p));
        this._vy = this._vy * 0.4 + (y / dt) * 0.6;
        this._vp = this._vp * 0.4 + (p / dt) * 0.6;
        d.far += Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y);
        d.x = e.clientX;
        d.y = e.clientY;
        d.t = e.timeStamp;
        if (still()) this._draw(0);
      },
      o,
    );
    const up = (e) => {
      const d = this._hold,
        b = this.getBoundingClientRect();
      this._hold = null;
      if (!d || e.type !== 'pointerup' || d.far > 6) return;
      if (
        this._o > 0.5 &&
        Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) < CORE_RADIUS * this._px
      )
        this.emit('fui-select');
    };
    cv.addEventListener('pointerup', up, o);
    cv.addEventListener('pointercancel', up, o);
    cv.addEventListener(
      'pointerleave',
      () => {
        this._look = [0, 0];
      },
      o,
    );
  }

  /** Reduced motion: jump straight to where the props point. */
  _settle() {
    if (!this.isConnected || !this._w) return;
    const was = this._o;
    this._t = CUES.ready;
    this._rho = this.get('turn');
    this._o = this.get('open') ? 1 : 0;
    this._hz = 0;
    this._fly = false;
    this._said(was);
    this._key = '';
    this._draw(0);
  }
  _said(was) {
    this.classList.toggle('is-open', this._o > 0);
    if (was < 1 && this._o === 1) this.emit('fui-open');
    if (was > 0 && this._o === 0) this.emit('fui-shut');
  }
  _step(ms) {
    const dt = Math.min(0.05, (ms - (this._last || ms)) / 1000);
    this._last = ms;
    if (!this._vis || !this._eng || !this._w) return;
    const scrub = this.get('time'),
      was = this._o;
    if (scrub >= 0) {
      this._t = Math.min(scrub, CUES.ready);
      this._o = Math.max(0, Math.min(1, (scrub - CUES.ready) / 1.05));
      this._hz = Math.max(0, Math.min(1, 1.6 - (scrub - CUES.ready) * 1.4));
      this._fly = true;
    } else {
      this._t = Math.min(CUES.ready, this._t + dt);
      const goal = this.get('turn');
      this._rho += (goal - this._rho) * Math.min(1, dt * 6);
      if (Math.abs(goal - this._rho) < 0.002) this._rho = goal;
      // it only opens once it is home
      const want = this.get('open') && this._t >= CUES.ready && Math.abs(goal - this._rho) < 0.03;
      this._o = want ? Math.min(1, this._o + dt * (this._fly ? 0.95 : 1.6)) : Math.max(0, this._o - dt * 3.4);
      if (this._o >= 1) this._fly = false;
      this._hz = this._o < 0.5 ? 1 : Math.max(0, this._hz - dt * 1.5);
    }
    if (was !== this._o) this._said(was);
    if (!this._hold) {
      this._yaw += this._vy * dt;
      this._pitch = Math.max(-1.3, Math.min(1.3, this._pitch + this._vp * dt));
      const f = 0.12 ** dt;
      this._vy *= f;
      this._vp *= f;
      if (Math.abs(this._vy) < 1.2) {
        const q = Math.min(1, dt * 2.2),
          home = Math.round(this._yaw / (2 * Math.PI)) * 2 * Math.PI;
        this._yaw += (home - this._yaw) * q;
        this._pitch -= this._pitch * q;
      }
    }
    this._lk = (this._lk || [0, 0]).map((v, i) => v + (this._look[i] - v) * Math.min(1, dt * 3));
    this._draw(ms / 1000);
  }
  _colours() {
    const t = tokens(this, { ink: 'ink', surface: 'surface', signal: 'signal' }),
      n = (c) => c.slice(0, 3).map((v) => v / 255),
      ink = n(t.ink),
      bg = n(t.surface),
      day = lum(bg) > lum(ink);
    return day
      ? { dark: ink, lit: toward(bg, [1, 1, 1], 0.6), ink, contour: ink, signal: n(t.signal) }
      : { dark: bg, lit: toward(ink, bg, 0.12), ink, contour: toward(ink, bg, 0.7), signal: n(t.signal) };
  }
  _draw(now) {
    if (!this._eng || !this._w) return;
    const look = this._lk || [0, 0],
      yaw = this._yaw + look[0] * 0.13,
      pitch = this._pitch - look[1] * 0.09,
      wire = this.get('wire'),
      solid = wire ? 0 : this.get('solid'),
      dpr = Math.min(2, devicePixelRatio || 1);
    const key = [
      this._w,
      this._h,
      dpr,
      this._t,
      this._rho,
      this._o,
      solid,
      wire,
      yaw.toFixed(3),
      pitch.toFixed(3),
      this._o > 0 && this._hz > 0.01 ? now : 0,
    ].join();
    if (key === this._key) return;
    this._key = key;
    this._col ||= this._colours();
    this._eng.draw({
      w: this._w,
      h: this._h,
      dpr,
      cx: this._w / 2,
      cy: this._h / 2,
      px: this._px,
      core: CORE_RADIUS * this._px,
      open: this._o,
      haze: this._hz,
      now,
      yaw,
      pitch,
      solid,
      line: wire ? 1 : 0.55 + 0.45 * solid,
      colours: wire ? { ...this._col, contour: this._col.ink } : this._col,
      pose: gimbalPose({ t: this._t, turn: this._rho, open: this._o, fly: this._fly }),
    });
  }
}
define(FuiGimbal);
