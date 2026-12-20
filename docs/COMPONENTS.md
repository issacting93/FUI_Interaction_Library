# Component reference

Generated from each component's `meta` by `node tools/gen-docs.mjs`. Do not edit by hand.

Every prop is an attribute and a JavaScript property. Booleans are on when the attribute is present (`quiet="false"` turns a default-on prop off).

## Marks

### `<fui-tick-row>`

A row of ticks with a taller tick every few steps, like a ruler.

Import: `src/marks/tick-row.js`

```html
<fui-tick-row count="41" major="5"></fui-tick-row>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `count` | number 3 to 121 | 41 | Number of ticks. |
| `major` | number 1 to 20 | 5 | Every nth tick is tall. |
| `vertical` | boolean | false | Draw top to bottom. |

### `<fui-bracket>`

Four corner brackets around whatever you put inside it.

Import: `src/marks/bracket.js`

```html
<fui-bracket style="width:220px;height:120px;--fui-bracket-size:18px"></fui-bracket>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `signal` | boolean | false | Draw the corners in the signal colour. |

### `<fui-crosshair>`

Crosshair with a gap in the middle and an optional ring.

Import: `src/marks/crosshair.js`

```html
<fui-crosshair gap="18" ring></fui-crosshair>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `gap` | number 0 to 60 | 18 | Empty space at the centre. |
| `ring` | boolean | false | Add a signal-coloured ring. |

### `<fui-chevrons>`

A rail of chevrons pointing one way; the last one is in the signal colour.

Import: `src/marks/chevrons.js`

```html
<fui-chevrons count="6"></fui-chevrons>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `count` | number 1 to 16 | 6 | Number of chevrons. |
| `dir` | right / left | "right" | Direction. |

### `<fui-tag>`

A small boxed label in spaced capitals.

Import: `src/marks/tag.js`

```html
<fui-tag>Iris · ink</fui-tag>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `signal` | boolean | false | Use the signal colour. |

### `<fui-frame>`

Four notched corner brackets drawn round whatever is inside. The lines draw on at load; glow gives a slow pulse.

Import: `src/marks/frame.js`

```html
<fui-frame><p>Content</p></fui-frame>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `draw` | boolean | true | Draw the corners on at load. |
| `glow` | boolean | false | A slow signal-colour pulse. |
| `size` | number 12 to 120 | 40 | Corner length in px. |

### `<fui-badge>`

A badge that idles with a soft pulse. Click it and its parts fly apart into an exploded schematic with labels; click again to close.

Import: `src/marks/badge.js`

```html
<fui-badge sides="6"></fui-badge>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `open` | boolean | false | Show the exploded schematic. |
| `sides` | number 3 to 12 | 6 | Sides of the outer plate. |
| `label` | string | "FUI" | Text on the core. |

## Instruments

### `<fui-reticle>`

Circular reticle frame. Quiet at rest: only the ring, arcs and crosshair show until a scan or reveal.

Import: `src/instruments/reticle.js`

```html
<fui-reticle quiet reveal style="--fui-reticle-width:420px"></fui-reticle>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `quiet` | boolean | true | Show only the core marks until scan or reveal. |
| `reveal` | boolean | false | Force the full frame to show. |

### `<fui-relic-reticle>`

Zac's Relic Telemetry Reticle HUD: scrolls, lobes, a notched frame, a gear-ringed reticle and a lens core, with live readouts. Quiet at rest (reticle and core only); scan() or reveal brings up the rest.

Import: `src/instruments/relic-reticle.js`

