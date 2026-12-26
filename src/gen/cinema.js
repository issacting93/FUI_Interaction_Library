/**
 * The cinema composer: tall instrument plates in the manner of film-title HUDs, built only from library components.
 *
 *   const { html, plan } = cinema('V-01', { layout: 'triptych' });
 *   cinema('V-01', { panels: plan.panels })            the same screen again
 *   rerollPanel(plan, 1, 'NEW')                        a new plan with one plate changed
 *
 * A plate is 640 by 1080 and stands alone. Each plate below is a composition: it fixes where things go and what leads,
 * and the seed decides the data, the machines, the counts and the codes. Place parts with el() and thin line work
 * with ink(); both take design pixels.
 */
import { hash, rng } from '../core/seed.js';
import { chatter, dig } from './noise.js';

export const PLATE = [640, 1080];
const n2 = (x) => String(x).padStart(2, '0');
const pick = (r, a) => a[Math.floor(r() * a.length)];
const f = (x) => +(+x).toFixed(2);

/** One component at x, y, w, h. o becomes attributes: true is a bare attribute, undefined is left out. */
const el = (tag, x, y, w, h, o = {}) => {
  const { dim, ...at } = o,
    a = Object.entries(at)
      .filter(([, v]) => v !== undefined && v !== false)
      .map(([k, v]) => (v === true ? ` ${k}` : ` ${k}="${String(v).replace(/"/g, '&quot;')}"`))
      .join('');
  return `<fui-${tag}${a} style="left:${f(x)}px;top:${f(y)}px;width:${f(w)}px;height:${f(h)}px${dim ? `;opacity:${dim}` : ''}"></fui-${tag}>`;
};
/** Loose line work over the whole plate, in plate coordinates. */
const ink = (s) =>
  `<div class="fui-plot cn-ink"><svg viewBox="0 0 ${PLATE[0]} ${PLATE[1]}" aria-hidden="true">${s}</svg></div>`;
const circle = (x, y, r, c = 'k', o = 1, more = '') =>
  `<circle class="${c}" cx="${f(x)}" cy="${f(y)}" r="${f(r)}" opacity="${o}" ${more}/>`;
const path = (d, c = 'k', o = 1, more = '') => `<path class="${c}" opacity="${o}" d="${d}" ${more}/>`;
const tabs = (x0, y0, x1, y1, q = 10) =>
  [
    [x0, y0, 1, 1],
    [x1, y0, -1, 1],
    [x1, y1, -1, -1],
    [x0, y1, 1, -1],
  ]
    .map(([x, y, a, b]) => `M${x + a * q} ${y}H${x}V${y + b * q}`)
    .join('');

