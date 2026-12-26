/**
 * A preset is a named pairing of a theme and atmospheres. The 20 Blade Runner variant pages of the Fragments ladder
 * are one scene in different pairings like these; the pairings below are approximations of the picked ones.
 */
import './atmospheres/atmosphere.js';

export const presets = {
  ink: { theme: 'ink', atmospheres: ['grain', 'ink'], summary: 'Graphite on paper. The Memory Archive look.' },
  noir: { theme: 'night', atmospheres: ['rain', 'grain', 'scan'], summary: 'Night ink with rain and film grain.' },
  'sodium-rain': {
    theme: 'sodium',
    atmospheres: ['rain', 'grain', 'scan'],
    summary: 'Amber instruments through rain.',
  },
  'golden-hour': { theme: 'sodium', atmospheres: ['dust', 'sweep'], summary: 'Warm dust and a slow sweep.' },
  blueprint: {
    theme: 'blueprint',
    atmospheres: ['grain'],
    summary: 'White line work on black, as on a technical sheet.',
  },
  gilt: { theme: 'gold', atmospheres: ['dust', 'grain'], summary: 'Gilt lines on umber with drifting dust.' },
  furnace: {
    theme: 'ember',
    atmospheres: ['grain'],
    summary: 'Molten orange and red on black. The cinema triptych look.',
  },
  brassworks: { theme: 'brass', atmospheres: ['dust', 'grain'], summary: 'Amber glass and brass with slow dust.' },
  'cold-steel': { theme: 'steel', atmospheres: ['grain'], summary: 'White on blue-black. The deep rotor look.' },
  hologram: { theme: 'night', atmospheres: ['scan', 'sweep'], summary: 'Scanlines and a sweeping band.' },
};

/** applyPreset(el, 'noir') sets the theme on el and replaces its atmosphere layers. Atmospheres go into [data-fui-atmos-host] inside el, or el itself. */
export function applyPreset(el, name) {
  const p = presets[name];
  if (!p) throw new Error('Unknown preset: ' + name);
  el.setAttribute('data-fui-theme', p.theme);
  const host = el.querySelector('[data-fui-atmos-host]') || el;
  host.querySelectorAll(':scope>fui-atmosphere[data-preset]').forEach((n) => n.remove());
  for (const kind of p.atmospheres) {
    const a = document.createElement('fui-atmosphere');
    a.setAttribute('kind', kind);
    a.setAttribute('data-preset', name);
    host.append(a);
  }
  return p;
}
