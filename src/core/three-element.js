import { FuiElement, injectCSS } from './base.js';
import { frame, still } from './loop.js';
import { watchVisible, clamp } from './svg.js';
import { tokens } from './theme.js';

const CSS = `
[data-fui3d]{display:block;position:relative;outline:none;touch-action:pan-y;cursor:grab;-webkit-user-select:none;user-select:none}
[data-fui3d]:active{cursor:grabbing}
[data-fui3d]:focus-visible{outline:2px solid var(--fui-signal);outline-offset:4px}
[data-fui3d]>canvas,[data-fui3d]>img{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
[data-fui3d]>img{object-fit:contain;transition:opacity .4s}
[data-fui3d][data-live]>img{opacity:0}
`;
const D = Math.PI / 180;
const BLANK = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22/%3E';

/** Props every 3D piece has. A piece spreads these after its own. */
export const VIEW = {
  yaw: { type: 'number', min: -180, max: 180, step: 1, default: 0, summary: 'Turn from its best view, in degrees.' },
  pitch: { type: 'number', min: -60, max: 60, step: 1, default: 0, summary: 'Tilt from its best view, in degrees.' },
  zoom: { type: 'number', min: 0.6, max: 3, step: 0.05, default: 1, summary: 'Size in its box.' },
  finish: {
    type: 'enum',
    options: ['original', 'ceramic', 'carbon', 'drawing'],
    default: 'original',
    summary:
      'What it is made of. Original is the material it was designed in; ceramic is white shell over black carbon; carbon is all black with bright accents; drawing is line work in the ink of the theme.',
  },
  tint: {
    type: 'enum',
    options: ['auto', 'theme', 'own'],
    default: 'auto',
    summary:
      'The colour of its lights and accents. Auto is the theme, or the green that comes with a ceramic or carbon finish; theme is always the theme; own keeps ember orange.',
  },
  detail: {
    type: 'enum',
    options: ['auto', 'fine', 'coarse', 'poster'],
    default: 'auto',
    heavy: true,
    summary:
      'How finely the model is built. Auto goes by size on the page; poster shows a still picture and never starts WebGL.',
  },
};
/** The finish prop for a piece that has looks of its own beside the shared two. */
export const finishes = (own, summary) => ({
  ...VIEW.finish,
  options: [...own, ...VIEW.finish.options.slice(1)],
  default: own[0],
  summary: `${summary} Ceramic is white shell over black carbon; carbon is all black with bright accents; drawing is line work in the ink of the theme.`,
});
export const GROUND = {
  type: 'enum',
  options: ['none', 'studio'],
  default: 'none',
  summary: 'None lets the page show through; studio adds the lit backdrop it was designed on.',
};

/**
 * Base class for the 3D pieces. The model and three.js load the first time the element is on screen; until then, and where there is
 * no WebGL, it shows its poster. A subclass declares `piece`, a function that imports a module with:
 *   build(kit, { fine, progress })  -> a model, shared by every element that shows this piece
 *   live(model, V, el)              -> { step(dt), draw(R), set(name), press(), tap(p), down(p), move(p), limits, hz }
 * V is this element's own view: size, eased yaw, pitch and zoom, clock and pointer.
 */
