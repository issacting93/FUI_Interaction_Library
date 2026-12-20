import { FuiElement, define, injectCSS } from '../core/base.js';
const CSS = `
fui-adjust-panel{display:flex;flex-direction:column;align-items:stretch;background:color-mix(in srgb,var(--fui-surface) 92%,transparent);backdrop-filter:blur(4px);border:1px solid var(--fui-line);color:var(--fui-ink);font:500 10px/1 var(--fui-font-mono);letter-spacing:.22em;text-transform:uppercase;min-width:260px}
fui-adjust-panel .body{padding:10px 10px 6px;border-bottom:1px solid var(--fui-line);display:grid;gap:7px}
fui-adjust-panel .body[hidden]{display:none}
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
  static meta = { tag: 'fui-adjust-panel', category: 'block',
    summary: 'Controls generated from a component\'s own meta. Point it at any fui piece with for="#id" and it builds sliders, selects and switches.',
    example: '<fui-adjust-panel for="#demo" open></fui-adjust-panel>',
    props: { for: { type: 'string', default: '', summary: 'Selector of the component to control.' }, open: { type: 'boolean', default: false, summary: 'Start expanded.' }, label: { type: 'string', default: 'Adjust', summary: 'Panel label.' } } };
  mount() { injectCSS('adjust-panel', CSS); this._build(); }
  /** Point the panel at an element directly. */
  set target(el) { this._t = el; this._build(); }
  get target() { return this._t || (this.get('for') && document.querySelector(this.get('for'))); }
  propChanged(n) { if (n === 'for' && this.isConnected) this._build(); }
  _build() {
    const t = this.target; if (!t) { this.innerHTML = ''; return; }
    const props = t.constructor.meta?.props || {}, defaults = {}; let rows = '';
    for (const k in props) {
      const d = props[k]; defaults[k] = d.default;
      if (d.type === 'json') continue;
      const v = t.get ? t.get(k) : d.default;
      rows += d.type === 'number' ? `<label><span>${k}</span><input type="range" min="${d.min}" max="${d.max}" step="${d.step}" value="${v}" data-k="${k}"${d.heavy ? ' data-heavy' : ''}><output>${+(+v).toFixed(2)}</output></label>`
        : d.type === 'enum' ? `<label><span>${k}</span><select data-k="${k}">${d.options.map((o) => `<option${o === v ? ' selected' : ''}>${o}</option>`).join('')}</select></label>`
        : d.type === 'boolean' ? `<label><span>${k}</span><input type="checkbox" data-k="${k}"${v ? ' checked' : ''}></label>`
        : `<label><span>${k}</span><input type="text" data-k="${k}" value="${String(v).replace(/"/g, '&quot;')}"></label>`;
    }
    const open = this.hasAttribute('open');
    this.innerHTML = `<div class="body" id="fui-ap-${this.id || 'x'}"${open ? '' : ' hidden'}>${rows}<div class="bar"><button class="rst" type="button">Reset</button></div></div><div class="bar"><span>${this.get('label')}</span><button class="tg" type="button" aria-expanded="${open}">${open ? 'Close' : 'Open'}</button></div>`;
    const body = this.querySelector('.body'), tg = this.querySelector('.tg');
    tg.onclick = () => { const o = body.hidden; body.hidden = !o; tg.setAttribute('aria-expanded', o); tg.textContent = o ? 'Close' : 'Open'; };
    const apply = (el) => { const k = el.dataset.k, d = props[k]; const v = d.type === 'number' ? +el.value : d.type === 'boolean' ? el.checked : el.value; t[k.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = v; if (d.type === 'number') el.nextElementSibling.textContent = +(+el.value).toFixed(2); this.emit('fui-adjust', { prop: k, value: v }); };
    body.querySelectorAll('[data-k]').forEach((el) => {
      el.addEventListener(el.type === 'range' ? 'input' : 'change', () => { if (!el.hasAttribute('data-heavy')) apply(el); else el.nextElementSibling.textContent = +(+el.value).toFixed(2); });
      if (el.hasAttribute('data-heavy')) el.addEventListener('change', () => apply(el));
    });
    this.querySelector('.rst').onclick = () => body.querySelectorAll('[data-k]').forEach((el) => { const d = defaults[el.dataset.k]; if (el.type === 'checkbox') el.checked = !!d; else el.value = d; if (el.nextElementSibling?.tagName === 'OUTPUT') el.nextElementSibling.textContent = d; apply(el); });
  }
}
define(FuiAdjustPanel);
