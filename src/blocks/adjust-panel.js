import { FuiElement, define, injectCSS } from '../core/base.js';
const CSS = `
fui-adjust-panel{display:flex;flex-direction:column;align-items:stretch;background:color-mix(in srgb,var(--fui-surface) 92%,transparent);backdrop-filter:blur(4px);border:1px solid var(--fui-line);color:var(--fui-ink);font:500 10px/1 var(--fui-font-mono);letter-spacing:.22em;text-transform:uppercase;min-width:260px}
fui-adjust-panel .body{padding:10px 10px 6px;border-bottom:1px solid var(--fui-line);display:grid;gap:7px}
fui-adjust-panel .body[hidden]{display:none}
fui-adjust-panel hr{width:100%;margin:5px 0;border:0;border-top:1px solid var(--fui-line)}
fui-adjust-panel label{display:grid;grid-template-columns:76px 1fr 38px;align-items:center;gap:8px;letter-spacing:.16em}
fui-adjust-panel output{text-align:right;font-variant-numeric:tabular-nums;letter-spacing:0;color:var(--fui-signal)}
fui-adjust-panel input[type=range]{-webkit-appearance:none;appearance:none;height:14px;background:transparent;margin:0;cursor:pointer;width:100%;min-width:110px}
fui-adjust-panel input[type=range]::-webkit-slider-runnable-track{height:1px;background:var(--fui-ink)}
fui-adjust-panel input[type=range]::-moz-range-track{height:1px;background:var(--fui-ink)}
fui-adjust-panel input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:7px;height:13px;margin-top:-6px;background:var(--fui-ink);border:0;border-radius:0}
fui-adjust-panel input[type=range]::-moz-range-thumb{width:7px;height:13px;background:var(--fui-ink);border:0;border-radius:0}
fui-adjust-panel input[type=text],fui-adjust-panel select{grid-column:2/4;font:inherit;letter-spacing:.1em;background:transparent;color:inherit;border:1px solid var(--fui-line);padding:4px;text-transform:none}
fui-adjust-panel input:focus-visible,fui-adjust-panel select:focus-visible,fui-adjust-panel button:focus-visible{outline:1px solid var(--fui-signal);outline-offset:2px}
fui-adjust-panel button{all:unset;cursor:pointer;font:inherit;letter-spacing:inherit;padding:6px 8px;opacity:.75;min-height:20px}
fui-adjust-panel button:hover{opacity:1}
fui-adjust-panel .bar{display:flex;justify-content:space-between;align-items:center;padding:2px 4px}
fui-adjust-panel .rst{border:1px solid var(--fui-line);margin-left:auto}
fui-adjust-panel .tg{color:var(--fui-signal);opacity:1}
`;
export class FuiAdjustPanel extends FuiElement {
  static meta = {
    tag: 'fui-adjust-panel',
    category: 'block',
    job: 'choose',
    summary:
      'Controls generated from a component\'s own meta. Point it at any fui piece with for="#id" and it builds sliders, selects and switches.',
    example: '<fui-adjust-panel for="#demo" open></fui-adjust-panel>',
    props: {
      for: { type: 'string', default: '', summary: 'Selector of the component to control.' },
      open: { type: 'boolean', default: false, summary: 'Start expanded.' },
      label: { type: 'string', default: 'Adjust', summary: 'Panel label.' },
    },
  };
  mount() {
    injectCSS('adjust-panel', CSS);
    this._build();
  }
  /** Point the panel at an element directly. */
  set target(el) {
    this._t = el;
    this._build();
  }
  get target() {
    return this._t || (this.get('for') && document.querySelector(this.get('for')));
  }
  propChanged(n) {
    if (n === 'for' && this.isConnected) this._build();
  }
  unmount() {
    this._unsync?.();
  }
  _build() {
    this._unsync?.();
    const t = this.target;
    if (!t) {
      this.innerHTML = '';
      return;
    }
    const C = t.constructor;
    const all = C.meta?.props || {};
    // the shared controls first, then what this piece adds
    const names = Object.keys(all).filter((k) => all[k].type !== 'json' && (C.reads?.(t, k) ?? true));
    const shared = names.filter((k) => all[k].shared);
    const own = names.filter((k) => !all[k].shared);
    const row = (k) => {
      const d = all[k];
      const v = t.get(k);
      const quote = (x) => String(x).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
      const tip = quote(d.summary);
      const option = (o) => `<option${o === v ? ' selected' : ''}>${o}</option>`;
      const field = {
        number: () =>
          `<input type="range" min="${d.min}" max="${d.max}" step="${d.step}" value="${v}" data-k="${k}"${d.heavy ? ' data-heavy' : ''}><output>${+(+v).toFixed(2)}</output>`,
        enum: () => `<select data-k="${k}">${d.options.map(option).join('')}</select>`,
        boolean: () => `<input type="checkbox" data-k="${k}"${v ? ' checked' : ''}>`,
      }[d.type];
      return `<label title="${tip}"><span>${k}</span>${field ? field() : `<input type="text" data-k="${k}" value="${quote(v)}">`}</label>`;
    };
    const order = ['value', 'state', 'intensity', 'rank'];
    shared.sort((x, y) => order.indexOf(x) - order.indexOf(y));
    const rows = [shared.map(row).join(''), own.map(row).join('')].filter(Boolean).join('<hr>');
    const open = this.hasAttribute('open');
    this.innerHTML = `<div class="body" id="fui-ap-${this.id || 'x'}"${open ? '' : ' hidden'}>${rows}<div class="bar"><button class="rst" type="button">Reset</button></div></div><div class="bar"><span>${this.get('label')}</span><button class="tg" type="button" aria-expanded="${open}">${open ? 'Close' : 'Open'}</button></div>`;
    const body = this.querySelector('.body');
    const toggle = this.querySelector('.tg');
    const fields = [...body.querySelectorAll('[data-k]')];
    toggle.onclick = () => {
      const o = body.hidden;
      body.hidden = !o;
      toggle.setAttribute('aria-expanded', o);
      toggle.textContent = o ? 'Close' : 'Open';
    };
    /** Show what the piece says now. value and its native prop move together, and a person can turn the piece itself. */
    const sync = (except) => {
      for (const el of fields) {
        if (el === except || el === document.activeElement) continue;
        const v = t.get(el.dataset.k);
        if (el.type === 'checkbox') el.checked = !!v;
        else el.value = v;
        if (el.type === 'range') el.nextElementSibling.textContent = +(+v).toFixed(2);
      }
    };
    const apply = (el) => {
      const k = el.dataset.k;
      const { type } = all[k];
      const v = type === 'number' ? +el.value : type === 'boolean' ? el.checked : el.value;
      if (type === 'boolean' && !v && all[k].default) t.setAttribute(k, 'false');
      else t[k.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = v;
      this.emit('fui-adjust', { prop: k, value: v }, false);
      // another choice can change which props the piece reads
      if (C.reads && type === 'enum') this._build();
      else sync(el);
    };
    for (const el of fields) {
      const show = () => {
        if (el.type === 'range') el.nextElementSibling.textContent = +(+el.value).toFixed(2);
      };
      const heavy = el.hasAttribute('data-heavy');
      el.addEventListener(el.type === 'range' && !heavy ? 'input' : 'change', () => {
        show();
        apply(el);
      });
      if (heavy) el.addEventListener('input', show);
    }
    this.querySelector('.rst').onclick = () => {
      for (const k of names) t.removeAttribute(k);
      this._build();
      this.emit('fui-adjust', { prop: null }, false);
    };
    const moved = () => sync();
    t.addEventListener('fui-change', moved);
    this._unsync = () => t.removeEventListener('fui-change', moved);
  }
}
define(FuiAdjustPanel);