export class Fui3D extends FuiElement {
  static accents = true;
  mount() {
    injectCSS('three', CSS);
    this.setAttribute('data-fui3d', '');
    this.setAttribute('role', 'img');
    if (!this.hasAttribute('aria-label')) this.setAttribute('aria-label', this.constructor.label);
    if (!this.hasAttribute('tabindex')) this.tabIndex = 0;
    this._img = new Image();
    this._img.alt = '';
    this._img.decoding = 'async';
    this._still();
    this._cv = document.createElement('canvas');
    this._cv.setAttribute('aria-hidden', 'true');
    this.append(this._img, this._cv);
    const y = this.get('yaw') * D,
      p = this.get('pitch') * D,
      z = 1 / this.get('zoom');
    this._V = {
      W: 0,
      H: 0,
      w: 0,
      h: 0,
      yaw: y,
      pit: p,
      zoom: z,
      wy: y,
      wp: p,
      wz: z,
      time: 0,
      still: still(),
      clear: true,
      ptr: null,
      seen: -99,
      over: false,
      drag: null,
      film: null,
    };
    this._scale = Math.min(globalThis.devicePixelRatio || 1, 2);
    this._slow = 16;
    this._n = 0;
    this._last = 0;
    this._see = watchVisible(this);
    this._ro = new ResizeObserver(() => this.invalidate());
    this._ro.observe(this);
    this._onmove = (e) => this._point(e);
    addEventListener('pointermove', this._onmove, { passive: true });
    this._un = frame((t) => this._tick(t));
    if (!this._wired) this._wire();
    // the visibility watcher answers a frame later, so wait for it before loading anything heavy
    this._io = new IntersectionObserver(
      (e) => {
        if (e[0].isIntersecting) this._load();
      },
      { rootMargin: '200px' },
    );
    this._io.observe(this);
  }
  /** The poster for this look: assets/posters/<name>.webp, or <name>-ceramic and so on in the other finishes. */
  _still() {
    const finish = this.get('finish');
    const name =
      this.constructor.poster?.(this) ||
      this.localName.slice(4) + (VIEW.finish.options.indexOf(finish) > 0 ? `-${finish}` : '');
    const url = new URL(`../../assets/posters/${name}.webp`, import.meta.url).href;
    // a drawing is kept as white ink on nothing, and takes the ink of the theme by being a mask
    const line = finish === 'drawing' && name.endsWith(finish);
    this._img.src = line ? BLANK : url;
    this._img.style.cssText = line
      ? `background:var(--fui-ink);-webkit-mask:url("${url}") center/contain no-repeat;mask:url("${url}") center/contain no-repeat`
      : '';
  }
  unmount() {
    this._un();
    this._ro.disconnect();
    this._io.disconnect();
    this._see.stop();
    removeEventListener('pointermove', this._onmove);
    this._live?.dispose?.();
    this._V.film?.dispose();
    this._live = null;
    this._loading = false;
    this._img.remove();
    this._cv.remove();
    this.removeAttribute('data-live');
  }
  propChanged(name) {
    const V = this._V;
    if (!V) return;
    if (name === 'finish') this._still();
    if (name === 'yaw') V.wy = this.get('yaw') * D;
    else if (name === 'pitch') V.wp = this.get('pitch') * D;
    else if (name === 'zoom') V.wz = 1 / this.get('zoom');
    else if (name === 'detail' || this.constructor.meta.props[name].rebuild) {
      this._live?.dispose?.();
      this._live = null;
      this._loading = false;
      this.removeAttribute('data-live');
      this._load();
    } else this._live?.set?.(name);
  }

  async _load() {
    if (this._loading || this.get('detail') === 'poster' || !this.offsetWidth) return;
    this._loading = true;
    this.setAttribute('aria-busy', 'true');
    const token = (this._token = {}),
      C = this.constructor;
    try {
      const [kit, piece] = await Promise.all([import('../three/kit.js'), C.piece()]);
      kit.renderer();
      const d = this.get('detail'),
        tag = this.localName,
        small =
          d === 'coarse' ||
          (d === 'auto' && this.get('rank') === 'quiet') ||
          (d === 'auto' && Math.min(this.offsetWidth, this.offsetHeight) < 340 && !kit.built(tag + 1)),
        fine = small ? 1.6 : 1;
      const m = await kit.model(piece.single ? null : tag + fine + (piece.key?.(this) || ''), () =>
        piece.build(kit, { fine, progress: () => {} }, this),
      );
      if (token !== this._token || !this.isConnected) return;
      this._kit = kit;
      this._live = piece.live(m, this._V, this);
      this.invalidate();
      this.emit('fui-ready');
    } catch (e) {
      console.warn(`${this.localName}: the 3D view could not start, so its poster is shown.`, e);
      this.setAttribute('data-no-webgl', '');
    }
    this.removeAttribute('aria-busy');
  }

