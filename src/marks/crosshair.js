import { define } from '../core/base.js';
import { FuiPlot } from '../core/plot.js';
export class FuiCrosshair extends FuiPlot {
  static square = true;
  static view = '-100 -100 200 200';
  static box = 'width:var(--fui-crosshair-size,160px);aspect-ratio:1';
  static meta = {
    tag: 'fui-crosshair',
    category: 'mark',
    job: 'point',
    summary: 'Crosshair with a gap in the middle and an optional ring.',
    example: '<fui-crosshair gap="18" ring></fui-crosshair>',
    props: {
      gap: { type: 'number', min: 0, max: 60, step: 1, default: 18, summary: 'Empty space at the centre.' },
      ring: { type: 'boolean', default: false, summary: 'Add a signal-coloured ring.' },
    },
  };
  plot() {
    const g = this.get('gap');
    return `<line class="k" x1="-100" y1="0" x2="${-g}" y2="0"/><line class="k" x1="${g}" y1="0" x2="100" y2="0"/><line class="k" x1="0" y1="-100" x2="0" y2="${-g}"/><line class="k" x1="0" y1="${g}" x2="0" y2="100"/>${this.get('ring') ? `<circle class="a" r="${g + 14}"/>` : ''}`;
  }
}
define(FuiCrosshair);
