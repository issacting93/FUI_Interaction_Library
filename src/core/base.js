import { onThemeChange } from './theme.js';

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
  if (def.type === 'number') { const n = parseFloat(v); return Number.isFinite(n) ? n : def.default; }
  if (def.type === 'boolean') return v !== null && v !== 'false';
  if (def.type === 'json') { if (v == null) return def.default; try { return JSON.parse(v); } catch { return def.default; } }
  return v ?? def.default;
}

/**
 * Base class. Subclasses declare static meta = { tag, category, summary, example, props }.
 * Every prop is an attribute AND a JS property; changing it calls propChanged(name) then update() on the next frame.
 * Optional hooks: mount(), unmount(), propChanged(name), themeChanged(), update().
 */
export class FuiElement extends HTMLElement {
  static meta = { tag: '', category: '', summary: '', props: {} };
  static get observedAttributes() { return Object.keys(this.meta.props); }

  constructor() { super(); this._v = {}; this._q = 0; }

  connectedCallback() {
    this._off = onThemeChange(() => { this.themeChanged?.(); this.invalidate(); });
    this.mount?.();
    this.invalidate();
  }
  disconnectedCallback() { this._off?.(); this.unmount?.(); cancelAnimationFrame(this._q); this._q = 0; }
  attributeChangedCallback(name, _old, val) {
    const def = this.constructor.meta.props[name];
    this._v[name] = coerce(def, val);
    this.propChanged?.(name);
    this.invalidate();
  }
  invalidate() {
    if (this._q || !this.isConnected) return;
    this._q = requestAnimationFrame(() => { this._q = 0; this.update?.(); });
  }
  /** Current value of a prop (attribute, property or the declared default). */
  get(name) {
    const v = this._v[name];
    return v === undefined ? this.constructor.meta.props[name].default : v;
  }
  emit(type, detail) { this.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true })); }
}

/** Register a component and wire its props as properties. */
export function define(Cls) {
  const { tag, props } = Cls.meta;
  for (const k in props) {
    const camel = k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    Object.defineProperty(Cls.prototype, camel, {
      configurable: true,
      get() { return this.get(k); },
      set(v) {
        const def = props[k];
        if (def.type === 'boolean') this.toggleAttribute(k, !!v);
        else if (def.type === 'json' && typeof v !== 'string') { this._v[k] = v; this.propChanged?.(k); this.invalidate(); }
        else this.setAttribute(k, v);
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
    try { return JSON.parse(document.querySelector(value)?.textContent || '[]'); } catch { return []; }
  }
  return [];
}
/** Resolve a scene's records: a "#id" selector, a JSON prop, or a src URL to fetch. Resolves to an array. */
export async function loadRecords(host) {
  const attr = host.getAttribute('records');
  let list = readRecords(host, attr?.[0] === '#' ? attr : host.get('records'));
  const src = host.get('src');
  if (!list.length && src) { try { list = await (await fetch(src)).json(); } catch { list = []; } }
  return list;
}
export function filterRecords(list, filter) {
  if (!filter) return list;
  const [k, v] = filter.split(':');
  return list.filter((r) => String(r[k]) === v);
}
/** Escape text for HTML. */
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const pad = (n) => String(n).padStart(2, '0');