  themeChanged() {
    this._glow = null;
    this._pen = null;
  }
  /** The theme's lead colour, for the lights and accents. A piece whose own metal is that colour says `static accents = false`. */
  _tint() {
    const tint = this.get('tint'),
      light = this._kit.LIGHT[this.get('finish')];
    if (tint === 'own' || (!this.constructor.accents && (!light || this.constructor.ownLight))) return null;
    // a finish has no brown or bone in it, so even its dark orange is an accent
    if (light && tint === 'auto' && this.get('state') !== 'alert' && this.get('state') !== 'idle')
      return { rgb: light.map((v) => v * (0.25 + 0.75 * this.get('intensity'))), amount: 1, floor: 0.06 };
    if (!this._glow) {
      const [r, g, b, a] = tokens(this, { c: 'signal' }).c;
      this._glow = { rgb: [r, g, b].map((v) => (v / 255) * a), amount: 1 };
    }
    return light ? { ...this._glow, floor: 0.06 } : this._glow;
  }

  /** Runs after a prop, theme or size change. With reduced motion there is no loop, so the piece settles and is drawn once. */
  update() {
    if (!this._live) {
      if (!this._loading) this._load();
      return;
    }
    this._V.still = still();
    if (this._V.still) {
      for (let i = 0; i < 100; i++) this._step(0.033);
      this._draw();
    } else if (!this._see.on) this._draw();
  }
  /** Move time on by hand and draw once: for stills, tests and exports. */
  render(seconds = 0) {
    if (!this._live) return;
    for (let t = 0; t < seconds - 1e-6; t += 1 / 60) this._step(1 / 60);
    this._draw();
  }
  /** Stop or restart the loop, leaving the last picture. */
  hold(on = true) {
    this._held = on;
    this._last = 0;
  }

  _step(dt) {
    const V = this._V,
      L = this._live.limits || {},
      k = V.still ? 1 : 1 - Math.exp(-dt * 7);
    V.time += dt;
    V.wp = clamp(V.wp, ...(L.pit || [-1.2, 1.2]));
    if (L.yaw) V.wy = clamp(V.wy, ...L.yaw);
    V.wz = clamp(V.wz, ...(L.zoom || [0.33, 1.67]));
    V.yaw += (V.wy - V.yaw) * k;
    V.pit += (V.wp - V.pit) * k;
    V.zoom += (V.wz - V.zoom) * k;
    this._live.step(dt);
  }
  _tick(t) {
    if (still()) {
      this.invalidate();
      return;
    }
    if (!this._live || this._held || !this._see.on || !this.offsetWidth) {
      this._last = 0;
      return;
    }
    const raw = this._last ? t - this._last : 16,
      hz = this._live.hz || 60;
    this._last = t;
    // when the machine falls behind, draw fewer pixels
    if (++this._n > 30 && raw < 500) {
      this._slow = this._slow * 0.94 + raw * 0.06;
      if (this._slow > 28 && this._scale > 0.6) {
        this._scale = Math.max(0.6, this._scale * 0.84);
        this._slow = 16;
        this._n = 0;
      }
    }
    let d = Math.min(0.1, raw / 1000);
    while (d > 1e-5) {
      const s = Math.min(d, 1 / hz);
      this._step(s);
      d -= s;
    }
    this._draw();
  }
  _draw() {
    const V = this._V;
    V.w = this.offsetWidth;
    V.h = this.offsetHeight;
    if (!V.w || !V.h || !this._live) return;
    const s = this.pixelRatio || Math.min(this._scale, Math.sqrt(3.2e6 / (V.w * V.h)));
    V.W = Math.max(2, Math.round(V.w * s));
    V.H = Math.max(2, Math.round(V.h * s));
    V.clear = this.constructor.meta.props.ground ? this.get('ground') === 'none' : false;
    this._kit.wear(this.get('finish'));
    const line = this.get('finish') === 'drawing';
    const draw = line ? (R) => (this.seen = this._trace(R, V.W, V.H)) : (R) => this._live.draw(R);
    if (this._kit.paint(this._cv, V.W, V.H, draw, line ? null : this._tint())) this.setAttribute('data-live', '');
  }

