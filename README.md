# FUI Interaction Library

Framework-free web components for futuristic UI: marks, instruments, objects, blocks, scenes and atmospheres, themed with CSS variables. Built from the portfolio artifacts (HUD Forge kit, Memory orb, Memory Archive, Fragments ladder, Iris), so every piece here has been used in a real page.

- 59 components, plain ES modules, no build step, no dependencies.
- Seven themes (Ink, Night ink, Sodium, Gold, Ember, Brass, Steel). A theme is one attribute.
- Use one small piece or a whole scene with the same three lines.
- Every component describes itself (`meta`), so the gallery and the adjust panel build their controls automatically.

## Cinema: film-title screens

`gallery/cinema.html` is a studio for dense, lit, film-title HUDs: pick a look, reroll the screen, lock the plates you like, and save a 4K PNG or a layered SVG.

```html
<fui-cinema seed="E-04" panels="survey,specimen,reactor"></fui-cinema>          <!-- three plates -->
<fui-cinema layout="rotor" seed="R7"></fui-cinema>                              <!-- the deep machine, full bleed -->
```

- **Plates** (`src/gen/cinema.js`): six 640 x 1080 compositions: survey, specimen, reactor, eclipse, chrono, optics. A plate fixes the layout and what leads; the seed picks the machines, data and codes. `cinema(seed, { layout, panels })` returns the markup and a plan; `rerollPanel(plan, i, seed, kind)` changes one plate. Name a plate's own seed with `survey:A1`.
- **Parts**: `fui-stencil` (display type), `fui-rail`, `fui-node`, `fui-data-block`, `fui-bar-stack`, `fui-lattice` (dots, grids, contours), `fui-fan`, `fui-chrono`, `fui-constellation`, `fui-waveform`, `fui-eclipse`, `fui-rotor` and `fui-lens`. Lettering is drawn as strokes (`src/gen/stroke-font.js`), so it needs no font and exports as paths.
- **Holograms**: `<fui-holo model="hauler|talon|reactor|turbine|optic|chart">` are lit 3D models built in code from a seed. All of them share one WebGL context, so a page can hold many.
- **Looks**: `ember`, `brass` and `steel` were made for these screens. Every other theme works too.
- **Saving** (`src/core/export.js`): `toSVG(el)` and `await toCanvas(el, { scale: 2, film: true })` save anything drawn in SVG or canvas. The film finish (`src/core/finish.js`) adds bloom, colour fringing, soft corners and grain.

```sh
npm run render -- --cinema --panels=survey,specimen,reactor --theme=ember --seed=E-04 --finish=film
npm run render -- --cinema=rotor --theme=steel --seed=R7 --finish=film
```

## Procedural FUI (the forge)

`gallery/forge.html` generates new designs from the parts already here, in three layers:

