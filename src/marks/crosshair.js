import { FuiElement, define, injectCSS } from '../core/base.js';
const CSS = `fui-crosshair{display:block;color:var(--fui-ink);width:var(--fui-crosshair-size,160px);aspect-ratio:1}fui-crosshair svg{width:100%;height:100%;overflow:visible}fui-crosshair line,fui-crosshair circle{stroke:currentColor;stroke-width:var(--fui-stroke-hair);fill:none}fui-crosshair .sig{stroke:var(--fui-signal)}`;
export class FuiCrosshair extends FuiElement {
  static meta = { tag: 'fui-crosshair', category: 'mark', summary: 'Crosshair with a gap in the middle and an optional ring.',
    example: '<fui-crosshair gap="18" ring></fui-crosshair>',
    props: { gap: { type: 'number', min: 0, max: 60, step: 1, default: 18, summary: 'Empty space at the centre.' }, ring: { type: 'boolean', default: false, summary: 'Add a signal-coloured ring.' } } };
  mount() { injectCSS('crosshair', CSS); }
  update() {
    const g = this.get('gap');
    this.innerHTML = `<svg viewBox="-100 -100 200 200" aria-hidden="true"><line x1="-100" y1="0" x2="${-g}" y2="0"/><line x1="${g}" y1="0" x2="100" y2="0"/><line x1="0" y1="-100" x2="0" y2="${-g}"/><line x1="0" y1="${g}" x2="0" y2="100"/>${this.get('ring') ? `<circle class="sig" r="${g + 14}"/>` : ''}</svg>`;
  }
  propChanged() { this.invalidate(); }
}
define(FuiCrosshair);
