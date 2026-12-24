/**
 * Small data modules a context can add to a panel from detail 2 up. Each takes the composer's context c (for its
 * seeded random numbers) and returns markup. Every one shows a value: none is there only as texture.
 * Accents: s2 is the support accent (the live reading), s3 the third (a limit or a warning).
 */
const n = (x) => +x.toFixed(1);
const esc = (s) =>
  String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const svg = (cls, w, h, body) =>
  `<svg class="fx-m ${cls}" viewBox="0 0 ${w} ${h}" ${cls === 'spark' ? 'preserveAspectRatio="none" ' : ''}aria-hidden="true">${body}</svg>`;
const head = (l, r) => `<div class="fx-mh"><span>${esc(l)}</span><b>${esc(r)}</b></div>`;

/** A line over time with its area, a limit line and the latest point. */
export function spark(c, label, unit = '', { lo = 0, hi = 100 } = {}) {
  let v = 0.5,
    pts = [];
  for (let i = 0; i < 41; i++) {
    v = Math.min(0.94, Math.max(0.08, v + (c.rnd() - 0.5) * 0.3));
    pts.push([i * 5, n(56 - v * 50)]);
  }
  const now = lo + (hi - lo) * v,
    d = pts.map((p) => p.join(' ')).join('L');
  return `<div class="fx-mod fx-grow">${head(label, `${now < 10 ? now.toFixed(1) : Math.round(now)}${unit}`)}${svg('spark', 200, 60, `<path class="k" opacity=".35" d="M0 14H200M0 30H200M0 46H200"/><path class="s3" stroke-dasharray="5 4" d="M0 11H200"/><path class="pf" d="M${d}L200 58L0 58Z"/><path class="kh" d="M${d}"/><path class="k" d="M0 58H200"/><path class="s2 dt" d="M200 ${pts[40][1]}h.01"/><path class="s2" opacity=".6" d="M200 ${pts[40][1]}V58"/>`)}</div>`;
}
/** Labelled bars of cells; the last filled cell is the live one, cells past the limit wear the third accent. */
export function meters(c, rows) {
  return `<div class="fx-mod fx-meters">${rows
    .map(([label, v = c.rnd()]) => {
      const k = 22,
        q = 0.12 + v * 0.85,
        on = Math.max(1, Math.round(q * k));
      return `<div><span>${esc(label)}</span>${svg('cells', 22 * 8, 10, Array.from({ length: k }, (_, i) => `<rect class="${i === on - 1 ? 's2f' : i < on ? (i > k * 0.82 ? 's3f' : 'kf') : 'pf'}" x="${i * 8}" width="6" height="10"/>`).join(''))}<b>${Math.round(q * 100)}</b></div>`;
    })
    .join('')}</div>`;
}
/** Spectrum: thin bars about a centre line, the strongest marked. */
export function spectrum(c, label, unit = 'Hz') {
  const k = 48,
    a = Array.from(
      { length: k },
      (_, i) =>
        (0.12 + c.rnd() * 0.5) * (0.35 + 0.65 * Math.exp(-(((i - k * 0.38) / 9) ** 2))) +
        0.05 +
        (i > 33 && i < 38 ? 0.25 : 0),
    ),
    m = a.indexOf(Math.max(...a));
  return `<div class="fx-mod">${head(label, `${120 + m * 14}${unit}`)}${svg('spectrum', 200, 50, a.map((v, i) => `<path class="${i === m ? 's2' : 'kh'}" ${i === m ? 'stroke-width="3"' : 'opacity=".75"'} d="M${n(i * 4.2 + 1)} ${n(25 - v * 27)}V${n(25 + v * 27)}"/>`).join('') + '<path class="k" opacity=".4" d="M0 25H200"/>')}</div>`;
}
/** A grid of cells, some filled: occupancy, coverage, faults. */
export function cellmap(c, label, unit = '%') {
  const W = 20,
    H = 6;
  let on = 0,
    s = '';
  const cx = c.rnd() * W,
    cy = c.rnd() * H;
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const q = Math.exp(-(((i - cx) / 7) ** 2 + ((j - cy) / 3) ** 2)) + c.rnd() * 0.35,
        f = q > 0.48;
      if (f) on++;
      s += `<rect class="${f ? 'kf' : 'pf'}" ${f ? `opacity="${n(Math.min(1, 0.4 + q * 0.6))}"` : ''} x="${i * 10}" y="${j * 10}" width="8" height="8"/>`;
    }
  const X = Math.min(W - 1, Math.floor(cx)),
    Y = Math.min(H - 1, Math.floor(cy));
  return `<div class="fx-mod">${head(label, `${Math.round((on / W / H) * 100)}${unit}`)}${svg('map', 200, 60, s + `<rect class="s2" x="${X * 10 - 2}" y="${Y * 10 - 2}" width="12" height="12"/>`)}</div>`;
}
/** A vertical tape: values scroll past a fixed pointer. */
export function tape(c, label, value, step = 10) {
  let s = '';
  for (let i = -5; i <= 5; i++) {
    const v = Math.round(value / step) * step - i * step,
      y = 60 + i * 12 + ((value % step) / step) * 12;
    if (y < 4 || y > 116) continue;
    s += `<path class="kh" d="M0 ${n(y)}H14"/><path class="k" opacity=".6" d="M0 ${n(y + 6)}H8"/>${Math.abs(y - 60) > 14 ? `<text class="t" x="20" y="${n(y + 3)}">${v}</text>` : ''}`;
  }
  return `<div class="fx-mod fx-tape">${svg('tape', 64, 120, `<rect class="pf" width="60" height="120"/><path class="kh" d="M0 0V120"/>${s}<path class="s2f" d="M4 60L14 51H62V69H14Z"/><text class="t inv" x="38" y="64" text-anchor="middle">${Math.round(value)}</text>`)}<span>${esc(label)}</span></div>`;
}
/** A short table with a status light per row. */
export function table(c, rows) {
  return `<ul class="fx-mod fx-tbl">${rows
    .map(([a, b], i) => {
      const st = c.rnd();
      return `<li><i class="${st > 0.85 ? 'warn' : i === 0 ? 'live' : ''}"></i><span>${esc(a)}</span><b>${esc(b)}</b></li>`;
    })
    .join('')}</ul>`;
}
