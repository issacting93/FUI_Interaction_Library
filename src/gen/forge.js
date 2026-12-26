/**
 * The forge: builds a new radial instrument from the library's parts.
 *
 *   const spec = forgeSpec('ARC-7', { fold: 8, density: .6 });   // a plan, plain JSON
 *   const svg  = renderForge(spec, { value: 3 });                  // an SVG string
 *   const next = reroll(spec, 'ARC-8', { lock: [0, 2], core: true }); // keep some parts, redraw the rest
 *
 * The same seed and options always give the same piece. A spec stores only part names, radii and
 * a sub-seed per part, so it is small enough to keep in a URL or an attribute.
 */
import { hash, rng } from '../core/seed.js';
import { parts, litable, MASS, f } from './parts.js';

export const FOLDS = [4, 6, 8, 12];
const R_OUT = 400;
const pad2 = (x) => String(x).padStart(2, '0');
const pickW = (rnd, w) => {
  const ks = Object.keys(w).filter((k) => w[k] > 0);
  let t = ks.reduce((s, k) => s + w[k], 0) * rnd();
  for (const k of ks) {
    t -= w[k];
    if (t <= 0) return k;
  }
  return ks[ks.length - 1];
};

/** Default weights: how often each part is chosen. Contexts pass their own. */
export const WEIGHTS = {
  bands: {
    rule: 3,
    ticks: 3,
    strokes: 2,
    beads: 1.5,
    cells: 1.2,
    digits: 1.5,
    medallions: 1,
    segments: 2,
    sectors: 1,
    scale: 1.2,
    nodes: 1,
    chevrons: 0.8,
    brackets: 1.2,
    lattice: 0.8,
    notches: 1,
  },
  cores: { hex: 1, star: 1, iris: 1, target: 1, readout: 1, triarc: 1 },
  ornaments: { stems: 1, arms: 1, dots: 1, ticks: 1, xarms: 1 },
};
/** From detail 2 up, parts with tone and weight join the draw. Detail 1 never sees them, so old seeds keep their design. */
export const DETAIL_WEIGHTS = {
  bands: { blocks: 5, slabs: 5, planes: 4, cam: 3, matrix: 2 },
  cores: { rotor: 3, lobes: 3 },
  ornaments: { wings: 4, clamps: 2 },
};
/** Most bands a piece may have at each detail level (rule R4). */
export const BAND_BUDGET = { 1: 10, 2: 12, 3: 14 };
/** Parts that may appear at most this many times in one piece. */
const CAP = {
  blocks: 1,
  planes: 1,
  cam: 1,
  matrix: 1,
  slabs: 2,
  notches: 1,
  cells: 1,
  sectors: 1,
  lattice: 1,
  medallions: 1,
  digits: 2,
  scale: 1,
  nodes: 1,
  beads: 1,
  chevrons: 1,
};
/** Parts that read well as the outermost band. */
const RIMS = ['beads', 'ticks', 'strokes', 'scale', 'segments', 'brackets'];

/** Busy parts. Two never sit side by side: a quiet band always separates them (rule R3). */
export const DENSE = [
  'blocks',
  'planes',
  'matrix',
  'cells',
  'digits',
  'sectors',
  'lattice',
  'medallions',
  'strokes',
  'beads',
  'scale',
];
function chooseBand(rnd, w, room, used, prev) {
  const ok = {};
  for (const k in w) {
    const [lo] = parts.bands[k].h;
    if (lo > room || k === prev || (CAP[k] && (used[k] || 0) >= CAP[k]) || (DENSE.includes(k) && DENSE.includes(prev)))
      continue;
    ok[k] = w[k];
  }
  return Object.keys(ok).length ? pickW(rnd, ok) : null;
}

/**
 * Plan a piece. Options: fold (4|6|8|12, else seeded), density (0 sparse .. 1 packed),
 * weights ({ bands, cores, ornaments } overrides), ornaments (max count, default 2),
 * detail (1 hairlines only, 2 adds tone and weight, 3 packs the bands tighter; default 1).
 */