  /** The piece as lines, in the theme's ink. See src/three/trace.js for the options. */
  _trace(R, W, H, more) {
    if (!this._pen)
      this._pen = tokens(this, { ink: 'ink' })
        .ink.slice(0, 3)
        .map((v) => v / 255);
    return this._kit.trace(R, W, H, (r) => this._live.draw(r), { ink: this._pen, px: W / this._V.w, ...more });
  }

  _at(e) {
    const b = this.getBoundingClientRect();
    return { x: ((e.clientX - b.left) / b.width) * 2 - 1, y: 1 - ((e.clientY - b.top) / b.height) * 2 };
  }
  _point(e) {
    const V = this._V;
    if (!this._live || !this._see.on) return;
    V.ptr = this._at(e);
    V.over = Math.abs(V.ptr.x) <= 1 && Math.abs(V.ptr.y) <= 1 && this.contains(e.target);
    V.seen = V.time;
  }
  _wire() {
    this._wired = true;
    const pts = new Map();
    let gap = 0,
      moved = 0,
      own = false;
    this.addEventListener('pointerdown', (e) => {
      if (!this._live) return;
      this.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      this._point(e);
      if (pts.size === 1) {
        moved = 0;
        own = !!this._live.down?.(this._at(e));
      }
      gap = 0;
    });
    this.addEventListener('pointermove', (e) => {
      const p = pts.get(e.pointerId),
        V = this._V;
      if (!p) return;
      const dx = e.clientX - p[0],
        dy = e.clientY - p[1];
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      moved += Math.abs(dx) + Math.abs(dy);
      if (pts.size > 1) {
        const [a, b] = [...pts.values()],
          g = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (gap) V.wz *= gap / g;
        gap = g;
      } else if (own) this._live.move?.(this._at(e), moved);
      else if (moved > 6) {
        V.drag = 'orbit';
        V.wy -= dx * 0.007;
        V.wp += dy * 0.005;
      }
      if (V.still) this.invalidate();
    });
    for (const n of ['pointerup', 'pointercancel'])
      this.addEventListener(n, (e) => {
        if (!pts.delete(e.pointerId)) return;
        gap = 0;
        const tap = n === 'pointerup' && moved <= 6 && !pts.size;
        this._V.drag = null;
        this._live?.up?.(tap);
        if (tap) this._live?.tap?.(this._at(e));
        own = false;
        if (this._V.still) this.invalidate();
      });
    this.addEventListener('pointerleave', () => {
      this._V.over = false;
    });
    // a plain wheel scrolls the page; pinch, or the wheel with Ctrl or Cmd, zooms
    this.addEventListener(
      'wheel',
      (e) => {
        if ((!e.ctrlKey && !e.metaKey) || !this._live) return;
        e.preventDefault();
        this._V.wz *= Math.exp(clamp(e.deltaY, -60, 60) * 0.004);
        if (this._V.still) this.invalidate();
      },
      { passive: false },
    );
    this.addEventListener('keydown', (e) => {
      const V = this._V,
        f = {
          ArrowLeft: () => {
            V.wy -= 0.2;
          },
          ArrowRight: () => {
            V.wy += 0.2;
          },
          ArrowUp: () => {
            V.wp += 0.12;
          },
          ArrowDown: () => {
            V.wp -= 0.12;
          },
          '+': () => {
            V.wz *= 0.9;
          },
          '=': () => {
            V.wz *= 0.9;
          },
          '-': () => {
            V.wz *= 1.1;
          },
          Enter: () => this._live?.press?.(),
          ' ': () => this._live?.press?.(),
        }[e.key];
      if (!f || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      f();
      if (V.still) this.invalidate();
    });
  }
}
/** A size rule for a piece: --fui-<name>-size sets its width. */
export const sized = (name, ratio = '1') =>
  `fui-${name}{width:var(--fui-${name}-size,min(80vw,520px));aspect-ratio:${ratio}}`;
