/**
 * The composer: lays out a whole screen for a context, from a seed.
 *
 *   const { html, plan } = compose('crt', 'NOSTROMO-3', { records, base: '../' });
 *
 * Macro structure lives here (eight contexts): each context names its references, its grid, which slot kinds it
 * allows and what fills each slot. Micro structure comes from the forge (generated instruments)
 * and from existing library components. Every screen obeys the macro rules in rules.js:
 * one hero, a size hierarchy, one lead accent, one fold, chrome only on the edges.
 *
 * detail: 1 is the quiet version (hairlines, one accent, no backdrop), 2 adds plates, leaders and data modules,
 * 3 (default) adds field detail in the empty areas. The same seed keeps the same data at every level.
 */
import { hash, rng } from '../core/seed.js';
import { forgeSpec, FOLDS } from './forge.js';
import { spark, meters, spectrum, cellmap, tape, table } from './modules.js';

const pick = (r, a) => a[Math.floor(r() * a.length)];
const n2 = (x) => String(x).padStart(2, '0');
const n3 = (x) => String(x).padStart(3, '0');
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const attrJSON = (o) => esc(JSON.stringify(o));

/* ---------- slot makers: each returns a slot { id, role, kind, area, size, html, ... } ---------- */
function forgeSlot(c, id, role, area, size, o = {}) {
  const spec = forgeSpec(`${c.seed}:${id}`, {
    fold: c.fold,
    density: o.density ?? c.ctx.density,
    weights: o.weights ?? c.ctx.weights,
    ornaments: role === 'hero' ? 2 : 0,
    detail: role === 'hero' ? c.detail : Math.min(2, c.detail),
  });
  if (o.orn) spec.orn = [...o.orn, ...spec.orn.filter((k) => c.detail > 1 && k === 'wings')];
  const html = `<fui-dial look="forge" ${role === 'hero' && c.detail > 1 ? 'data-fui-hero="round" ' : ''}spec="${attrJSON(spec)}" index="${Math.floor(c.rnd() * 12)}" style="--fui-forge-size:${(size * 100).toFixed(1)}cqw" ${role === 'hero' ? '' : 'spin="false"'}></fui-dial>`;
  return { id, role, kind: 'forge', area, size, spec, html: o.wrap ? o.wrap(html) : html };
}
const comp = (id, role, kind, area, size, html, extra = {}) => ({ id, role, kind, area, size, html, ...extra });
const readout = (label, value, unit = '') =>
  `<div class="fx-ro"><span>${esc(label)}</span><b>${esc(value)}</b>${unit ? `<i>${esc(unit)}</i>` : ''}</div>`;
const bar = (c, left, right) =>
  `<fui-tag>${esc(left)}</fui-tag><fui-tick-row count="${pick(c.rnd, [41, 61, 81])}" major="${pick(c.rnd, [5, 10])}"></fui-tick-row><span>${esc(right)}</span>`;
const code = (c, pre) => `${pre}-${n2(1 + Math.floor(c.rnd() * 98))}`;
const lines = (c, bank, n) => Array.from({ length: n }, () => pick(c.rnd, bank));
const bars = (c, n) =>
  `<div class="fx-bars">${Array.from({ length: n }, () => `<i style="--h:${(15 + c.rnd() * 85).toFixed(0)}%"></i>`).join('')}</div>`;

/* screen parts from the telemetry panel on the hud-scifi sheet */
const box = (label, value, unit = '') =>
  `<div class="fx-box"><span>${esc(label)}</span><b>${esc(value)}</b>${unit ? `<i>${esc(unit)}</i>` : ''}</div>`;
const bracketRO = (label, value, unit = '') =>
  `<div class="fx-brk"><span>${esc(label)}</span><b>${esc(value)}</b>${unit ? `<i>${esc(unit)}</i>` : ''}</div>`;
const miniCompass = (deg) =>
  `<svg class="fx-mini" viewBox="-30 -30 60 60" aria-hidden="true"><circle r="26" class="k" stroke-dasharray="1 3"/><circle r="20" class="k"/>${['N', 'E', 'S', 'W'].map((t, i) => `<text class="t" transform="rotate(${i * 90}) translate(0 -14) rotate(${-i * 90})">${t}</text>`).join('')}<path class="kh" transform="rotate(${deg})" d="M0 -9L4 5H-4Z"/></svg>`;
const windDial = (deg) =>
  `<svg class="fx-mini" viewBox="-30 -30 60 60" aria-hidden="true"><circle r="26" class="k"/><circle r="22" class="k" stroke-dasharray="1 3" opacity=".6"/><path class="kh" transform="rotate(${deg})" d="M0 0V-24"/><circle class="k" r="3" transform="rotate(${deg}) translate(0 -24)"/></svg>`;
const ringGauge = (pct, label) => {
  const C = 2 * Math.PI * 20;
  return `<div class="fx-gauge"><svg class="fx-mini sm" viewBox="-26 -26 52 52" aria-hidden="true"><circle r="20" class="k" opacity=".3"/><circle r="20" class="kh" stroke-dasharray="${(C * pct).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90)"/><text class="t" y="3">${esc(label)}</text></svg></div>`;
};
const isoCube = () =>
  `<svg class="fx-mini cube" viewBox="-50 -56 100 112" aria-hidden="true"><path class="k" d="M0 -50L43 -25V25L0 50L-43 25V-25Z"/><path class="k" opacity=".6" d="M0 0V50M0 0L43 -25M0 0L-43 -25"/><path class="k" opacity=".3" d="M0 -50V0M-43 25L0 0L43 25"/></svg>`;