export function forgeSpec(seed = 'FORGE', o = {}) {
  const rnd = rng(hash(seed)),
    w = {
      bands: { ...WEIGHTS.bands, ...o.weights?.bands },
      cores: { ...WEIGHTS.cores, ...o.weights?.cores },
      ornaments: { ...WEIGHTS.ornaments, ...o.weights?.ornaments },
    };
  const detail = Math.min(3, Math.max(1, Math.round(+o.detail || 1)));
  if (detail > 1)
    for (const k in DETAIL_WEIGHTS)
      for (const p in DETAIL_WEIGHTS[k]) w[k][p] = o.weights?.[k]?.[p] ?? DETAIL_WEIGHTS[k][p];
  const fold = FOLDS.includes(+o.fold) ? +o.fold : FOLDS[Math.floor(rnd() * FOLDS.length)];
  const density = Math.min(1, Math.max(0, (o.density ?? 0.5) + (detail - 1) * 0.2));
  const core = { p: pickW(rnd, w.cores), r: Math.round(44 + rnd() * 56), s: `${seed}/c` };
  // reserve the rim, then fill the space between the core and the rim
  const rimW = Object.fromEntries(RIMS.filter((k) => w.bands[k] > 0).map((k) => [k, w.bands[k]]));
  const rimP = pickW(rnd, Object.keys(rimW).length ? rimW : { ticks: 1 }),
    [rl, rh] = parts.bands[rimP].h,
    rimH = Math.round(rl + (rh - rl) * rnd());
  const bands = [],
    used = { [rimP]: 1 },
    gapMax = 4 + (1 - density) * 26;
  let at = core.r + 6 + Math.round(rnd() * gapMax),
    prev = null;
  const maxBands = 2 + Math.round(density * 6) + (detail - 1) * 2; // + a separator and the rim keeps it within ten (R4)
  while (bands.length < maxBands) {
    const room = R_OUT - rimH - 12 - at;
    if (room < 3) break;
    // the second band out is always one with mass, so a detailed piece never ends up all hairline
    const heavy =
      detail > 1 && bands.length === 1 && !MASS.some((k) => used[k])
        ? Object.fromEntries(MASS.map((k) => [k, w.bands[k]]))
        : null;
    const p = (heavy && chooseBand(rnd, heavy, room, used, prev)) || chooseBand(rnd, w.bands, room, used, prev);
    if (!p) break;
    const [lo, hi] = parts.bands[p].h,
      hgt = Math.min(room, Math.round(lo + (hi - lo) * rnd()));
    bands.push({ p, r0: at, r1: at + hgt, s: `${seed}/${bands.length}` });
    used[p] = (used[p] || 0) + 1;
    prev = p;
    at += hgt + (p === 'rule' ? 2 : Math.round(2 + rnd() * gapMax));
  }
  // spread what is left over evenly into the gaps, so a sparse piece breathes instead of bunching at the core
  const spare = R_OUT - rimH - 12 - (bands.length ? bands[bands.length - 1].r1 : at);
  if (spare > 0)
    bands.forEach((b, i) => {
      const d = Math.round((spare * (i + 1)) / (bands.length + 1));
      b.r0 += d;
      b.r1 += d;
    });
  // the last planned band ends where it ends; the rim sits on the outside, with a quiet rule between if both are busy
  if (DENSE.includes(rimP) && DENSE.includes(prev))
    bands.push({ p: 'rule', r0: R_OUT - rimH - 8, r1: R_OUT - rimH - 3, s: `${seed}/sep` });
  bands.push({ p: rimP, r0: R_OUT - rimH, r1: R_OUT, s: `${seed}/rim` });
  // the accent goes on one band that can carry it (prefer the boldest)
  const cand = bands.map((b, i) => [b, i]).filter(([b]) => litable.includes(b.p)),
    order = ['blocks', 'cells', 'medallions', 'sectors', 'strokes', 'ticks'];
  cand.sort((a, b) => order.indexOf(a[0].p) - order.indexOf(b[0].p));
  const lit = cand.length ? cand[0][1] : -1;
  const orn = [],
    nOrn = o.ornaments ?? 2,
    ow = { ...w.ornaments };
  for (let i = 0; i < nOrn && rnd() < 0.7; i++) {
    const k = pickW(rnd, ow);
    if (!k) break;
    orn.push(k);
    ow[k] = 0;
  }
  if (detail > 1 && nOrn && !orn.some((k) => k === 'wings' || k === 'clamps'))
    orn.push(rnd() < 0.65 ? 'wings' : 'clamps');
  return { v: 1, seed: String(seed), fold, density, ...(detail > 1 ? { detail } : {}), core, bands, orn, lit };
}

