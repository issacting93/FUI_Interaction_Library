/**
 * The parts the forge builds with. Each one is a band, core or ornament lifted from a component
 * that already exists in the library (named in `from`), redrawn so it fits any radius and any
 * symmetry. A part draws into a viewBox centred on 0,0 and returns an SVG string.
 *
 * Classes the drawing may use (styled by fui-forge, or inlined by forgeSVG for export):
 *   k  hairline stroke      kh heavier stroke     kf ink fill      sf surface fill
 *   ak signal stroke        af signal fill        t  mono text     sp a spinning group
 *   pf ink plate (set its strength with fill-opacity)   ck surface-coloured cut line
 *   bk/bf second accent stroke/fill   cf third accent fill   (detail 2 and up)
 *
 * draw(c) gets c = { r0, r1, fold, rnd, lit, n2 } (cores get r and accent: true when no band carries it): the band's inner and outer radius, the
 * symmetry (4, 6, 8 or 12), a seeded random generator, the index of the lit item (-1 if this
 * band does not carry the accent) and a zero-pad helper. It returns { svg, items } where items
 * is how many things the accent can step through.
 */
import { pol } from '../core/svg.js';

export const f = (x) => +x.toFixed(2);
const P = (r, a) => pol(r, a).map(f).join(' ');
const pick = (rnd, a) => a[Math.floor(rnd() * a.length)];
const lerp = (a, b, t) => a + (b - a) * t;
/** Annular sector between radii r0..r1 and angles a0..a1 (degrees clockwise from the top). */
export const sector = (r0, r1, a0, a1) =>
  `M${P(r0, a0)}L${P(r1, a0)}A${r1} ${r1} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${P(r1, a1)}L${P(r0, a1)}A${r0} ${r0} 0 ${a1 - a0 > 180 ? 1 : 0} 0 ${P(r0, a0)}Z`;
const arcD = (r, a0, a1) => `M${P(r, a0)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${P(r, a1)}`;
const line = (ra, rb, a) => `M${P(ra, a)}L${P(rb, a)}`;
/** A count that is a multiple of the fold, so the band keeps the piece's symmetry. */
const byFold = (fold, rnd, ks) => fold * pick(rnd, ks);
const spin = (rnd, slow = 1) =>
  `class="sp" style="--d:${Math.round(lerp(90, 260, rnd()) * slow)}s;--dir:${rnd() < 0.5 ? 'normal' : 'reverse'}"`;

