# Adopting the library

## In the portfolio site (portfolio-2027)

Plain web components work in any stack, so the site can use them as they are.

```html
<link rel="stylesheet" href="/fui/src/tokens/themes/all.css">
<script type="module" src="/fui/src/index.js"></script>
```

Vendor the folder (copy `src/`, `records/`, `assets/`) or add it as a git dependency and serve `src/` as static files.

If the site is React, wrap a component in a thin typed shim and keep the logic here:

```tsx
export const Eye = (p: { seed?: string; view?: 'whole' | 'head' | 'core' }) => <fui-eye {...p} />;
```

(Add `declare namespace JSX { interface IntrinsicElements { 'fui-eye': any } }` once.)

## Records

`records/projects.json` is the single source of project facts. The portfolio, the scenes and any artifact read the same file, so a title or a link is edited once. Fields: `code`, `title`, `org`, `year`, `cat`, `role`, `big`, `bigL`, `line`, `tags`, optional `url`, and `tier` (`secondary` for the eight in the ladder). The six hero projects (`tier: "hero"`) are in `records/heroes.json`; `records/all.json` holds both tiers, and `fui-hybrid` reads it.

## Regenerating the artifacts from the library

A library-built artifact is one HTML file that inlines the modules it uses:

1. Choose the scene and preset (for example `fui-iris-read` with `sodium-rain`).
2. Bundle `src/` into one file (any bundler, or concatenate the module graph).
   The 3D machines load their models with `import()` and read `assets/` by relative path, so publish them as files beside the page instead of inlining them.
3. Inline `tokens.css`, the chosen theme, and the records JSON.
4. Publish the single `index.html`.

The 20 Blade Runner pages become the `presets` list instead of 20 files.

## Moving to the shared controls

Nothing breaks: old names work and say so once in the console. The list is at the end of [COMPONENTS.md](COMPONENTS.md#old-names). Two things to know:

- `value` is now always 0 to 1. Dials that took a notch number in `value` take it in `index`.
- `fui-change` is one event for everything a person does. The older `fui-input`, `fui-select` and `fui-step` are still sent.

## Where each existing artifact went

| Artifact | In the library |
| --- | --- |
| HUD Forge component kit | marks, instruments (`fui-reticle`, `fui-pitch-scale`), blocks |
| Memory orb variants | `fui-orb`, `fui-dial`, `fui-record-sheet`, `fui-adjust-panel` |
| Memory Archive with fragments | `fui-archive-hero`, `fui-proof-tile`, `fui-ticker`, `fui-clock`, `fui-index-list`, `fui-fragments-ladder` |
| Fragments ladder | `fui-fragments-ladder` |
| Blade Runner variants | `fui-atmosphere` and `presets` |
| Emblem wrap | `fui-memory-archive preset="wreath"`, `crown`, `housing`; `fui-emblem-frame` |
| Emblem orb | `fui-orb texture="emblem"` |
| Memory Archive: six-orb gimbal | `fui-memory-archive preset="six"` |
| Memory Archive: relic reticle (gimbal version) | `fui-gimbal`, `fui-memory-archive`, `fui-bezel`, `fui-knob`, `fui-toggle`, `fui-key` |
| Memory Archive: gyroscope opening | `demos/gimbal.html` |
| Orbital Iris Core and Gripper Claw sheets | `fui-blueprint` |
| Fragments ladder: Iris | `fui-iris-read`; its flat iris was replaced by `fui-eye` |
| Bone gimbal eye | `fui-eye` |
| Spine unlock | `fui-spine` |
| Plated disc | `fui-plated-disc` |
| Seraph reliquary | `fui-reliquary` |
| Memory rotor, Deep rotor | `fui-memory-rotor` (`core="hub"` for the well alone) |
| Forge gimbal | `fui-forge-gimbal` |
| Winged relic, Living relic | not in the library (removed 24 December 2026); they stay as artifacts |
| Koi aquarium | `fui-aquarium` |
| Armoured rotor, Brass rotor | `fui-armoured-rotor`, `fui-brass-rotor` |
| Clockwork memory orb, Hex memory orb | `fui-clockwork-orb`, `fui-hex-orb` |

## Ported from the artifacts

- Hero records: `records/heroes.json` and `records/all.json`, with photos and video in `assets/media/`.
- Hybrid scene: `fui-hybrid` (reticle-framed orb for the six hero projects, then the ladder).
- Ink wash: `fui-atmosphere kind="ink"` plus `data-fui-ink` on an ancestor to print photographs as greyscale ink.

Still not ported: the original archive's WebGL halo shader and its proof bento beyond `fui-proof-tile`.

## Re-made from interactions_library

Twelve pieces are written afresh from the studies in `issacting93/interactions_library`, using this library's tokens and themes: `fui-geared-reticle`, `fui-dial look="strata"` (first `fui-cyberpunk-dial`), `fui-signal-wheel`, `fui-radar`, `fui-heading-tape`, `fui-compass`, `fui-frame`, `fui-badge`, `fui-aperture`, `fui-halo`, `fui-karbandi`. They keep the idea and behaviour of each study, not its code. See `demos/instruments.html`.
