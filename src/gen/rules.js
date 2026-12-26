/**
 * Guardrails, taken from the library as it is today. Three levels:
 *   micro  - inside one generated piece (a forge spec)
 *   macro  - how pieces sit on one screen (a screen plan from compose())
 *   visual - the look, held by tokens and CSS, checked on the generated markup
 * The generators are written to obey these; checkSpec and checkScreen confirm it, so a
 * change to a part or a context that breaks a rule shows up in the generator page and in tests.
 */
import { FOLDS, DENSE, BAND_BUDGET } from './forge.js';
import { MASS } from './parts.js';

export const RULES = [
  // micro: what blade-ring, luopan, range-ring and dial have in common
  {
    id: 'R1',
    level: 'micro',
    rule: 'Symmetry',
    text: 'Every band repeats a whole number of times round the circle, set by one fold (4, 6, 8 or 12). Nothing is placed off the fold.',
    from: 'blade-ring, emblem, wing-reticle (all drawn on a centre line and mirrored)',
  },
  {
    id: 'R2',
    level: 'micro',
    rule: 'One lead accent',
    text: 'One item in one band carries the lead accent (signal). From detail 2 a piece may also use the support accent (signal-2) for small marks: a dot, a short arc. Never a second area of colour.',
    from: 'chevrons (last one red), blade-ring (one lit cell), range-ring',
  },
  {
    id: 'R3',
    level: 'micro',
    rule: 'Busy, then quiet',
    text: 'Two busy bands (cells, digits, plates, lattices, strokes, beads, scales) never touch; a rule, ticks or arcs sit between.',
    from: 'blade-ring band order, luopan plate',
  },
  {
    id: 'R4',
    level: 'micro',
    rule: 'Band budget',
    text: 'At most ten bands at detail 1, twelve at 2, fourteen at 3. Density changes the gaps and the count, never the stroke weight.',
    from: 'halo, dial',
  },
  {
    id: 'R5',
    level: 'micro',
    rule: 'Clear centre',
    text: 'The core keeps at least 40 units of 400, so a number, an orb or an iris can sit there.',
    from: 'halo (centre stays clear for an object), relic-reticle around the orb',
  },
  {
    id: 'R14',
    level: 'micro',
    rule: 'Tone and weight',
    text: 'From detail 2, every piece has at least one band with mass (blocks, slabs, planes, a stepped trace or a dot matrix), so it never reads as one uniform hairline.',
    from: 'quality bar, check 2',
  },
  // macro: what the six hand-made compositions have in common
  {
    id: 'R6',
    level: 'macro',
    rule: 'One hero',
    text: 'Every screen has exactly one hero. It is the largest thing and sits on the screen\u2019s main axis.',
    from: 'compositions 01, 03, 05: one centred stack (reticle around orb; iris, aperture, pitch scale)',
  },
  {
    id: 'R7',
    level: 'macro',
    rule: 'Hierarchy',
    text: 'Secondary instruments are at most half the hero\u2019s size; readouts at most a quarter.',
    from: 'compositions 01 (reticle 52% wide, orb 19%) and 05 (reticle 34%, secondaries 16-20%, about 0.6, rounded down to half)',
  },
  {
    id: 'R8',
    level: 'macro',
    rule: 'Accents have ranks',
    text: 'The lead accent (signal) belongs to the hero alone. The support accent (signal-2) marks live readings and the leaders that tie panels to the hero. The third (signal-3) is only for limits and status lights. At detail 1 everything but the hero is ink.',
    from: 'the compositions, which use signal in a few small places; widened at Zac\u2019s request for richer screens',
  },
  {
    id: 'R9',
    level: 'macro',
    rule: 'One family',
    text: 'All generated pieces on a screen share one fold, so they read as one instrument set.',
    from: 'telemetry wall (four identical frames) and proof wall (one container repeated)',
  },
  {
    id: 'R10',
    level: 'macro',
    rule: 'Chrome on the edges',
    text: 'Bars, tickers and tapes sit only on the top or bottom edge; the middle belongs to content.',
    from: 'compositions 01, 02, 03: tag and tick-row bar on top, heading tape or chevrons on the foot',
  },
  {
    id: 'R11',
    level: 'macro',
    rule: 'Fits the context',
    text: 'A context only uses the slot kinds it allows (an archive inspector has an image and an index; a visor has no list).',
    from: 'the seven contexts',
  },
  // visual: the "our style" note in the library memory
  {
    id: 'R12',
    level: 'visual',
    rule: 'Tokens only',
    text: 'Colour comes from theme tokens (ink, surface, signal, line, dim). No hex colours, no gradients in generated markup.',
    from: 'tokens.css, blade-ring rewrite ("flat tokens, hairlines, one accent, quiet")',
  },
  {
    id: 'R13',
    level: 'visual',
    rule: 'Mono labels',
    text: 'Labels are mono, uppercase and letterspaced; one display face for headings, one numeral face for big figures.',
    from: 'tag, record-sheet, frame labels',
  },
];
const R = Object.fromEntries(RULES.map((r) => [r.id, r]));
const res = (id, pass, note = '') => ({ ...R[id], pass, note });

