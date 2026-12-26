/**
 * The dressing: the structure that ties a screen together, drawn behind its content.
 *
 *   drawDress({ w, h, hero, panels, bars }, { seed, detail })  ->  SVG markup
 *
 * It gets real rectangles (fui-dress measures them), so nothing is guessed: plates sit exactly behind their
 * panels, leaders start and end on real edges, and field detail only goes where there is empty room.
 *
 * Classes: k hair, kh regular, kf ink fill, pf plate (tone), ck cut line, bk/bf support accent, cf third accent,
 * tr bright trace (its beads are a ck line on top), t mono text. The lead accent is never used here (rule R8).
 */
import { hash, rng } from '../core/seed.js';
import { pol } from '../core/svg.js';

const f = (x) => +x.toFixed(1);
const lerp = (a, b, t) => a + (b - a) * t;
const poly = (p, close) => 'M' + p.map(([x, y]) => `${f(x)} ${f(y)}`).join('L') + (close ? 'Z' : '');
/** Polyline with rounded corners. */
export function route(p, r = 12) {
  let s = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 1; i < p.length - 1; i++) {
    const [a, b, c] = [p[i - 1], p[i], p[i + 1]],
      u = Math.hypot(b[0] - a[0], b[1] - a[1]),
      v = Math.hypot(c[0] - b[0], c[1] - b[1]),
      q = Math.min(r, u / 2, v / 2);
    if (!u || !v) continue;
    s += `L${f(b[0] - ((b[0] - a[0]) / u) * q)} ${f(b[1] - ((b[1] - a[1]) / u) * q)}Q${f(b[0])} ${f(b[1])} ${f(b[0] + ((c[0] - b[0]) / v) * q)} ${f(b[1] + ((c[1] - b[1]) / v) * q)}`;
  }
  const e = p[p.length - 1];
  return s + `L${f(e[0])} ${f(e[1])}`;
}
const chamfer = (x, y, w, h, c) => [
  [x + c, y],
  [x + w - c, y],
  [x + w, y + c],
  [x + w, y + h - c],
  [x + w - c, y + h],
  [x + c, y + h],
  [x, y + h - c],
  [x, y + c],
];
const arcD = (x, y, r, a0, a1) => {
  const [p, q] = [pol(r, a0), pol(r, a1)];
  return `M${f(x + p[0])} ${f(y + p[1])}A${f(r)} ${f(r)} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${f(x + q[0])} ${f(y + q[1])}`;
};
const trace = (p, r) => {
  const d = route(p, r);
  return `<path class="tr" d="${d}"/><path class="ck tb" d="${d}"/>`;
};
const hits = (a, b, m = 0) => a.x < b.x + b.w + m && a.x + a.w + m > b.x && a.y < b.y + b.h + m && a.y + a.h + m > b.y;

