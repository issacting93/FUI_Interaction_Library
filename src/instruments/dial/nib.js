/* The nib dial at full detail, from its source SVG: every path is kept and only the paint follows the theme. */
import { art } from '../../core/art.js';
import * as ART from '../../art/nib-dial.js';

const BLADES = 36;
export default {
  note: 'The 36-blade drawing at full detail. One blade is lit, with a large number in the core.',
  uses: ['label', 'readout'],
  css: `
[data-look=nib]{position:relative;width:var(--fui-nib-size,var(--fui-dial-size,min(90vw,640px)));container-type:inline-size}
[data-look=nib] .u{cursor:pointer}
[data-look=nib] .u:hover .pl{fill:var(--fui-line)}
[data-look=nib] .u.on .pl{fill:var(--fui-signal)}
[data-look=nib] .ro{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;pointer-events:none}
[data-look=nib] .ro b{font:900 9cqw/1 var(--fui-font-numeral)}
[data-look=nib] .ro span{font:400 max(1.5cqw,8px) var(--fui-font-mono);letter-spacing:.2em;color:var(--fui-dim);margin-top:1cqw}
@container (max-width:340px){[data-look=nib] .ro span{display:none}}
`,
  size: () => BLADES,
  key: () => 'nib',
  build: () => ({ html: `${art(ART)}<div class="ro"><b></b><span></span></div>` }),
  ready(el) {
    [...el.querySelectorAll('.u')].slice(0, BLADES).forEach((g, i) => {
      g.dataset.i = i;
    });
  },
  move(el, i) {
    el.querySelectorAll('.u[data-i]').forEach((g, k) => g.classList.toggle('on', k === i));
    const box = el.querySelector('.ro');
    box.style.display = el.get('readout') ? '' : 'none';
    box.firstChild.textContent = String(i + 1).padStart(2, '0');
    box.lastChild.textContent = `${el.get('label') || 'BLADE'} / ${BLADES}`;
  },
};