```html
<fui-relic-reticle code="ARC-01 · PSC" year="2025"></fui-relic-reticle>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `code` | string | "ARC-01" | Top-left readout. |
| `year` | string | "2025" | Top-right readout and the side labels. |
| `role` | string | "ROLE" | Bottom-left readout. |
| `value` | string | "7" | Bottom-right readout. |
| `index` | string | "01" | Small index on the upper left of the frame. |
| `lock` | string | "LOCK 16% · Δ +0.42°" | Line under the reticle. |
| `quiet` | boolean | true | Show only the reticle and core until scan or reveal. |
| `reveal` | boolean | false | Force the full HUD to show. |
| `locked` | boolean | false | Brighten the micro-detail and pulse the indicators. |

### `<fui-pitch-scale>`

SYS | TRG pitch ladder. The numbered scale slides to the current step; shows only while moving unless quiet is off.

Import: `src/instruments/pitch-scale.js`

```html
<fui-pitch-scale value="3" of="8" reveal style="--fui-pitch-width:640px"></fui-pitch-scale>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `value` | number 0 to 20 | 0 | Current position, 0 based. Fractions slide smoothly. |
| `of` | number 1 to 20 | 8 | Number of steps. |
| `quiet` | boolean | true | Hide until moving or scanning. |
| `reveal` | boolean | false | Force visible. |

### `<fui-dial>`

A rotating record dial. Markers sit on the ring; the selected one turns to the top. Click or use arrow keys to select.

Import: `src/instruments/dial.js`

```html
<fui-dial count="8" index="2"></fui-dial>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `count` | number 2 to 24 | 8 | Number of markers. |
| `index` | number 0 to 23 | 0 | Selected marker. |
| `labels` | json | [] | Optional labels, one per marker. |

### `<fui-clock>`

Live clock for a time zone, ticking once a second.

Import: `src/instruments/clock.js`

```html
<fui-clock tz="America/New_York" label="NYC"></fui-clock>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `tz` | string | "America/New_York" | IANA time zone. |
| `label` | string | "NYC" | Short place label. |

### `<fui-geared-reticle>`

Three counter-rotating gear rings round a crosshair. Each ring turns by the ratio of its teeth, so the pattern drifts and realigns. Lock it to stop and show the signal mark.

Import: `src/instruments/geared-reticle.js`

```html
<fui-geared-reticle teeth="24" speed="1"></fui-geared-reticle>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `teeth` | number 8 to 48 | 24 | Teeth on the outer ring. The inner rings have fewer. |
| `speed` | number 0 to 4 | 1 | Turning speed. 0 stops it. |
| `locked` | boolean | false | Stop and show the lock mark. |

### `<fui-cyberpunk-dial>`

A multi-ring dial: each ring turns at its own rate, with a readout of the value in degrees. Set value to take it over from the auto-rotation. An occasional glitch nudges one ring.

Import: `src/instruments/cyberpunk-dial.js`

```html
<fui-cyberpunk-dial rings="4"></fui-cyberpunk-dial>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `rings` | number 2 to 6 | 4 | Number of rings. |
| `value` | number -1 to 360 | -1 | Heading in degrees. -1 keeps the auto-rotation. |
| `glitch` | boolean | true | Occasional one-frame offset on a ring. |
| `seed` | string | "FUI" | Seeds the ring patterns. |

### `<fui-signal-wheel>`

A draggable wheel that reads two things at once: the angle is polarity (-1 to 1), the distance from the centre is likelihood (0 to 1). Fires fui-input while you drag. Arrow keys nudge it.

Import: `src/instruments/signal-wheel.js`

```html
<fui-signal-wheel polarity="0.3" likelihood="0.6"></fui-signal-wheel>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `polarity` | number -1 to 1 | 0 | Angle of the marker. -1 is the left end, 1 the right end, 0 straight up. |
| `likelihood` | number 0 to 1 | 0.5 | Distance of the marker from the centre. |

### `<fui-radar>`

A rotating radar: range rings, a sweep with a fading trail, and blips that light as the sweep passes and fade after.

Import: `src/instruments/radar.js`

```html
<fui-radar blips="9" speed="1"></fui-radar>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `blips` | number 0 to 40 | 8 | Number of targets. |
| `speed` | number 0 to 4 | 1 | Sweep speed. 0 stops it. |
| `seed` | string | "FUI" | Where the targets sit. |

### `<fui-heading-tape>`

A horizontal heading tape: ticks and cardinal letters slide under a fixed signal mark, with a barcode band along the bottom. Drag or use the arrow keys. Fires fui-input.

Import: `src/instruments/heading-tape.js`