/**
 * Keep the geometry, draw new parts. lock: band indexes to keep; core: keep the core;
 * orn: keep the ornaments. The lit band is chosen again among the bands.
 */
export function reroll(spec, seed, { lock = [], core = false, orn = false, weights } = {}) {
  const rnd = rng(hash(seed)),
    keep = new Set(lock),
    deep = (spec.detail || 1) > 1,
    w = { ...WEIGHTS.bands, ...(deep ? DETAIL_WEIGHTS.bands : {}), ...weights?.bands },
    used = {};
  spec.bands.forEach((b, i) => {
    if (keep.has(i)) used[b.p] = (used[b.p] || 0) + 1;
  });
  const bands_ = [];
  const bands = spec.bands.map((b, i) => {
    if (keep.has(i)) return (bands_[i] = b);
    const room = b.r1 - b.r0,
      fits = {};
    const nb = [bands_[i - 1]?.p, spec.bands[i + 1]?.p].filter(Boolean);
    for (const k in w) {
      const [lo, hi] = parts.bands[k].h;
      if (
        lo <= room &&
        room <= hi * 1.6 &&
        !(CAP[k] && (used[k] || 0) >= CAP[k]) &&
        !(DENSE.includes(k) && nb.some((n) => DENSE.includes(n)))
      )
        fits[k] = w[k];
    }
    if (i === spec.bands.length - 1) for (const k in fits) if (!RIMS.includes(k)) delete fits[k];
    const p = Object.keys(fits).length ? pickW(rnd, fits) : b.p;
    used[p] = (used[p] || 0) + 1;
    return (bands_[i] = { ...b, p, s: `${seed}/${i}` });
  });
  // a detailed piece keeps a band with mass (R14): if the draw lost it, that ring keeps its part and is only redrawn
  if (deep && !bands.some((b) => MASS.includes(b.p))) {
    const i = spec.bands.findIndex((b) => MASS.includes(b.p));
    if (i >= 0) bands[i] = { ...spec.bands[i], s: `${seed}/${i}` };
  }
  const c = core
    ? spec.core
    : {
        ...spec.core,
        p: pickW(rnd, { ...WEIGHTS.cores, ...(deep ? DETAIL_WEIGHTS.cores : {}), ...weights?.cores }),
        s: `${seed}/c`,
      };
  const cand = bands.map((b, i) => [b, i]).filter(([b]) => litable.includes(b.p));
  const keptLit = cand.find(([, i]) => i === spec.lit);
  const lit = keptLit ? spec.lit : cand.length ? cand[Math.floor(rnd() * cand.length)][1] : -1;
  let ornaments = spec.orn;
  if (!orn) {
    const ks = [...Object.keys(WEIGHTS.ornaments), ...(deep ? ['wings', 'clamps'] : [])];
    ornaments = ks.filter(() => rnd() < 0.35).slice(0, 2);
  }
  return { ...spec, seed: String(seed), bands, core: c, orn: ornaments, lit };
}

