import { onThemeChange } from './theme.js';
import { share, fromShare, toShare, tell, CONTRACT_CSS, USER_EVENTS } from './contract.js';

const injected = new Set();
/** Inject a component's CSS once. Light DOM, so page CSS and theme variables reach inside. */
export function injectCSS(id, css) {
  if (injected.has(id) || typeof document === 'undefined') return;
  injected.add(id);
  const s = document.createElement('style');
  s.setAttribute('data-fui', id);
  s.textContent = css;
  document.head.prepend(s);
}

function coerce(def, v) {
  if (!def) return v;
  if (def.type === 'number') {
    if (def.words && v in def.words) return def.words[v];
    const n = parseFloat(v);
    return Number.isFinite(n) ? n : def.default;
  }
  if (def.type === 'boolean') return v !== null && v !== 'false';
  if (def.type === 'json') {
    if (v == null) return def.default;
    try {
      return JSON.parse(v);
    } catch {
      return def.default;
    }
  }
  return v ?? def.default;
}

/**
 * Base class. Subclasses declare static meta = { tag, category, summary, example, props }.
 * Every prop is an attribute AND a JS property; changing it calls propChanged(name) then update() on the next frame.
 * Optional hooks: mount(), unmount(), propChanged(name), themeChanged(), update().
 *
 * What a subclass can say about itself, so the shared controls work (see contract.js):
 *   static drive    which native prop is its main number, and the range that value 0 to 1 covers
 *   static modes    states that are also a native boolean, such as { locked: 'lock' }
 *   static renamed  old prop names and what they are called now, such as { value: 'figure' }
 */
export class FuiElement extends HTMLElement {
  static meta = { tag: '', category: '', summary: '', props: {} };
  static drive = null;
  static modes = {};
  static renamed = {};
  static get observedAttributes() {
    return [...Object.keys(this.meta.props), ...Object.keys(this.renamed)];
  }

  constructor() {
    super();
    this._v = {};
    this._q = 0;
    this._woke = 0;
  }

  connectedCallback() {
    this._off = onThemeChange(() => this._repaint());
    this.mount?.();
    this.invalidate();
  }
  disconnectedCallback() {
    this._off?.();
    this.unmount?.();
    cancelAnimationFrame(this._q);
    this._q = 0;
  }

  attributeChangedCallback(name, _old, val) {
    const C = this.constructor;
    const { drive, renamed } = C;
    if (renamed[name] && val !== null) {
      tell(
        `${this.localName}.${name}`,
        `<${this.localName}>: "${name}" is now called "${renamed[name]}". The old name still works for now.`,
      );
      this.setAttribute(renamed[name], val);
      return;
    }
    if (name === 'value' && drive && drive.prop !== 'value') {
      if (this._takeShare(val)) this._changed(drive.prop);
      return;
    }
    this._v[name] = coerce(C.meta.props[name], val);
    if (name === drive?.prop) this._dropShare();
    if (name === 'state' || name === 'intensity' || name === 'rank') this._tone(name);
    for (const s in C.modes) if (C.modes[s] === name) this._followMode(s, name);
    this._changed(name);
  }
  _changed(name) {
    this.propChanged?.(name);
    this.invalidate();
  }

  /** value 0 to 1. Numbers outside that are the units an older version used, so they go to the native prop. */
  _takeShare(val) {
    const n = parseFloat(val);
    const { prop } = this.constructor.drive;
    if (Number.isFinite(n) && (n > 1 || n < 0)) {
      tell(
        `${this.localName}.value`,
        `<${this.localName} value="${val}">: value now runs from 0 to 1. Use ${prop}="${val}" for this number.`,
      );
      this.setAttribute(prop, val);
      return false;
    }
    this._share = Number.isFinite(n) ? n : undefined;
    return true;
  }
  /** The native number was set, so an earlier value no longer counts. */
  _dropShare() {
    this._share = undefined;
    if (this.constructor.drive.prop !== 'value' && this.hasAttribute('value')) this.removeAttribute('value');
  }