```html
<fui-heading-tape heading="312"></fui-heading-tape>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `heading` | number 0 to 359 | 0 | Current heading in degrees. |
| `auto` | boolean | false | Drift slowly on its own. |

### `<fui-compass>`

A monochrome hardware compass with one signal-coloured needle. The card turns under a fixed lubber line. Drag to steer, or let it hunt on its own.

Import: `src/instruments/compass.js`

```html
<fui-compass heading="312"></fui-compass>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `heading` | number 0 to 359 | 312 | Heading in degrees. |
| `auto` | boolean | false | Hunt about the heading on its own. |

## Objects

### `<fui-iris>`

A procedural iris on a rolling glass sphere. Every seed draws its own iris; four patterns; drag, cursor and scroll roll it.

Import: `src/objects/iris.js`

```html
<fui-iris seed="ECO" pattern="fibre"></fui-iris>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `seed` * | string | "FUI" | Any string. The same seed always draws the same iris. |
| `pattern` * | fibre / wisp / burst / stroma | "fibre" | Texture family. |
| `density` * | number 0.3 to 2 | 1 | How many strands. |
| `length` * | number 0.4 to 1.8 | 1 | How far strands reach. |
| `wave` * | number 0 to 2.5 | 1 | How much strands wander. |
| `pupil` | number 0.1 to 0.85 | 0.3 | Pupil size as a fraction of the iris. |
| `contrast` | number 0.6 to 2.2 | 1.18 | Image contrast. |
| `glass` | number 0 to 2.5 | 1 | Refraction strength of the glass. |
| `spin` | number 0 to 8 | 1 | Slow rotation speed. |
| `follow` | number 0 to 2 | 1 | How strongly the eye follows the cursor and scroll. 0 turns it off. |

\* Redraws the texture, so the adjust panel applies it when you release the slider.

### `<fui-orb>`

A glass sphere with a surface texture: seeded contour rings with a record code, or an engraved emblem. Drag to roll.

Import: `src/objects/orb.js`

```html
<fui-orb texture="glyph" seed="AROMA"></fui-orb>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `texture` * | glyph / emblem | "glyph" | Surface texture. |
| `seed` * | string | "FUI" | Record code printed on the plate; also seeds the rings. |
| `emblem` * | string | "" | URL of a white-on-transparent emblem image (texture="emblem"). |
| `glass` | number 0 to 2.5 | 1 | Refraction strength. |
| `spin` | number 0 to 8 | 1 | Slow turning. |
| `follow` | number 0 to 2 | 1 | Cursor and scroll roll. 0 turns it off. |

\* Redraws the texture, so the adjust panel applies it when you release the slider.

### `<fui-emblem-orb>`

A glass orb inside the line emblem: bent into a wreath, a turning crown, or straight as a housing. The emblem is a CSS mask, so it takes the theme ink.

Import: `src/objects/emblem-orb.js`

```html
<fui-emblem-orb form="wreath" seed="AROMA"></fui-emblem-orb>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `form` | wreath / crown / housing | "wreath" | How the emblem wraps the orb. |
| `art` | string | "../assets/art/" | Folder holding wreath.png, crown.png and housing.png. |
| `seed` | string | "FUI" | Record code on the orb plate. |
| `turn` | number -3600 to 3600 | 0 | Degrees the crown has turned. Step it by 360/n for each record. |
| `glow` | boolean | true | A soft signal-colour halo behind the emblem. |

### `<fui-eye>`

A flat eye whose iris follows the cursor, drawn with the theme colours. Cheap and CSS-only: use it where the glass iris is too heavy. It blinks now and then.

Import: `src/objects/eye.js`

```html
<fui-eye></fui-eye>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `follow` | number 0 to 2 | 1 | How far the iris travels. 0 keeps it still. |
| `blink` | boolean | true | Blink every few seconds. |

### `<fui-aperture>`

A lens diaphragm of overlapping blades. It opens wide when nothing is near and stops down to a pinhole as the cursor comes close, as if it were looking back.

Import: `src/objects/aperture.js`

