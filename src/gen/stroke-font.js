/**
 * A single-stroke display face for FUI: squared, chamfered, slashed zero. Text becomes plain path data, so it needs no
 * font file, exports to any vector tool, and stays sharp from a 4px caption to a poster numeral.
 *
 *   textPath('V.01', { x: 0, y: 0, size: 80 })            path data; draw it with a stroke
 *   textArc('0456 023', { r: 200, from: -40, size: 9 })   the same, set around a circle
 *   textWidth('V.01', { size: 80 })
 *
 * Glyphs live on a 4 by 6 grid. Corners are cut when the text is set, so one drawing serves every chamfer.
 */
import { rad } from '../core/svg.js';

const RAW = {
  0: '00 40 46 06 00;2,2.2 2,3.8',
  1: '10 20 26;06 46',
  2: '00 40 43 03 06 46',
  3: '00 40 46 06;13 43',
  4: '00 03 43;40 46',
  5: '40 00 0,.01 03 43 46 06',
  6: '40 00 06 46 43 03',
  7: '00 40 42 24 26',
  8: '00 40 46 06 00;03 43',
  9: '43 03 00 40 46 06',
  A: '06 00 40 46;03 43',
  B: '03 33 30 00 06 46 43 33',
  C: '40 00 06 46',
  D: '00 30 42 44 36 06 00',
  E: '40 00 06 46;03 33',
  F: '40 00 06;03 33',
  G: '40 00 06 46 43 23',
  H: '00 06;40 46;03 43',
  I: '10 30;20 26;16 36',
  J: '20 40 46 06 04',
  K: '00 06;40 13 03;13 46',
  L: '00 06 46',
  M: '06 00 40 46;20 23',
  N: '06 00 46 40',
  O: '00 40 46 06 00',
  P: '06 00 40 43 03',
  Q: '00 40 46 06 00;24 2,7',
  R: '06 00 40 43 03;23 46',
  S: '40 00 03 43 46 06',
  T: '00 40;20 26',
  U: '00 06 46 40',
  V: '00 03 26 43 40',
  W: '00 06 46 40;26 23',
  X: '00 46;40 06',
  Y: '00 03 43 40;23 26',
  Z: '00 40 06 46',
  '.': '2,5.3 2,6',
  ',': '2,5.3 1,6.8',
  ':': '2,1.5 2,2.2;2,4.2 2,4.9',
  '-': '13 33',
  _: '06 46',
  '/': '40 06',
  '\\': '00 46',
  '|': '20 26',
  '+': '0.5,3 3.5,3;2,1.5 2,4.5',
  '=': '12 32;14 34',
  '[': '30 10 16 36',
  ']': '10 30 36 16',
  '(': '30 11 15 36',
  ')': '10 31 35 16',
  '<': '31 13 35',
  '>': '11 33 15',
  '^': '02 20 42',
  '*': '11 35;31 15',
  '#': '10 16;30 36;02 42;04 44',
  '%': '40 06;0,0 1,0 1,1 0,1 0,0;3,5 4,5 4,6 3,6 3,5',
  '°': '1,0 3,0 3,2 1,2 1,0',
  '·': '2,2.7 2,3.3',
  "'": '20 21',
  '?': '00 40 43 23 24;2,5.3 2,6',
  '!': '20 24;2,5.3 2,6',
};
const pt = (t) => (t.includes(',') ? t.split(',').map(Number) : [+t[0], +t[1]]);
const GLYPHS = Object.fromEntries(
  Object.entries(RAW).map(([k, v]) => [k, v.split(';').map((s) => s.split(' ').map(pt))]),
);
const near = (a, b) => Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;