/* ---------- bands ---------- */
const bands = {
  rule: {
    label: 'Rule',
    from: 'frame',
    h: [3, 12],
    draw({ r0, r1, rnd }) {
      const dash = pick(rnd, ['', '', '1 6', '2 5', '6 4', '1 3']);
      let s = `<circle class="k" r="${f(r1)}" ${dash ? `stroke-dasharray="${dash}"` : ''} opacity="${f(lerp(0.45, 0.9, rnd()))}"/>`;
      if (r1 - r0 > 5 && rnd() < 0.6) s += `<circle class="k" r="${f(r0)}" opacity=".5"/>`;
      return { svg: s, items: 0 };
    },
  },
  ticks: {
    label: 'Tick bezel',
    from: 'dial',
    h: [10, 26],
    draw({ r0, r1, fold, rnd, lit }) {
      const n = byFold(fold, rnd, fold >= 8 ? [6, 9, 12] : [12, 15, 18, 24]),
        major = pick(
          rnd,
          [2, 3, 4, 5].filter((m) => n % m === 0 || true),
        ),
        out = rnd() < 0.5;
      const edge = out ? r0 : r1,
        dir = out ? 1 : -1,
        len = r1 - r0,
        items = Math.ceil(n / major);
      let s = `<circle class="k" r="${f(edge)}" opacity=".7"/>`;
      for (let i = 0; i < n; i++) {
        const a = (i * 360) / n,
          M = i % major === 0,
          on = M && lit >= 0 && i / major === lit % items;
        s += `<path class="${on ? 'ak' : M ? 'kh' : 'k'}" ${M ? '' : 'opacity=".55"'} d="${line(edge, edge + dir * len * (M ? 1 : 0.45), a)}"/>`;
      }
      return { svg: s, items };
    },
  },
  strokes: {
    label: 'Stroke loader',
    from: 'range-ring',
    h: [14, 30],
    draw({ r0, r1, fold, rnd, lit }) {
      const n = byFold(
          fold,
          rnd,
          [6, 9, 12, 18].filter((k) => fold * k <= 96),
        ),
        fill = lit >= 0 ? (lit % n) + 1 : Math.round(n * lerp(0.3, 0.8, rnd()));
      let s = '';
      for (let i = 0; i < n; i++) {
        const a = (i * 360) / n;
        s += `<path class="${i < fill ? (lit >= 0 ? 'ak' : 'kh') : 'k'}" ${i < fill ? '' : 'opacity=".35"'} d="${line(r0, r1, a)}"/>`;
      }
      return { svg: s, items: n };
    },
  },
  beads: {
    label: 'Beaded rim',
    from: 'blade-ring',
    h: [12, 24],
    draw({ r0, r1, fold, rnd }) {
      const n = byFold(
          fold,
          rnd,
          [8, 12, 16].filter((k) => fold * k <= 96),
        ),
        w = Math.min(6, ((2 * Math.PI * r1) / n) * 0.3),
        every = pick(rnd, [2, 3, 4]);
      let s = `<circle class="kh" r="${f(r1)}"/><circle class="k" r="${f(r1 - 4)}" opacity=".5"/>`;
      for (let i = 0; i < n; i++) {
        const big = i % every === 0,
          hgt = (r1 - r0 - 6) * (big ? 1 : 0.6);
        s += `<rect class="${big ? 'kf' : 'k'}" x="${f(-w / 2)}" y="${f(-(r1 - 6))}" width="${f(w)}" height="${f(hgt)}" rx="${f(w / 3)}" transform="rotate(${f((i * 360) / n)})" ${big ? '' : 'opacity=".6"'}/>`;
      }
      return { svg: s, items: 0 };
    },
  },
  cells: {
    label: 'Cell wheel',
    from: 'blade-ring',
    h: [36, 80],
    draw({ r0, r1, fold, rnd, lit }) {
      const n = byFold(
          fold,
          rnd,
          [2, 3, 4].filter((k) => fold * k <= 48),
        ),
        pitch = 360 / n,
        gap = Math.min(3, pitch * 0.1),
        on = lit >= 0 ? lit % n : -1,
        mid = (r0 + r1) / 2,
        gem = Math.min(14, (r1 - r0) * 0.22);
      let s = '';
      for (let i = 0; i < n; i++) {
        const a = i * pitch;
        s += `<path class="${i === on ? 'af' : 'cell'}" d="${sector(r0 + 2, r1 - 2, a - pitch / 2 + gap, a + pitch / 2 - gap)}"/>`;
        s += `<path class="${i === on ? 'sf' : 'kf'}" opacity="${i === on ? 1 : 0.5}" transform="rotate(${f(a)})" d="M0 ${f(-mid + gem)}L${f(gem * 0.5)} ${f(-mid)}L0 ${f(-mid - gem)}L${f(-gem * 0.5)} ${f(-mid)}Z"/>`;
      }
      // T-headed spokes between the cells
      const tw = Math.min(10, (r1 - r0) * 0.15);
      for (let i = 0; i < n; i++)
        s += `<path class="kf" transform="rotate(${f(i * pitch + pitch / 2)})" d="M${f(-tw * 0.8)} ${f(-r0)}H${f(tw * 0.8)}L${f(tw * 0.45)} ${f(-r0 - 10)}V${f(-r1 + 18)}L${f(tw)} ${f(-r1 + 12)}V${f(-r1)}H${f(-tw)}V${f(-r1 + 12)}L${f(-tw * 0.45)} ${f(-r1 + 18)}V${f(-r0 - 10)}Z"/>`;
      return { svg: s, items: n };
    },
  },
  digits: {
    label: 'Digit ring',
    from: 'blade-ring',
    h: [12, 20],
    draw({ r0, r1, rnd }) {
      const r = (r0 + r1) / 2,
        alpha = pick(rnd, ['0123456789', '0123456789ABCDEF', '01', 'ABCDEFGHJKLMNPRSTUVWXYZ', '0123456789-:']),
        n = Math.max(24, Math.floor((2 * Math.PI * r) / 9));
      let s = `<g ${spin(rnd)}>`,
        start = Math.floor(rnd() * alpha.length);
      for (let k = 0; k < n; k++)
        s += `<text class="t dg" transform="rotate(${f((k * 360) / n)}) translate(0 ${f(-r + 3)})">${alpha[(start + k * (alpha === '01' ? 7 : 1)) % alpha.length]}</text>`;
      return { svg: s + '</g>', items: 0 };
    },
  },
  medallions: {
    label: 'Medallion ring',
    from: 'blade-ring',
    h: [26, 48],
    draw({ r0, r1, fold, rnd, lit }) {
      const r = (r0 + r1) / 2,
        n = byFold(fold, rnd, [1, 2]),
        m = Math.min((r1 - r0) / 2, ((Math.PI * r) / n) * 0.8),
        on = lit >= 0 ? lit % n : -1;
      let s = '';
      for (let i = 0; i < n; i++) {
        const a = (i * 360) / n,
          [x, y] = pol(r, a);
        s += `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})"><circle class="${i === on ? 'af' : 'k'}" r="${f(m)}" ${i === on ? '' : 'fill="var(--fui-surface)"'}/><circle class="${i === on ? 'sf' : 'k'}" r="${f(m * 0.58)}" opacity=".8"/><path class="k" d="M0 ${f(-m)}V${f(-m * 0.58)}" opacity=".7"/><circle class="${i === on ? 'sf' : 'kf'}" r="${f(Math.max(1.6, m * 0.13))}"/></g>`;
      }
      return { svg: s, items: n };
    },
  },
  segments: {
    label: 'Arc segments',
    from: 'cyberpunk-dial',
    h: [5, 16],
    draw({ r0, r1, fold, rnd }) {
      const r = (r0 + r1) / 2,
        per = pick(rnd, [1, 2, 3]),
        pitch = 360 / fold,
        w = r1 - r0;
      let s = `<g ${spin(rnd, 0.6)}>`;
      for (let i = 0; i < fold; i++) {
        let a = i * pitch + pitch * 0.06;
        for (let j = 0; j < per; j++) {
          const len = ((pitch * 0.88) / per) * lerp(0.45, 0.9, rnd()),
            heavy = (i + j) % 2 === 0;
          s += `<path class="${heavy ? 'kh' : 'k'}" ${heavy ? `stroke-width="${f(Math.min(w, 8))}" opacity=".85"` : 'opacity=".6"'} d="${arcD(r, a, a + len)}"/>`;
          a += (pitch * 0.88) / per;
        }
      }
      return { svg: s + '</g>', items: 0 };
    },
  },
  sectors: {
    label: 'Labelled plate',
    from: 'luopan',
    h: [28, 56],
    draw({ r0, r1, fold, rnd, lit }) {
      const opts = [8, 12, 16, 24].filter((k) => k % fold === 0 || (fold % k === 0 && k >= fold)),
        n = pick(rnd, opts.length ? opts : [fold * 2]);
      const glyphs = n === 8 ? '☰☱☲☳☴☵☶☷' : null,
        labels = pick(rnd, ['num', 'deg', 'code']),
        on = lit >= 0 ? lit % n : -1,
        r = (r0 + r1) / 2;
      let s = `<circle class="k" r="${f(r0)}"/><circle class="k" r="${f(r1)}"/>`;
      for (let i = 0; i < n; i++) {
        const a = (i * 360) / n;
        if (i === on) s += `<path class="af" opacity=".9" d="${sector(r0, r1, a - 180 / n, a + 180 / n)}"/>`;
        s += `<path class="k" opacity=".6" d="${line(r0, r1, a + 180 / n)}"/>`;
        const txt = glyphs
          ? glyphs[i]
          : labels === 'deg'
            ? String(Math.round(a)).padStart(3, '0')
            : labels === 'num'
              ? String(i + 1).padStart(2, '0')
              : String.fromCharCode(65 + (i % 26)) + (i >> 1);
        s += `<text class="t ${glyphs ? 'big' : ''} ${i === on ? 'inv' : ''}" transform="rotate(${f(a)}) translate(0 ${f(-r + 3)})">${txt}</text>`;
      }
      return { svg: s, items: n };
    },
  },
  scale: {
    label: 'Degree scale',
    from: 'compass',
    h: [18, 28],
    draw({ r0, r1, fold, rnd }) {
      const step = 360 / (fold * pick(rnd, fold > 6 ? [1, 2] : [2, 3])),
        card = fold % 4 === 0 && rnd() < 0.7;
      let s = `<circle class="k" r="${f(r1)}" opacity=".7"/>`;
      for (let a = 0; a < 360; a += 5)
        s += `<path class="k" opacity="${a % step === 0 ? 0.9 : 0.4}" d="${line(r1, r1 - (a % step === 0 ? 7 : 3), a)}"/>`;
      for (let a = 0; a < 360 - 0.01; a += step) {
        const c = card && a % 90 === 0 ? 'NESW'[a / 90] : String(Math.round(a)).padStart(3, '0');
        s += `<text class="t ${c.length === 1 ? 'big' : ''}" transform="rotate(${f(a)}) translate(0 ${f(-(r0 + r1 - 7) / 2 + 3)})">${c}</text>`;
      }
      return { svg: s, items: 0 };
    },
  },
  nodes: {
    label: 'Hex nodes',
    from: 'blade-ring',
    h: [18, 30],
    draw({ r0, r1, fold, rnd }) {
      const r = (r0 + r1) / 2,
        z = Math.min(12, (r1 - r0) / 2),
        off = rnd() < 0.5 ? 180 / fold : 0;
      let s = `<circle class="k" r="${f(r)}" opacity=".45"/>`;
      for (let i = 0; i < fold; i++) {
        const [x, y] = pol(r, (i * 360) / fold + off);
        s += `<g transform="translate(${f(x)} ${f(y)})"><path class="k" fill="var(--fui-surface)" d="M0 ${-z}L${f(z * 0.866)} ${f(-z / 2)}V${f(z / 2)}L0 ${z}L${f(-z * 0.866)} ${f(z / 2)}V${f(-z / 2)}Z"/><circle class="kf" r="${f(z * 0.25)}"/></g>`;
      }
      return { svg: s, items: 0 };
    },
  },
  chevrons: {
    label: 'Chevron ring',
    from: 'chevrons',
    h: [12, 22],
    draw({ r0, r1, fold, rnd }) {
      const n = byFold(fold, rnd, [1, 2, 3]),
        inward = rnd() < 0.5,
        w = (r1 - r0) * 0.5,
        r = (r0 + r1) / 2;
      let s = '';
      for (let i = 0; i < n; i++)
        s += `<path class="kh" fill="none" transform="rotate(${f((i * 360) / n)}) translate(0 ${f(-r)})" d="M${f(-w)} ${f(inward ? -w / 2 : w / 2)}L0 ${f(inward ? w / 2 : -w / 2)}L${f(w)} ${f(inward ? -w / 2 : w / 2)}"/>`;
      return { svg: s, items: 0 };
    },
  },
  brackets: {
    label: 'Bracket arcs',
    from: 'reticle',
    h: [10, 22],
    draw({ r0, r1, fold, rnd }) {
      const span = (360 / fold) * lerp(0.25, 0.6, rnd()),
        r = r1 - 2,
        off = rnd() < 0.5 ? 0 : 180 / fold;
      let s = '';
      for (let i = 0; i < fold; i++) {
        const c = (i * 360) / fold + off,
          a0 = c - span / 2,
          a1 = c + span / 2;
        s += `<path class="kh" d="${arcD(r, a0, a1)}"/><path class="kh" d="${line(r, r0 + 2, a0)}${line(r, r0 + 2, a1)}"/>`;
      }
      return { svg: s, items: 0 };
    },
  },
  notches: {
    label: 'Notch bars',
    from: 'hud-scifi sheet (X-arm reticle)',
    h: [10, 20],
    draw({ r0, r1, fold, rnd }) {
      const r = (r0 + r1) / 2,
        w = (r1 - r0) * 0.55,
        gap = w * 0.55,
        off = rnd() < 0.5 ? 180 / fold : 0,
        pair = rnd() < 0.7;
      let s = `<circle class="k" r="${f(r)}" opacity=".35" stroke-dasharray="1 5"/>`;
      for (let i = 0; i < fold; i++) {
        const a = (i * 360) / fold + off;
        s += `<g transform="rotate(${f(a)}) translate(0 ${f(-r)})">${pair ? `<rect class="kf" x="${f(-gap / 2 - w * 0.5)}" y="${f(-(r1 - r0) / 2)}" width="${f(w * 0.5)}" height="${f(r1 - r0)}"/><rect class="kf" x="${f(gap / 2)}" y="${f(-(r1 - r0) / 2)}" width="${f(w * 0.5)}" height="${f(r1 - r0)}"/>` : `<rect class="kf" x="${f(-w / 2)}" y="${f(-(r1 - r0) / 2)}" width="${f(w)}" height="${f(r1 - r0)}"/>`}</g>`;
      }
      return { svg: s, items: 0 };
    },
  },
  lattice: {
    label: 'Lattice band',
    from: 'karbandi',
    h: [26, 60],
    draw({ r0, r1, fold, rnd }) {
      const n = byFold(
          fold,
          rnd,
          [2, 3, 4].filter((k) => fold * k <= 48),
        ),
        k = pick(rnd, [1, 2]);
      let s = `<g ${spin(rnd, 1.6)}><circle class="k" r="${f(r0)}" opacity=".5"/><circle class="k" r="${f(r1)}" opacity=".5"/>`;
      for (let i = 0; i < n; i++) {
        const a = (i * 360) / n,
          b = ((i + k) * 360) / n;
        s += `<path class="k" d="M${P(r0, a)}L${P(r1, (a + b) / 2)}L${P(r0, b)}"/><path class="k" opacity=".55" d="M${P(r1, a)}L${P(r0, (a + b) / 2)}L${P(r1, b)}"/>`;
      }
      for (let i = 0; i < n; i++)
        s += `<circle class="kf" r="2.2" transform="rotate(${f((i * 360) / n)}) translate(0 ${f(-r1)})"/>`;
      return { svg: s + '</g>', items: 0 };
    },
  },
};