const PLATES = {
  survey: {
    label: 'Survey',
    note: 'A quiet dotted field over a lit machine, read through a lens.',
    build(c) {
      const { r, s } = c,
        model = pick(r, ['hauler', 'hauler', 'optic', 'turbine']),
        t = `${pick(r, ['F', 'S', 'K', 'X'])} 0${pick(r, ['A', 'B', 'C', '7'])}.${dig(r, 1)}${pick(r, ['N', 'E', '4'])}`,
        lx = 210 + r() * 60;
      return [
        el('rail', 0, 4, 640, 40, { seed: s + 'a', labels: true, density: 0.3 }),
        el('lattice', 66, 78, 490, 344, { kind: 'dots', step: 13, level: 0.05, seed: s }),
        el('lattice', 66, 78, 490, 344, { kind: 'plus', step: 65, level: 0.5, seed: s + 'p' }),
        el('rail', 62, 58, 502, 24, { seed: s + 'b', density: 0.7 }),
        el('rail', 62, 414, 502, 24, { seed: s + 'c', density: 0.8, value: f(0.2 + r() * 0.6) }),
        el('rail', 50, 70, 24, 356, { seed: s + 'd', density: 0.6 }),
        el('rail', 552, 70, 24, 356, { seed: s + 'e', density: 0.6 }),
        el('bar-stack', 424, 104, 104, 142, { seed: s, rows: 11, rib: 2.5 }),
        el('data-block', 86, 100, 150, 60, { seed: s + 'q', size: 5 }),
        el('data-block', 86, 380, 250, 22, { seed: s + 'r', size: 6, lit: 0 }),
        el('node', 96, 268, 96, 96, { kind: 'ripple', seed: s, value: f(r()), dim: 0.45 }),
        el('rail', 604, 0, 30, 1080, { seed: s + 'f', density: 0.5, ticks: true, flip: true }),
        el('data-block', 250, 306, 180, 40, { seed: s + 'w', tone: 'signal-2', size: 5, lit: 0 }),
        el('rail', 0, 446, 640, 22, { seed: s + 'g', density: 0.8 }),
        el('rail', 0, 484, 604, 26, { seed: s + 'h', density: 0.5, ends: 'end' }),
        el('lattice', 58, 520, 516, 486, { kind: 'grid', step: 21.5, level: 0.1, seed: s, dim: 0.8 }),
        el('holo', 0, 472, 640, 500, {
          model,
          seed: s,
          yaw: f((r() - 0.5) * 24),
          zoom: model === 'turbine' ? 0.95 : 1.1,
          spin: c.live,
        }),
        ink(
          circle(lx + 46, 690, 172, 'c', 0.6) +
            circle(lx - 78, 640, 84, 'b', 0.9) +
            path(`M${lx - 126} 690h-26M${lx + 218} 690h26M${lx + 46} 518v-20M${lx + 46} 862v20`, 'c', 0.8) +
            path(tabs(58, 520, 574, 1006, 16), 'c') +
            path('M58 520H574V1006H58Z', 'k', 0.35),
        ),
        el('data-block', 70, 852, 120, 74, { seed: s + 'i', size: 4.5, lit: 0.5 }),
        el('data-block', 70, 946, 116, 24, { seed: s + 'j', size: 4.5, tone: 'signal-2', lit: 0 }),
        el('data-block', 72, 534, 100, 32, { seed: s + 'x', size: 4.5 }),
        el('stencil', 212, 932, 290, 58, { text: t, ghost: 1, weight: 0.12 }),
        el('data-block', 214, 912, 90, 10, { lines: `S-${dig(r, 1)}.${dig(r, 2)}`, size: 7, tone: 'signal-2' }),
        el('node', 470, 876, 30, 30, { kind: 'ring', value: 1, tone: 'signal' }),
        ink(path('M502 891H566', 'c')),
        el('rail', 58, 1002, 516, 28, { seed: s + 'k', density: 0.4, ends: 'end' }),
        el('data-block', 30, 1040, 560, 30, { seed: s + 'l', size: 6, lit: 0 }),
      ];
    },
  },
  specimen: {
    label: 'Specimen',
    note: 'One craft held between two sonar fans, numbered records below.',
    build(c) {
      const { r, s } = c,
        model = pick(r, ['talon', 'talon', 'talon', 'optic', 'hauler']),
        a = 1 + Math.floor(r() * 80),
        v = f(0.45 + r() * 0.5),
        row = (y, n, dim) => [
          el('stencil', 98, y + 16, 138, 56, { text: '0' + n2(n), weight: 0.11, tone: dim ? 'dim' : 'ink' }),
          el('node', 252, y, 88, 88, { kind: 'cell', seed: s + n, value: f(r()) }),
          el('bar-stack', 362, y + 8, 66, 74, { seed: s + n, rows: 10, rib: 2.5 }),
          el('data-block', 462, y + 8, 116, 66, { seed: s + n, size: 4.5, lit: 0.5, tone: dim ? 'signal-2' : 'ink' }),
        ];
      const marks = Array.from({ length: 5 }, (_, i) => {
        const y = 52 + i * 44;
        return path(`M298 ${y}h${i % 2 ? 48 : 30}M362 ${y}h48M432 ${y}h${i === 3 ? 26 : 48}`, i % 2 ? 'k' : 'c', 0.8);
      }).join('');
      return [
        el('rail', 0, 4, 44, 1072, { seed: s + 'a', density: 0.4, labels: true }),
        el('rail', 616, 4, 24, 1072, { seed: s + 'b', density: 0.4 }),
        el('lattice', 60, 26, 530, 214, { kind: 'grid', step: 26, level: 0.06, seed: s, dim: 0.7 }),
        el('stencil', 90, 44, 110, 26, { text: `${pick(r, ['S', 'M', 'T'])}-${dig(r, 1)}.${dig(r, 2)}`, weight: 0.1 }),
        el('data-block', 90, 82, 128, 84, { seed: s + 'c', size: 4.5, lit: 0.5 }),
        el('stencil', 298, 14, 150, 13, { text: chatter(r, 12), weight: 0.11, tone: 'signal-2', dim: 0.8 }),
        el('node', 232, 86, 38, 38, { kind: 'ripple', seed: s + '1', tone: 'signal-2' }),
        el('node', 232, 132, 38, 38, { kind: 'ripple', seed: s + '2', tone: 'signal-2' }),
        ink(marks),
        el('data-block', 298, 60, 190, 160, {
          lines: Array.from({ length: 15 }, (_, i) =>
            i % 4 === 0
              ? `${dig(r, 2)}.${dig(r, 1)}      ${dig(r, 2)}.${dig(r, 1)}`
              : i % 4 === 2
                ? `${dig(r, 4)} - ${dig(r, 1)}`
                : ' ',
          ).join('|'),
          size: 6,
        }),
        ...[
          [525, 96, 'signal'],
          [585, 138, 'signal'],
          [338, 180, 'signal-2'],
          [466, 220, 'signal-2'],
        ].map(([x, y, tone], i) => el('node', x - 10, y - 10, 20, 20, { kind: 'ring', seed: s + i, value: 0, tone })),
        ink(path('M535 96h42M348 180h60', 'c', 0.9)),
        el('rail', 24, 238, 592, 28, { seed: s + 'd', density: 0.5, ends: 'both' }),
        el('rail', 24, 734, 592, 28, { seed: s + 'e', density: 0.5, ends: 'both' }),
        el('lattice', 60, 270, 520, 456, { kind: 'dots', step: 14, level: 0.03, seed: s, dim: 0.7 }),
        ink(
          circle(60, 500, 236, 'c', 0.4) +
            circle(580, 500, 236, 'c', 0.4) +
            circle(320, 500, 236, 'k', 0.3) +
            path('M320 296L524 500L320 704L116 500Z', 'c', 0.4) +
            path('M320 330L490 500L320 670L150 500Z', 'k', 0.3, 'stroke-dasharray="3 5"') +
            path('M24 500H616M320 266V734', 'k', 0.28) +
            circle(130, 560, 104, 'k', 0.35) +
            circle(510, 560, 104, 'k', 0.35),
        ),
        el('fan', 40, 470, 180, 180, { turn: 90, value: v, arcs: 8 }),
        el('fan', 420, 470, 180, 180, { turn: 270, value: v, arcs: 8 }),
        el('holo', 0, 272, 640, 456, {
          model,
          seed: s,
          zoom: model === 'talon' ? 1.12 : 0.96,
          yaw: model === 'talon' ? 152 + r() * 12 : 0,
          pitch: model === 'talon' ? -4 : 0,
          roll: model === 'talon' ? 6 : 0,
          spin: c.live,
        }),
        el('node', 514, 282, 106, 106, { kind: 'ripple', seed: s + 'n', tone: 'signal', value: f(0.5 + r() * 0.5) }),
        el('data-block', 34, 306, 70, 26, { seed: s + 'g', size: 4.5, tone: 'signal-2', lit: 1 }),
        el('data-block', 34, 690, 70, 26, { seed: s + 'h', size: 4.5, tone: 'signal-2' }),
        el('waveform', 236, 764, 340, 74, { kind: 'weave', seed: s, live: c.live }),
        ...row(846, a),
        el('rail', 90, 934, 500, 16, { seed: s + 'i', density: 0.8 }),
        ...row(954, a + 1, true),
        el('data-block', 90, 1056, 180, 12, { seed: s + 'j', size: 6, lit: 0 }),
      ];
    },
  },
  reactor: {
    label: 'Reactor',
    note: 'A mirrored pair of wheels over a burning core.',
    build(c) {
      const { r, s } = c,
        num = 10 + Math.floor(r() * 80),
        cut = r() < 0.3 ? 0.72 : undefined;
      return [
        el('data-block', 34, 14, 580, 12, { seed: s + 'a', size: 7, lit: 0 }),
        el('stencil', 40, 42, 196, 68, {
          text: `${pick(r, ['V', 'R', 'M'])}.${n2(1 + Math.floor(r() * 20))}`,
          weight: 0.13,
        }),
        el('lattice', 262, 44, 86, 66, { kind: 'dots', step: 12, level: 0.3, seed: s }),
        ...[0, 1, 2].map((i) =>
          el('node', 402 + i * 68, 50, 56, 56, { kind: 'cell', seed: s + i, value: f(r()), tone: 'signal-2' }),
        ),
        el('rail', 0, 122, 640, 26, { seed: s + 'b', density: 0.6 }),
        el('lattice', 40, 150, 560, 420, { kind: 'grid', step: 40, level: 0.12, seed: s, dim: 0.55 }),
        el('holo', 6, 150, 330, 420, { model: 'turbine', seed: s, zoom: 1.32, cut, yaw: 2, spin: c.live }),
        el('holo', 304, 150, 330, 420, {
          model: 'turbine',
          seed: s,
          zoom: 1.32,
          cut,
          yaw: 2,
          mirror: true,
          spin: c.live,
        }),
        el('rail', 308, 134, 24, 456, { seed: s + 'c', density: 0.3, ticks: true }),
        el('data-block', 268, 232, 40, 30, { seed: s + 'd', size: 4.5, tone: 'signal-2', align: 'end' }),
        el('data-block', 340, 232, 40, 30, { seed: s + 'e', size: 4.5, tone: 'signal-2' }),
        el('data-block', 252, 470, 56, 30, { seed: s + 'f', size: 4.5, tone: 'signal-2', align: 'end' }),
        el('data-block', 340, 470, 56, 30, { seed: s + 'g', size: 4.5, tone: 'signal-2' }),
        el('stencil', 40, 544, 34, 22, { text: n2(num), tone: 'signal-2', weight: 0.1 }),
        el('stencil', 566, 544, 34, 22, { text: n2(num + 1), tone: 'signal-2', weight: 0.1 }),
        el('rail', 0, 576, 640, 26, { seed: s + 'h', density: 0.7 }),
        ink(
          circle(320, 589, 18, 'sf') +
            circle(320, 589, 16, 'b') +
            circle(320, 589, 9, 'b', 0.7) +
            circle(320, 589, 3, 'cf') +
            circle(320, 1040, 16, 'b') +
            circle(320, 1040, 3, 'cf') +
            path('M320 605V1024', 'c', 0.5) +
            path('M180 616V672L214 706M460 616V672L426 706', 'k', 0.5) +
            [180, 460]
              .map(
                (x) =>
                  `<rect class="sf" x="${x - 5}" y="634" width="10" height="16"/><rect class="b" x="${x - 5}" y="634" width="10" height="16"/>`,
              )
              .join(''),
        ),
        el('lattice', 60, 620, 520, 350, { kind: 'dots', step: 20, level: 0.03, seed: s + 'z', dim: 0.5 }),
        el('data-block', 54, 622, 104, 78, { seed: s + 'i', size: 4.5, lit: 0.5 }),
        el('data-block', 482, 622, 104, 60, { seed: s + 'j', size: 4.5, align: 'end' }),
        el('data-block', 206, 616, 80, 36, { seed: s + 'k', size: 4.5, tone: 'signal-2', lit: 0 }),
        el('data-block', 356, 616, 80, 36, { seed: s + 'l', size: 4.5, tone: 'signal-2', lit: 0 }),
        el('holo', 14, 640, 612, 380, { model: 'reactor', seed: s, zoom: 1.62, spin: c.live }),
        el('rail', 60, 984, 520, 18, { seed: s + 'm', density: 1 }),
        el('rail', 20, 1026, 600, 28, { seed: s + 'n', density: 0.6, value: f(0.1 + r() * 0.3) }),
        el('data-block', 372, 1008, 200, 14, { seed: s + 'o', size: 5 }),
        el('data-block', 34, 1062, 560, 10, { seed: s + 'p', size: 5, tone: 'signal-2', lit: 0.8 }),
        el('rail', 0, 150, 22, 900, { seed: s + 'q', density: 0.3 }),
        el('rail', 618, 150, 22, 900, { seed: s + 'r', density: 0.3 }),
      ];
    },
  },
  eclipse: {
    label: 'Eclipse',
    note: 'A lit moon in its corona, with two suns hung off it.',
    build(c) {
      const { r, s } = c,
        ph = f(0.2 + r() * 0.5),
        A = [100 + r() * 40, 372 + r() * 20],
        B = [520 - r() * 30, 470 + r() * 24],
        C = [320, 640];
      const beam = ([x, y], q) =>
        path(
          `M${f(x)} ${f(y)}L${C[0] - 150 * q} ${C[1] + 60}M${f(x)} ${f(y)}L${C[0] + 20 * q} ${C[1] - 190}`,
          'c',
          0.28,
        );
      return [
        el('rail', 0, 2, 640, 24, { seed: s + 'a', density: 0.3 }),
        el('data-block', 250, 10, 180, 8, { seed: s + 'b', size: 5, lit: 0.4 }),
        ...[0, 1, 2, 3].map((i) =>
          el('data-block', 48 + i * 142, 32, 118, 26, { seed: s + 'c' + i, size: 4.5, lit: 0.7 }),
        ),
        el('rail', 30, 62, 580, 20, { seed: s + 'd', density: 1, ticks: true }),
        el('lattice', 60, 88, 520, 196, { kind: 'dots', step: 12, level: 0.02, seed: s, dim: 0.45 }),
        el('fan', 208, 118, 224, 224, { span: 180, turn: 0, value: f(0.3 + r() * 0.4), arcs: 9, dim: 0.5 }),
        ink(
          circle(320, 230, 142, 'k', 0.3) +
            path('M320 230L470 116', 'c', 0.6) +
            circle(470, 116, 5, 'c') +
            path('M60 284H580', 'k', 0.3),
        ),
        el('rail', 8, 272, 624, 28, { seed: s + 'e', density: 0.7, ends: 'both' }),
        el('lattice', 40, 312, 560, 620, { kind: 'grid', step: 28, level: 0.08, seed: s, dim: 0.4 }),
        el('data-block', 54, 312, 150, 16, { seed: s + 'f', size: 5 }),
        el('data-block', 250, 316, 60, 60, { seed: s + 'g', size: 4.5, tone: 'signal-2' }),
        el('data-block', 420, 322, 160, 50, { seed: s + 'h', size: 4.5, align: 'end', lit: 0.5 }),
        ink(beam(A, 1) + beam(B, -1) + path(`M290 ${C[1] - 218}V300M350 ${C[1] - 218}V300`, 'k', 0.3)),
        el('waveform', 220, 398, 200, 60, { kind: 'comb', seed: s + 'v', gain: 0.7, dim: 0.8 }),
        el('node', A[0] - 58, A[1] - 58, 116, 116, { kind: 'burst', seed: s + 'A', value: 0.9 }),
        el('node', B[0] - 56, B[1] - 56, 112, 112, { kind: 'burst', seed: s + 'B', value: 0.75 }),
        el('node', 262, 352, 34, 34, { kind: 'ring', value: 0.4 }),
        el('eclipse', C[0] - 208, C[1] - 208, 416, 416, { value: ph, seed: s, spin: c.live }),
        el('data-block', 38, 520, 60, 60, { seed: s + 'i', size: 4.5, tone: 'signal-2', lit: 0.2 }),
        el('data-block', 548, 700, 60, 90, { seed: s + 'j', size: 4.5, align: 'end' }),
        el('bar-stack', 546, 580, 58, 66, { seed: s, rows: 12, rib: 2.5, flip: true }),
        el('waveform', 110, 838, 420, 104, { kind: 'terrain', seed: s, live: c.live }),
        el('rail', 40, 938, 560, 20, { seed: s + 'k', density: 0.7 }),
        ink(path('M96 988H544', 'c', 0.5) + path('M0 760L18 780V940L40 962M640 760L622 780V940L600 962', 'k', 0.8)),
        ...[0, 1, 2].map((i) =>
          el('chrono', 82 + i * 197, 952, 80, 80, { value: f(r()), seed: s + 'l' + i, rim: false, hands: 1 }),
        ),
        ...[0, 1].map((i) => el('waveform', 178 + i * 197, 970, 86, 36, { kind: 'comb', seed: s + 'm' + i })),
        el('rail', 0, 1036, 640, 30, { seed: s + 'n', density: 0.6, ends: 'both' }),
      ];
    },
  },
  chrono: {
    label: 'Chronograph',
    note: 'A main dial and two sub-dials over a polygon of stations.',
    build(c) {
      const { r, s } = c,
        sides = pick(r, [5, 5, 6, 7, 8]),
        v = f(r()),
        cx = 320,
        W = (y) =>
          [0, 1, 2, 3]
            .map((i) => [
              el('node', 14, y + i * 86, 32, 32, { kind: 'ripple', seed: s + i, value: f(r()) }),
              el('node', 594, y + i * 86, 32, 32, { kind: 'ripple', seed: s + 'w' + i, value: f(r()) }),
            ])
            .flat();
      return [
        el('rail', 18, 2, 604, 28, { seed: s + 'a', density: 0.4, ends: 'start' }),
        el('lattice', 22, 40, 596, 352, { kind: 'slats', step: 22, level: 0.2, seed: s }),
        el('data-block', 60, 44, 120, 78, { seed: s + 'b', size: 4.8, lit: 0.55 }),
        el('data-block', 460, 44, 120, 62, { seed: s + 'c', size: 4.8, lit: 0.55, align: 'end' }),
        ...W(58),
        ink(
          [288, 279, 262]
            .map((R, i) => {
              const q = f(Math.sqrt(R * R - 78 * 78));
              return `<path class="${i === 1 ? 'k' : 'kh'}" opacity="${[0.9, 0.4, 0.75][i]}" d="M${cx - q} 396A${R} ${R} 0 1 1 ${cx + q} 396"/>`;
            })
            .join('') +
            path('M320 390L128 318M320 390L512 318M128 318V396M512 318V396', 'c', 0.6) +
            path('M60 396H580', 'c', 0.7),
        ),
        el('chrono', 164, 40, 312, 312, { value: v, seed: s, hands: 2 }),
        el('chrono', 66, 254, 124, 124, { value: f(r()), seed: s + '1', rim: false, gauge: true, hands: 1 }),
        el('chrono', 450, 254, 124, 124, { value: f(r()), seed: s + '2', rim: false, gauge: true, hands: 1 }),
        el('node', 304, 374, 32, 32, { kind: 'ring', value: 0, tone: 'signal-2' }),
        // the band
        el('rail', 0, 404, 640, 22, { seed: s + 'd', density: 0.8 }),
        el('rail', 0, 554, 640, 22, { seed: s + 'e', density: 0.8 }),
        el('lattice', 24, 430, 592, 120, { kind: 'dots', step: 10, level: 0.16, seed: s, dim: 0.9 }),
        ink(
          [0, 1, 2]
            .map((i) => circle(118 + i * 48, 490, 34, 'k', 0.6) + circle(522 - i * 48, 490, 34, 'k', 0.6))
            .join('') +
            circle(cx, 490, 72, 'k', 0.5) +
            path('M24 490H616', 'k', 0.35) +
            `<circle class="sf" cx="${cx}" cy="490" r="70"/>`,
        ),
        el('node', 246, 416, 148, 148, { kind: 'ripple', seed: s + 'x', value: f(0.4 + r() * 0.6) }),
        el('node', 206, 474, 32, 32, { kind: 'ring', value: 0.7, tone: 'signal' }),
        el('node', 402, 474, 32, 32, { kind: 'ring', value: 0.7, tone: 'signal' }),
        // the station
        el('lattice', 24, 580, 592, 474, { kind: 'contour', sides, step: 13, hole: 0.9, level: 0.5, seed: s }),
        el('constellation', 122, 606, 396, 396, { sides, corner: Math.floor(r() * sides), seed: s }),
        el('chrono', 202, 686, 236, 236, { value: f(0.3 + r() * 0.5), seed: s + 'y', gauge: true, hands: 2 }),
        ink('<path class="sf" opacity=".82" d="M32 992H250V1054H32Z"/>'),
        el('data-block', 40, 1000, 200, 30, { seed: s + 'f', size: 5 }),
        el('stencil', 40, 1036, 150, 13, { text: `YTO_ ${dig(r, 4)}_${dig(r, 4)}`, weight: 0.1 }),
        el('bar-stack', 486, 966, 116, 76, { seed: s, rows: 10, rib: 2.5, flip: true, row: Math.floor(r() * 9) }),
        el('rail', 18, 1048, 604, 28, { seed: s + 'g', density: 0.5, ends: 'end' }),
        el('rail', 6, 30, 24, 1034, { seed: s + 'h', density: 0.3 }),
        el('rail', 610, 30, 24, 1034, { seed: s + 'i', density: 0.3 }),
      ];
    },
  },
  optics: {
    label: 'Optics',
    note: 'A lens assembly, its cutaway plan and two camera views.',
    build(c) {
      const { r, s } = c,
        m = pick(r, ['optic', 'optic', 'hauler']),
        cx = 306;
      return [
        el('data-block', 60, 12, 520, 24, {
          lines: [0, 1]
            .map((i) => Array.from({ length: 6 }, () => `00${1 + i + Math.floor(r() * 2)}`).join('             '))
            .join('|'),
          size: 6,
        }),
        el('rail', 60, 40, 540, 20, { seed: s + 'a', density: 0.4 }),
        el('data-block', 330, 66, 270, 12, { seed: s + 'b', size: 8, lit: 0, align: 'end' }),
        el('rail', 604, 4, 24, 640, { seed: s + 'c', density: 0.4 }),
        ink(
          Array.from({ length: 9 }, (_, i) =>
            path(
              `M54 ${92 + i * 13}h${f(18 + r() * 40)}M124 ${92 + i * 13}h${f(8 + r() * 24)}`,
              i % 3 ? 'k' : 'b',
              0.8,
            ),
          ).join(''),
        ),
        el('holo', 90, 44, 440, 344, { model: m, seed: s, zoom: 1.02, yaw: f(-6 + r() * 14), spin: c.live }),
        ink(
          circle(286, 214, 108, 'c', 0.5) +
            path('M286 90V338M150 214H440', 'k', 0.5) +
            path(
              `M190 262L${cx - 168} 470M392 262L${cx + 168} 470M236 300L${cx - 90} 360M356 300L${cx + 90} 360`,
              'c',
              0.35,
            ),
        ),
        el('holo', cx - 176, 316, 352, 352, { model: 'chart', seed: s, zoom: 1.12, look: 'solid' }),
        ink(
          circle(cx, 492, 186, 'k', 0.4) +
            circle(cx, 492, 170, 'c', 0.3, 'stroke-dasharray="1 5"') +
            path(`M${cx - 200} 492H${cx + 200}M${cx} 300V684`, 'c', 0.3),
        ),
        el('data-block', 30, 400, 100, 220, { seed: s + 'd', size: 7, lit: 0.1 }),
        el('node', 510, 216, 84, 84, { kind: 'slot', seed: s, value: f(r()) }),
        el('data-block', 498, 186, 100, 24, { seed: s + 'e', size: 5, lit: 0.4 }),
        el('data-block', 498, 622, 100, 24, { seed: s + 'f', size: 5, lit: 0.4 }),
        el('node', 60, 250, 30, 30, { kind: 'ripple', seed: s + 'g' }),
        el('node', 104, 250, 30, 30, { kind: 'ripple', seed: s + 'h' }),
        ...[0, 1, 2, 3, 4].map((i) =>
          el('node', cx - 146 + i * 65, 664, 34, 34, { kind: 'ripple', seed: s + i, value: f(r()) }),
        ),
        el('stencil', 40, 702, 62, 16, {
          text: `${pick(r, ['UF', 'VF', 'OP'])}-${1 + Math.floor(r() * 9)}`,
          weight: 0.11,
        }),
        el('waveform', 130, 714, 360, 38, { kind: 'comb', seed: s + 'i', live: c.live }),
        el('lattice', 112, 744, 392, 256, { kind: 'grid', step: 14, level: 0.05, seed: s }),
        el('rail', 100, 732, 416, 24, { seed: s + 'j', density: 0.8 }),
        el('rail', 100, 990, 416, 24, { seed: s + 'k', density: 0.8 }),
        el('rail', 88, 744, 24, 256, { seed: s + 'l', ticks: true, density: 0.3 }),
        el('rail', 504, 744, 24, 256, { seed: s + 'm', density: 0.3 }),
        el('holo', 120, 760, 188, 122, { model: 'optic', seed: s, yaw: 0, pitch: -6, zoom: 1.5 }),
        el('holo', 308, 760, 188, 122, { model: 'optic', seed: s, yaw: 0, pitch: -6, zoom: 1.5, mirror: true }),
        el('data-block', 128, 752, 370, 12, { lines: '*VAR RADIUS < 02 > CAM FRONT*', size: 7 }),
        el('holo', 220, 880, 176, 112, { model: 'optic', seed: s, yaw: 24, pitch: -10, zoom: 1.5 }),
        el('data-block', 128, 874, 370, 12, { lines: '*VAR RADIUS < 04 > CAM SIDE*', size: 7 }),
        el('waveform', 26, 840, 58, 180, { kind: 'comb', seed: s + 'n', dim: 0.7 }),
        el('data-block', 444, 846, 50, 12, { lines: `X${dig(r, 1)}`, size: 7, align: 'end' }),
        el('data-block', 444, 968, 50, 12, { lines: `X${dig(r, 1)}`, size: 7, align: 'end' }),
        el('rail', 120, 1020, 380, 16, { seed: s + 'o', density: 1, value: f(r()) }),
        ...[0, 1, 2, 3].map((i) =>
          el('data-block', 30 + i * 146, 1046, 124, 24, {
            seed: s + 'p' + i,
            size: 5,
            lit: i % 2 ? 0.1 : 0.9,
            tone: i % 2 ? 'signal-2' : 'ink',
          }),
        ),
        el('rail', 604, 690, 24, 380, { seed: s + 'q', labels: true, density: 0.2 }),
      ];
    },
  },
};
export const PLATE_KINDS = Object.fromEntries(
  Object.entries(PLATES).map(([k, p]) => [k, { label: p.label, note: p.note }]),
);
/** Which plates sit well together, left to right. */
const SETS = [
  ['survey', 'specimen', 'reactor'],
  ['eclipse', 'chrono', 'optics'],
  ['optics', 'specimen', 'eclipse'],
  ['survey', 'chrono', 'reactor'],
  ['reactor', 'eclipse', 'survey'],
  ['chrono', 'specimen', 'optics'],
];

