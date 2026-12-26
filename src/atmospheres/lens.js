import { FuiElement, define, injectCSS } from '../core/base.js';

const CSS = `
fui-lens{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:4}
fui-lens i{position:absolute;inset:0;display:block}
fui-lens .g{backdrop-filter:blur(calc(var(--g)*9px)) brightness(1.7) saturate(1.25);-webkit-backdrop-filter:blur(calc(var(--g)*9px)) brightness(1.7) saturate(1.25);opacity:calc(var(--g)*.34);mix-blend-mode:screen}
fui-lens .s{backdrop-filter:blur(calc(var(--s)*3px));-webkit-backdrop-filter:blur(calc(var(--s)*3px));-webkit-mask:radial-gradient(ellipse at 50% 48%,transparent 42%,#000 88%);mask:radial-gradient(ellipse at 50% 48%,transparent 42%,#000 88%)}
fui-lens .v{background:radial-gradient(ellipse at 50% 48%,transparent 45%,var(--fui-surface) 135%);opacity:var(--v)}
@media print{fui-lens{display:none}}`;
export class FuiLens extends FuiElement {
  static meta = {
    tag: 'fui-lens',
    category: 'atmosphere',
    job: 'mood',
    summary:
      'A camera over the screen: light blooms, the corners go soft and dark. Put it last inside a positioned box. For stills, the film finish in tools/render.mjs does the same job at full quality.',
    example: '<fui-lens glow=".8" soft=".6"></fui-lens>',
    props: {
      glow: { type: 'number', min: 0, max: 2, step: 0.05, default: 0.8, summary: 'How far light spreads.' },
      soft: { type: 'number', min: 0, max: 2, step: 0.05, default: 0.5, summary: 'Blur toward the corners.' },
      shade: { type: 'number', min: 0, max: 1, step: 0.05, default: 0.6, summary: 'How dark the corners go.' },
    },
  };
  mount() {
    injectCSS('lens', CSS);
    this.setAttribute('aria-hidden', 'true');
  }
  update() {
    const g = this.get('glow'),
      s = this.get('soft');
    this.style.setProperty('--g', g);
    this.style.setProperty('--s', s);
    this.style.setProperty('--v', this.get('shade'));
    this.innerHTML = `${g ? '<i class="g"></i>' : ''}${s ? '<i class="s"></i>' : ''}<i class="v"></i>`;
  }
}
define(FuiLens);
