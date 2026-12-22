# FUI Interaction Library

Framework-free web components for futuristic UI: marks, instruments, objects, blocks, scenes and atmospheres, themed with CSS variables. Built from the portfolio artifacts (HUD Forge kit, Memory orb, Memory Archive, Fragments ladder, Iris), so every piece here has been used in a real page.

- 52 components, plain ES modules, no build step, no dependencies.
- Six themes (Ink, Night ink, Sodium, Gold, Blueprint, Red). A theme is one attribute.
- Use one small piece or a whole scene with the same three lines.
- Every component describes itself (`meta`), so the gallery and the adjust panel build their controls automatically.

## Procedural FUI (the forge)

`gallery/forge.html` generates new designs from the parts already here, in three layers:

- **Contexts** (`src/gen/compose.js`): macro structure. Eight situations, each with references, a grid and the slot kinds it allows: Archive inspector (Blade Runner's Esper), CRT scan dashboard (Alien, Alien: Isolation), Scan visor (Metroid Prime), Flight HUD (Oblivion), Tactical table (The Expanse), Wrist device and Car dashboard (everyday), and Drone ground station (from a HUD sheet Zac sent). `compose('crt', 'NOS-04')` returns a screen and its plan.
- **Forge** (`src/gen/forge.js`, `src/gen/parts.js`, `<fui-forge>`): micro structure. New radial instruments from 15 bands, 6 cores and 5 ornaments lifted from existing components (blade-ring, range-ring, luopan, karbandi, aperture, dial and others). `forgeSpec(seed)`, `reroll(spec, seed, { lock })`, `forgeSVG(spec)`.
- **Rules** (`src/gen/rules.js`): 13 guardrails read off today's components and compositions (one fold, one accent, busy then quiet, one hero, size hierarchy, chrome on the edges, tokens only). `checkSpec` and `checkScreen` confirm every result; `npm test` runs them over many seeds.

The same seed always gives the same design.

## Try it

```sh
npm run serve        # then open http://localhost:8080/gallery/
npm test             # static checks: themes, tokens, component meta, records
```

`gallery/` has every component with live controls and a copy button. `gallery/matrix.html` shows each piece in each theme side by side. `demos/` has the scenes as full pages.

## The gimbal

`<fui-gimbal>` is a 3D gyroscope that draws itself, spins up, locks and opens like an eye onto whatever is inside it. It is drawn with about 130 lines of plain WebGL, not a 3D library. `wire` leaves only the lines, which are white in the `blueprint` theme.

```html
<fui-gimbal intro open><fui-orb seed="REL"></fui-orb></fui-gimbal>
<fui-gimbal wire open data-fui-theme="blueprint"><img src="relic.jpg" alt=""></fui-gimbal>
```

| File | Job |
| --- | --- |
| `src/objects/gimbal-motion.js` | The choreography as pure maths: three numbers in, one matrix per moving part out. Tested without a browser. |
| `src/objects/gimbal-engine.js` | Draws a model in a given pose. Knows nothing about time or props. |
| `src/objects/gimbal.js` | The element: props, dragging, loading, events. |
| `tools/bake-model.py` | Turns CAD parts (STL) into the model file. |

`demos/gimbal.html` scrubs the opening frame by frame, and `demos/blueprints.html` has the iris core and gripper drawings with the metal knob, toggle, key and bezel.

## The Memory Archive

`<fui-memory-archive>` is one page with parts you swap. Pick one of each slot, switch layers on or off, or name a preset.

```html
<fui-memory-archive src="records/all.json" filter="tier:hero" preset="six"></fui-memory-archive>
<fui-memory-archive src="records/all.json" filter="tier:hero" frame="wreath" nav="dial" look="ink" hardware="off"></fui-memory-archive>
```

| Slot | Choices |
| --- | --- |
| `orb` | `glass` (the project's picture or clip), `glyph`, `emblem` |
| `frame` | `gimbal`, `relic`, `reticle`, `halo`, `wreath`, `crown`, `housing`, `none` |
| `nav` | `ring`, `orbs` (each record is an orb that docks in the core), `ladder` (scroll), `dial` (years) |
| `look` | `white`, `ink`, `red` |

Layers are `on` or `off`: `hardware`, `readouts`, `background`, `intro`, `list`, `fragments`. Presets: `relic` (the default), `gimbal`, `six`, `halo`, `reticle`, `ladder`, `hybrid`, `wreath`, `crown`, `housing`, `bare`.

`settings` shows the switchboard and `link` keeps the choices in the page address. Leave both off for visitors. `demos/memory-archive.html` has them on.

| File | Job |
| --- | --- |
| `src/archive/options.js` | Every choice and preset, as data. The panel, the link and the tests read it. |
| `src/archive/state.js` | The shared state: current record, ring turns, what is being read. |
| `src/archive/frames.js`, `navs.js`, `layers.js` | One entry per part. Each loads its own code when it is switched on, and talks only to the state. |
| `src/scenes/memory-archive.js` | Puts the parts together and lays them out. |

To add a frame: name it in `options.js`, add its entry to `frames.js`, and run `npm test`.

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
| Marks | Static SVG shapes | `fui-tick-row`, `fui-bracket`, `fui-crosshair`, `fui-chevrons`, `fui-tag`, `fui-bezel` |
| Instruments | Marks arranged to show a value | `fui-reticle`, `fui-pitch-scale`, `fui-dial`, `fui-clock`, `fui-knob`, `fui-toggle`, `fui-key` |
| Objects | Rendered hero elements (canvas, WebGL) | `fui-iris`, `fui-orb`, `fui-gimbal`, `fui-blueprint`, `fui-emblem-frame` |
| Blocks | Content layout | `fui-record-sheet`, `fui-caption`, `fui-proof-tile`, `fui-ticker`, `fui-index-list`, `fui-adjust-panel` |
| Scenes | Complete compositions fed by records | `fui-iris-read`, `fui-fragments-ladder`, `fui-archive-hero`, `fui-memory-archive` |
| Atmospheres | Effect layers over a scene | `fui-atmosphere` kinds: rain, dust, grain, scan, sweep |

Full prop tables: [docs/COMPONENTS.md](docs/COMPONENTS.md).

## Styles: three separate axes

| Axis | Changes | Values |
| --- | --- | --- |
| Theme | Colour, type, stroke | `ink`, `night`, `sodium`, `gold`, `blueprint`, `red` |
| Atmosphere | Effect layers | rain, dust, grain, scan, sweep |
| Variant | Structure of one component | `fui-iris` pattern: fibre, wisp, burst, stroma; `fui-orb` texture: glyph, emblem |

A **preset** names a theme and atmospheres together (`noir`, `sodium-rain`, `golden-hour`, `gilt`, `hologram`, `ink`, `blueprint`): `applyPreset(el, 'noir')`. See [docs/THEMING.md](docs/THEMING.md).

## Layout

```
src/
  tokens/       tokens.css, themes/{ink,night,sodium,gold,blueprint,red,all}.css, tokens.json
  core/         seed, theme, loop, quiet, scroll-stage, base (FuiElement)
  marks/ instruments/ objects/ blocks/ scenes/ atmospheres/
  presets.js  registry.js  index.js
records/        projects.json, the single source of project facts
gallery/        live docs, playground and style matrix
demos/          the scenes as pages, plus the gimbal and blueprint sheets
assets/         emblem.png, media/, models/gimbal.json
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