/* ---------- plates: one behind every panel ---------- */
function plate(p, u, i, rnd, facing) {
  const c = Math.min(1.1 * u, p.h * 0.16),
    { x, y, w, h } = p,
    L = Math.min(w * 0.3, 5 * u),
    H = Math.min(h * 0.3, 5 * u),
    b = 0.34 * u;
  let s = `<path class="pf" d="${poly(chamfer(x, y, w, h, c), 1)}"/><path class="k" opacity=".55" d="${poly(chamfer(x, y, w, h, c), 1)}"/>`;
  // two heavy opposite corners, two light ones
  s += `<path class="hv" d="M${f(x)} ${f(y + H)}V${f(y + c)}L${f(x + c)} ${f(y)}H${f(x + L)}M${f(x + w)} ${f(y + h - H)}V${f(y + h - c)}L${f(x + w - c)} ${f(y + h)}H${f(x + w - L)}"/>`;
  s += `<path class="kh" d="M${f(x + w - L * 0.4)} ${f(y)}H${f(x + w - c)}L${f(x + w)} ${f(y + c)}V${f(y + H * 0.4)}M${f(x + L * 0.4)} ${f(y + h)}H${f(x + c)}L${f(x)} ${f(y + h - c)}V${f(y + h - H * 0.4)}"/>`;
  // a scale on the side that faces away from the hero, a slab and a status light on the side that faces it
  const out = facing > 0 ? x : x + w,
    inn = facing > 0 ? x + w : x,
    d = facing > 0 ? 1 : -1,
    n = Math.floor((h - H * 2) / (0.42 * u));
  if (n > 3)
    s += `<path class="k" opacity=".7" d="${Array.from({ length: n }, (_, k) => `M${f(out)} ${f(y + H + k * 0.42 * u)}h${f(d * (k % 5 ? 0.3 : 0.6) * u)}`).join('')}"/>`;
  const m = y + h * 0.5,
    sl = Math.min(h * 0.16, 3 * u);
  s += `<path class="kf" d="${poly(
    [
      [inn, m - sl],
      [inn + d * b, m - sl + b],
      [inn + d * b, m + sl - b],
      [inn, m + sl],
    ],
    1,
  )}"/>`;
  s += `<rect class="cf" x="${f(x + w - c - 0.9 * u)}" y="${f(y + 0.55 * u)}" width="${f(0.42 * u)}" height="${f(0.42 * u)}"/><rect class="kf" opacity=".45" x="${f(x + w - c - 1.6 * u)}" y="${f(y + 0.55 * u)}" width="${f(0.42 * u)}" height="${f(0.42 * u)}"/><rect class="kf" opacity=".25" x="${f(x + w - c - 2.3 * u)}" y="${f(y + 0.55 * u)}" width="${f(0.42 * u)}" height="${f(0.42 * u)}"/>`;
  if (p.label)
    s += `<text class="t" x="${f(x + c + 0.3 * u)}" y="${f(y + 1.05 * u)}" font-size="${f(0.68 * u)}"><tspan class="bf">${String.fromCharCode(65 + i)}${Math.floor(rnd() * 9) + 1}</tspan> · ${p.label}</text>`;
  return s;
}

/* ---------- field pieces ---------- */
const net = (p, k, sp, rnd, cls = 'k') => {
  // a bundle of parallel lines, each stopping at its own length
  let s = '';
  const [a, b, c] = p,
    dx = Math.sign(c[0] - b[0]) || 1,
    dy = Math.sign(b[1] - a[1]) || 1;
  for (let i = 0; i < k; i++) {
    const o = i * sp,
      t = lerp(0.35, 1, rnd()),
      e = [lerp(b[0], c[0], t), c[1] - dy * o];
    const q = [
      [a[0] - dx * -o, a[1]],
      [b[0] + dx * o, b[1] - dy * o * 0.4],
      [b[0] + dx * (o * 0.6) + dx * Math.abs(c[1] - b[1]), c[1] - dy * o],
      e,
    ];
    if ((e[0] - q[2][0]) * dx < 4) e[0] = q[2][0] + dx * 6;
    s += `<path class="${cls}" opacity=".65" d="${route(q, 5)}"/><circle class="kf" r="2.2" cx="${f(e[0])}" cy="${f(e[1])}"/><circle class="kf" r="1.7" opacity=".7" cx="${f(q[0][0])}" cy="${f(q[0][1])}"/>`;
  }
  return s;
};
const fork = (x, y, u, dir, k = 4) => {
  let s = '';
  for (let i = 0; i < k; i++) {
    const X = x + (i - (k - 1) / 2) * u * 0.95,
      d = Math.abs(X - x),
      y0 = y + (i % 2 ? 0.7 * u * dir : 0);
    s += `<path class="kh" opacity=".8" d="${route(
      [
        [X, y0],
        [X, y + dir * (3.6 * u - d)],
        [x, y + dir * 3.6 * u],
        [x, y + dir * 5 * u],
      ],
      4,
    )}"/><circle class="kf" r="2.6" cx="${f(X)}" cy="${f(y0)}"/>`;
  }
  return s + `<circle class="bf" r="4" cx="${f(x)}" cy="${f(y + dir * 5 * u)}"/>`;
};
const chevs = (x, y, u, dx, k = 3) =>
  Array.from(
    { length: k },
    (_, i) =>
      `<path class="pf" d="${poly(
        [
          [x, y + i * 1.9 * u],
          [x + dx * 4 * u, y + i * 1.9 * u + 3.2 * u],
          [x + dx * 6.4 * u, y + i * 1.9 * u + 3.2 * u],
          [x + dx * 5.6 * u, y + i * 1.9 * u + 4.2 * u],
          [x + dx * 3.5 * u, y + i * 1.9 * u + 4.2 * u],
          [x, y + i * 1.9 * u + 1.2 * u],
        ],
        1,
      )}"/>`,
  ).join('');
