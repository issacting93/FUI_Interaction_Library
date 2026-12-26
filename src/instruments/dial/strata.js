/* The heading dial: rings of slabs, cells, codes, combs and rails that turn at their own rates round a large readout. */
import { f, sw, usePaint } from '../../core/plot.js';
import { arc, pol, wrap } from '../../core/svg.js';
import { rng } from '../../core/seed.js';
import { textArc, textPath, arcSpan } from '../../gen/stroke-font.js';
import { chatter } from '../../gen/noise.js';

const P = (r, a) => pol(r, a).map(f).join(' ');
/** A solid band between two radii, its ends cut on a slant. */
const band = (r0, r1, a0, a1, cut = 0) => {
  const L = a1 - a0 > 180 ? 1 : 0;
  return `M${P(r0, a0)}L${P(r1, a0 + cut)}A${f(r1)} ${f(r1)} 0 ${L} 1 ${P(r1, a1)}L${P(r0, a1 - cut)}A${f(r0)} ${f(r0)} 0 ${L} 0 ${P(r0, a0)}Z`;
};
/** What a ring can be. Each draws between r0 and r1, and no two neighbours are the same. */
const KINDS = {
  slabs(r, r0, r1) {
    let a = r() * 60,
      d = '',
      q = '';
    const n = 3 + Math.floor(r() * 2),
      end = a + 360;
    for (let i = 0; i < n; i++) {
      const L = 34 + r() * 50,
        m = (r0 + r1) / 2,
        w = (r1 - r0) * 0.36;
      if (a + L > end - 6) break;
      d += band(m - w, m + w, a, a + L, 2.5);
      const g = 14 + r() * 26;
      for (let k = a + L + 4; k < Math.min(a + L + g, end - 6); k += 3) q += `M${P(m - w, k)}L${P(m + w, k)}`;
      a += L + g + 6;
    }
    return `<path class="kf" opacity=".9" d="${d}"/><path class="k" opacity=".6" d="${q}"/>`;
  },
  cells(r, r0, r1, small) {
    const n = small ? 36 : 60,
      w = 360 / n,
      m = (r1 - r0) * 0.22;
    let on = '',
      off = '',
      run = 0,
      lit = true;
    for (let i = 0; i < n; i++) {
      if (run-- <= 0) {
        lit = !lit;
        run = Math.floor(2 + r() * 8);
      }
      const d = band(r0 + m, r1 - m, i * w + w * 0.16, i * w + w * 0.84);
      lit ? (on += d) : (off += d);
    }
    return `<path class="kf" opacity=".8" d="${on}"/><path class="kf" opacity=".2" d="${off}"/><circle class="k" r="${f(r1)}" opacity=".5"/>`;
  },
  codes(r, r0, r1, small) {
    if (small) return KINDS.comb(r, r0, r1, small);
    const m = (r0 + r1) / 2,
      sz = Math.min(20, (r1 - r0) * 0.5);
    let a = r() * 40,
      d = '',
      l = '';
    const end = a + 352;
    for (;;) {
      const t = chatter(r, 7 + Math.floor(r() * 10)),
        sp = arcSpan(t, { r: m, size: sz });
      if (a + sp > end) break;
      d += textArc(t, { r: m - sz / 2, from: a, size: sz });
      a += sp + 4;
      const g = 8 + r() * 20;
      if (a + g < end) l += arc(f(m), a, a + g);
      a += g + 4;
    }
    return `<path class="k" ${sw(2.8)} d="${d}"/><path class="k" ${sw(5)} opacity=".55" d="${l}"/><circle class="k" r="${f(r1)}" opacity=".45"/>`;
  },
  comb(r, r0, r1, small) {
    const n = small ? 72 : 144;
    let a = '',
      b = '';
    for (let i = 0; i < n; i++) {
      const k = (i * 360) / n,
        big = i % 12 === 0;
      big
        ? (b += `M${P(r1, k)}L${P(r0 + 4, k)}`)
        : (a += `M${P(r1, k)}L${P(r1 - (r1 - r0) * (i % 6 ? 0.35 : 0.55), k)}`);
    }
    const s = r() * 360;
    return `<circle class="kh" r="${f(r1)}"/><path class="k" opacity=".6" d="${a}"/><path class="kh" d="${b}"/><path class="b" ${sw(9)} d="${arc(f(r0 + 8), s, s + 40 + r() * 40)}"/>`;
  },
  rails(r, r0, r1) {
    const m = (r0 + r1) / 2,
      g = (r1 - r0) * 0.2,
      s = r() * 360;
    let n = '';
    for (let i = 0; i < 6; i++) {
      const a = s + i * 60 + r() * 24;
      n += `<rect class="cf" x="-9" y="${f(-m - 5)}" width="18" height="10" transform="rotate(${f(a)})"/>`;
    }
    return `<circle class="k" r="${f(m + g)}" opacity=".8"/><circle class="k" r="${f(m - g)}" opacity=".8" stroke-dasharray="14 5"/><path class="k" ${sw(7)} d="${arc(f(m), s + 10, s + 96)}${arc(f(m), s + 190, s + 250)}"/>${n}`;
  },
};
const ORDER = ['slabs', 'cells', 'codes', 'comb', 'rails'];
/** Set the rings and the readout for the heading in S.a. */
function pose(el, t) {
  const S = el._strata;
  const gl = el.get('glitch') && t && t % 6400 > 6250,
    a = S.a,
    v = Math.round(wrap(a)) % 360;
  S._g.forEach((g, i) => {
    const turn = i ? a * (i % 2 ? 1 : -1) * (0.6 + i * 0.35) : -a;
    g.setAttribute(
      'transform',
      `${gl && i % 3 === 1 ? `translate(${i % 2 ? 14 : -10} 0) ` : ''}rotate(${f(turn % 360000)})`,
    );
  });
  if (v !== S._v || gl !== S._gl || !S._num.hasAttribute('d')) {
    S._v = v;
    S._gl = gl;
    const n = String(v).padStart(3, '0') + '°';
    S._num.setAttribute('d', textPath(n, { x: gl ? 10 : 12, y: 30, size: 62, align: 'middle' }));
    S._arc.setAttribute('d', arc(136, 0, Math.max(0.5, v)));
    S._sub?.setAttribute(
      'd',
      textPath(['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(v / 45) % 8], {
        x: 0,
        y: 76,
        size: 20,
        align: 'middle',
      }),
    );
  }
}
export default {
  note: 'Neon rings of slabs, cells and codes that turn at different rates. One notch is one degree.',
  turns: true,
  uses: ['rings', 'glitch', 'seed'],
  css: `[data-look=strata]{width:var(--fui-dial-size,min(70vw,420px))}`,
  size: () => 360,
  key: (el) => [el.get('rings'), el.get('seed'), el.offsetWidth < 250].join('|'),
  build(el) {
    usePaint(el);
    const small = el.offsetWidth < 250;
    const N = el.get('rings'),
      r = rng(
        el
          .get('seed')
          .split('')
          .reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7),
      );
    let s = '';
    // the scale: turns with the heading, read at the top
    let t1 = '',
      t2 = '',
      lb = '';
    for (let i = 0; i < 72; i++) {
      const a = i * 5;
      i % 6 ? (t1 += `M${P(438, a)}L${P(428, a)}`) : (t2 += `M${P(438, a)}L${P(418, a)}`);
    }
    for (let k = 0; k < 12; k += small ? 3 : 1) {
      const t = String(k * 30).padStart(3, '0'),
        o = { r: 448, size: small ? 30 : 20 };
      lb += textArc(t, { ...o, from: k * 30 - arcSpan(t, o) / 2 + arcSpan('0', o) / 2 });
    }
    s += `<g data-r="0"><circle class="kf" r="438" opacity=".05"/><circle class="kx" r="438"/><path class="k" opacity=".65" d="${t1}"/><path class="kh" d="${t2}"/><path class="k" ${sw(small ? 5 : 3.4)} d="${lb}"/></g>`;
    const top = 408,
      core = 158,
      w = (top - core) / N,
      off = Math.floor(r() * ORDER.length);
    for (let i = 0; i < N; i++) {
      const r1 = top - i * w,
        r0 = r1 - w + Math.min(12, w * 0.16);
      s += `<g data-r="${i + 1}">${KINDS[ORDER[(off + i) % ORDER.length]](r, r0, r1, small)}</g>`;
    }
    // the readout
    s += `<circle class="sf" r="150"/><circle class="k" r="150" opacity=".5"/><circle class="k" ${sw(12)} r="136" opacity=".16"/><path class="a" data-arc ${sw(12)}/><path class="k" ${sw(small ? 11 : 9)} data-num/>${small ? '' : `<path class="k" ${sw(2.8)} opacity=".8" d="${textPath('HEADING', { x: 0, y: -54, size: 17, align: 'middle' })}"/><path class="k" ${sw(2.8)} opacity=".6" data-sub/>`}`;
    s += '<path class="af" d="M-15 -502H15L0 -472Z"/>';
    return { box: '-500 -500 1000 1000', svg: s };
  },
  /** Find the parts that move, once they are on the page. */
  ready(el) {
    const q = (k) => el.querySelector(`[data-${k}]`);
    el._strata = {
      ...el._strata,
      a: el._strata?.a ?? 47,
      _g: [...el.querySelectorAll('[data-r]')],
      _num: q('num'),
      _arc: q('arc'),
      _sub: q('sub'),
    };
  },
  move(el, i) {
    if (i >= 0) el._strata.a = i;
    pose(el, 0);
  },
  tick(el, t, dt) {
    const S = el._strata;
    const auto = el.get('auto') || el.get('index') < 0;
    if (!auto && !el.get('glitch')) return;
    if (auto) S.a = wrap(S.a + dt * 0.009);
    S.t = (S.t || 0) + dt;
    pose(el, S.t);
  },
};
