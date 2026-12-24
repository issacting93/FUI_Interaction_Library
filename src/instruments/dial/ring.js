/* The record ring: one marker for each notch, and the chosen one turns to the top. */
import { pad } from '../../core/base.js';
import { pol } from '../../core/svg.js';

const R = 150;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const line = (r0, r1, a, extra = '') => {
  const [x0, y0] = pol(r0, a);
  const [x1, y1] = pol(r1, a);
  return `<line class="tick" x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" ${extra}/>`;
};

export default {
  note: 'A quiet ring of markers. The chosen one turns to the top, so it suits a list of records.',
  /** Dragging turns the ring, so the notch moves against the hand. */
  turns: true,
  uses: ['count', 'labels'],
  css: `
[data-look=ring]{width:var(--fui-dial-size,min(70vw,420px))}
[data-look=ring] .ring,[data-look=ring] .mk text{transition:transform .7s var(--fui-ease)}
[data-look=ring] .mk{cursor:pointer}
[data-look=ring] .mk circle{r:5px;fill:var(--fui-surface);stroke:currentColor;stroke-width:var(--fui-stroke-regular);transition:r .3s}
[data-look=ring] .mk.on circle{r:8px;fill:var(--fui-signal);stroke:var(--fui-signal)}
[data-look=ring] text{fill:currentColor;font:400 9px var(--fui-font-mono);letter-spacing:.12em}
[data-look=ring] .hair{stroke:var(--fui-line);fill:none;stroke-width:var(--fui-stroke-hair)}
[data-look=ring] .tick{fill:none;stroke:currentColor;stroke-width:var(--fui-stroke-hair)}
[data-look=ring] .body{fill:none;stroke:currentColor;stroke-width:22;opacity:.06}
@media (prefers-reduced-motion:reduce){[data-look=ring] :is(.ring,text,circle){transition:none!important}}
`,
  size: (el) => el.get('count') || el.get('labels')?.length || 8,
  key: (el) => `${el.size}|${JSON.stringify(el.get('labels'))}`,
  build(el) {
    const n = el.size;
    const labels = el.get('labels') || [];
    let s = `<circle class="tick" r="${R}"/><circle class="hair" r="${R - 34}"/><circle class="body" r="${R - 17}"/>`;
    s += `<circle class="tick" r="${R - 44}" stroke-dasharray="1 6" opacity=".6"/>`;
    for (let i = 0; i < n; i++) s += line(R - 34, R, ((i + 0.5) / n) * 360, 'opacity=".5"');
    for (let k = 0; k < 120; k++) s += line(R + 10, R + (k % 5 ? 14 : 18), k * 3, k % 5 ? 'opacity=".5"' : '');
    s += '<path d="M0 -176l7 -12h-14z" fill="var(--fui-signal)"/><g class="ring">';
    for (let i = 0; i < n; i++) {
      const [x, y] = pol(R, (i / n) * 360);
      s += `<g class="mk" data-i="${i}" transform="translate(${x} ${y})"><circle/><text y="24" text-anchor="middle">${esc(labels[i] ?? pad(i + 1))}</text></g>`;
    }
    return { box: '-200 -200 400 400', svg: `${s}</g>` };
  },
  move(el, i) {
    const want = (-i / el.size) * 360;
    const was = el._turned ?? want;
    // go the short way round
    const turn = was + ((((want - was) % 360) + 540) % 360) - 180;
    el._turned = turn;
    el.querySelector('.ring').style.transform = `rotate(${turn}deg)`;
    el.querySelectorAll('.mk').forEach((m, k) => {
      m.classList.toggle('on', k === i);
      m.lastChild.style.transform = `rotate(${-turn}deg)`;
    });
  },
};