- **Contexts** (`src/gen/compose.js`): macro structure. Eight situations, each with references, a grid and the slot kinds it allows: Archive inspector (Blade Runner's Esper), CRT scan dashboard (Alien, Alien: Isolation), Scan visor (Metroid Prime), Flight HUD (Oblivion), Tactical table (The Expanse), Wrist device and Car dashboard (everyday), and Drone ground station (from a HUD sheet Zac sent). `compose('crt', 'NOS-04')` returns a screen and its plan.
- **Forge** (`src/gen/forge.js`, `src/gen/parts.js`, `<fui-forge>`): micro structure. New radial instruments from 20 bands, 8 cores and 7 ornaments lifted from existing components (blade-ring, range-ring, luopan, karbandi, aperture, dial and others). `forgeSpec(seed)`, `reroll(spec, seed, { lock })`, `forgeSVG(spec)`.
- **Rules** (`src/gen/rules.js`): 14 guardrails read off today's components and compositions (one fold, ranked accents, tone and weight, busy then quiet, one hero, size hierarchy, chrome on the edges, tokens only). `checkSpec` and `checkScreen` confirm every result; `npm test` runs them over many seeds.

- **Dressing** (`src/gen/dress.js`, `<fui-dress>`): the structure behind a screen. It measures the panels and the hero, then draws plates, a beaded trace, leaders and field detail that fit them. It works on hand-made layouts too: mark the parts with `data-fui-hero`, `data-fui-panel="Label"` and `data-fui-bar`.
- **Data modules** (`src/gen/modules.js`): sparkline, meters, spectrum, cell map, tape and table, for filling a panel. Their CSS is `gallery/modules.css`.

The same seed always gives the same design.

### Detail

`detail` sets how much is drawn. The data on a screen stays the same at every level.

| Detail | What you get |
| --- | --- |
| 1 | Hairlines, one accent, no backdrop. The original look, and the default for `<fui-forge>`. |
| 2 | Bands with mass, panel plates, leaders, data modules, ranked accents. |
| 3 | Tighter bands, and field detail where the screen is empty. The default for `compose()`. |

### Save a screen as an image

```sh
npm run render -- --ctx=visor --seed=ARC-01                  # 3840 x 2160 PNG in renders/
npm run render -- --all --seed=ARC-01 --finish=film          # all eight, with the film finish
npm run render -- --ctx=crt --detail=2 --theme=gold --scale=3
```

`--finish=film` adds colour fringing toward the edges, a soft bloom, softer corners and grain. `--fringe=0` turns the fringing off. It needs Chrome or Chromium; set `CHROME=/path/to/chrome` if it is not found. The Render image button on the forge page opens the same view.

## Try it

```sh
npm run serve        # then open http://localhost:8080/gallery/
npm test             # static checks: themes, tokens, component meta, records
```

`gallery/` has every component with live controls and a copy button. `gallery/matrix.html` shows each piece in each theme side by side. `demos/` has the three scenes as full pages.

## Use it

```html
<link rel="stylesheet" href="fui/src/tokens/themes/all.css">
<script type="module" src="fui/src/index.js"></script>   <!-- everything; or import single files -->

<body data-fui-theme="ink">
  <fui-iris seed="ECO" pattern="fibre"></fui-iris>
</body>
```

Smaller pages import only what they use:

```html
<script type="module" src="fui/src/objects/iris.js"></script>
```

### One small piece

```html
<fui-iris seed="ECO" pattern="burst" pupil="0.3" follow></fui-iris>
<fui-tick-row count="41" major="5"></fui-tick-row>
```

### A composed piece

```html
<fui-reticle>
  <fui-iris seed="ECO"></fui-iris>
</fui-reticle>
```

### A whole scene

```html
<fui-iris-read src="records/projects.json" filter="tier:secondary" adjust></fui-iris-read>
```

Scenes take records from a `src` URL, a `records` JSON attribute, or `records="#id"` pointing at a `<script type="application/json">`. They fire `fui-step` as you scroll and `fui-select` when a record is picked.

### Just the logic

```js
import { scrollStage, seed, quiet, frame } from 'fui/src/core/index.js';
const rand = seed('ECO');          // the same numbers every time for this code
```

## The six layers

Each layer imports only from layers below it.

| Layer | What | Examples |
| --- | --- | --- |
| Tokens and themes | Colour, type, stroke, motion, texture as CSS variables | `tokens.css`, `themes/ink.css` |
| Core | Behaviour with no visuals | seed, shared animation loop, scroll stage, quiet states, theme helpers |
| Marks | Static SVG shapes | `fui-tick-row`, `fui-bracket`, `fui-crosshair`, `fui-chevrons`, `fui-tag` |
| Instruments | Marks arranged to show a value | `fui-reticle`, `fui-pitch-scale`, `fui-dial`, `fui-clock` |
| Objects | Rendered hero elements (canvas, WebGL) | `fui-iris`, `fui-orb`, `fui-holo`, `fui-rotor` |
| Blocks | Content layout | `fui-record-sheet`, `fui-caption`, `fui-proof-tile`, `fui-ticker`, `fui-index-list`, `fui-adjust-panel` |
| Scenes | Complete compositions fed by records | `fui-iris-read`, `fui-fragments-ladder`, `fui-archive-hero`, `fui-cinema` |
| Atmospheres | Effect layers over a scene | `fui-atmosphere` kinds: rain, dust, grain, scan, sweep |

Full prop tables: [docs/COMPONENTS.md](docs/COMPONENTS.md).

## Styles: three separate axes

| Axis | Changes | Values |
| --- | --- | --- |
| Theme | Colour, type, stroke | `ink`, `night`, `sodium`, `gold`, `ember`, `brass`, `steel` |
| Atmosphere | Effect layers | rain, dust, grain, scan, sweep |
| Variant | Structure of one component | `fui-iris` pattern: fibre, wisp, burst, stroma; `fui-orb` texture: glyph, emblem |

A **preset** names a theme and atmospheres together (`noir`, `sodium-rain`, `golden-hour`, `gilt`, `hologram`, `furnace`, `brassworks`, `cold-steel`, `ink`): `applyPreset(el, 'noir')`. See [docs/THEMING.md](docs/THEMING.md).

## Layout

```
src/
  tokens/       tokens.css, themes/{ink,night,sodium,gold,ember,brass,steel,all}.css, tokens.json
  core/         seed, theme, loop, quiet, scroll-stage, base (FuiElement)
  marks/ instruments/ objects/ blocks/ scenes/ atmospheres/
  presets.js  registry.js  index.js
records/        projects.json, the single source of project facts
gallery/        live docs, playground and style matrix
demos/          the three scenes as pages
assets/         emblem.png
docs/           THEMING, CONTRIBUTING, ADOPTING, COMPONENTS
tests/ tools/   static checks, doc generator, screenshot script
```

## Notes

- Scenes use a sticky stage, so `html, body` need `overflow-x: clip` (not `hidden`). Scenes add that rule for you.
- All motion respects `prefers-reduced-motion`. One shared animation loop runs for the whole page and pauses when the tab is hidden.
- Fonts are not bundled. The demos load Chakra Petch, Doto, IBM Plex Mono and Newsreader from Google Fonts; the tokens fall back to system fonts.
- The glass sphere needs WebGL. Without it, objects fall back to the flat texture.
- `assets/emblem.png` is the designer's own emblem artwork; replace it when reusing the library for another project.
- No licence is set yet (`UNLICENSED` in `package.json`).