/** Describe a spec in words: which part from which component, ring by ring. */
export function describe(spec) {
  return [
    { where: 'core', ...spec.core, label: parts.cores[spec.core.p].label, from: parts.cores[spec.core.p].from },
    ...spec.bands.map((b, i) => ({
      where: i,
      ...b,
      label: parts.bands[b.p].label,
      from: parts.bands[b.p].from,
      lit: i === spec.lit,
    })),
    ...spec.orn.map((k) => ({
      where: 'ornament',
      p: k,
      label: parts.ornaments[k].label,
      from: parts.ornaments[k].from,
    })),
  ];
}

/** Draw a spec. value steps the lit item. Returns the inner SVG markup plus how many items are lit-steppable. */
export function drawForge(spec, { value = 0 } = {}) {
  let s = '',
    items = 0;
  const outer = spec.bands.length ? spec.bands[spec.bands.length - 1].r1 : 400;
  for (const k of spec.orn) s += parts.ornaments[k].draw({ R: outer, fold: spec.fold });
  spec.bands.forEach((b, i) => {
    const isLit = i === spec.lit,
      out = parts.bands[b.p].draw({
        r0: b.r0,
        r1: b.r1,
        fold: spec.fold,
        rnd: rng(hash(b.s)),
        lit: isLit ? value : -1,
        n2: pad2,
      });
    if (isLit) items = out.items;
    s += `<g data-band="${i}" data-part="${b.p}">${out.svg}</g>`;
  });
  s += `<g data-band="core" data-part="${spec.core.p}">${parts.cores[spec.core.p].draw({ r: spec.core.r, fold: spec.fold, rnd: rng(hash(spec.core.s)), lit: value % Math.max(1, items || 1), n2: pad2, accent: spec.lit < 0 })}</g>`;
  return { svg: s, items };
}

/** The class styles a forged piece uses, written so they can be inlined in a standalone SVG. */
export const FORGE_STYLE = (
  ink = 'currentColor',
  signal = 'var(--fui-signal)',
  surface = 'var(--fui-surface)',
  mono = 'var(--fui-font-mono)',
  signal2 = 'var(--fui-signal-2)',
  signal3 = 'var(--fui-signal-3)',
) => `
.pf{fill:${ink};stroke:none}.ck{fill:none;stroke:${surface}}
.bk{fill:none;stroke:${signal2};stroke-width:2.4}.bf{fill:${signal2};stroke:none}.cf{fill:${signal3};stroke:none}
.k{fill:none;stroke:${ink};stroke-width:1}.kh{fill:none;stroke:${ink};stroke-width:2}
.kf{fill:${ink};stroke:none}.sf{fill:${surface};stroke:none}
.ak{fill:none;stroke:${signal};stroke-width:2.4}.af{fill:${signal};stroke:none}
.cell{fill:${ink};fill-opacity:.08;stroke:${ink};stroke-width:.8}
.t{fill:${ink};stroke:none;font:400 9px ${mono};text-anchor:middle;dominant-baseline:middle}
.t.dg{opacity:.6}.t.big{font-size:15px}.t.inv{fill:${surface}}.t.num{font-weight:600;letter-spacing:.04em}.t.cap{letter-spacing:.2em;opacity:.7}`;

/** A standalone SVG file of a spec, colours resolved, for download. */
export function forgeSVG(
  spec,
  {
    value = 0,
    ink = '#141414',
    signal = '#d6452b',
    surface = '#f2efe8',
    signal2 = '#1d5f8a',
    signal3 = '#b3701a',
    mono = 'IBM Plex Mono, ui-monospace, monospace',
    size = 960,
  } = {},
) {
  const { svg } = drawForge(spec, { value });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="-500 -500 1000 1000"><style>${FORGE_STYLE(ink, signal, surface, mono, signal2, signal3)}</style><rect x="-500" y="-500" width="1000" height="1000" fill="${surface}"/>${svg.replace(/var\(--fui-surface\)/g, surface)}</svg>`;
}
export { f };
