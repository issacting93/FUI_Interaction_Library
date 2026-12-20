import { FuiElement, define, injectCSS } from '../core/base.js';
import { pol, arc } from '../core/svg.js';

const CSS = `
fui-emblem{display:block;width:var(--fui-emblem-size,min(90vw,640px));aspect-ratio:910/820;color:var(--fui-ink)}
fui-emblem svg{width:100%;height:100%;overflow:visible}
fui-emblem .k{fill:none;stroke:currentColor;stroke-linejoin:miter;stroke-linecap:butt}
fui-emblem .kf{fill:currentColor}
fui-emblem .a{fill:none;stroke:var(--fui-signal);stroke-linecap:butt}
fui-emblem .af{fill:var(--fui-signal)}
fui-emblem .p{transform-box:view-box;transition:transform var(--fui-emblem-ms,.75s) var(--fui-ease),opacity var(--fui-emblem-ms,.75s) var(--fui-ease)}
fui-emblem .arm{transform-origin:0 -98px}
fui-emblem .wing{transform-origin:0 -20px}
fui-emblem .ring{transform-origin:0 0}
fui-emblem[engaged]:not([engaged=false]) .arm{transform:scaleY(.32);opacity:.7}
fui-emblem[engaged]:not([engaged=false]) .wing{transform:scale(.8);opacity:.1}
fui-emblem .collar{transform-box:view-box;transform-origin:0 0}
fui-emblem[engaged]:not([engaged=false]):not([spin=false]) .collar{animation:fui-emblem-spin 42s linear infinite}
@keyframes fui-emblem-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){fui-emblem .p{transition:none}fui-emblem .collar{animation:none!important}}
`;
const P = (pts) => 'M' + pts.map((p) => p.join(' ')).join('L');

/** Everything on the left of the centre line; the right half is this same group mirrored. */
function half() {
  // antenna arm: heavy outline plus a hairline running alongside its lower leg
  const armPts = [[-318, -604], [-306, -556], [-372, -438], [-344, -340], [-240, -270], [-180, -152], [-164, -116], [-146, -98], [-106, -98], [-80, -126]];
  const arm = `<g class="p arm"><path class="k" stroke-width="11" d="${P(armPts)}"/>
<path class="k" stroke-width="1.4" opacity=".7" d="M-234 -258L-172 -144L-157 -112L-141 -92L-103 -92L-76 -122"/>
<circle class="af" cx="-80" cy="-126" r="6"/></g>`;
  // side wing: a closed plate, a long hairline contour that follows it, and the lower tine
  const plate = [[-252, -98], [-202, -92], [-172, -38], [-178, -6], [-202, 24], [-234, 10], [-264, -30], [-270, -70]];
  const wing = `<g class="p wing"><path class="k" stroke-width="10" d="${P(plate)}Z"/>
<path class="k" stroke-width="1.6" d="M-410 -138L-384 -140L-318 -76L-308 -76L-258 -4L-246 12L-230 16L-224 28L-190 34L-176 30L-140 30L-134 36"/>
<path class="k" stroke-width=".8" opacity=".6" d="M-402 -126L-382 -128L-316 -64L-306 -64L-256 8L-244 24"/>
<path class="k" stroke-width="2" d="M-91 134L-90 117L-156 80L-206 76"/>
<path class="k" stroke-width="2" d="M-206 76L-214 70L-226 70L-232 78L-224 84L-206 84Z"/></g>`;
  return arm + wing;
}
function ring() {
  let s = `<circle class="k" r="128" stroke-width="2.4"/><circle class="k" r="112" stroke-width="1" opacity=".7"/>`;
  // heavy bezel in six plates
  for (let i = 0; i < 6; i++) s += `<path class="k" stroke-width="9" d="${arc(120, i * 60 + 6, i * 60 + 54)}"/>`;
  for (let a = 0; a < 360; a += 5) { if (a % 60 < 8 || a % 60 > 52) continue; const L = a % 15 === 0 ? 9 : 5, [x0, y0] = pol(104, a), [x1, y1] = pol(104 - L, a); s += `<path class="k" stroke-width="${a % 15 ? .8 : 1.2}" d="M${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}"/>`; }
  for (const a of [90, 270]) { const [x, y] = pol(133, a), s2 = a === 90 ? -1 : 1; s += `<path class="kf" d="M${x.toFixed(1)} ${y}l${s2 * -10} -7v14z" transform="rotate(0)"/>`; }
  return s;
}
function collar() {
  let s = '';
  for (let i = 0; i < 6; i++) s += `<path class="a" stroke-width="7" d="${arc(86, i * 60 + 12, i * 60 + 48)}"/>`;
  for (let i = 0; i < 6; i++) { const [x, y] = pol(70, i * 60 + 30); s += `<circle class="af" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.4"/>`; }
  s += `<circle class="k" r="76" stroke-width=".8" stroke-dasharray="2 6" opacity=".7"/>`;
  return s;
}
function core() {
  // lintel arc, two flank wedges, a lower arc and the nucleus
  let s = `<path class="k" stroke-width="12" d="${arc(60, -62, 62)}"/><path class="k" stroke-width="12" d="${arc(60, 118, 242)}"/>`;
  s += `<path class="kf" d="M-52 -26L-38 -34L-30 0L-38 34L-52 26L-44 0Z"/><path class="kf" d="M52 -26L38 -34L30 0L38 34L52 26L44 0Z"/>`;
  s += `<circle class="k" r="38" stroke-width="1.2" opacity=".8"/><circle class="kf" r="18"/>`;
  return s;
}
export class FuiEmblem extends FuiElement {
  static meta = {
    tag: 'fui-emblem', category: 'object',
    summary: 'The mech crest: two antenna arms, side wing plates, a six-plate ringed bezel, an accent collar and a dark core. Drawn on a centre line and mirrored, so both sides are identical. Engaged, the arms fold down, the wings fade, the collar turns and the ring steps 60° per record.',
    example: '<fui-emblem engaged step="2" style="--fui-emblem-size:420px"></fui-emblem>',
    props: {
      engaged: { type: 'boolean', default: false, summary: 'Fold the arms and wings in, ready to frame a reticle.' },
      step: { type: 'number', min: 0, max: 5, step: 1, default: 0, summary: 'Which record: turns the ring 60° each step (when engaged).' },
      spin: { type: 'boolean', default: true, summary: 'Turn the collar slowly while engaged.' },
    },
  };
  mount() { injectCSS('emblem', CSS); const h = half(); this.innerHTML = `<svg viewBox="-455 -640 910 820" role="img" aria-label="Emblem"><g class="m">${h}</g><g transform="scale(-1 1)">${h}</g><g class="p ring" id="r">${ring()}</g><g class="collar">${collar()}</g><g>${core()}</g></svg>`; this._ring = this.querySelector('.ring'); this._apply(); }
  propChanged() { this._apply(); }
  _apply() { if (!this._ring) return; const e = this.get('engaged'); this._ring.style.transform = e ? `rotate(${-this.get('step') * 60}deg)` : 'none'; }
}
define(FuiEmblem);