/* ---------- mass: parts with tone and weight, used from detail 2 up (see forgeSpec) ---------- */
/** A heavy arc whose ends are cut on the slant, with a seam let into it. */
const slab = (r0, r1, a0, a1, cls = 'kf') => {
  const sh = Math.min(5, (a1 - a0) * 0.14),
    m = lerp(r0, r1, 0.62);
  return `<path class="${cls}" d="M${P(r0, a0 + sh)}L${P(r1, a0)}A${f(r1)} ${f(r1)} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${P(r1, a1)}L${P(r0, a1 - sh)}A${f(r0)} ${f(r0)} 0 ${a1 - a0 > 180 ? 1 : 0} 0 ${P(r0, a0 + sh)}Z"/>${r1 - r0 > 9 ? `<path class="ck" stroke-width="${f((r1 - r0) * 0.1)}" d="${arcD(m, a0 + sh * 1.2, a1 - sh * 1.2)}"/>` : ''}`;
};
const finsIn = (r0, r1, a0, a1, n) =>
  Array.from({ length: n }, (_, i) => line(r0, r1, lerp(a0, a1, (i + 0.5) / n))).join('');
const mass = {
  blocks: {
    label: 'Block wheel',
    from: 'blade-ring, tone from the frame plates',
    h: [26, 50],
    draw({ r0, r1, fold, rnd, lit }) {
      const n = byFold(
          fold,
          rnd,
          [2, 3, 4].filter((k) => fold * k <= 48),
        ),
        pitch = 360 / n,
        g = pitch * 0.07,
        on = lit >= 0 ? lit % n : -1,
        per = n / fold,
        h = r1 - r0,
        order = pick(rnd, [
          [0, 1, 2],
          [1, 2, 0],
          [2, 0, 1],
        ]);
      let s = '';
      for (let i = 0; i < n; i++) {
        const a0 = i * pitch - pitch / 2 + g,
          a1 = i * pitch + pitch / 2 - g,
          kind = order[(i % per) % 3],
          mid = (r0 + r1) / 2;
        if (i === on) {
          s += `<path class="af" d="${sector(r0, r1, a0, a1)}"/><path class="ck" stroke-width="2" d="${finsIn(r0 + h * 0.28, r1 - h * 0.28, a0 + g, a1 - g, 5)}"/>`;
          continue;
        }
        s += `<path class="pf" fill-opacity="${[0.1, 0.22, 0.15][kind]}" d="${sector(r0, r1, a0, a1)}"/>`;
        if (kind === 1)
          s += `<path class="k" opacity=".6" d="${finsIn(r0 + h * 0.24, r1 - h * 0.24, a0 + g, a1 - g, Math.max(4, Math.round((pitch * r1) / 300)))}"/>`;
        if (kind === 2)
          s += `<path class="kh" opacity=".7" d="${arcD(mid, a0 + g * 2, a1 - g * 2)}"/><circle class="${i % per === order.indexOf(2) && i % (per * 2) < per ? 'bf' : 'kf'}" r="${f(Math.min(5, h * 0.11))}" transform="rotate(${f(a0 + g * 2)}) translate(0 ${f(-mid)})"/>`;
      }
      return { svg: s, items: n };
    },
  },
  slabs: {
    label: 'Slab arcs',
    from: 'nib-dial blades, cut to the fold',
    h: [9, 20],
    draw({ r0, r1, fold, rnd }) {
      const n = fold === 12 ? pick(rnd, [4, 6]) : fold === 8 ? pick(rnd, [4, 8]) : fold,
        pitch = 360 / n,
        span = pitch * lerp(0.42, 0.78, rnd()),
        off = rnd() < 0.5 ? 0 : pitch / 2;
      let s = `<circle class="k" r="${f((r0 + r1) / 2)}" opacity=".4"/>`;
      for (let i = 0; i < n; i++) {
        const c = i * pitch + off;
        s += slab(r0, r1, c - span / 2, c + span / 2);
        for (const q of [-1, 1])
          s += `<circle class="${q < 0 && i % 2 === 0 ? 'bf' : 'kf'}" r="2.8" transform="rotate(${f(c + q * (span / 2 + 2.4))}) translate(0 ${f(-(r0 + r1) / 2)})"/>`;
      }
      return { svg: s, items: 0 };
    },
  },
  planes: {
    label: 'Stepped planes',
    from: 'halo, as flat tone',
    h: [30, 72],
    draw({ r0, r1, fold, rnd }) {
      const n = fold === 12 ? 6 : fold === 8 ? 4 : fold,
        pitch = 360 / n,
        span = pitch * lerp(0.5, 0.72, rnd()),
        off = rnd() < 0.5 ? 0 : pitch / 2,
        k = 5;
      let s = '';
      for (let i = 0; i < n; i++) {
        const c = i * pitch + off;
        for (let j = 0; j < k; j++)
          s += `<path class="pf" fill-opacity=".055" d="${sector(lerp(r0, r1, (j / k) ** 0.75), r1, c - span / 2 + j * 0.5, c + span / 2 - j * 0.5)}"/>`;
        s += `<path class="kh" d="${arcD(r1, c - span / 2, c + span / 2)}"/><path class="k" opacity=".7" d="${finsIn(r1 - 9, r1 - 3, c - span / 2 + 1, c + span / 2 - 1, Math.round(span / 2))}"/>`;
      }
      return { svg: s, items: 0 };
    },
  },
  cam: {
    label: 'Stepped trace',
    from: 'relic-reticle',
    h: [12, 20],
    draw({ r0, r1, fold }) {
      const p = [],
        pitch = 360 / fold,
        w = Math.min(7, pitch * 0.16);
      for (let i = 0; i < fold; i++) {
        const c = i * pitch;
        p.push(P(r0, c - w), P(r0, c + w), P(r1, c + w * 1.6));
        for (let j = 1; j < 9; j++) p.push(P(r1, lerp(c + w * 1.6, c + pitch - w * 1.6, j / 9)));
        p.push(P(r1, c + pitch - w * 1.6));
      }
      const d = `M${p.join('L')}Z`;
      return {
        svg: `<path class="kh" d="${d}"/><path class="ck" opacity=".6" stroke-width="3" stroke-dasharray="1.4 11" d="${d}"/>${Array.from({ length: fold }, (_, i) => `<circle class="kf" r="2.6" transform="rotate(${f(i * pitch)}) translate(0 ${f(-r0 - 5)})"/>`).join('')}`,
        items: 0,
      };
    },
  },
  matrix: {
    label: 'Dot matrix',
    from: 'wing-reticle',
    h: [18, 40],
    draw({ r0, r1, fold, rnd }) {
      const rows = Math.max(2, Math.round((r1 - r0) / 11)),
        n = fold * (fold > 8 ? 6 : 9),
        ph = Math.floor(rnd() * 3);
      let s = '';
      for (let j = 0; j < rows; j++) {
        const r = lerp(r0 + 3, r1 - 3, rows > 1 ? j / (rows - 1) : 0);
        for (let i = 0; i < n; i++) {
          const u = i % (n / fold),
            big = (u + j + ph) % 3 === 0;
          s += `<circle class="kf" r="${big ? 2.7 : 1.4}" opacity="${big ? 0.9 : 0.5}" transform="rotate(${f((i * 360) / n)}) translate(0 ${f(-r)})"/>`;
        }
      }
      return { svg: s, items: 0 };
    },
  },
};
Object.assign(bands, mass);
/** Names of the bands that carry tone or weight. */
export const MASS = Object.keys(mass);