/** Cut every square corner of a polyline by c units. Slanted joints are left alone. */
function chamfer(pts, c) {
  if (c <= 0 || pts.length < 3) return pts;
  const closed = near(pts[0], pts[pts.length - 1]),
    P = closed ? pts.slice(0, -1) : pts,
    n = P.length,
    out = [];
  for (let i = 0; i < n; i++) {
    const p = P[i],
      a = P[(i - 1 + n) % n],
      b = P[(i + 1) % n];
    if (!closed && (i === 0 || i === n - 1)) {
      out.push(p);
      continue;
    }
    const u = [a[0] - p[0], a[1] - p[1]],
      v = [b[0] - p[0], b[1] - p[1]],
      lu = Math.hypot(...u),
      lv = Math.hypot(...v);
    if (Math.abs(u[0] * v[0] + u[1] * v[1]) > 1e-6) {
      out.push(p);
      continue;
    }
    const k = Math.min(c, lu / 2, lv / 2);
    out.push([p[0] + (u[0] / lu) * k, p[1] + (u[1] / lu) * k], [p[0] + (v[0] / lv) * k, p[1] + (v[1] / lv) * k]);
  }
  if (closed) out.push(out[0]);
  return out;
}
/** Narrow signs take less room: [width, shift] in grid units. */
const SLIM = {
  '.': [0.8, -1.6],
  ',': [1.2, -1.1],
  ':': [0.8, -1.6],
  '!': [0.8, -1.6],
  "'": [0.8, -1.6],
  '|': [0.8, -1.6],
  '·': [1.2, -1.4],
  ' ': [2.6, 0],
  I: [2, -1],
  '[': [2, -1],
  ']': [2, -1],
  '(': [2, -1],
  ')': [2, -1],
};
const wideOf = (ch, wide) => (SLIM[ch] ? SLIM[ch][0] : 4) * wide;
const cache = new Map();
function glyph(ch, c) {
  const key = ch + c;
  let g = cache.get(key);
  if (!g)
    cache.set(
      key,
      (g = (GLYPHS[ch] || GLYPHS[ch.toUpperCase()] || []).map((s) =>
        chamfer(s, c).map(([x, y]) => [x + (SLIM[ch]?.[1] || 0), y]),
      )),
    );
  return g;
}
const f = (x) => +x.toFixed(2);
const opt = ({ size = 12, track = 1.9, cut = 0.7, wide = 1 } = {}) => ({
  s: size / 6,
  adv: ((4 * wide + track) * size) / 6,
  cut,
  wide,
  track,
});

/** Width of a line of text, without the trailing gap. */
export const textWidth = (str, o) => {
  const { s, wide, track } = opt(o),
    t = [...String(str)];
  return t.length ? t.reduce((q, ch) => q + (wideOf(ch, wide) + track) * s, -track * s) : 0;
};

/** Path data for a line of text. y is the baseline. align: start, middle or end. */
export function textPath(str, o = {}) {
  const { s, cut, wide, track } = opt(o),
    { x = 0, y = 0, align = 'start' } = o,
    w = textWidth(str, o);
  let cx = x - (align === 'middle' ? w / 2 : align === 'end' ? w : 0),
    d = '';
  for (const ch of String(str)) {
    for (const poly of glyph(ch, cut))
      d += poly.map((p, i) => `${i ? 'L' : 'M'}${f(cx + p[0] * wide * s)} ${f(y + (p[1] - 6) * s)}`).join('');
    cx += (wideOf(ch, wide) + track) * s;
  }
  return d;
}
/** Text around a circle centred on 0,0. from is the angle of the first letter, clockwise from 12 o'clock. inward sets it reading from outside the lower half. */
export function textArc(str, o = {}) {
  const { s, adv, cut, wide } = opt(o),
    { r = 100, from = 0, inward = false } = o,
    step = (((adv / r) * 180) / Math.PI) * (inward ? -1 : 1);
  let a = from,
    d = '';
  for (const ch of String(str)) {
    const c = Math.cos(rad(a)),
      n = Math.sin(rad(a));
    for (const poly of glyph(ch, cut))
      d += poly
        .map((p, i) => {
          let px = (p[0] - 2 - (SLIM[ch]?.[1] || 0)) * wide * s,
            py = (p[1] - 6) * s;
          if (inward) {
            px = -px;
            py = -py - 6 * s;
          }
          const yy = py - r;
          return `${i ? 'L' : 'M'}${f(px * c - yy * n)} ${f(px * n + yy * c)}`;
        })
        .join('');
    a += step;
  }
  return d;
}
/** Degrees that textArc covers, for spacing one block after another. */
export const arcSpan = (str, o) => ((([...String(str)].length * opt(o).adv) / (o.r || 100)) * 180) / Math.PI;
/** Strokes of one glyph as point lists, for canvas code. */
export const glyphLines = (ch, cut = 0.7) => glyph(ch, cut);
/** Where the pen stands after a run of text, for setting the next run in another style. */
export const textAdvance = (str, o) => (str ? textWidth(str, o) + opt(o).track * opt(o).s : 0);