/** Check one forge spec against the micro rules. */
export function checkSpec(spec) {
  const b = spec.bands;
  let overlap = false,
    dense = '';
  for (let i = 1; i < b.length; i++) {
    if (b[i].r0 < b[i - 1].r1) overlap = true;
    if (DENSE.includes(b[i].p) && DENSE.includes(b[i - 1].p)) dense = `${b[i - 1].p} next to ${b[i].p}`;
  }
  return [
    res('R1', FOLDS.includes(spec.fold), `${spec.fold}-fold`),
    res('R2', Number.isInteger(spec.lit), spec.lit >= 0 ? `band ${spec.lit} (${b[spec.lit]?.p})` : 'core dot'),
    res('R3', !dense, dense || 'alternates'),
    res(
      'R4',
      b.length <= BAND_BUDGET[spec.detail || 1] && !overlap,
      `${b.length} bands${overlap ? ', overlapping' : ''}`,
    ),
    res(
      'R14',
      (spec.detail || 1) < 2 || b.some((x) => MASS.includes(x.p)),
      (spec.detail || 1) < 2
        ? 'detail 1'
        : b
            .filter((x) => MASS.includes(x.p))
            .map((x) => x.p)
            .join(', ') || 'none',
    ),
    res('R5', spec.core.r >= 40 && (!b.length || b[0].r0 > spec.core.r), `core ${spec.core.r}`),
  ];
}

/** Check a screen plan (from compose) against the macro and visual rules. */
export function checkScreen(plan, html = '') {
  const s = plan.slots,
    heroes = s.filter((x) => x.role === 'hero'),
    hero = heroes[0];
  const big = s.filter((x) => x.role === 'secondary' && hero && x.size > hero.size * 0.5 + 1e-6);
  const rd = s.filter((x) => x.role === 'readout' && hero && x.size > hero.size * 0.25 + 1e-6);
  const loud = s.filter((x) => x.accent && x.role !== 'hero');
  // every slot but the hero must remap the lead accent: to the support accent (fx-sup) or to ink (fx-mute)
  const leak = (html.match(/<div class="fx-slot[^"]*"/g) || []).filter((x) => !/fx-hero|fx-mute|fx-sup/.test(x)).length;
  const folds = new Set(s.filter((x) => x.spec).map((x) => x.spec.fold));
  const chrome = s.filter((x) => x.role === 'chrome' && !['top', 'bottom'].includes(x.edge));
  const foreign = s.filter((x) => !plan.allow.includes(x.kind));
  const hex =
    (html.match(/#[0-9a-f]{3,8}\b(?![^<]*>)/gi) || []).length +
    (html.match(/style="[^"]*#[0-9a-f]{3,8}/gi) || []).length +
    (html.match(/gradient\(/g) || []).length;
  const fonts = (html.match(/font-family\s*:/g) || []).length;
  return [
    res('R6', heroes.length === 1, `${heroes.length} hero`),
    res(
      'R7',
      !big.length && !rd.length,
      big.length || rd.length
        ? [...big, ...rd].map((x) => x.id).join(', ') + ' too large'
        : `hero ${Math.round((hero?.size || 0) * 100)}% wide`,
    ),
    res(
      'R8',
      !loud.length && !leak,
      loud.length
        ? loud.map((x) => x.id).join(', ') + ' also accented'
        : leak
          ? `${leak} slots keep the lead accent`
          : 'lead on hero only',
    ),
    res('R9', folds.size <= 1, folds.size ? `${[...folds][0]}-fold` : 'no generated pieces'),
    res('R10', !chrome.length, chrome.length ? chrome.map((x) => x.id).join(', ') + ' off the edge' : 'edges only'),
    res('R11', !foreign.length, foreign.length ? foreign.map((x) => x.kind).join(', ') + ' not allowed' : plan.context),
    res('R12', !hex, hex ? `${hex} raw colours` : 'tokens'),
    res('R13', !fonts, fonts ? 'inline font-family' : 'theme faces'),
  ];
}
