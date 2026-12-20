import { FuiElement, define, injectCSS } from '../core/base.js';

const W = 749.8, H = 670.9, CX = 374.9, CY = 348.9;
const CSS = `
fui-wing-reticle{display:block;width:var(--fui-wing-size,min(80vw,560px));aspect-ratio:${W}/${H};color:var(--fui-ink)}
fui-wing-reticle svg{width:100%;height:100%;overflow:visible}
fui-wing-reticle .k{fill:none;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round}
fui-wing-reticle .a{fill:none;stroke:var(--fui-signal);stroke-linecap:round;stroke-linejoin:round}
fui-wing-reticle .kf{fill:currentColor}
fui-wing-reticle .af{fill:var(--fui-signal)}
fui-wing-reticle .wing{transition:transform .8s var(--fui-ease),opacity .8s var(--fui-ease)}
fui-wing-reticle[open=false] .wing.l{transform:translateX(26px)}
fui-wing-reticle[open=false] .wing .cr{opacity:.15}
fui-wing-reticle .cr{transition:opacity .8s var(--fui-ease)}
fui-wing-reticle .mx circle{animation:fui-wing-pulse 3.2s ease-in-out infinite;animation-delay:calc(var(--r)*.16s)}
fui-wing-reticle[pulse=false] .mx circle{animation:none}
@keyframes fui-wing-pulse{0%,100%{opacity:.25}50%{opacity:.95}}
@media (prefers-reduced-motion:reduce){fui-wing-reticle .mx circle{animation:none}fui-wing-reticle .wing{transition:none}}
`;
const f = (n) => +n.toFixed(2);
const circ = (x, y, r, c, o = 1) => `<circle cx="${x}" cy="${y}" r="${r}" class="${c}" opacity="${o}"/>`;
const path = (d, c, w, o = 1) => `<path d="${d}" class="${c}" stroke-width="${w}" opacity="${o}"/>`;
const fill = (d, c, o = 1) => `<path d="${d}" class="${c}" opacity="${o}"/>`;