const panel = () =>
  `<svg class="fx-panel" viewBox="0 0 1000 562" preserveAspectRatio="none" aria-hidden="true"><path class="k" d="M70 20H360L380 34H620L640 20H930L980 70V470L930 520H640L620 534H380L360 520H70L20 470V70Z"/><path class="k" opacity=".4" d="M80 30H355L375 44H625L645 30H920L970 75V465L920 510H80L30 465V75Z"/><path class="k" opacity=".5" d="M40 120V420M960 120V420"/>${[
    [70, 60],
    [930, 60],
    [70, 480],
    [930, 480],
    [250, 120],
    [750, 120],
    [250, 440],
    [750, 440],
  ]
    .map(([x, y]) => `<path class="k" opacity=".7" d="M${x - 5} ${y}H${x + 5}M${x} ${y - 5}V${y + 5}"/>`)
    .join('')}</svg>`;

/** Extra data for a panel: only drawn from detail 2, with its own random stream so detail 1 is untouched. */
const more = (c, id, fn) => (c.detail > 1 ? fn({ rnd: rng(hash(`${c.seed}|${id}|more`)) }) : '');

/* ---------- the contexts ---------- */
export const CONTEXTS = {
  archive: {
    name: 'Archive inspector',
    kind: 'Film',
    density: 0.4,
    folds: [4, 8],
    theme: 'ink',
    atmos: 'grain',
    weights: {
      bands: { ticks: 4, scale: 3, brackets: 3, strokes: 2, cells: 0, lattice: 0, digits: 1, medallions: 0 },
      cores: { target: 3, readout: 1, iris: 1, star: 0, hex: 0 },
    },
    refs: [
      {
        t: 'Blade Runner (1982): Deckard\u2019s Esper photo inspector',
        u: 'https://scifiinterfaces.com/2020/04/29/deckards-photo-inspector/',
        why: 'An image as the hero; grid, crosshair and coordinates to move and enhance inside it.',
      },
    ],
    note: 'Gallery inspector: one record\u2019s image under a measuring grid, the index to the left, a focus instrument and the headline figure to the right.',
    allow: ['image', 'list', 'forge', 'sheet', 'chrome', 'readout'],
    grid: { cols: '20cqw 1fr 22cqw', rows: 'auto 1fr auto', areas: '"bar bar bar" "list hero side" "foot foot foot"' },
    build(c) {
      const recs = (c.records || []).filter((r) => r.img),
        r = recs.length ? pick(c.rnd, recs) : null,
        z = 1 + Math.floor(c.rnd() * 8),
        x = Math.floor(c.rnd() * 900),
        y = Math.floor(c.rnd() * 900);
      const box = `left:${(15 + c.rnd() * 45).toFixed(0)}%;top:${(15 + c.rnd() * 45).toFixed(0)}%`;
      return [
        comp(
          'bar',
          'chrome',
          'chrome',
          'bar',
          0,
          bar(c, 'Archive · inspect', `${r?.code || 'REC'} · ${n2(recs.indexOf(r) + 1)} / ${n2(recs.length)}`),
          { edge: 'top' },
        ),
        comp(
          'image',
          'hero',
          'image',
          'hero',
          0.48,
          `<div class="fx-img">${r ? `<img src="${esc(c.base + r.img)}" alt="${esc(r.title)}">` : ''}<div class="fx-grid"></div><fui-crosshair gap="14"></fui-crosshair><div class="fx-zoom" style="${box}"><span>ZM ${z}.0×</span></div><div class="fx-coord">X ${n3(x)} · Y ${n3(y)}</div></div>`,
          { accent: true },
        ),
        comp(
          'list',
          'list',
          'list',
          'list',
          0.2,
          `${c.detail > 1 ? '<div class="fx-col">' : ''}<fui-index-list records="${attrJSON((c.records || []).slice(0, 8).map(({ code, title }) => ({ code, title })))}" index="${Math.max(0, (c.records || []).indexOf(r))}"></fui-index-list>${more(c, 'list', (m) => spectrum(m, 'Tone', 'k') + cellmap(m, 'Exposure') + meters(m, [['Contrast'], ['Grain'], ['Edge']]))}${c.detail > 1 ? '</div>' : ''}`,
          { label: 'Index' },
        ),
        forgeSlot(c, 'focus', 'secondary', 'side', 0.17, {
          wrap: (h) =>
            `<div class="fx-col">${h}${readout('Focus', `f/${(1.4 + c.rnd() * 6).toFixed(1)}`)}${r ? `<fui-record-sheet part="response" record="${attrJSON(r)}"></fui-record-sheet>` : ''}${more(c, 'focus', (m) => spark(m, 'Depth', 'mm', { hi: 80 }))}</div>`,
        }),
        comp(
          'foot',
          'chrome',
          'chrome',
          'foot',
          0,
          `<fui-chevrons count="4" dir="left"></fui-chevrons><fui-heading-tape heading="${Math.floor(c.rnd() * 360)}"></fui-heading-tape><fui-chevrons count="4"></fui-chevrons>`,
          { edge: 'bottom' },
        ),
      ];
    },
  },
  crt: {
    name: 'CRT scan dashboard',
    kind: 'Film + game',
    density: 0.55,
    folds: [4, 8],
    theme: 'night',
    atmos: 'scan',
    crt: true,
    weights: {
      bands: {
        strokes: 4,
        ticks: 4,
        segments: 3,
        rule: 3,
        digits: 2,
        cells: 0.5,
        medallions: 0,
        sectors: 0.5,
        lattice: 0,
        beads: 0,
        nodes: 0,
      },
      cores: { readout: 3, target: 2, hex: 1, star: 0, iris: 0 },
    },
    refs: [
      {
        t: 'Alien (1979): the Nostromo\u2019s MU-TH-UR terminals',
        u: 'https://boingboing.net/2025/08/11/recreation-of-muthur-6000-computer-system-from-alien.html',
        why: 'Phosphor text, low resolution, data as blocks and lines.',
      },
      {
        t: 'Alien: Isolation (2014): "lo-fi sci-fi" built from tube TVs and VHS',
        u: 'https://www.engadget.com/2014-10-07-alien-isolation-launch-interview.html',
        why: 'Scanlines, flicker and chunky readouts as the whole look.',
      },
    ],
    note: 'Monitoring wall on a tube screen: one big scan instrument, a log, bar graphs and a radar, everything glowing in one phosphor colour.',
    allow: ['forge', 'log', 'bars', 'radar', 'readout', 'chrome'],
    grid: {
      cols: '1fr 1.5fr 1fr',
      rows: 'auto 1fr 1fr auto',
      areas: '"bar bar bar" "log hero radar" "bars hero ro" "foot foot foot"',
    },
    build(c) {
      const bank = [
        'INTERFACE 2037 READY',
        'SCAN SECTOR 0' + Math.floor(c.rnd() * 9),
        'SIGNAL ACQUIRED',
        'ATMOS NOMINAL',
        'HULL TEMP STABLE',
        'CREW 07 · LIFE SIGNS',
        'ORBIT DECAY 0.0' + Math.floor(c.rnd() * 9),
        'REROUTE AUX POWER',
        'AWAIT SPECIAL ORDER',
        'TRACKING · UNKNOWN',
        'DATA TRANSFER 64%',
      ];
      return [
        comp('bar', 'chrome', 'chrome', 'bar', 0, bar(c, code(c, 'MU'), `Uplink ${n2(Math.floor(c.rnd() * 99))}`), {
          edge: 'top',
        }),
        forgeSlot(c, 'scan', 'hero', 'hero', 0.38, { wrap: (h) => `<div class="fx-center">${h}</div>` }),
        comp(
          'log',
          'readout',
          'log',
          'log',
          0.09,
          `<div class="fx-log">${lines(c, bank, 7)
            .map((l, i) => `<p><span>${n2(i * 3 + 1)}:${n2(Math.floor(c.rnd() * 60))}</span> ${esc(l)}</p>`)
            .join('')}${more(c, 'log', (m) =>
            lines(m, bank, 3)
              .map((l, i) => `<p><span>${n2(i * 3 + 22)}:${n2(Math.floor(m.rnd() * 60))}</span> ${esc(l)}</p>`)
              .join(''),
          )}<p class="cur">&gt; _</p></div>`,
          { label: 'Log' },
        ),
        comp(
          'radar',
          'secondary',
          'radar',
          'radar',
          0.14,
          `<div class="${c.detail > 1 ? 'fx-split' : 'fx-center'}"><fui-radar blips="${3 + Math.floor(c.rnd() * 8)}" seed="${esc(c.seed)}" style="--fui-radar-size:14cqw"></fui-radar>${more(
            c,
            'radar',
            (m) =>
              table(
                m,
                ['Bow', 'Port', 'Stern', 'Keel'].map((s) => [s, (m.rnd() * 9).toFixed(1)]),
              ),
          )}</div>`,
          { label: 'Motion' },
        ),
        comp(
          'bars',
          'readout',
          'bars',
          'bars',
          0.09,
          `<div class="fx-col">${bars(c, 14)}${readout('Load', Math.floor(30 + c.rnd() * 60), '%')}${more(c, 'bars', (m) => meters(m, [['Aux A'], ['Aux B'], ['Core']]))}</div>`,
          { label: 'Power' },
        ),
        comp(
          'ro',
          'readout',
          'readout',
          'ro',
          0.09,
          `<div class="fx-col">${readout('Pressure', (0.8 + c.rnd()).toFixed(2), 'atm')}${readout('O₂', (19 + c.rnd() * 2).toFixed(1), '%')}${readout('Heading', n3(Math.floor(c.rnd() * 360)), '°')}${more(c, 'ro', (m) => spark(m, 'Hull', '°', { lo: 12, hi: 60 }))}</div>`,
          { label: 'Atmos' },
        ),
        comp(
          'foot',
          'chrome',
          'chrome',
          'foot',
          0,
          `<fui-ticker items="${attrJSON(lines(c, bank, 5))}"></fui-ticker>`,
          { edge: 'bottom' },
        ),
      ];
    },
  },
  visor: {
    name: 'Scan visor',
    kind: 'Game',
    density: 0.45,
    folds: [6, 8, 12],
    theme: 'night',
    atmos: 'none',
    weights: {
      bands: {
        brackets: 4,
        segments: 4,
        strokes: 3,
        chevrons: 2,
        ticks: 2,
        cells: 0.4,
        digits: 1,
        sectors: 0,
        lattice: 0.5,
        beads: 0,
        medallions: 0,
      },
      cores: { target: 3, iris: 2, star: 1, hex: 0, readout: 0 },
    },
    refs: [
      {
        t: 'Metroid Prime (2002): the scan visor',
        u: 'https://www.sourcegaming.info/2017/06/28/holism-metroid-prime-and-the-scan-visor/',
        why: 'A lock-on reticle over the world, a progress ring while scanning, then a lore panel.',
      },
    ],
    note: 'First-person visor: the generated reticle locks the centre, scan progress on the right, what was learned on the left, the helmet\u2019s brackets frame it all.',
    allow: ['forge', 'readout', 'progress', 'lore', 'chrome'],
    grid: { cols: '24cqw 1fr 24cqw', rows: 'auto 1fr auto', areas: '"bar bar bar" "lore hero prog" "foot foot foot"' },
    build(c) {
      const obj = pick(c.rnd, [
          'Chozo lattice',
          'Relic housing',
          'Phazon vein',
          'Survey drone',
          'Glyph stone',
          'Seed vault',
        ]),
        pct = 0.2 + c.rnd() * 0.75;
      return [
        comp(
          'bar',
          'chrome',
          'chrome',
          'bar',
          0,
          `<fui-heading-tape heading="${Math.floor(c.rnd() * 360)}"></fui-heading-tape>`,
          { edge: 'top' },
        ),
        forgeSlot(c, 'lock', 'hero', 'hero', 0.44, {
          wrap: (h) => `<div class="fx-center">${h}<fui-bracket class="fx-helm"></fui-bracket></div>`,
        }),
        comp(
          'lore',
          'readout',
          'lore',
          'lore',
          0.1,
          `<div class="fx-lore"><fui-tag>Scan · logged</fui-tag><h3>${esc(obj)}</h3><p>${esc(pick(c.rnd, ['Material resists standard analysis. Origin predates the station.', 'Energy signature matches archive entry. Pattern repeats on a six-fold axis.', 'Surface carries script in an unknown hand. Cross-reference pending.']))}</p>${more(
            c,
            'lore',
            (m) =>
              meters(m, [['Silicate'], ['Carbon'], ['Metal'], ['Unknown']]) +
              spectrum(m, 'Resonance') +
              table(m, [
                ['Age', `${Math.floor(2 + m.rnd() * 90)}k yr`],
                ['Mass', `${(m.rnd() * 40).toFixed(1)} kg`],
                ['Origin', 'Off-station'],
              ]),
          )}</div>`,
          { label: 'Log' },
        ),
        comp(
          'prog',
          'secondary',
          'progress',
          'prog',
          0.16,
          `<div class="fx-col"><fui-range-ring value="${pct.toFixed(2)}" style="--fui-dial-size:16cqw"></fui-range-ring>${readout('Scan', Math.round(pct * 100), '%')}${more(c, 'prog', (m) => cellmap(m, 'Coverage') + spark(m, 'Heat', '°', { lo: -20, hi: 90 }))}</div>`,
          { label: 'Progress' },
        ),
        comp('foot', 'chrome', 'chrome', 'foot', 0, bar(c, 'Visor · scan', `${code(c, 'OBJ')} · ${obj}`), {
          edge: 'bottom',
        }),
      ];
    },
  },
  cockpit: {
    name: 'Flight HUD',
    kind: 'Film',
    density: 0.35,
    folds: [4, 8],
    theme: 'night',
    atmos: 'none',
    weights: {
      bands: {
        scale: 4,
        ticks: 4,
        brackets: 3,
        rule: 3,
        segments: 2,
        cells: 0,
        digits: 0.5,
        medallions: 0,
        lattice: 0,
        beads: 0,
        sectors: 0,
      },
      cores: { target: 4, readout: 1, iris: 0, star: 0, hex: 0 },
    },
    refs: [
      {
        t: 'Oblivion (2013): Bubbleship HUD by GMUNK and team',
        u: 'https://gmunk.com/OBLIVION-GFX',
        why: 'Clean white hairlines, sparse type, symmetrical gauges either side of a centre reticle.',
      },
    ],
    note: 'Pilot\u2019s HUD: the centre reticle is the hero, two matched gauges either side (speed, altitude), heading along the top.',
    allow: ['forge', 'readout', 'chrome', 'pitch'],
    grid: { cols: '1fr 1.6fr 1fr', rows: 'auto 1fr auto', areas: '"bar bar bar" "l hero r" "foot foot foot"' },
    build(c) {
      const spd = Math.floor(120 + c.rnd() * 600),
        alt = Math.floor(800 + c.rnd() * 9000);
      return [
        comp(
          'bar',
          'chrome',
          'chrome',
          'bar',
          0,
          `<fui-heading-tape heading="${Math.floor(c.rnd() * 360)}"></fui-heading-tape>`,
          { edge: 'top' },
        ),
        forgeSlot(c, 'aim', 'hero', 'hero', 0.36, {
          wrap: (h) =>
            `<div class="fx-center">${h}<fui-pitch-scale reveal step="${(c.rnd() * 6).toFixed(1)}" of="8" left="PIT" right="ROL" style="--fui-pitch-width:46cqw"></fui-pitch-scale></div>`,
        }),
        forgeSlot(c, 'spd', 'secondary', 'l', 0.16, {
          density: 0.5,
          wrap: (h) =>
            `<div class="fx-col">${c.detail > 1 ? `<div class="fx-split">${more(c, 'spd', (m) => tape(m, 'Kn', spd))}${h}</div>` : h}${readout('Speed', spd, 'kn')}${more(c, 'spd2', (m) => meters(m, [['Thrust L'], ['Thrust R'], ['Trim']]) + spark(m, 'Accel', 'g', { hi: 6 }))}</div>`,
        }),
        forgeSlot(c, 'alt', 'secondary', 'r', 0.16, {
          density: 0.5,
          wrap: (h) =>
            `<div class="fx-col">${c.detail > 1 ? `<div class="fx-split">${h}${more(c, 'alt', (m) => tape(m, 'Ft', alt, 100))}</div>` : h}${readout('Altitude', alt, 'ft')}${more(c, 'alt2', (m) => meters(m, [['Lift'], ['Drag'], ['Flap']]) + spark(m, 'Climb', 'fpm', { hi: 1800 }))}</div>`,
        }),
        comp(
          'foot',
          'chrome',
          'chrome',
          'foot',
          0,
          `<fui-chevrons count="5"></fui-chevrons>${bar(c, code(c, 'TET'), `Fuel ${Math.floor(40 + c.rnd() * 60)}%`)}<fui-chevrons count="5" dir="left"></fui-chevrons>`,
          { edge: 'bottom' },
        ),
      ];
    },
  },
  tactical: {
    name: 'Tactical table',
    kind: 'Film + TV',
    density: 0.3,
    folds: [6, 12],
    theme: 'sodium',
    atmos: 'dust',
    weights: {
      bands: {
        sectors: 3,
        nodes: 3,
        lattice: 2,
        rule: 4,
        scale: 2,
        ticks: 2,
        cells: 0,
        digits: 1,
        beads: 0,
        strokes: 1,
      },
      cores: { star: 3, target: 1, hex: 1, iris: 0, readout: 0 },
    },
    refs: [
      {
        t: 'The Expanse (2015\u201322): ship ops and the tactical plot',
        u: 'https://www.hudsandguis.com/home/2021/theexpanse',
        why: 'A top-down plot with orbits, contacts and a list of ships.',
      },
      {
        t: 'The Expanse: Razorback approach screens by Rhys Yorke',
        u: 'https://www.pushing-pixels.org/?p=18324',
        why: 'One large round plot; everything else is small and quiet.',
      },
    ],
    note: 'Map table from above: a wide, quiet plot is the hero, contacts listed beside it, a sweep for what is moving.',
    allow: ['forge', 'radar', 'contacts', 'readout', 'chrome'],
    grid: { cols: '22cqw 1fr 22cqw', rows: 'auto 1fr auto', areas: '"bar bar bar" "ro hero list" "foot foot foot"' },
    build(c) {
      const ships = ['Rocinante', 'Tachi', 'Canterbury', 'Agatha King', 'Razorback', 'Donnager', 'Pella', 'Behemoth'];
      return [
        comp(
          'bar',
          'chrome',
          'chrome',
          'bar',
          0,
          bar(c, 'Plot · ops', `${code(c, 'SEC')} · T+${n2(Math.floor(c.rnd() * 24))}:${n2(Math.floor(c.rnd() * 60))}`),
          { edge: 'top' },
        ),
        forgeSlot(c, 'plot', 'hero', 'hero', 0.42, { wrap: (h) => `<div class="fx-center">${h}</div>` }),
        comp(
          'ro',
          'secondary',
          'radar',
          'ro',
          0.15,
          `<div class="fx-col"><fui-radar blips="${4 + Math.floor(c.rnd() * 10)}" seed="${esc(c.seed)}" style="--fui-radar-size:15cqw"></fui-radar>${readout('Contacts', n2(3 + Math.floor(c.rnd() * 12)))}${readout('Range', (c.rnd() * 9).toFixed(2), 'AU')}${more(c, 'ro', (m) => cellmap(m, 'Coverage') + spark(m, 'Noise', 'dB', { lo: -90, hi: -20 }))}</div>`,
          { label: 'Sweep' },
        ),
        comp(
          'list',
          'readout',
          'contacts',
          'list',
          0.1,
          `${c.detail > 1 ? '<div class="fx-col">' : ''}<ul class="fx-list">${lines(c, ships, 6)
            .map((s, i) => `<li><span>${n2(i + 1)}</span>${esc(s)}<b>${(c.rnd() * 900).toFixed(0)}k</b></li>`)
            .join(
              '',
            )}</ul>${more(c, 'list', (m) => spark(m, 'Closing', 'km/s', { hi: 12 }) + meters(m, [['PDC'], ['Rail'], ['Tubes']]))}${c.detail > 1 ? '</div>' : ''}`,
          { label: 'Contacts' },
        ),
        comp(
          'foot',
          'chrome',
          'chrome',
          'foot',
          0,
          `<fui-ticker items="${attrJSON(['Burn in ' + Math.floor(c.rnd() * 90) + 's', 'Torpedo lock clear', 'Comms window open', 'Ring gate transit queued'])}"></fui-ticker>`,
          { edge: 'bottom' },
        ),
      ];
    },
  },
  wrist: {
    name: 'Wrist device',
    kind: 'Everyday',
    density: 0.55,
    folds: [4, 12],
    theme: 'ink',
    atmos: 'none',
    weights: {
      bands: {
        ticks: 4,
        scale: 2,
        strokes: 3,
        digits: 1,
        rule: 3,
        segments: 1,
        cells: 0.5,
        sectors: 1,
        lattice: 0,
        beads: 1,
        medallions: 1,
      },
      cores: { readout: 4, hex: 1, target: 0, star: 0, iris: 0 },
    },
    refs: [
      {
        t: 'Smartwatch faces and complications (Apple Watch, Wear OS)',
        u: 'https://developer.apple.com/design/human-interface-guidelines/complications',
        why: 'One round face with the time, small rings around it for activity, weather and the next event.',
      },
    ],
    note: 'An everyday watch: the face is the hero, three complications sit below it at a quarter size or less, the day\u2019s readouts to the side.',
    allow: ['forge', 'clock', 'readout', 'chrome'],
    grid: {
      cols: '1fr 1.2fr 1fr',
      rows: 'auto 1fr auto auto',
      areas: '"bar bar bar" "l hero r" "c1 c2 c3" "foot foot foot"',
    },
    build(c) {
      const cx = (id, label, val, unit) =>
        forgeSlot(c, id, 'readout', id, 0.07, {
          density: 0.3,
          wrap: (h) => `<div class="fx-col sm">${h}${readout(label, val, unit)}</div>`,
        });
      return [
        comp(
          'bar',
          'chrome',
          'chrome',
          'bar',
          0,
          bar(
            c,
            'Today',
            pick(c.rnd, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']) + ' ' + n2(1 + Math.floor(c.rnd() * 28)),
          ),
          { edge: 'top' },
        ),
        forgeSlot(c, 'face', 'hero', 'hero', 0.32, { wrap: (h) => `<div class="fx-center">${h}</div>` }),
        comp(
          'l',
          'readout',
          'clock',
          'l',
          0.07,
          `<div class="fx-col"><fui-clock tz="America/New_York" label="NYC"></fui-clock><fui-clock tz="Asia/Singapore" label="SIN"></fui-clock>${more(c, 'l', (m) => spark(m, 'Pulse', '', { lo: 54, hi: 130 }) + cellmap(m, 'Daylight') + meters(m, [['Stand'], ['Sleep'], ['Move']]))}</div>`,
          { label: 'Clocks' },
        ),
        comp(
          'r',
          'readout',
          'readout',
          'r',
          0.07,
          `<div class="fx-col">${readout('Next', pick(c.rnd, ['Studio crit', 'Lab sync', 'Thesis review', 'Coffee w/ M.']), n2(9 + Math.floor(c.rnd() * 9)) + ':00')}${readout('Weather', Math.floor(-2 + c.rnd() * 14), '°C')}${more(
            c,
            'r',
            (m) =>
              cellmap(m, 'Day booked') +
              table(m, [
                ['10:30', 'Studio'],
                ['13:00', 'Lunch'],
                ['16:15', 'Call'],
              ]),
          )}</div>`,
          { label: 'Day' },
        ),
        cx('c1', 'Move', Math.floor(200 + c.rnd() * 500), 'kcal'),
        cx('c2', 'Steps', Math.floor(2 + c.rnd() * 12) + 'k'),
        cx('c3', 'Focus', Math.floor(c.rnd() * 5) + 'h'),
        comp('foot', 'chrome', 'chrome', 'foot', 0, `<fui-tick-row count="61" major="5"></fui-tick-row>`, {
          edge: 'bottom',
        }),
      ];
    },
  },
  transit: {
    name: 'Car dashboard',
    kind: 'Everyday',
    density: 0.45,
    folds: [4, 8, 12],
    theme: 'night',
    atmos: 'none',
    weights: {
      bands: {
        strokes: 4,
        scale: 3,
        ticks: 4,
        rule: 3,
        segments: 2,
        brackets: 1,
        cells: 0,
        digits: 0,
        sectors: 0,
        lattice: 0,
        medallions: 0,
        beads: 1,
      },
      cores: { readout: 5, hex: 1, target: 0, star: 0, iris: 0 },
    },
    refs: [
      {
        t: 'EV instrument clusters (Kia EV6 owner\u2019s manual)',
        u: 'https://www.kia.com/content/dam/kia2/in/en/content/ev6-manual/topics/chapter5_15.html',
        why: 'Everyday cousin of the cockpit: one big speed dial, a smaller energy gauge, the route in the middle, gear on the foot.',
      },
    ],
    note: 'A driver\u2019s cluster: speed is the hero on the left of centre, energy at half size on the right, the route and next turn between them, the gear on the foot.',
    allow: ['forge', 'readout', 'route', 'chrome'],
    grid: {
      cols: '1.25fr 1fr 1fr',
      rows: 'auto 1fr auto',
      areas: '"bar bar bar" "hero route energy" "foot foot foot"',
    },
    build(c) {
      const g = pick(c.rnd, ['P', 'R', 'N', 'D', 'D', 'D']);
      return [
        comp(
          'bar',
          'chrome',
          'chrome',
          'bar',
          0,
          bar(
            c,
            'Drive',
            `${Math.floor(c.rnd() * 30)}°C · ${n2(Math.floor(c.rnd() * 24))}:${n2(Math.floor(c.rnd() * 60))}`,
          ),
          { edge: 'top' },
        ),
        forgeSlot(c, 'speed', 'hero', 'hero', 0.32, {
          wrap: (h) => `<div class="fx-center">${h}${readout('km/h', Math.floor(c.rnd() * 130))}</div>`,
        }),
        comp(
          'route',
          'readout',
          'route',
          'route',
          0.08,
          `<div class="fx-route"><fui-tag>Next</fui-tag><h3>${esc(pick(c.rnd, ['Turn right', 'Keep left', 'Exit 14', 'Merge']))}</h3><p>${(c.rnd() * 3).toFixed(1)} km · ${esc(pick(c.rnd, ['Broadway', 'Canal St', 'FDR Dr', 'Atlantic Ave']))}</p><fui-chevrons count="6"></fui-chevrons>${more(
            c,
            'route',
            (m) =>
              table(m, [
                ['Canal St', `${(0.4 + m.rnd()).toFixed(1)} km`],
                ['Exit 14', `${(1.6 + m.rnd()).toFixed(1)} km`],
                ['Bridge', `${(2.8 + m.rnd() * 3).toFixed(1)} km`],
                ['Arrive', `${n2(8 + Math.floor(m.rnd() * 10))}:${n2(Math.floor(m.rnd() * 60))}`],
              ]) +
              spark(m, 'Grade', '%', { lo: -6, hi: 8 }) +
              cellmap(m, 'Traffic'),
          )}</div>`,
          { label: 'Route' },
        ),
        forgeSlot(c, 'energy', 'secondary', 'energy', 0.15, {
          density: 0.4,
          wrap: (h) =>
            `<div class="fx-col">${h}${readout('Battery', Math.floor(20 + c.rnd() * 80), '%')}${readout('Range', Math.floor(40 + c.rnd() * 300), 'km')}${more(c, 'energy', (m) => meters(m, [['Regen'], ['Motor'], ['Cabin']]) + spark(m, 'Draw', 'kW', { hi: 120 }))}</div>`,
        }),
        comp(
          'foot',
          'chrome',
          'chrome',
          'foot',
          0,
          `<div class="fx-gear">${['P', 'R', 'N', 'D'].map((x) => `<b ${x === g ? 'class="on"' : ''}>${x}</b>`).join('')}</div><fui-tick-row count="41" major="5"></fui-tick-row>`,
          { edge: 'bottom' },
        ),
      ];
    },
  },
  ground: {
    name: 'Drone ground station',
    kind: 'Everyday + game',
    density: 0.3,
    folds: [4, 8],
    theme: 'night',
    atmos: 'none',
    weights: {
      bands: {
        rule: 4,
        segments: 3,
        brackets: 3,
        ticks: 2,
        notches: 2,
        strokes: 1,
        cells: 0,
        digits: 0.5,
        sectors: 0,
        lattice: 0,
        beads: 0,
        medallions: 0,
        scale: 1,
        nodes: 1,
        chevrons: 1,
      },
      cores: { target: 2, triarc: 3, hex: 0, star: 0, iris: 0, readout: 0 },
      ornaments: { xarms: 3, arms: 1, dots: 1, ticks: 1, stems: 0 },
    },
    refs: [
      {
        t: 'Your HUD sheet (hud-scifi.svg): the drone telemetry panel',
        u: '',
        why: 'A chamfered console frame, boxed coordinates on top, speed and altitude in brackets either side, link and power gauges along the foot, one reticle in the middle.',
      },
    ],
    note: 'Pilot\u2019s ground station for a drone: the camera reticle is the hero inside a chamfered console, destination and timing boxed along the top, speed and altitude bracketed either side, link, fuel and engines on the foot.',
    allow: ['forge', 'readout', 'gauge', 'chrome', 'frame'],
    wide: '22cqw 1fr 22cqw',
    grid: { cols: '17cqw 1fr 17cqw', rows: 'auto 1fr auto', areas: '"top top top" "l hero r" "foot foot foot"' },
    build(c) {
      const lat = (c.rnd() * 160 - 80).toFixed(4),
        lon = (c.rnd() * 340 - 170).toFixed(4),
        hd = Math.floor(c.rnd() * 360),
        wd = Math.floor(c.rnd() * 360);
      return [
        ...(c.detail > 1 ? [] : [comp('frame', 'decor', 'frame', '1 / 1 / -1 / -1', 0, panel())]),
        comp(
          'top',
          'chrome',
          'chrome',
          'top',
          0,
          `<div class="fx-row">${box('Lat', lat)}${box('Long', lon)}</div><span class="fx-sp"></span><div class="fx-row">${box('Time to dest', `${n2(Math.floor(c.rnd() * 30))}:${n2(Math.floor(c.rnd() * 60))}.000`, 'min')}${box('Distance', (c.rnd() * 40000).toFixed(2), 'ft')}</div>`,
          { edge: 'top' },
        ),
        forgeSlot(c, 'cam', 'hero', 'hero', 0.36, { orn: ['xarms'], wrap: (h) => `<div class="fx-center">${h}</div>` }),
        comp(
          'l',
          'readout',
          'readout',
          'l',
          0.08,
          `<div class="fx-col"><div class="fx-pair">${miniCompass(hd)}<span>Heading ${n3(hd)}</span></div>${bracketRO('Ground speed', Math.floor(c.rnd() * 140), 'mph')}${more(
            c,
            'l',
            (m) =>
              meters(m, [['Rotor 1'], ['Rotor 2'], ['Rotor 3'], ['Rotor 4']]) +
              spark(m, 'Vibration', 'mm', { hi: 4 }) +
              table(
                m,
                ['Pitch', 'Roll', 'Yaw'].map((s) => [s, `${(m.rnd() * 8 - 4).toFixed(1)}°`]),
              ),
          )}</div>`,
          { label: 'Attitude' },
        ),
        comp(
          'r',
          'readout',
          'readout',
          'r',
          0.08,
          `<div class="fx-col"><div class="fx-pair">${windDial(wd)}<span>Wind ${Math.floor(c.rnd() * 40)} mph</span></div><div class="fx-row">${bracketRO('Altitude', Math.floor(200 + c.rnd() * 3000), 'ft')}${bracketRO('AGL', Math.floor(c.rnd() * 600), 'ft')}</div>${isoCube()}${more(c, 'r', (m) => spectrum(m, 'Link', 'MHz') + cellmap(m, 'Terrain') + meters(m, [['GPS'], ['Vision'], ['Lidar']]))}</div>`,
          { label: 'Position' },
        ),
        comp(
          'foot',
          'chrome',
          'gauge',
          'foot',
          0,
          `<div class="fx-row">${box('Ping', Math.floor(8 + c.rnd() * 60), 'ms')}${box('Down', (c.rnd() * 300).toFixed(2), 'Mbps')}${box('Up', (c.rnd() * 40).toFixed(2), 'Mbps')}</div>${ringGauge(0.2 + c.rnd() * 0.8, Math.floor(20 + c.rnd() * 80) + '%')}${bracketRO('Engine 01', Math.floor(6000 + c.rnd() * 1500))}${box('Motor rpm', Math.floor(6500 + c.rnd() * 1500))}${bracketRO('Engine 02', Math.floor(6000 + c.rnd() * 1500))}${ringGauge(0.5 + c.rnd() * 0.5, '48V')}`,
          { edge: 'bottom' },
        ),
      ];
    },
  },
};

/** What fui-dress should measure a slot as. A forged hero marks the instrument itself, not its cell. */
const mark = (s, names) =>
  s.role === 'hero'
    ? s.kind === 'image'
      ? ' data-fui-hero="flat"'
      : ''
    : s.role === 'chrome'
      ? ' data-fui-bar'
      : s.role === 'decor'
        ? ''
        : ` data-fui-panel="${esc(s.label ?? names[s.id] ?? '')}"`;

/** Compose one screen. Options: records (for the archive), base (path prefix to the library root, for images), fold, detail (1 to 3, default 3). */
export function compose(context, seed, o = {}) {
  const ctx = CONTEXTS[context] || CONTEXTS.archive,
    rnd = rng(hash(`${context}|${seed}`));
  const fold = FOLDS.includes(+o.fold) && ctx.folds.includes(+o.fold) ? +o.fold : pick(rnd, ctx.folds);
  const detail = Math.min(3, Math.max(1, Math.round(+o.detail || 3)));
  const c = { ctx, detail, seed: String(seed), rnd, fold, records: o.records || [], base: o.base ?? '../' };
  const slots = ctx.build(c);
  const names = { focus: 'Focus', spd: 'Speed', alt: 'Altitude', energy: 'Energy' };
  const cols = ((detail > 1 && ctx.wide) || ctx.grid.cols).replace(/([\d.]+)fr/g, 'minmax(0,$1fr)'),
    rows = ctx.grid.rows.replace(/([\d.]+)fr/g, 'minmax(0,$1fr)');
  const html =
    `<div class="fx-screen fx-${context}${ctx.crt ? ' fx-crt' : ''} fx-d${detail}" style="grid-template-columns:${cols};grid-template-rows:${rows};grid-template-areas:${esc(ctx.grid.areas)}">${detail > 1 ? `<fui-dress seed="${esc(seed)}" detail="${detail}"></fui-dress>` : ''}` +
    slots
      .map(
        (s) =>
          `<div class="fx-slot fx-${s.role}${s.role === 'hero' ? '' : detail > 1 && (s.role === 'secondary' || s.role === 'chrome') ? ' fx-sup' : ' fx-mute'}" data-slot="${s.id}"${detail > 1 ? mark(s, names) : ''} style="grid-area:${s.area}">${s.html}</div>`,
      )
      .join('') +
    '</div>';
  const plan = {
    context,
    name: ctx.name,
    seed: String(seed),
    fold,
    theme: ctx.theme,
    atmos: ctx.atmos,
    allow: ctx.allow,
    detail,
    slots: slots.map(({ html: _h, ...s }) => s),
  };
  return { html, plan };
}
