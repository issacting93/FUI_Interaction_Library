/**
 * What the Memory Archive can be made of, as plain data. A slot holds one choice; a layer is on or off.
 * The settings panel, the presets, the link and the scene all read this file, so a new choice is added here first.
 */
export const SLOTS = {
  orb: { label: 'Orb', options: { glass: 'Glass', glyph: 'Glyph', emblem: 'Emblem' } },
  frame: {
    label: 'Frame',
    options: {
      gimbal: 'Gimbal',
      relic: 'Relic',
      reticle: 'Reticle',
      halo: 'Halo',
      wreath: 'Wreath',
      crown: 'Crown',
      housing: 'Housing',
      none: 'None',
    },
  },
  nav: { label: 'Navigation', options: { ring: 'Ring', orbs: 'Orbs', ladder: 'Ladder', dial: 'Year dial' } },
  look: { label: 'Look', options: { white: 'White', ink: 'Ink', red: 'Red' } },
};
export const LAYERS = {
  hardware: 'Hardware',
  readouts: 'Readouts',
  background: 'Background',
  intro: 'Opening',
  list: 'Index',
  fragments: 'Fragments',
};
/** Each look is a theme. The gimbal is drawn as bare lines in the white one. */
export const LOOKS = { white: 'blueprint', ink: 'ink', red: 'red' };

const quiet = { hardware: 'off', background: 'off' };
/** The preset a page opens with when none is named. */
export const DEFAULT = 'relic';
/** Named sets of choices. Anything a preset leaves out comes from `gimbal`. */
export const ARCHIVES = {
  gimbal: {
    orb: 'glass',
    frame: 'gimbal',
    nav: 'ring',
    look: 'white',
    hardware: 'on',
    readouts: 'on',
    background: 'on',
    intro: 'on',
    list: 'on',
    fragments: 'off',
  },
  six: { nav: 'orbs' },
  relic: { frame: 'relic', look: 'red', hardware: 'off' },
  halo: { frame: 'halo', look: 'ink' },
  reticle: { orb: 'glyph', frame: 'reticle', look: 'ink', ...quiet },
  ladder: { orb: 'glyph', frame: 'reticle', nav: 'ladder', look: 'ink', ...quiet },
  hybrid: { orb: 'glyph', frame: 'reticle', look: 'ink', ...quiet, list: 'off', fragments: 'on' },
  wreath: { frame: 'wreath', nav: 'dial', look: 'ink', ...quiet },
  crown: { frame: 'crown', nav: 'dial', look: 'ink', ...quiet },
  housing: { frame: 'housing', look: 'ink', ...quiet },
  bare: { frame: 'none', ...quiet, readouts: 'off', list: 'off' },
};
export const KEYS = [...Object.keys(SLOTS), ...Object.keys(LAYERS)];
export const valid = (key, v) =>
  key === 'preset'
    ? v in ARCHIVES
    : key in SLOTS
      ? v in SLOTS[key].options
      : key in LAYERS && (v === 'on' || v === 'off');

/** Fill in every choice: the base, then the preset, then what was set by hand. Unknown values are ignored. */
export function resolve(given = {}) {
  const preset = valid('preset', given.preset) ? given.preset : DEFAULT,
    out = { ...ARCHIVES.gimbal, ...ARCHIVES[preset], preset };
  for (const k of KEYS) if (valid(k, given[k])) out[k] = given[k];
  return out;
}
/** The shortest link that gives these choices back: the preset, then only what differs from it. */
export function toQuery(choices) {
  const base = resolve({ preset: choices.preset }),
    q = new URLSearchParams();
  if (choices.preset !== DEFAULT) q.set('preset', choices.preset);
  for (const k of KEYS) if (choices[k] !== base[k]) q.set(k, choices[k]);
  return q.toString();
}
/** The choices named in a link. Anything it does not recognise is left out. */
export function fromQuery(search) {
  const q = new URLSearchParams(search),
    out = {};
  for (const k of ['preset', ...KEYS]) if (valid(k, q.get(k))) out[k] = q.get(k);
  return out;
}