const coil = (x, y, r, cls = 'kh') =>
  `<circle class="sf" r="${f(r * 1.25)}" cx="${f(x)}" cy="${f(y)}"/><path class="${cls}" d="${arcD(x, y, r, 75, 370)}${arcD(x, y, r * 0.55, -100, 160)}M${f(x + r * 0.2)} ${f(y + r * 0.2)}l${f(r * 0.8)} ${f(r * 0.8)}"/><circle class="kf" r="${f(r * 0.16)}" cx="${f(x)}" cy="${f(y)}"/>`;
const glyphs = (x, y, u, rnd, c = 4, rows = 3) => {
  let d = '';
  for (let j = 0; j < rows; j++) {
    let X = x;
    for (let i = 0; i < c; i++) {
      const w = (1 + Math.floor(rnd() * 3)) * u * 0.28;
      if (rnd() < 0.78) d += `M${f(X)} ${f(y + j * u * 0.56)}h${f(w)}v${f(u * 0.28)}h${f(-w)}Z`;
      X += w + u * 0.2;
    }
  }
  return d ? `<path class="kf" opacity=".5" d="${d}"/>` : '';
};
const comb = (x, y, u, k = 4) =>
  `<path class="cb" d="${Array.from({ length: k }, (_, i) => `M${f(x + i * u * 0.62)} ${f(y)}v${f(3.4 * u)}`).join('')}"/>`;
const cross = (x, y, q) => `M${f(x - q)} ${f(y)}h${f(q * 2)}M${f(x)} ${f(y - q)}v${f(q * 2)}`;

