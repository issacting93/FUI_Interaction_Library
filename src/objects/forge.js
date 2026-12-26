import { FuiElement, define, injectCSS } from '../core/base.js';
import { forgeSpec, drawForge, FORGE_STYLE } from '../gen/forge.js';

/** Prefix every selector of a flat stylesheet with a scope. */
const scope = (css, pre) => css.split('}').map((r) => { const [sel, body] = r.split('{'); return body === undefined ? '' : sel.split(',').map((x) => `${pre} ${x.trim()}`).join(',') + `{${body}}`; }).join('\n');
const CSS = `
fui-forge{display:block;width:var(--fui-forge-size,min(90vw,560px));aspect-ratio:1;color:var(--fui-ink);outline:none}
fui-forge:focus-visible{outline:2px solid var(--fui-signal);outline-offset:6px}
fui-forge svg{width:100%;height:100%;overflow:visible}
${scope(FORGE_STYLE(), 'fui-forge')}
fui-forge .k{stroke-width:var(--fui-stroke-hair)}
fui-forge .kh{stroke-width:var(--fui-stroke-regular)}
fui-forge .ak{stroke-width:var(--fui-stroke-heavy)}
/* hairlines stay hairlines at any size; a part that sets its own stroke-width keeps it in drawing units */
fui-forge :is(.k,.kh,.ak,.bk,.cell){vector-effect:non-scaling-stroke}
fui-forge [stroke-width]{vector-effect:none}
fui-forge .sp{transform-box:view-box;transform-origin:0 0;animation:fui-forge-spin var(--d,180s) linear infinite var(--dir,normal)}
fui-forge[spin=false] .sp{animation:none}
@keyframes fui-forge-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){fui-forge .sp{animation:none}}
`;
export class FuiForge extends FuiElement {
  static meta = {
    tag: 'fui-forge', category: 'object',
    summary: 'A procedurally generated instrument: a core, concentric bands and outer ornaments drawn from parts of other library components (blade-ring cells, range-ring strokes, luopan plates, karbandi lattices and more), kept to one symmetry. The seed decides everything, so the same seed always gives the same piece. Arrow keys step the lit item.',
    example: '<fui-forge seed="ARC-07" fold="8"></fui-forge>',
    props: {
      seed: { type: 'string', default: 'FORGE-01', summary: 'Any text. The same seed draws the same piece.' },
      fold: { type: 'enum', options: ['auto', '4', '6', '8', '12'], default: 'auto', summary: 'Symmetry. auto lets the seed choose.' },
      density: { type: 'number', min: 0, max: 1, step: .05, default: .5, summary: 'How tightly the bands pack, 0 sparse to 1 dense.' },
      detail: { type: 'number', min: 1, max: 3, step: 1, default: 1, summary: '1 hairlines only, 2 adds tone, weight and a second accent, 3 packs more bands in.' },
      value: { type: 'number', min: 0, max: 95, step: 1, default: 0, summary: 'Which item of the accent band is lit.' },
      spin: { type: 'boolean', default: true, summary: 'Turn the digit rings, segments and lattices slowly.' },
      spec: { type: 'json', default: null, summary: 'A full plan from forgeSpec() or reroll(); when set it is drawn instead of the seed.' },
    },
  };
  mount() {
    injectCSS('forge', CSS); this.tabIndex = 0; this.setAttribute('role', 'img');
    this.addEventListener('keydown', (e) => { const n = Math.max(1, this._items || 1), v = this.get('value'); if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); this.value = (v + 1) % n; this.emit('fui-input', { value: this.value }); } if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); this.value = (v - 1 + n) % n; this.emit('fui-input', { value: this.value }); } });
  }
  propChanged() { this.invalidate(); }
  /** The plan being drawn (from spec, or from seed/fold/density). */
  get plan() { return this.get('spec') || forgeSpec(this.get('seed'), { fold: this.get('fold'), density: this.get('density'), detail: this.get('detail') }); }
  update() {
    const spec = this.plan, { svg, items } = drawForge(spec, { value: this.get('value') });
    this._items = items; this._spec = spec;
    this.innerHTML = `<svg viewBox="-500 -500 1000 1000" aria-hidden="true">${svg}</svg>`;
    this.setAttribute('aria-label', `Generated instrument ${spec.seed}, ${spec.fold}-fold, ${spec.bands.length} bands`);
    this.emit('fui-forge', { spec, items });
  }
}
define(FuiForge);