/** One wing, drawn for the left; the right is the same group mirrored. */
function wing() {
  let s = '<g class="cr">';
  s += fill('M116.3 376.1C109.3 309.1 128.5 242 170 188.9L192.1 206.1C155.1 253.5 137.9 313.4 144.2 373.2Z', 'af', .92);
  s += fill('M118.9 394C117.3 385.1 116.2 376.1 115.5 367L129.5 366C130.1 374.6 131.1 383.1 132.6 391.6Z', 'af', .7);
  s += fill('M193.9 580.6C128.2 529.3 87.4 452.6 81.6 369.4 75.8 286.3 105.5 204.6 163.4 144.7L169.1 150.3C112.8 208.6 83.9 288.1 89.6 368.9 95.2 449.8 134.9 524.4 198.8 574.3Z', 'af', .65);
  s += path('M175 398.7C157.8 329.8 177.4 256.9 226.7 205.8', 'a', 1.2, .7);
  s += path('M158.2 573.3C34.3 453.6 30.8 256.1 150.5 132.2', 'a', 1.6, .72);
  s += path('M296.9 314.9H188.9M296.9 386.9H180.9', 'a', 2.2, .88);
  s += path('M96.9 372.9V414.9', 'a', 1.2, .55);
  s += path('M212.9 596.9L248.9 630.9', 'a', 8, .75);
  s += circ(248.9, 590.9, 4, 'af', .88) + circ(286.9, 590.9, 3, 'af', .78);
  s += '</g>';
  s += path('M158.6 646.6C66.9 580 11.1 474.9 7.1 361.7', 'k', 2.6, .85);
  s += path('M4.5 400.9C2.1 383.7.9 366.3.9 348.9', 'k', 1.8, .75);
  s += path('M225.3 204.4L218.1 197.5M177.1 284.6L167.6 281.5', 'k', 2, .88);
  s += path('M146.9 372.9H48.9M160.9 372.9H152.9M92.9 366.9V378.9', 'k', 1.8, .85);
  s += path('M282.9 307.9H232.9M274.9 392.9H218.9M318.9 348.9H340.9', 'k', 2, .86);
  s += circ(294.9, 348.9, 2.2, 'kf');
  s += circ(118.9, 484.9, 24, 'k', .88).replace('class="k"', 'class="k" stroke-width="2.4"');
  s += circ(190.9, 130.9, 5, 'k', .9).replace('class="k"', 'class="k" stroke-width="2.4"');
  for (const [x, y, r, o] of [[141.8, 123.8, 2.6, .85], [100.1, 177.2, 2.6, .85], [66.8, 248.8, 2.6, .85], [52.7, 315, 2.6, .85], [106.3, 530.1, 1.8, .85], [149.8, 582, 1.8, .85], [178.9, 144.9, 3, .88], [188.9, 114.9, 2.6, .8], [160.9, 92.9, 5, .72], [170.9, 550.9, 1.8, .88], [180.9, 562.9, 1.8, .88]]) s += circ(x, y, r, 'kf', o);
  s += path('M48.9 596.9L96.9 644.9H156.9C178.9 644.9 186.9 624.9 210.9 596.9H248.9', 'k', 8, .78);
  s += path('M232.9 600.9H360.9', 'k', 5, .78) + path('M250.9 612.9H360.9', 'k', 3.5, .62);
  return s;
}
function matrix() {
  // rows of dots, half-width in 18px steps, as in the source study's lens-shaped matrix
  const rows = [[226.9, 54], [262.9, 54], [296.9, 108], [324.9, 72], [348.9, -1], [372.9, 72], [400.9, 108], [434.9, 54], [470.9, 54], [506.9, 54]];
  let s = '<g class="mx">';
  rows.forEach(([y, w], i) => {
    const xs = w < 0 ? [-86, -64, -44, 44, 64, 86] : Array.from({ length: Math.floor(w / 18) * 2 + 1 }, (_, k) => (k - Math.floor(w / 18)) * 18);
    for (const dx of xs) s += `<circle cx="${f(CX + dx)}" cy="${y}" r="${Math.abs(dx) > 90 ? 1.25 : 1.6}" class="kf" style="--r:${i}"/>`;
  });
  return s + '</g>';
}
export class FuiWingReticle extends FuiElement {
  static meta = {
    tag: 'fui-wing-reticle', category: 'instrument',
    summary: 'A symmetrical winged visor HUD: crescent wings either side of a lens with a quiet dot matrix, a top crown and a bottom stem. The accent crescents and bars use the signal colour; everything else is ink. Close it and the wings slide in and dim.',
    example: '<fui-wing-reticle style="--fui-wing-size:480px"></fui-wing-reticle>',
    props: {
      open: { type: 'boolean', default: true, summary: 'Wings out. Off slides them in and dims the accents.' },
      pulse: { type: 'boolean', default: true, summary: 'Slow ripple through the dot matrix.' },
    },
  };
  mount() {
    injectCSS('wing-reticle', CSS); const w = wing();
    this.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">
<g class="wing l">${w}</g><g transform="translate(${W} 0) scale(-1 1)"><g class="wing l">${w}</g></g>
<g>${path('M257.2 25.6C293 12.6 330.8 5.6 368.9 5M380.9 5C419 5.6 456.8 12.6 492.6 25.6', 'k', 10, .82)}${path(`M${CX} 48.9V100.9M${CX} 602.9V666.9`, 'k', 8, .75)}
${[262.9, 286.9, 462.9, 486.9].map((x) => circ(x, 82.9, 5, 'af', .7)).join('')}${[330.9, 352.9, 396.9, 418.9].map((x) => circ(x, 634.9, 4, 'af', .78)).join('')}</g>
<g>${circ(CX, CY, 72, 'a', .85).replace('class="a"', 'class="a" stroke-width="1.8"')}
${path('M447.2 378.1C439.3 397.7 423.7 413.3 404.1 421.2M345.7 421.2C326.1 413.3 310.5 397.7 302.6 378.1M302.6 319.7C310.5 300.1 326.1 284.5 345.7 276.6M404.1 276.6C423.7 284.5 439.3 300.1 447.2 319.7', 'a', 2, .9)}
${circ(CX, CY, 5.5, 'k').replace('class="k"', 'class="k" stroke-width="2.2"')}${circ(364.9, 442.9, 4.5, 'k').replace('class="k"', 'class="k" stroke-width="1.8"')}${circ(384.9, 442.9, 4.5, 'k').replace('class="k"', 'class="k" stroke-width="1.8"')}
${[369.9, 374.9, 379.9].map((x) => circ(x, 270.9, 1.3, 'kf')).join('')}${[369.9, 374.9, 379.9].map((x) => circ(x, 426.9, 1.3, 'kf')).join('')}
${matrix()}</g></svg>`;
  }
  propChanged() {}
}
define(FuiWingReticle);