/* ---------- cores: what sits in the middle ---------- */
const cores = {
  hex: {
    label: 'Hex core',
    from: 'blade-ring',
    draw({ r, lit, n2 }) {
      const z = r * 0.72,
        H = (q) =>
          `M0 ${f(-q)}L${f(q * 0.866)} ${f(-q / 2)}V${f(q / 2)}L0 ${f(q)}L${f(-q * 0.866)} ${f(q / 2)}V${f(-q / 2)}Z`;
      return `<circle class="k" r="${f(r)}" opacity=".6"/><path class="kh" fill="var(--fui-surface)" d="${H(z)}"/><path class="k" opacity=".6" d="${H(z * 0.8)}"/><text class="t num" y="${f(z * 0.2)}" style="font-size:${f(z * 0.55)}px">${n2(Math.max(0, lit) + 1)}</text>`;
    },
  },
  star: {
    label: 'Karbandi star',
    from: 'karbandi',
    draw({ r, fold, rnd, accent }) {
      const n = fold * pick(rnd, fold > 8 ? [1] : [2, 1]),
        k = Math.max(2, Math.floor(n / 2) - pick(rnd, [1, 2])),
        R = r * 0.92,
        pts = Array.from({ length: n }, (_, i) => P(R, (i * 360) / n));
      let s = `<circle class="k" r="${f(R)}"/><g ${spin(rnd, 1.4)}>`;
      for (let i = 0; i < n; i++) s += `<path class="k" d="M${pts[i]}L${pts[(i + k) % n]}"/>`;
      const chord = 2 * R * Math.sin((k * Math.PI) / n);
      return s + `</g><circle class="${accent ? 'af' : 'kf'}" r="${f(Math.max(3, (R - chord / 2) * 0.45))}"/>`;
    },
  },
  iris: {
    label: 'Aperture',
    from: 'aperture',
    draw({ r, fold, rnd, accent }) {
      const n = pick(rnd, fold === 4 || fold === 8 ? [8] : fold === 12 ? [6, 12] : [6, 9]),
        open = r * lerp(0.32, 0.55, rnd()),
        R = r * 0.95;
      let s = `<circle class="kh" r="${f(R)}"/>`;
      for (let i = 0; i < n; i++) {
        const a = (i * 360) / n;
        s += `<path class="k" fill="var(--fui-surface)" fill-opacity=".001" d="M${P(open, a)}L${P(R, a + (360 / n) * 1.6)}"/>`;
      }
      const poly = Array.from({ length: n }, (_, i) => P(open, (i * 360) / n + 180 / n)).join('L');
      return (
        s +
        `<path class="kh" d="M${poly}Z"/><circle class="${accent ? 'af' : 'kf'}" r="${f(Math.max(3, open * 0.18))}"/>`
      );
    },
  },
  target: {
    label: 'Crosshair',
    from: 'crosshair',
    draw({ r, rnd, accent }) {
      const g = r * lerp(0.18, 0.32, rnd());
      return `<circle class="k" r="${f(r)}"/><circle class="k" r="${f(r * 0.55)}" stroke-dasharray="2 4"/><path class="kh" d="M0 ${f(-r)}V${f(-g)}M0 ${f(g)}V${f(r)}M${f(-r)} 0H${f(-g)}M${f(g)} 0H${f(r)}"/><circle class="${accent ? 'af' : 'kf'}" r="${f(Math.max(2.5, g * 0.3))}"/>`;
    },
  },
  triarc: {
    label: 'Tri-arc core',
    from: 'hud-scifi sheet (X-arm and gold reticles)',
    draw({ r, fold, rnd, accent }) {
      const n = fold % 3 === 0 ? 3 : 4,
        R = r * 0.62,
        w = r * 0.2,
        gap = (360 / n) * lerp(0.16, 0.3, rnd());
      let s = `<circle class="k" r="${f(r)}"/><circle class="k" r="${f(r * 0.86)}" stroke-dasharray="1 4" opacity=".6"/>`;
      for (let i = 0; i < n; i++) {
        const a0 = (i * 360) / n + gap / 2,
          a1 = ((i + 1) * 360) / n - gap / 2;
        s += `<path class="kh" stroke-width="${f(w)}" stroke-linecap="butt" d="${arcD(R, a0, a1)}"/>`;
      }
      return s + `<circle class="${accent ? 'af' : 'kf'}" r="${f(r * 0.17)}"/>`;
    },
  },
  rotor: {
    label: 'Split rotor',
    from: 'nib-dial blades',
    detail: 2,
    draw({ r, fold, rnd, accent }) {
      const n = fold % 3 === 0 ? 3 : pick(rnd, [2, 4]),
        p = 360 / n,
        g = p * 0.09;
      let s = `<circle class="k" r="${f(r)}"/><circle class="pf" fill-opacity=".1" r="${f(r * 0.96)}"/>`;
      for (let i = 0; i < n; i++) s += slab(r * 0.52, r * 0.84, i * p + g, (i + 1) * p - g);
      return (
        s +
        `<circle class="k" r="${f(r * 0.4)}"/><path class="k" d="${finsIn(r * 0.32, r * 0.38, 0, 360, 36)}"/><circle class="${accent ? 'af' : 'bf'}" r="${f(r * 0.15)}"/>`
      );
    },
  },
  lobes: {
    label: 'Lobed lens',
    from: 'aperture',
    detail: 2,
    draw({ r, fold, accent }) {
      const n = fold % 3 === 0 ? 3 : 4,
        p = 360 / n,
        w = p * 0.27;
      let s = `<circle class="kh" stroke-width="4" r="${f(r)}"/><circle class="pf" fill-opacity=".08" r="${f(r)}"/>`;
      for (let i = 0; i < n; i++) {
        const c = i * p + p / 2,
          e = Array.from({ length: 9 }, (_, j) => P(r * 0.94, c - w + (j * w) / 4));
        s += `<path class="kf" d="M${e.join('L')}L${P(r * 0.78, c + w * 0.7)}L${P(r * 0.68, c + w * 0.25)}L${P(r * 0.68, c - w * 0.25)}L${P(r * 0.78, c - w * 0.7)}Z"/><path class="kh" d="${arcD(r * 0.86, i * p - p * 0.16, i * p + p * 0.16)}"/>`;
      }
      return (
        s +
        `<circle class="k" r="${f(r * 0.46)}"/><circle class="k" r="${f(r * 0.36)}" stroke-dasharray="2 3"/><circle class="${accent ? 'af' : 'bf'}" r="${f(r * 0.13)}"/>`
      );
    },
  },
  readout: {
    label: 'Readout',
    from: 'dial',
    draw({ r, lit, n2, fold }) {
      return `<circle class="kh" r="${f(r)}"/><circle class="k" r="${f(r * 0.86)}" opacity=".5"/><text class="t num" y="${f(r * 0.12)}" style="font-size:${f(r * 0.5)}px">${n2(Math.max(0, lit) + 1)}</text><text class="t cap" y="${f(r * 0.45)}" style="font-size:${f(Math.max(7, r * 0.13))}px">${fold}-FOLD</text>`;
    },
  },
};

