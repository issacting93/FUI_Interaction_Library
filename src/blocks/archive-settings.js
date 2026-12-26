import { FuiElement, define, injectCSS } from '../core/base.js';
import { SLOTS, LAYERS, ARCHIVES, resolve, toQuery } from '../archive/options.js';

const CSS = `
fui-archive-settings{display:block;color:var(--fui-ink);font:400 14px/1.3 var(--fui-font-mono)}
fui-archive-settings button{all:unset;box-sizing:border-box;cursor:pointer;min-height:44px;padding:0 12px;display:inline-flex;align-items:center;border:1px solid var(--fui-line)}
fui-archive-settings button:hover{border-color:var(--fui-ink)}
fui-archive-settings button[aria-pressed=true],fui-archive-settings button[aria-checked=true]{background:var(--fui-ink);color:var(--fui-surface);border-color:var(--fui-ink)}
fui-archive-settings :is(button,input):focus-visible{outline:2px solid var(--fui-signal);outline-offset:2px}
fui-archive-settings .open{background:var(--fui-panel)}
fui-archive-settings .body{background:var(--fui-panel);border:1px solid var(--fui-line);padding:16px;margin-top:8px;overflow:auto;max-height:var(--fui-archive-settings-height,70svh);display:grid;gap:16px}
fui-archive-settings .body[hidden]{display:none}
fui-archive-settings h3{margin:0 0 8px;font:600 15px/1.2 var(--fui-font-display)}
fui-archive-settings .row{display:flex;flex-wrap:wrap;gap:6px}
fui-archive-settings input{box-sizing:border-box;width:100%;min-height:44px;padding:0 10px;font:inherit;font-size:16px;color:inherit;background:transparent;border:1px solid var(--fui-line)}
`;
/** Fires fui-set {choices}: a preset replaces everything, any other change names one choice. */
export class FuiArchiveSettings extends FuiElement {
  static meta = {
    tag: 'fui-archive-settings',
    category: 'block',
    job: 'choose',
    summary:
      'The switchboard for the Memory Archive: presets, one choice for each slot, a switch for each layer, and the link that gives the same page back.',
    example: '<fui-archive-settings open choices=\'{"preset":"wreath"}\'></fui-archive-settings>',
    props: {
      choices: { type: 'json', default: {}, summary: 'The choices in force, as an object.' },
      open: { type: 'boolean', default: false, summary: 'Show the panel, not only its button.' },
    },
  };
  mount() {
    injectCSS('archive-settings', CSS);
    if (this.firstElementChild) return;
    const group = (k, label, body, role) =>
      `<div><h3 id="fas-${k}">${label}</h3><div class="row" role="${role}" aria-labelledby="fas-${k}">${body}</div></div>`;
    const pick = (k, v, t) => `<button type="button" aria-pressed="false" data-k="${k}" data-v="${v}">${t}</button>`;
    this.innerHTML = `<button type="button" class="open" aria-expanded="false">Settings</button><div class="body" hidden>${group(
      'preset',
      'Preset',
      Object.keys(ARCHIVES)
        .map((p) => pick('preset', p, p[0].toUpperCase() + p.slice(1)))
        .join(''),
      'group',
    )}${Object.entries(SLOTS)
      .map(([k, s]) =>
        group(
          k,
          s.label,
          Object.entries(s.options)
            .map(([v, t]) => pick(k, v, t))
            .join(''),
          'group',
        ),
      )
      .join('')}${group(
      'layers',
      'Layers',
      Object.entries(LAYERS)
        .map(([k, t]) => `<button type="button" role="switch" aria-checked="false" data-k="${k}">${t}</button>`)
        .join(''),
      'group',
    )}
      <div><h3 id="fas-link">Link to this version</h3><input readonly aria-labelledby="fas-link"></div></div>`;
    this.querySelector('.open').addEventListener('click', () => {
      this.open = !this.get('open');
    });
    this.querySelector('input').addEventListener('focus', (e) => e.target.select());
    this.querySelector('.body').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const k = b.dataset.k;
      this.emit('fui-set', {
        choices: { [k]: b.dataset.v ?? (b.getAttribute('aria-checked') === 'true' ? 'off' : 'on') },
      });
    });
  }
  update() {
    const c = resolve(this.get('choices')),
      open = this.get('open'),
      q = toQuery(c);
    this.querySelector('.open').setAttribute('aria-expanded', open);
    this.querySelector('.body').hidden = !open;
    this.querySelectorAll('[data-v]').forEach((b) => b.setAttribute('aria-pressed', c[b.dataset.k] === b.dataset.v));
    this.querySelectorAll('[role=switch]').forEach((b) => b.setAttribute('aria-checked', c[b.dataset.k] === 'on'));
    this.querySelector('input').value = location.origin + location.pathname + (q ? '?' + q : '');
  }
}
define(FuiArchiveSettings);
