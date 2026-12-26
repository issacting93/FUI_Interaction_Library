# FUI Interaction Library

Framework-free web components for futuristic UI: marks, instruments, objects, blocks, scenes and atmospheres, themed with CSS variables. Built from the portfolio artifacts (HUD Forge kit, Memory orb, Memory Archive, Fragments ladder, the 3D hero pieces), so every piece here has been used in a real page.

- 75 components, plain ES modules, no build step, nothing to install to use it. The eleven 3D machines use a copy of three.js kept in `src/vendor/`, loaded only when one of them comes on screen.
- Nine themes (Ink, Night ink, Sodium, Gold, Ember, Brass, Steel, Blueprint, Red). A theme is one attribute.
- Use one small piece or a whole scene with the same three lines.
- Every component describes itself (`meta`), so the gallery and the adjust panel build their controls automatically.
- Every component answers to the same controls, so any of them can stand in for another.

## The same controls on every piece

```html
<fui-radar value=".7" state="alert" rank="hero"></fui-radar>
<fui-spine value=".7" state="locked"></fui-spine>
```

| Control | Values | What it does |
| --- | --- | --- |
| `value` | 0 to 1 | The number the piece shows. Each one keeps its own unit too (degrees, a notch, a level), and the two move together |
| `state` | idle, reading, locked, alert | idle fades the accents, alert turns them to the theme's alert colour |
| `intensity` | 0 to 1 | How strongly the accents show |
| `rank` | hero, support, quiet | How much weight it has on a screen. Use one hero |

`seed` and `detail` mean the same thing wherever a piece has them. Whatever a person does arrives as one event:

```js
dial.addEventListener('fui-change', (e) => { spine.value = e.detail.value; });
```

`demos/one-value.html` drives seven pieces, 3D ones included, from one number.

## Pick by job

`jobs` in `src/registry.js` groups the pieces by what they are for, and the gallery and [docs/COMPONENTS.md](docs/COMPONENTS.md) follow it.

| Job | Some of the pieces |
| --- | --- |
| Read a value | `fui-radar`, `fui-range-ring`, `fui-compass`, `fui-heading-tape`, `fui-waveform` |
| Point at something | `fui-reticle`, `fui-geared-reticle`, `fui-crosshair`, `fui-helm-dial` |
| Choose | `fui-dial`, `fui-index-list`, `fui-badge`, `fui-constellation`, `fui-knob`, `fui-toggle`, `fui-key` |
| Frame content | `fui-frame`, `fui-caption`, `fui-tag`, `fui-record-sheet`, `fui-stencil`, `fui-bezel`, `fui-emblem-frame` |
| Set the mood | `fui-atmosphere`, `fui-lattice`, `fui-dress`, `fui-lens` |
| Be the hero | the 3D machines, `fui-gimbal`, `fui-blueprint`, `fui-orb`, `fui-aperture`, `fui-eclipse` |
| Whole screens | `fui-memory-archive`, `fui-iris-read`, `fui-archive-hero`, `fui-cinema` |

### One dial, five looks

`<fui-dial look="ring | strata | blade | nib | forge">` replaces five separate dials. Turning, tapping, keys and events are the same in all of them. The old tags still work.

## Machines: the 3D pieces

```html
<fui-eye view="core" seed="ECO"></fui-eye>
<fui-spine progress="0"></fui-spine>            <!-- 0 is the flat drawing, 1 is open; drive it from scroll -->
```

| Tag | What it is | What drives it |
| --- | --- | --- |
| `fui-eye` | Biomechanical eye in a gimbal of vertebrae | pointer, `light`, `lock`, `apart`; `view` whole, head or core |
| `fui-spine` | A drawing that becomes a spine and unlocks | `progress`, `closeup` |
| `fui-plated-disc` | The geared reticle in bone plating | `progress`, `closeup` |
| `fui-reliquary` | A casket of wings inside wheels of eyes | `seals` |
| `fui-memory-rotor` | Six-lens memory gimbal in the mouth of the deep rotor, a twisting well of lobed frames | `advance()`, `view`, `spread` |
| `fui-forge-gimbal` | Mechanical iris driven by eight pistons | `iris`, `advance()`, `explode` |
| `fui-aquarium` | A koi, half flesh and half projection | `flesh`, `open`, `knock()` |
| `fui-armoured-rotor` | Concentric rings in armour plate round a counting hub | `spread`, `count`, `advance()` |
| `fui-brass-rotor` | A watch's swinging brass weight over open wheels | `advance()`, `spread` |
| `fui-clockwork-orb` | The memory orb inside clockwork | `record` |
| `fui-hex-orb` | The memory orb in a hexagonal frame | `record` |

