import { FuiElement, define, injectCSS } from '../core/base.js';
import { frame, still } from '../core/loop.js';
import { tell } from '../core/contract.js';
import { watchVisible } from '../core/svg.js';
import ring from './dial/ring.js';
import strata from './dial/strata.js';
import blade from './dial/blade.js';
import forge from './dial/forge.js';

/**
 * The looks of the dial. A look only draws; turning, tapping, keys, stepping and events are here, once, for all of them.
 *
 *   css            its own styles, under [data-look=name]
 *   size(el)       how many notches it has
 *   key(el)        changes when it has to be drawn again
 *   build(el)      { box, svg } or { html }
 *   ready(el)      optional, after it is on the page
 *   move(el, i)    show notch i
 *   tick(el, t, dt) optional, on every frame while it is on screen
 *   turns          true when the drawing turns under a fixed pointer
 *   uses, note     the props it reads, and one line about it, for the gallery
 *
 * To drop a look, delete its file and its line here. The nib drawing is large, so it loads when it is first used.
 */
export const LOOKS = { ring, strata, blade, forge, nib: () => import('./dial/nib.js') };
const NAMES = ['ring', 'strata', 'blade', 'nib', 'forge'];

const CSS = `
[data-look]{display:block;aspect-ratio:1;color:var(--fui-ink);outline:none;touch-action:pan-y;-webkit-user-select:none;user-select:none}
[data-look]:focus-visible{outline:2px solid var(--fui-signal);outline-offset:6px}
[data-look]>svg{display:block;width:100%;height:100%;overflow:visible}
`;
const STEP_MS = 1100;
const KEYS = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 };

export class FuiDial extends FuiElement {
  static drive = { prop: 'index', from: 0, to: (el) => (el.size || 8) - 1, snap: true };
  static meta = {
    tag: 'fui-dial',
    category: 'instrument',
    job: 'choose',
    summary:
      'One dial with five looks: a ring of records, neon heading strata, a blade wheel, the detailed nib drawing, and a forged one that is new for every seed. Turn it, tap a notch or use the arrow keys.',
    example: '<fui-dial look="ring" value=".3"></fui-dial>',
    props: {
      look: { type: 'enum', options: NAMES, default: 'ring', summary: 'How it is drawn.' },
      index: {
        type: 'number',
        min: 0,
        max: 359,
        step: 1,
        default: 0,
        summary: 'The lit notch, from 0. For strata it is the heading in degrees.',
      },
      count: {
        type: 'number',
        min: 0,
        max: 48,
        step: 1,
        default: 0,
        summary: 'Notches on ring and blade. 0 is the usual number for the look.',
      },
      labels: { type: 'json', default: [], summary: 'ring: a label for each marker.' },
      label: { type: 'string', default: '', summary: 'nib: the caption under the number.' },
      readout: { type: 'boolean', default: true, summary: 'nib: show the number in the core.' },
      seed: {
        type: 'string',
        default: 'FUI',
        summary: 'forge and strata: any text. The same seed draws the same dial.',
      },
      rings: { type: 'number', min: 2, max: 6, step: 1, default: 4, summary: 'strata: how many rings.' },
      glitch: { type: 'boolean', default: false, summary: 'strata: a short offset now and then.' },
      fold: {
        type: 'enum',
        options: ['auto', '4', '6', '8', '12'],
        default: 'auto',
        summary: 'forge: its symmetry. auto lets the seed choose.',
      },
      density: {
        type: 'number',
        min: 0,
        max: 1,
        step: 0.05,
        default: 0.5,
        summary: 'forge: how tightly the bands pack.',
      },
      detail: {
        type: 'number',
        min: 1,
        max: 3,
        step: 1,
        default: 1,
        words: { coarse: 1, auto: 2, fine: 3 },
        summary: 'forge: 1 or coarse is hairlines, 2 adds tone and weight, 3 or fine packs more bands in.',
      },
      spec: {
        type: 'json',
        default: null,
        summary: 'forge: a full plan from forgeSpec(). It is drawn instead of the seed.',
      },
      spin: { type: 'boolean', default: true, summary: 'blade and forge: turn the inner rings slowly.' },
      auto: { type: 'boolean', default: false, summary: 'Move on by itself.' },
    },
  };

  /** For the adjust panel: leave out the props that only another look reads. */
  static reads(el, prop) {
    const every = ['look', 'index', 'auto', 'value', 'state', 'intensity', 'rank'];
    return every.includes(prop) || lookUses[el.get('look')].includes(prop);
  }

  mount() {
    injectCSS('dial', CSS);
    this.tabIndex = 0;
    this.setAttribute('role', 'slider');
    if (!this.hasAttribute('aria-label')) this.setAttribute('aria-label', 'Dial');
    this.setAttribute('aria-valuemin', 0);
    this._see = watchVisible(this);
    this._ro = new ResizeObserver(() => this.invalidate());
    this._ro.observe(this);
    this._then = 0;
    this._stepped = 0;
    this._unframe = frame((t) => this._frame(t));
    if (!this._wired) this._wire();
  }
  unmount() {
    this._unframe?.();
    this._ro?.disconnect();
    this._see?.stop();
  }