/* ---------- ornaments: outside the last band ---------- */
const ornaments = {
  stems: {
    label: 'Forked stems',
    from: 'blade-ring',
    draw({ R, fold }) {
      const axes = fold % 4 === 0 ? [0, 90, 180, 270] : [0, 120, 240];
      return axes
        .map(
          (a) =>
            `<g transform="rotate(${a})"><path class="kh" d="M0 ${-R}V${-R - 34}M0 ${-R - 34}L-12 ${-R - 50}V${-R - 62}M0 ${-R - 34}L12 ${-R - 50}V${-R - 62}"/><path class="k" d="M-20 ${-R - 34}H20M-13 ${-R - 24}H13" opacity=".6"/><rect class="kf" x="-6" y="${-R - 76}" width="12" height="8"/></g>`,
        )
        .join('');
    },
  },
  arms: {
    label: 'Crosshair arms',
    from: 'crosshair',
    draw({ R }) {
      return [0, 90, 180, 270]
        .map(
          (a) =>
            `<g transform="rotate(${a})"><path class="k" d="M0 ${-R - 8}V${-R - 70}"/><path class="kh" d="M-8 ${-R - 70}H8"/></g>`,
        )
        .join('');
    },
  },
  xarms: {
    label: 'X arms',
    from: 'hud-scifi sheet (X-arm reticle)',
    draw({ R }) {
      return (
        [45, 135, 225, 315]
          .map(
            (a) =>
              `<g transform="rotate(${a})"><path class="kh" d="M0 ${-R + 30}V${-R - 80}"/><path class="k" d="M-6 ${-R - 80}L0 ${-R - 92}L6 ${-R - 80}" fill="none"/><path class="k" opacity=".5" d="M-14 ${-R - 20}H14"/></g>`,
          )
          .join('') + `<path class="k" opacity=".5" d="M${-R - 60} 0H${-R - 18}M${R + 18} 0H${R + 60}"/>`
      );
    },
  },
  dots: {
    label: 'Dotted halo',
    from: 'blade-ring',
    draw({ R }) {
      return `<circle class="k" r="${R + 40}" stroke-dasharray="1 9" opacity=".55"/>`;
    },
  },
  ticks: {
    label: 'Outer ticks',
    from: 'heading-tape',
    draw({ R, fold }) {
      let s = '';
      const n = fold * 6;
      for (let i = 0; i < n; i++)
        s += `<path class="k" opacity="${i % 6 ? 0.4 : 0.9}" d="${line(R + 14, R + (i % 6 ? 22 : 32), (i * 360) / n)}"/>`;
      return s;
    },
  },
};