  /** state, intensity and rank work by changing tokens on this element. */
  _tone(name) {
    injectCSS('contract', CONTRACT_CSS);
    this.toggleAttribute(
      'data-fui-set',
      ['state', 'intensity', 'rank'].some((k) => this.hasAttribute(k)),
    );
    if (name === 'intensity') this.style.setProperty('--fui-i', this.get('intensity'));
    const { modes } = this.constructor;
    if (name === 'state') {
      for (const s in modes) {
        const want = this._v.state === s;
        if (want || this._mode === s) this.toggleAttribute(modes[s], want);
      }
      this._mode = modes[this._v.state] ? this._v.state : null;
    }
    this._repaint();
    // pieces inside this one read the same tokens
    if (/scene|block/.test(this.constructor.meta.category))
      for (const e of this.querySelectorAll('*')) if (e instanceof FuiElement) e._repaint();
  }
  _followMode(state, prop) {
    if (!this.get(prop) && this.getAttribute('state') === state) {
      this._mode = null;
      this.removeAttribute('state');
    }
  }
  _repaint() {
    this.themeChanged?.();
    this.invalidate();
  }

  invalidate() {
    this._woke = performance.now();
    if (this._q || !this.isConnected) return;
    this._q = requestAnimationFrame(() => {
      this._q = 0;
      this.update?.();
    });
  }
  /** Current value of a prop (attribute, property or the declared default). */
  get(name) {
    const { drive, modes, meta } = this.constructor;
    if (drive && drive.prop !== 'value') {
      if (name === 'value') return this._share ?? toShare(drive, this, this.get(drive.prop));
      if (name === drive.prop && this._share !== undefined) return fromShare(drive, this, this._share);
    }
    if (name === 'state' && !this._v.state) for (const s in modes) if (this.get(modes[s])) return s;
    const v = this._v[name];
    return v === undefined ? meta.props[name].default : v;
  }
  /** Move a native prop without touching its attribute, for a piece that runs by itself. */
  put(name, v) {
    this._v[name] = v;
    if (name === this.constructor.drive?.prop) this._dropShare();
    const woke = this._woke;
    this.invalidate();
    this._woke = woke; // moving by itself does not keep a quiet piece awake
  }
  /** Send an event. Anything a person did also goes out as fui-change, with the shared value and state. Pass person = false when the piece moved by itself. */
  emit(type, detail = {}, person = true) {
    const send = (t, d) => this.dispatchEvent(new CustomEvent(t, { detail: d, bubbles: true, composed: true }));
    if (type !== 'fui-change') send(type, detail);
    if (!person || (type !== 'fui-change' && !USER_EVENTS.has(type))) return;
    const both = { ...detail, state: this.get('state') };
    if (this.constructor.drive) both.value = this.get('value');
    send('fui-change', both);
  }
}

/** Register a component and wire its props as properties. */
export function define(Cls) {
  share(Cls);
  const { tag, props } = Cls.meta;
  for (const k in props) {
    const camel = k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    Object.defineProperty(Cls.prototype, camel, {
      configurable: true,
      get() {
        return this.get(k);
      },
      set(v) {
        const def = props[k];
        if (def.type === 'boolean') this.toggleAttribute(k, !!v);
        else if (def.type === 'json' && typeof v !== 'string') {
          this._v[k] = v;
          this._changed(k);
        } else this.setAttribute(k, v);
      },
    });
  }
  for (const old in Cls.renamed) {
    if (props[old]) continue;
    Object.defineProperty(Cls.prototype, old, {
      configurable: true,
      get() {
        return this.get(Cls.renamed[old]);
      },
      set(v) {
        this.setAttribute(old, v);
      },
    });
  }
  if (typeof customElements !== 'undefined' && !customElements.get(tag)) customElements.define(tag, Cls);
  return Cls;
}

/** Resolve a `records` prop: a JSON array, or a "#id" selector of a <script type="application/json">. */
export function readRecords(host, value) {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string' && value[0] === '#') {
    try {
      return JSON.parse(document.querySelector(value)?.textContent || '[]');
    } catch {
      return [];
    }
  }
  return [];
}
/** Resolve a scene's records: a "#id" selector, a JSON prop, or a src URL to fetch. Resolves to an array. */
export async function loadRecords(host) {
  const attr = host.getAttribute('records');
  let list = readRecords(host, attr?.[0] === '#' ? attr : host.get('records'));
  const src = host.get('src');
  if (!list.length && src) {
    try {
      list = await (await fetch(src)).json();
    } catch {
      list = [];
    }
  }
  return list;
}
export function filterRecords(list, filter) {
  if (!filter) return list;
  const [k, v] = filter.split(':');
  return list.filter((r) => String(r[k]) === v);
}
/** Escape text for HTML. */
export const esc = (s) =>
  String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const pad = (n) => String(n).padStart(2, '0');