```html
<fui-aperture blades="9"></fui-aperture>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `blades` | number 5 to 16 | 9 | Number of blades. |
| `reach` | number 0.2 to 3 | 1.2 | How far away the cursor is felt, in widths of the element. |
| `twitch` | number 0 to 1 | 0.3 | Small random flutter of the blades. |

### `<fui-halo>`

Concentric rings and contour lines traced through a warped noise field, faded to the outside like a graphite halo. The field drifts slowly.

Import: `src/objects/halo.js`

```html
<fui-halo rings="5" contours="22"></fui-halo>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `rings` | number 0 to 12 | 5 | Clean concentric rings. |
| `contours` | number 4 to 48 | 22 | Noise contour lines. |
| `warp` | number 0 to 1 | 0.5 | How far the contours depart from circles. |
| `seed` | string | "FUI" | Seeds the noise. |
| `drift` | number 0 to 3 | 1 | Speed the field moves. 0 freezes it. |

### `<fui-karbandi>`

Karbandi geometry from Persian vaulting: n points on a circle, each joined to the one k steps along, leaving a medallion at the centre. Move across it to change k; it cycles through divisions on its own.

Import: `src/objects/karbandi.js`

```html
<fui-karbandi divisions="16" step="6"></fui-karbandi>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `divisions` | number 5 to 30 | 16 | Points on the circle. |
| `step` | number 1 to 15 | 6 | Each point joins the one this many steps on. |
| `cycle` | boolean | false | Change divisions every few seconds. |
| `spin` | number 0 to 4 | 1 | Slow turning of the whole lattice. |

## Blocks

### `<fui-record-sheet>`

The record readout: category and organisation, a big year in dot-matrix numerals and the code; or the headline figure.

Import: `src/blocks/record-sheet.js`

```html
<fui-record-sheet part="subject"></fui-record-sheet>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `record` | json | object | A record object (see records/projects.json). |
| `part` | subject / response | "subject" | Subject: category, year, code. Response: the headline figure. |

### `<fui-caption>`

Title, one line and a case-study link (or a quiet "notes only" tag when there is none).

Import: `src/blocks/caption.js`

```html
<fui-caption></fui-caption>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `record` | json | object | A record object. |

### `<fui-proof-tile>`

A tile for the proof wall: a headline stat, a one-line claim, or a media image.

Import: `src/blocks/proof-tile.js`

```html
<fui-proof-tile kind="stat" value="27→0" label="minutes of research per client"></fui-proof-tile>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `kind` | stat / claim / media | "stat" | Tile type. |
| `value` | string | "180" | The big figure (stat). |
| `label` | string | "days of UX, ops and research" | Caption. |
| `text` | string | "Designer who researches." | Claim text. |
| `src` | string | "" | Image URL (media). |

### `<fui-ticker>`

A scrolling strip of short facts. Stops under reduced motion.

Import: `src/blocks/ticker.js`

```html
<fui-ticker items='["Designer who researches","NYU Tandon MSc","Singapore to New York"]'></fui-ticker>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `items` | json | [] | A list of strings. |
| `speed` | number 0.2 to 3 | 1 | Scroll speed multiplier. |

### `<fui-index-list>`

A numbered list of records. Selecting one fires fui-select.

Import: `src/blocks/index-list.js`

```html
<fui-index-list records="#projects"></fui-index-list>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `records` | json | [] | A JSON array, or a #selector of a JSON script. |
| `index` | number 0 to 99 | 0 | Current record. |

### `<fui-adjust-panel>`

Controls generated from a component's own meta. Point it at any fui piece with for="#id" and it builds sliders, selects and switches.

Import: `src/blocks/adjust-panel.js`