/** Draw the dressing for a measured screen. Rectangles are { x, y, w, h }; hero may also carry round: true. */
export function drawDress({ w, h, hero, panels = [], bars = [] }, { seed = 'DRESS', detail = 3 } = {}) {
  if (!w || !h || detail < 2) return '';
  const rnd = rng(hash(`dress|${seed}`)),
    u = Math.max(5, Math.min(w, h * 1.78) / 100);
  const top = Math.max(0, ...bars.filter((b) => b.y + b.h / 2 < h / 2).map((b) => b.y + b.h)),
    low = Math.min(h, ...bars.filter((b) => b.y + b.h / 2 >= h / 2).map((b) => b.y));
  let back = '',
    mid = '',
    front = '';
  const taken = [...panels, ...bars];
  const cx = hero ? hero.x + hero.w / 2 : w / 2,
    cy = hero ? hero.y + hero.h / 2 : h / 2;

  // a panel right under the hero is a floor too
  const bot = Math.min(
    low,
    ...(hero ? panels.filter((p) => p.y > cy + hero.h * 0.4 && p.x < cx && p.x + p.w > cx).map((p) => p.y) : []),
  );

  if (hero?.round) {
    const r = Math.min(hero.w, hero.h) / 2;
    // how far the frame round the hero may reach before it meets a panel or an edge
    const free = (sx) => {
      const near = panels
        .filter((p) => (p.x + p.w / 2 - cx) * sx > 0 && p.y < cy + r && p.y + p.h > cy - r)
        .map((p) => (sx > 0 ? p.x - cx : cx - p.x - p.w));
      return Math.min(r * 1.36, Math.min(sx > 0 ? w - cx : cx, ...near) - 1.3 * u);
    };
    taken.push({ x: cx - r * 1.2, y: cy - r * 1.08, w: r * 2.4, h: r * 2.16 });
    // both sides take the smaller reach, so the frame stays symmetrical. The diagonal keeps |x| + |y| = c, clear of the circle
    const X = Math.min(free(-1), free(1)),
      full = X >= r * 1.12,
      c = Math.max(X + r * 0.32, r * 1.56),
      side = c - X,
      neck = Math.min(r * 0.42, 5 * u);
    const block = (p) => {
      for (let k = 1; k < p.length; k++) {
        const [a, b] = [p[k - 1], p[k]],
          m = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (2 * u)));
        for (let q = 0; q <= m; q++)
          taken.push({
            x: lerp(a[0], b[0], q / m) - 1.6 * u,
            y: lerp(a[1], b[1], q / m) - 1.6 * u,
            w: 3.2 * u,
            h: 3.2 * u,
          });
      }
    };
    if (X > r * 0.8)
      for (const sx of [-1, 1])
        for (const sy of [-1, 1]) {
          const reach = (sy < 0 ? cy - top : bot - cy) - 0.5 * u;
          if (reach < side + 3 * u) continue;
          const y0 = Math.min(reach, c - neck),
            p = [];
          if (reach > c - neck + u) p.push([cx + sx * neck, cy + sy * reach]);
          p.push([cx + sx * (c - y0), cy + sy * y0], [cx + sx * X, cy + sy * side]);
          if (full) p.push([cx + sx * X, cy + sy * Math.min(side * 0.5, side - u)]);
          // the band is the same path, moved inwards along the diagonal
          const o = 1.7 * u;
          back += `<path class="bd" stroke-width="${f(2.2 * u)}" d="${poly(p.map(([x, y], k) => [x - sx * o * (full && k > p.length - 3 ? 1 : 0.7), y - sy * o * (full && k > p.length - 3 ? 0.4 : 0.7)]))}"/>`;
          mid += trace(p, u);
          block(p);
          if (!full)
            mid += `<circle class="kf" r="${f(0.34 * u)}" cx="${f(p[p.length - 1][0])}" cy="${f(p[p.length - 1][1])}"/>`;
          if (detail > 2) {
            // a second line and a slab step along the diagonal
            const k = p.length - (full ? 3 : 2),
              [q0, q1] = [p[k], p[k + 1]],
              g = (t, s = 1.4) => [lerp(q0[0], q1[0], t) + sx * s * u * 0.7, lerp(q0[1], q1[1], t) + sy * s * u * 0.7];
            if (Math.abs(q1[1] - q0[1]) > 5 * u)
              mid += `<path class="k" d="${poly([g(0.06), g(0.9)])}"/><path class="kf" d="${poly([g(0.3), g(0.62), g(0.6, 1.9), g(0.32, 1.9)], 1)}"/>`;
          }
        }
    if (full)
      for (const sx of [-1, 1]) {
        // a capsule sits where the two halves meet
        const px = cx + sx * X,
          ph = Math.min(side * 0.5, 3 * u);
        taken.push({ x: px - u, y: cy - ph, w: 2 * u, h: ph * 2 });
        mid += `<rect class="sf" x="${f(px - 0.85 * u)}" y="${f(cy - ph)}" width="${f(1.7 * u)}" height="${f(ph * 2)}" rx="${f(0.5 * u)}"/><rect class="hv" x="${f(px - 0.85 * u)}" y="${f(cy - ph)}" width="${f(1.7 * u)}" height="${f(ph * 2)}" rx="${f(0.5 * u)}"/><circle class="bk" r="${f(0.36 * u)}" cx="${f(px)}" cy="${f(cy - ph * 0.45)}"/><circle class="kh" r="${f(0.36 * u)}" cx="${f(px)}" cy="${f(cy + ph * 0.45)}"/>`;
      }
    // leaders: each panel reports to a point on the instrument
    panels.forEach((p) => {
      const sx = p.x + p.w / 2 > cx ? 1 : -1;
      if (Math.abs(p.x + p.w / 2 - cx) < p.w * 0.5 || p.y > cy + r || p.y + p.h < cy - r) return;
      const x0 = sx > 0 ? p.x : p.x + p.w,
        y0 = p.y + p.h * 0.5,
        dy = Math.max(-r * 0.8, Math.min(r * 0.8, (y0 - cy) * 0.8)),
        rr = r * 0.97,
        x1 = cx + sx * Math.sqrt(Math.max(0, rr * rr - dy * dy)),
        y1 = cy + dy;
      // a panel behind another panel hands its reading to the nearer one
      const near = panels
        .filter(
          (o) =>
            o !== p &&
            (sx > 0 ? o.x + o.w <= x0 + 1 && o.x > cx : o.x >= x0 - 1 && o.x + o.w < cx) &&
            o.y < y0 &&
            o.y + o.h > y0,
        )
        .sort((a, b) => (sx > 0 ? b.x - a.x : a.x - b.x))[0];
      if (near) {
        const e = sx > 0 ? near.x + near.w : near.x;
        front += `<path class="bk th" d="M${f(x0)} ${f(y0)}H${f(e)}"/><circle class="bf" r="${f(0.3 * u)}" cx="${f(e)}" cy="${f(y0)}"/><circle class="bf" r="${f(0.3 * u)}" cx="${f(x0)}" cy="${f(y0)}"/>`;
        return;
      }
      const gap = Math.abs(x0 - x1),
        e = Math.min(gap * 0.8, Math.abs(y0 - y1));
      if (gap < 2 * u) return;
      front += `<path class="bk th" d="${poly([
        [x0, y0],
        [x0 - sx * (gap - e) * 0.6, y0],
        [x0 - sx * ((gap - e) * 0.6 + e), y1],
        [x1, y1],
      ])}"/><circle class="bf" r="${f(0.32 * u)}" cx="${f(x1)}" cy="${f(y1)}"/><rect class="bf" x="${f(x0 - 0.28 * u)}" y="${f(y0 - 0.28 * u)}" width="${f(0.56 * u)}" height="${f(0.56 * u)}"/>`;
    });
    // the axis
    mid += `<path class="k" opacity=".6" d="M${f(cx)} ${f(top + 0.3 * u)}V${f(cy - r * 1.04)}M${f(cx)} ${f(cy + r * 1.04)}V${f(bot - 0.3 * u)}"/>`;
  } else if (hero) {
    // a flat hero (an image): rulers and heavy corners round it
    const { x, y, w: W, h: H } = hero,
      L = 7 * u,
      o = 0.7 * u;
    front += `<path class="hv" d="M${f(x - o)} ${f(y + L)}V${f(y - o)}H${f(x + L)}M${f(x + W + o)} ${f(y + H - L)}V${f(y + H + o)}H${f(x + W - L)}"/><path class="kh" d="M${f(x + W - L * 0.5)} ${f(y - o)}H${f(x + W + o)}V${f(y + L * 0.5)}M${f(x + L * 0.5)} ${f(y + H + o)}H${f(x - o)}V${f(y + H - L * 0.5)}"/>`;
    const nx = Math.floor((W - 3 * L) / (0.8 * u));
    front += `<path class="k" opacity=".7" d="${Array.from({ length: Math.max(0, nx) }, (_, i) => `M${f(x + L * 1.5 + i * 0.8 * u)} ${f(y - o)}v${f(-(i % 5 ? 0.35 : 0.8) * u)}`).join('')}"/>`;
    taken.push({ x: x - u, y: y - u, w: W + 2 * u, h: H + 2 * u });
    panels.forEach((p) => {
      const sx = p.x > x + W * 0.5 ? 1 : -1,
        x0 = sx > 0 ? p.x : p.x + p.w,
        x1 = sx > 0 ? x + W : x,
        y0 = p.y + p.h * 0.5;
      if ((x0 - x1) * sx > 0.8 * u)
        front += `<path class="bk th" d="M${f(x0)} ${f(y0)}H${f(x1)}"/><circle class="bf" r="${f(0.32 * u)}" cx="${f(x1)}" cy="${f(y0)}"/>`;
    });
  }

  panels.forEach((p, i) => {
    back += plate(p, u, i, rnd, p.x + p.w / 2 < cx ? 1 : -1);
  });

  if (detail > 2) {
    // field detail: try a grid of spots, keep the ones with room, fill from a shuffled deck so neighbours differ
    const ok = (b) =>
      b.x > 0.6 * u &&
      b.y > top + 0.4 * u &&
      b.x + b.w < w - 0.6 * u &&
      b.y + b.h < low - 0.4 * u &&
      !taken.some((t) => hits(b, t, 0.7 * u));
    const kit = [
      [
        13,
        9,
        (b, d) =>
          net(
            [
              [d > 0 ? b.x : b.x + b.w, b.y],
              [d > 0 ? b.x : b.x + b.w, b.y + 2.5 * u],
              [d > 0 ? b.x + b.w : b.x, b.y + 8 * u],
            ],
            5,
            0.75 * u,
            rnd,
          ),
      ],
      [8, 9, (b, d) => chevs(d > 0 ? b.x : b.x + b.w, b.y, u, d)],
      [5, 6, (b) => fork(b.x + b.w / 2, b.y + 0.3 * u, u, 1)],
      [4, 4, (b) => coil(b.x + b.w / 2, b.y + b.h / 2, 1.2 * u)],
      [4, 4, (b) => comb(b.x + 0.7 * u, b.y + 0.3 * u, u)],
      [6, 2.4, (b) => glyphs(b.x, b.y + 0.4 * u, u, rnd)],
    ];
    const put = [],
      step = 2.2 * u;
    let budget = 26,
      at = Math.floor(rnd() * kit.length);
    // work in mirrored pairs about the hero's axis, so the dressing keeps the screen's symmetry
    for (let y = top + u; y < low && budget > 0; y += step)
      for (let dx = 2 * u; dx < w && budget > 0; dx += step) {
        for (let t = 0; t < kit.length; t++) {
          const [kw, kh, fn] = kit[(at + t) % kit.length],
            W = kw * u,
            H = kh * u,
            R_ = { x: cx + dx, y, w: W, h: H },
            L_ = { x: cx - dx - W, y, w: W, h: H },
            r1 = ok(R_),
            l1 = ok(L_);
          if (!r1 && !l1) continue;
          if (r1) {
            back += fn(R_, 1);
            taken.push(R_);
            put.push(R_);
            budget--;
          }
          if (l1) {
            back += fn(L_, -1);
            taken.push(L_);
            put.push(L_);
            budget--;
          }
          at = (at + t + 1) % kit.length;
          break;
        }
      }
    let c = '';
    for (let gx = (0.5 * w) / 8; gx < w; gx += w / 8)
      for (let gy = top + (bot - top) / 8; gy < bot; gy += (bot - top) / 4)
        if (!taken.some((t) => hits({ x: gx - 4, y: gy - 4, w: 8, h: 8 }, t, 2))) c += cross(gx, gy, 0.45 * u);
    if (c) back += `<path class="k" opacity=".6" d="${c}"/>`;
  }
  return `<g>${back}</g><g>${mid}</g><g>${front}</g>`;
}
