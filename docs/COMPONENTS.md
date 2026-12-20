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
