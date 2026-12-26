# Theming

A theme is one attribute on any element. Everything inside follows it, including canvas and WebGL pieces.

```html
<body data-fui-theme="ink">
  <fui-orb seed="ECO"></fui-orb>
  <section data-fui-theme="night">   <!-- scoped: a different theme for this part -->
    <fui-orb seed="AROMA"></fui-orb>
  </section>
</body>
```

```js
import { setTheme } from 'fui/src/core/index.js';
setTheme('sodium');                          // whole page
setTheme('night', document.querySelector('#hero'));   // one element
```

## Three tiers of tokens

Components use only the **semantic** tier, which is what makes themes interchangeable.

| Tier | Example | Set by |
| --- | --- | --- |
| Palette | `--fui-paper-100`, `--fui-red-500` | the library, once, in `tokens.css` |
| Semantic | `--fui-surface`, `--fui-ink`, `--fui-signal`, `--fui-line`, `--fui-dim` | each theme maps these to palette values |
| Component | `--fui-eye-size`, `--fui-reticle-width`, `--fui-dial-size` | defaults to a size or a semantic token; override per piece |

Semantic tokens every theme must define (`src/tokens/tokens.json`, enforced by `npm test`):

| Token | Used for |
| --- | --- |
| `surface`, `panel` | page and card backgrounds |
| `ink`, `dim`, `line` | text and line art, quiet text, hairlines |
| `signal` | the lead accent: the one live thing, on the hero only |
| `signal-2` | the support accent: current readings, and leaders from panels to the hero |
| `signal-3` | the third accent: limits and status lights |
| `alert` | what the accents become when `state="alert"` |
| `plate` | how strongly a toned plate shows behind a panel (0 to 1, used as an opacity) |
| `metal-dark`, `metal-light` | the two ends of the machined metal on the bezel, knob, toggle and key; dark stays dark on paper too |
| `glass-edge`, `glass-shine`, `glass-chroma` | the glass sphere: rim colour, highlight strength, colour fringing (0 is greyscale) |
| `grain-opacity`, `grain-blend`, `scanline-opacity` | texture layers |

Other token groups: type roles (`--fui-font-display`, `-numeral`, `-mono`, `-aside`), stroke weights (`--fui-stroke-hair`, `-regular`, `-heavy`) and motion (`--fui-moving-ms`, `--fui-scan-ms`, `--fui-motion-speed`).

## Canvas and WebGL read tokens too

Pieces that draw into a canvas call `tokens(el, {ink: 'ink', panel: 'panel'})` from `core/theme.js`. It resolves the semantic colours for that element, and `FuiElement` redraws when any `data-fui-theme` attribute changes. Nothing in a component hard-codes a colour, with one exception: the 3D machines (`fui-eye`, `fui-spine` and the rest) are bone, steel and glass in every theme. They sit on the theme's surface with a clear background, and their lights and orange accents take the theme's `signal` colour. `tint="own"` keeps the original accents. Their material is a separate choice: `finish="ceramic"` and `finish="carbon"` bring a green light of their own, and `tint="theme"` puts the theme's colour back. `finish="drawing"` uses only the theme's `ink`.

## State, intensity and rank

These change tokens on the one element, so SVG, CSS and canvas pieces all follow (`CONTRACT_CSS` in `src/core/contract.js`). `state="alert"` points the three accents at `--fui-alert`, `idle` at `--fui-dim`, and `intensity` mixes them toward `--fui-dim`. `rank` changes the stroke weights, and `quiet` also pales the ink and stops movement. `--fui-lead`, `--fui-lead-2` and `--fui-lead-3` hold the theme's own accents, so set `--fui-signal` in a theme and leave the `lead` ones alone.

## Add a theme

1. Copy `src/tokens/themes/ink.css` to `<name>.css` and change the values. Keep the selector `[data-fui-theme="<name>"]`.
2. Add the name to `themes` in `src/tokens/tokens.json` and an `@import` to `themes/all.css`.
3. Add it to `THEMES` in `gallery/gallery.js`, `demos/one-value.js` and `gallery/matrix.html`, and to the lists in `gallery/review.html` and `gallery/cinema.js`.
4. `npm test` confirms every semantic token is defined.

About 18 variables per theme. No component code changes.

## Atmospheres and presets

`<fui-atmosphere kind="rain">` adds an effect layer. It reads the theme for colour and defines none of its own. Put it inside any `position: relative` container, or let a scene host it (`[data-fui-atmos-host]`).

A preset is a named pairing:

```js
import { applyPreset } from 'fui/src/presets.js';
applyPreset(document.body, 'noir');    // night + rain + grain + scan
```

Presets live in `src/presets.js`. The 20 Blade Runner variants of the Fragments ladder were one scene in 20 pairings; the five presets here approximate the ones that were picked.