  /** The look being drawn, or null while its file loads. */
  get face() {
    const name = this.get('look');
    const face = LOOKS[name] || LOOKS.ring;
    if (typeof face !== 'function') return face;
    face().then((m) => {
      LOOKS[name] = m.default;
      this.invalidate();
    });
    return null;
  }
  /** How many notches it has. */
  get size() {
    return this.face?.size(this) || 8;
  }
  /** The lit notch, wrapped into the dial. -1 means it turns by itself. */
  get notch() {
    const i = Math.round(this.get('index'));
    return i < 0 ? -1 : i % this.size;
  }

  update() {
    const { face } = this;
    const name = this.get('look');
    if (!face) return;
    const key = `${name}|${face.key(this)}`;
    this.toggleAttribute('data-still', !this.get('spin'));
    if (key !== this._key) {
      injectCSS(`dial-${name}`, face.css);
      if (this.dataset.look !== name) {
        this.dataset.look = name;
        this._turned = undefined;
      }
      const { box, svg, html } = face.build(this);
      this.innerHTML = html ?? `<svg viewBox="${box}" aria-hidden="true">${svg}</svg>`;
      face.ready?.(this);
      this._key = `${name}|${face.key(this)}`;
    }
    face.move(this, this.notch);
    this.setAttribute('aria-valuemax', this.size - 1);
    this.setAttribute('aria-valuenow', Math.max(0, this.notch));
  }

  /** Light a notch and say so. */
  select(i, person = true) {
    const n = this.size;
    this.index = ((Math.round(i) % n) + n) % n;
    if (person) this._say();
  }
  _say() {
    this.emit('fui-select', { index: this.get('index') });
  }

  _frame(t) {
    const dt = this._then ? Math.min(80, t - this._then) : 16;
    this._then = t;
    if (!this._see.on || !this._key || still()) return;
    const { face } = this;
    if (face?.tick) face.tick(this, t, dt);
    else if (this.get('auto') && !this._hand && t - this._stepped > STEP_MS) {
      this._stepped = t;
      this.select(this.notch + 1, false);
    }
  }

  _angle(e) {
    const b = this.getBoundingClientRect();
    return (Math.atan2(e.clientX - b.left - b.width / 2, b.top + b.height / 2 - e.clientY) * 180) / Math.PI;
  }
  _wire() {
    this._wired = true;
    this.addEventListener('pointerdown', (e) => {
      if (e.button) return;
      this._hand = {
        x: e.clientX,
        y: e.clientY,
        a: this._angle(e),
        at: Math.max(0, this.notch),
        moved: false,
        id: e.pointerId,
      };
    });
    this.addEventListener('pointermove', (e) => {
      const H = this._hand;
      if (!H) return;
      if (!H.moved) {
        if (Math.hypot(e.clientX - H.x, e.clientY - H.y) < 6) return;
        H.moved = true;
        this.setPointerCapture(H.id);
      }
      const a = this._angle(e);
      const n = this.size;
      if (this.face?.turns) {
        const d = ((a - H.a + 540) % 360) - 180;
        H.at -= (d / 360) * n;
        H.a = a;
      } else H.at = ((a + 360) % 360) / (360 / n);
      const i = ((Math.round(H.at) % n) + n) % n;
      if (i !== this.notch) this.select(i);
    });
    const end = (e) => {
      const H = this._hand;
      this._hand = null;
      if (!H || H.moved || e.type !== 'pointerup') return;
      const mark = e.target.closest?.('[data-i]');
      if (mark && this.contains(mark)) this.select(+mark.dataset.i);
    };
    this.addEventListener('pointerup', end);
    this.addEventListener('pointercancel', end);
    this.addEventListener('keydown', (e) => {
      const d = KEYS[e.key];
      const to = e.key === 'Home' ? 0 : e.key === 'End' ? this.size - 1 : d ? this.notch + d : null;
      if (to === null || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      this.select(to);
    });
  }
}
define(FuiDial);

/** Which props each look reads. */
export const lookUses = {
  ring: ring.uses,
  strata: strata.uses,
  blade: blade.uses,
  forge: forge.uses,
  nib: ['label', 'readout'],
};
/**
 * The dials that used to be pieces of their own. Their tags, props, sizes and events work as before, with the drawing now
 * coming from fui-dial. `value` on them is still the notch.
 */
export function oldDial({ tag, look, category, defaults = {} }) {
  const props = {};
  for (const [k, p] of Object.entries(FuiDial.meta.props))
    if (!p.shared) props[k] = { ...p, default: defaults[k] ?? p.default };
  props.look.default = look;
  if (defaults.index < 0) props.index.min = defaults.index;
  return class extends FuiDial {
    static drive = null;
    static renamed = { value: 'index' };
    static meta = {
      tag,
      category,
      replacedBy: `<fui-dial look="${look}">`,
      summary: `The old name of <fui-dial look="${look}">. It still works; new pages should use fui-dial.`,
      example: `<${tag}></${tag}>`,
      props,
    };
    mount() {
      tell(tag, `<${tag}> is now <fui-dial look="${look}">. The old tag still works for now.`);
      super.mount();
    }
    _say() {
      super._say();
      this.emit('fui-input', { value: this.get('index') }, false);
    }
  };
}
/** What the gallery says about each look. */
export const lookNotes = {
  ring: ring.note,
  strata: strata.note,
  blade: blade.note,
  nib: 'The 36-blade drawing at full detail, with a large number in the core.',
  forge: forge.note,
};