```html
<fui-adjust-panel for="#demo" open></fui-adjust-panel>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `for` | string | "" | Selector of the component to control. |
| `open` | boolean | false | Start expanded. |
| `label` | string | "Adjust" | Panel label. |

## Scenes

### `<fui-fragments-ladder>`

The Fragments pitch ladder: a sticky stage that steps through records as you scroll, with an object in the middle, lit lanes by kind and readouts.

Import: `src/scenes/fragments-ladder.js`

```html
<fui-fragments-ladder records="#projects" filter="tier:secondary" object="orb"></fui-fragments-ladder>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `records` | json | [] | A JSON array, or a #selector of a JSON script. |
| `src` | string | "" | URL of a records JSON file. |
| `filter` | string | "" | key:value, for example tier:secondary. |
| `object` | orb / iris | "orb" | The object in the middle. |
| `pattern` | fibre / wisp / burst / stroma | "fibre" | Iris pattern (object="iris"). |
| `reticle` | boolean | false | Frame the object with the reticle. |
| `scale` | boolean | false | Add the SYS | TRG pitch scale. |
| `adjust` | boolean | false | Show the adjust panel for the object. |
| `quiet` | boolean | false | Dim the ladder at rest; it lights up while scrolling. |
| `heading` | string | "Fragments" | Large heading. |
| `kicker` | string | "Fragments · secondary work" | Small line above the heading. |

### `<fui-iris-read>`

The Iris read scene: scroll through records while an iris on a glass sphere turns to each one. Quiet at rest; reticle and scale appear on scroll or hover.

Import: `src/scenes/iris-read.js`

```html
<fui-iris-read records="#projects" filter="tier:secondary" adjust></fui-iris-read>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `records` | json | [] | A JSON array, or a #selector of a JSON script. |
| `src` | string | "" | URL of a records JSON file. |
| `filter` | string | "" | key:value, for example tier:secondary. |
| `object` | orb / iris | "iris" | The object in the middle. |
| `pattern` | fibre / wisp / burst / stroma | "fibre" | Iris pattern (object="iris"). |
| `reticle` | boolean | true | Frame the object with the reticle. |
| `scale` | boolean | true | Add the SYS | TRG pitch scale. |
| `adjust` | boolean | false | Show the adjust panel for the object. |
| `quiet` | boolean | true | Dim the ladder at rest; it lights up while scrolling. |
| `heading` | string | "Fragments" | Large heading. |
| `kicker` | string | "Fragments · iris read" | Small line above the heading. |

### `<fui-archive-hero>`

The Memory Archive hero: a glass orb inside a record dial, the record readouts either side, a caption and the index. Pick a record with the dial, the list or the arrow keys.

Import: `src/scenes/archive-hero.js`

```html
<fui-archive-hero records="#projects"></fui-archive-hero>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `records` | json | [] | A JSON array, or a #selector of a JSON script. |
| `src` | string | "" | URL of a records JSON file. |
| `filter` | string | "" | key:value filter, for example tier:secondary. |
| `index` | number 0 to 99 | 0 | Current record. |
| `texture` | glyph / emblem | "glyph" | Orb surface. |
| `emblem` | string | "" | Emblem image URL for texture="emblem". |
| `frame` | dial / reticle | "dial" | Instrument round the orb. A dial turns through records; a reticle frames the orb and the list and arrow keys step. |
| `headline` | string | "If you'd indulge me, I'd like to design the future." | Opening line. |

### `<fui-hybrid>`

The Hybrid page: a reticle-framed orb for the hero projects, then the Fragments ladder for the secondary ones. One records file feeds both.

Import: `src/scenes/hybrid.js`

```html
<fui-hybrid src="../records/all.json"></fui-hybrid>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `records` | json | [] | A JSON array, or a #selector of a JSON script, holding both tiers. |
| `src` | string | "" | URL of a records JSON file with tier hero and secondary. |
| `object` | orb / iris | "orb" | The object in the ladder. |
| `frame` | dial / reticle | "reticle" | Instrument round the hero orb. |
| `texture` | glyph / emblem | "glyph" | Hero orb surface. |
| `emblem` | string | "" | Emblem URL for texture="emblem". |

## Atmospheres

### `<fui-atmosphere>`

An effect layer over a scene: rain, dust, grain, scanlines or a sweep, or the ink wash (a vignette and inverted scan that multiply into the paper, with data-fui-ink to print photographs as greyscale ink). It reads the theme for colour and defines none of its own.

Import: `src/atmospheres/atmosphere.js`

```html
<div style="position:relative;height:260px;background:var(--fui-surface)"><fui-atmosphere kind="rain"></fui-atmosphere></div>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `kind` | rain / dust / grain / scan / sweep / ink | "grain" | Which effect. |
| `intensity` | number 0.2 to 2 | 1 | How strong. |