/** One plate as markup. */
export function plate(kind, sd, o = {}) {
  const P = PLATES[kind];
  if (!P) throw new Error(`Unknown plate: ${kind}`);
  const s = `${sd}-${kind.slice(0, 2)}`;
  return P.build({ r: rng(hash(s)), s, live: !!o.live }).join('');
}
/** panels: 'survey,chrono:B7' or [{ kind, seed }]; missing seeds come from the screen's seed, and unknown names are left out. */
export function readPanels(p, sd) {
  return (
    Array.isArray(p)
      ? p
      : String(p)
          .split(',')
          .filter(Boolean)
          .map((t) => {
            const [kind, s] = t.trim().split(':');
            return { kind, seed: s };
          })
  )
    .filter((q) => PLATES[q.kind])
    .map((q, i) => ({ kind: q.kind, seed: q.seed || `${sd}.${i + 1}` }));
}

/**
 * A whole screen. layout: triptych (three plates side by side), single (one plate), rotor (the deep machine, full bleed).
 * Returns { html, plan }; plan holds everything needed to draw it again.
 */
export function cinema(sd = 'V-01', { layout = 'triptych', panels, live = false, gap = 0 } = {}) {
  const r = rng(hash('cinema' + sd));
  if (layout === 'rotor') {
    const v = Math.floor(r() * 90) + 10;
    return {
      html: `<section class="cn-wide">${`<fui-rotor number="${v}" seed="${String(sd).replace(/"/g, '&quot;')}"${live ? ' spin' : ''} style="left:0;top:0;width:1920px;height:1080px"></fui-rotor>`}</section>`,
      plan: { seed: sd, layout, panels: [], w: 1920, h: 1080, gap: 0 },
    };
  }
  const asked = readPanels(panels || '', sd),
    list = asked.length
      ? asked
      : readPanels(
          (layout === 'single' ? [pick(r, Object.keys(PLATES))] : pick(r, SETS)).map((kind) => ({ kind })),
          sd,
        ),
    n = list.length;
  return {
    html: list
      .map((p) => `<section class="cn-plate" data-kind="${p.kind}">${plate(p.kind, p.seed, { live })}</section>`)
      .join(''),
    plan: { seed: sd, layout, panels: list, gap, w: n * PLATE[0] + (n - 1) * gap, h: PLATE[1] },
  };
}
/** A new plan with one plate changed: a new seed, and a new kind if you name one. */
export const rerollPanel = (plan, i, sd, kind) => ({
  ...plan,
  panels: plan.panels.map((p, k) => (k === i ? { kind: kind || p.kind, seed: sd } : p)),
});