`value` works on all of them too.

- Drag, arrow keys and pinch turn and zoom every one; Enter does what a tap does. `yaw`, `pitch` and `zoom` set the view.
- `finish` changes what a piece is made of. The default is its own bone, steel and brass. `finish="ceramic"` is white shell over black carbon, and `finish="carbon"` is all black with bright accents; both light up green, except the two orbs, which stay blue-white. `finish="drawing"` turns the piece into line work in the ink of the theme, still moving. The armoured rotor also has `gilded`, and the Forge gimbal `relic`.
- Lights and accents follow the theme and `state` in the original finish. In the other two, `tint="theme"` swaps the green for the theme's colour. `tint="own"` keeps the ember orange.
- Most sit on your page with a clear background (`ground="studio"` brings the backdrop back); the memory rotor, the Forge gimbal and the aquarium keep their own dark rooms.
- All of them share one WebGL context. Until a piece has loaded, and where there is no WebGL, it shows a still from `assets/posters/`. `detail="poster"` keeps it there, for pages that show many.
- Size each with `--fui-<name>-size`. How they are built: [docs/CONTRIBUTING.md](docs/CONTRIBUTING.md#adding-a-3d-machine).

## The gimbal

`<fui-gimbal>` is a 3D gyroscope that draws itself, spins up, locks and opens like an eye onto whatever is inside it. It has its own small WebGL renderer, not a 3D library. `wire` leaves only the lines, which are white in the `blueprint` theme.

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

`demos/gimbal.html` scrubs the opening frame by frame, and `demos/blueprints.html` has the Orbital Iris Core and Gripper Claw drawings (`fui-blueprint`) with the metal knob, toggle, key and bezel.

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

## Drawing sheets

`demos/sheet.html` turns any 3D piece into an engineering drawing: a main view you can turn, a section with the cut hatched, a side view, a magnified detail, part names and a width measured as it moves. Every line is ruled live from the model. Black, blue or white paper, and a PNG at 3200 px.

```html
<fui-sheet piece="spine" paper="blue"></fui-sheet>
```

On a narrow page it stacks and numbers the parts instead. Names, places and sizes for each piece are in `src/scenes/sheet-notes.js`; the line work is `src/three/trace.js`.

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
- **Forge** (`src/gen/forge.js`, `src/gen/parts.js`, `<fui-dial look="forge">`): micro structure. New radial instruments from 20 bands, 8 cores and 7 ornaments lifted from existing components (blade-ring, range-ring, luopan, karbandi, aperture, dial and others). `forgeSpec(seed)`, `reroll(spec, seed, { lock })`, `forgeSVG(spec)`.
- **Rules** (`src/gen/rules.js`): 14 guardrails read off today's components and compositions (one fold, ranked accents, tone and weight, busy then quiet, one hero, size hierarchy, chrome on the edges, tokens only). `checkSpec` and `checkScreen` confirm every result; `npm test` runs them over many seeds.

- **Dressing** (`src/gen/dress.js`, `<fui-dress>`): the structure behind a screen. It measures the panels and the hero, then draws plates, a beaded trace, leaders and field detail that fit them. It works on hand-made layouts too: mark the parts with `data-fui-hero`, `data-fui-panel="Label"` and `data-fui-bar`.
- **Data modules** (`src/gen/modules.js`): sparkline, meters, spectrum, cell map, tape and table, for filling a panel. Their CSS is `gallery/modules.css`.

The same seed always gives the same design.

### Detail

`detail` sets how much is drawn. The data on a screen stays the same at every level.

| Detail | What you get |
| --- | --- |
| 1 | Hairlines, one accent, no backdrop. The original look, and the default for `<fui-dial look="forge">`. |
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
npm install && npx playwright install chromium   # once, for the next line
npm run test:browser # draws every piece, tries its controls, opens every page
```

Both kinds of test run on every pull request.

`gallery/` opens on a wall of every piece, with search, a filter for each job, and one theme, state and value for all of them. Open a piece to see it alone, in a screen, or at each rank, change its controls and copy the tag. `gallery/matrix.html` shows each piece in each theme side by side. `demos/` has the scenes as full pages.

## Use it

```html
<link rel="stylesheet" href="fui/src/tokens/themes/all.css">
<script type="module" src="fui/src/index.js"></script>   <!-- everything; or import single files -->

<body data-fui-theme="ink">
  <fui-eye seed="ECO"></fui-eye>
</body>
```

Smaller pages import only what they use:

```html
<script type="module" src="fui/src/objects/eye.js"></script>
```

### One small piece

```html
<fui-orb seed="ECO"></fui-orb>
<fui-tick-row count="41" major="5"></fui-tick-row>
```

### A composed piece

```html
<fui-reticle>
  <fui-eye view="core" seed="ECO"></fui-eye>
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
| Objects | Rendered hero elements (canvas, WebGL) | `fui-orb`, `fui-gimbal`, `fui-blueprint`, `fui-holo`, `fui-rotor`, and the 3D machines such as `fui-eye` |
| Blocks | Content layout | `fui-record-sheet`, `fui-caption`, `fui-proof-tile`, `fui-ticker`, `fui-index-list`, `fui-adjust-panel` |
| Scenes | Complete compositions fed by records | `fui-iris-read`, `fui-fragments-ladder`, `fui-archive-hero`, `fui-memory-archive`, `fui-cinema` |
| Atmospheres | Effect layers over a scene | `fui-atmosphere` kinds: rain, dust, grain, scan, sweep, contours |

Full prop tables: [docs/COMPONENTS.md](docs/COMPONENTS.md).

## Styles: three separate axes

| Axis | Changes | Values |
| --- | --- | --- |
| Theme | Colour, type, stroke | `ink`, `night`, `sodium`, `gold`, `ember`, `brass`, `steel`, `blueprint`, `red` |
| Atmosphere | Effect layers | rain, dust, grain, scan, sweep, contours |
| Variant | Structure of one component | `fui-dial` look; `fui-eye` view: whole, head, core; `fui-orb` texture: glyph, emblem, media |

A **preset** names a theme and atmospheres together (`noir`, `sodium-rain`, `golden-hour`, `gilt`, `hologram`, `furnace`, `brassworks`, `cold-steel`, `ink`, `blueprint`): `applyPreset(el, 'noir')`. See [docs/THEMING.md](docs/THEMING.md).

## Layout

```
src/
  tokens/       tokens.css, themes/{ink,night,sodium,gold,ember,brass,steel,blueprint,red,all}.css, tokens.json
  core/         seed, theme, loop, quiet, scroll-stage, base (FuiElement), contract (the shared controls)
  marks/ instruments/ objects/ blocks/ scenes/ atmospheres/
  three/        the 3D machines: shared kit and film pass, one folder each
  vendor/       three.js 0.160 (MIT) and clipper (Boost), kept as files
  archive/      the parts of the Memory Archive: options, state, frames, navigation, layers
  presets.js  registry.js  index.js
records/        projects.json, the single source of project facts
gallery/        live docs, playground and style matrix
demos/          the scenes as pages, one-value.html, and the gimbal and blueprint sheets
assets/         emblem.png, media, frames, models/gimbal.json, posters for the 3D machines
docs/           THEMING, CONTRIBUTING, ADOPTING, COMPONENTS
tests/          check.mjs (static), browser.mjs, and looks/, a picture of every piece
tools/          doc generator, SVG import, screenshot scripts
```

## Notes

- Scenes use a sticky stage, so `html, body` need `overflow-x: clip` (not `hidden`). Scenes add that rule for you.
- All motion respects `prefers-reduced-motion`. One shared animation loop runs for the whole page and pauses when the tab is hidden.
- Fonts are not bundled. The demos load Chakra Petch, Doto, IBM Plex Mono and Newsreader from Google Fonts; the tokens fall back to system fonts. `fui-reliquary` letters its bands in UnifrakturMaguntia and EB Garamond when the page has them.
- The glass sphere needs WebGL. Without it, objects fall back to the flat texture.
- `assets/emblem.png` is the designer's own emblem artwork; replace it when reusing the library for another project.
- No licence is set yet (`UNLICENSED` in `package.json`).