Object.assign(ornaments, {
  wings: {
    label: 'Side plates',
    from: 'wing-reticle',
    detail: 2,
    draw({ R }) {
      return [90, 270]
        .map(
          (c) =>
            `<path class="pf" fill-opacity=".07" d="${sector(R + 14, R + 62, c - 31, c + 31)}"/><path class="pf" fill-opacity=".1" d="${sector(R + 38, R + 62, c - 27, c + 27)}"/><path class="k" opacity=".7" d="${finsIn(R + 50, R + 60, c - 30, c + 30, 31)}"/>${slab(R + 70, R + 78, c - 30, c - 9)}${slab(R + 70, R + 78, c + 9, c + 30)}<path class="bk" d="${arcD(R + 24, c - 9, c + 9)}"/>`,
        )
        .join('');
    },
  },
  clamps: {
    label: 'Clamps',
    from: 'emblem',
    detail: 2,
    draw({ R, fold }) {
      return Array.from(
        { length: fold % 3 === 0 ? 6 : 4 },
        (_, i, n = fold % 3 === 0 ? 6 : 4) =>
          `<g transform="rotate(${f((i * 360) / n + 180 / n)})"><path class="sf" d="M-26 ${-R - 16}L-18 ${-R - 26}H18L26 ${-R - 16}V${-R + 14}H-26Z"/><path class="kh" d="M-26 ${-R - 16}L-18 ${-R - 26}H18L26 ${-R - 16}V${-R + 14}H-26Z"/><path class="kf" d="M-17 ${-R - 12}H-3V${-R + 5}H-17ZM3 ${-R - 12}H17V${-R + 5}H3Z"/></g>`,
      ).join('');
    },
  },
});
export const parts = { bands, cores, ornaments };
/** Parts that can carry the one lit accent. */
export const litable = ['blocks', 'cells', 'medallions', 'sectors', 'ticks', 'strokes'];
