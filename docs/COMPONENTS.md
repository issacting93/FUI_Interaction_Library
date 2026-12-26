# Component reference

Generated from each component's `meta` by `node tools/gen-docs.mjs`. Do not edit by hand.

Every prop is an attribute and a JavaScript property. Booleans are on when the attribute is present (`quiet="false"` turns a default-on prop off).

## On every piece

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `value` | number 0 to 1 | | The number the piece shows. Each piece below says what its value moves. |
| `state` | idle / reading / locked / alert | "reading" | idle fades the accents, reading is normal, locked holds, alert turns them to the alert colour. |
| `intensity` | number 0 to 1 | 1 | How strongly the accents show. 0 leaves only the ink. |
| `rank` | hero / support / quiet | "support" | hero draws heavier lines, support is normal, quiet is thin, pale and still. Use one hero on a screen. |

Whatever a person does to a piece arrives as one event, `fui-change`, with `value` and `state` in its detail.

## Read a value

Shows a number, a heading, a time or a signal.

### `<fui-node>`

A small round marker with five characters: ring (a corner node), ripple (uneven rings), burst (a light with rays), cell (a target in a tabbed square) and slot (a framed corner dial). value lights it.

Import: `src/marks/node.js`

```html
<fui-node kind="cell" style="width:min(40vw,190px)"></fui-node>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `kind` | ring / ripple / burst / cell / slot | "ripple" | Its character. |
| `seed` | string | "N1" | Breaks the rings and rays differently. |
| `value` | number 0 to 1 | 0.7 | How far the lit arc runs. |
| `tone` | ink / signal / signal-2 | "ink" | Colour of the rings. |

### `<fui-bar-stack>`

A stack of finely ribbed bars, like a scanned barcode of levels. Values set each length; one row can be lit.

Import: `src/marks/bar-stack.js`

`value` moves `row`.

```html
<fui-bar-stack rows="9" row="4" style="width:240px;height:150px"></fui-bar-stack>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `seed` | string | "B1" | Lengths, when no values are given. |
| `values` | json | [] | Lengths from 0 to 1, one per row. |
| `rows` | number 2 to 40 | 9 | How many rows, when no values are given. |
| `rib` | number 2 to 12 | 3 | Width of one rib and its gap, in pixels. |
| `row` | number -1 to 39 | -1 | Which row is lit. -1 for none. |
| `flip` | boolean | false | Grow from the right. |

### `<fui-pitch-scale>`

A pitch ladder with one rung per step. The twin ladders slide so the current rung sits on the horizon between a pair of brackets, with a SYS | TRG header and a segmented step counter. Quiet until it moves unless told otherwise.

Import: `src/instruments/pitch-scale.js`

`value` moves `step`.

```html
<fui-pitch-scale step="3" of="8" reveal style="--fui-pitch-width:640px"></fui-pitch-scale>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `step` | number 0 to 20 | 0 | Current step, 0 based. Fractions slide smoothly. |
| `of` | number 1 to 20 | 8 | Number of steps (rungs). |
| `left` | string | "SYS" | Left header label. |
| `right` | string | "TRG" | Right header label. |
| `quiet` | boolean | true | Hide until moving or scanning. |
| `reveal` | boolean | false | Force visible. |

### `<fui-clock>`

Live clock for a time zone, ticking once a second.

Import: `src/instruments/clock.js`

It has no `value`.

```html
<fui-clock tz="America/New_York" label="NYC"></fui-clock>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `tz` | string | "America/New_York" | IANA time zone. |
| `label` | string | "NYC" | Short place label. |

### `<fui-radar>`

A plan position radar: terrain contours under range rings, a sweep with a smooth fading trail, and tracked contacts that flare as it passes. The nearest contacts carry a leader and a code.

Import: `src/instruments/radar.js`

`value` moves `blips`.

```html
<fui-radar blips="9" speed="1"></fui-radar>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `blips` | number 0 to 40 | 8 | Number of targets. |
| `speed` | number 0 to 4 | 1 | Sweep speed. 0 stops it. |
| `seed` | string | "FUI" | Where the targets and the terrain sit. |

### `<fui-heading-tape>`

A horizontal heading tape: ticks and cardinal letters slide under a fixed signal mark, with a barcode band along the bottom. Drag or use the arrow keys. Fires fui-input.

Import: `src/instruments/heading-tape.js`

`value` moves `heading`.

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

`value` moves `heading`.

```html
<fui-compass heading="312"></fui-compass>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `heading` | number 0 to 359 | 312 | Heading in degrees. |
| `auto` | boolean | false | Hunt about the heading on its own. |

### `<fui-luopan>`

A Chinese geomantic compass. The plate carries the eight trigrams and the 24 mountains and turns under a fixed hairline; the readout names the mountain you are facing and the one you sit on. Drag to turn it.

Import: `src/instruments/luopan.js`

`value` moves `facing`.

```html
<fui-luopan facing="172"></fui-luopan>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `facing` | number 0 to 359 | 172 | Facing direction in degrees (向). Sitting (坐) is the opposite. |
| `auto` | boolean | false | Drift slowly on its own. |

### `<fui-bearing-stack>`

A stack of light rings seen in perspective, with real navigation arithmetic: magnetic heading becomes true heading through the declination, and the great-circle bearing and distance to a waypoint sit on the top ring. Drag to turn.

Import: `src/instruments/bearing-stack.js`

`value` moves `heading`.

```html
<fui-bearing-stack heading="40" declination="-13"></fui-bearing-stack>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `heading` | number 0 to 359 | 40 | Magnetic heading in degrees. |
| `declination` | number -30 to 30 | -13 | Magnetic declination in degrees (east positive). |
| `lat` | number -90 to 90 | 40.73 | Your latitude. |
| `lon` | number -180 to 180 | -73.99 | Your longitude. |
| `wlat` | number -90 to 90 | 1.35 | Waypoint latitude. |
| `wlon` | number -180 to 180 | 103.82 | Waypoint longitude. |
| `wlabel` | string | "SIN" | Waypoint label. |
| `auto` | boolean | false | Drift slowly on its own. |

### `<fui-range-ring>`

A loading ring of 72 short strokes with a region readout in the middle. The value fills the ring clockwise; the readout names which third you are in. Drag across it or use the arrow keys.

Import: `src/instruments/range-ring.js`

```html
<fui-range-ring value=".62"></fui-range-ring>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `value` | number 0 to 1 | 0.62 | Fill, 0 to 1. |
| `regions` | string | "NEAR,MID,FAR" | Comma-separated region names, split evenly across the range. |
| `auto` | boolean | false | Fill and empty on its own. |

### `<fui-fan>`

A sonar wedge: thick arcs stacked on one side of a target, with thin rings all the way round. value lights the arcs from the centre outward; turn aims it.

Import: `src/instruments/fan.js`

```html
<fui-fan span="180" value=".6" style="width:min(70vw,320px)"></fui-fan>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `value` | number 0 to 1 | 0.6 | How many arcs are lit. |
| `span` | number 40 to 300 | 180 | Width of the wedge in degrees. |
| `turn` | number 0 to 360 | 90 | Where it points, clockwise from the top. |
| `arcs` | number 3 to 12 | 7 | How many arcs. |

### `<fui-chrono>`

A chronograph dial: pale hands on a sparse face, a double bezel, broken arcs and codes set around the rim. value turns the hands and fills the arc.

Import: `src/instruments/chrono.js`

```html
<fui-chrono value=".62" style="width:min(80vw,420px)"></fui-chrono>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `value` | number 0 to 1 | 0.62 | Hand position and arc fill, one turn from 0 to 1. |
| `seed` | string | "C1" | Codes and breaks on the rim. |
| `hands` | number 0 to 4 | 2 | How many hands. |
| `rim` | boolean | true | Draw the outer arcs and codes. |
| `gauge` | boolean | false | A broad value band beside the bezel. |

### `<fui-waveform>`

Signals as pictures: weave (crossing envelopes with stems), terrain (a mirrored ridge with a fringe of light), comb (a pulse of fine bars) and trace (one clean line). live makes it run.

Import: `src/instruments/waveform.js`

`value` moves `gain`.

```html
<fui-waveform kind="weave" live style="width:min(84vw,560px);height:120px"></fui-waveform>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `kind` | weave / terrain / comb / trace | "weave" | How it is drawn. |
| `seed` | string | "W1" | The shape of the signal. |
| `gain` | number 0 to 1 | 0.85 | Height of the signal. |
| `phase` | number 0 to 10 | 0 | Where it is in time. |
| `live` | boolean | false | Let it run. |

## Point at something

Aims at a place or marks a target.

### `<fui-crosshair>`

Crosshair with a gap in the middle and an optional ring.

Import: `src/marks/crosshair.js`

It has no `value`.

```html
<fui-crosshair gap="18" ring></fui-crosshair>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `gap` | number 0 to 60 | 18 | Empty space at the centre. |
| `ring` | boolean | false | Add a signal-coloured ring. |

### `<fui-reticle>`

Circular reticle frame. Quiet at rest: only the ring, arcs and crosshair show until a scan or reveal.

Import: `src/instruments/reticle.js`

`value` moves `fill`.

```html
<fui-reticle quiet reveal style="--fui-reticle-width:420px"></fui-reticle>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `quiet` | boolean | true | Show only the core marks until scan or reveal. |
| `reveal` | boolean | false | Force the full frame to show. |
| `fill` | number 0 to 1 | 0 | How far the lit arc runs round the ring. 0 hides it. |

### `<fui-relic-reticle>`

Zac's Relic Telemetry Reticle HUD: scrolls, lobes, a notched frame, a gear-ringed reticle and a lens core, with live readouts. Quiet at rest (reticle and core only); scan() or reveal brings up the rest.

Import: `src/instruments/relic-reticle.js`

It has no `value`.

```html
<fui-relic-reticle code="ARC-01 · PSC" year="2025"></fui-relic-reticle>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `code` | string | "ARC-01" | Top-left readout. |
| `year` | string | "2025" | Top-right readout and the side labels. |
| `role` | string | "ROLE" | Bottom-left readout. |
| `reading` | string | "7" | Bottom-right readout. |
| `index` | string | "01" | Small index on the upper left of the frame. |
| `lock` | string | "LOCK 16% · Δ +0.42°" | Line under the reticle. |
| `quiet` | boolean | true | Show only the reticle and core until scan or reveal. |
| `reveal` | boolean | false | Force the full HUD to show. |
| `locked` | boolean | false | Brighten the micro-detail and pulse the indicators. |

### `<fui-geared-reticle>`

A crosshair inside a working gear train: a toothed ring, four planet wheels and a sun gear that mesh and turn at their true ratios. Click or set locked to stop it; four pawls drop into the rim.

Import: `src/instruments/geared-reticle.js`

`value` moves `speed`.

```html
<fui-geared-reticle teeth="24" speed="1"></fui-geared-reticle>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `teeth` | number 8 to 48 | 24 | Teeth on the outer rim. The wheels inside follow it. |
| `speed` | number 0 to 4 | 1 | Turning speed. 0 stops it. |
| `locked` | boolean | false | Stop and drop the pawls. |

### `<fui-signal-wheel>`

A draggable wheel that reads two things at once: the angle is polarity (-1 to 1), the distance from the centre is likelihood (0 to 1). A field of dots swells around the marker and the rim fills with the polarity. Fires fui-input while you drag. Arrow keys nudge it.

Import: `src/instruments/signal-wheel.js`

`value` moves `likelihood`.

```html
<fui-signal-wheel polarity="0.3" likelihood="0.6"></fui-signal-wheel>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `polarity` | number -1 to 1 | 0 | Angle of the marker. -1 is the left end, 1 the right end, 0 straight up. |
| `likelihood` | number 0 to 1 | 0.5 | Distance of the marker from the centre. |

### `<fui-helm-dial>`

A cockpit console: a large bezel with a smaller aim assembly set low inside it. Drag the aim about the bezel; when it nears the centre the nucleus lights and the dial reads LOCK.

Import: `src/instruments/helm-dial.js`

It has no `value`.

```html
<fui-helm-dial></fui-helm-dial>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `x` | number -1 to 1 | 0.28 | Aim offset across, -1 to 1. |
| `y` | number -1 to 1 | 0.62 | Aim offset down, -1 to 1. |
| `tolerance` | number 0.05 to 0.5 | 0.18 | How close to the centre counts as locked. |

### `<fui-wing-reticle>`

A symmetrical winged visor HUD at full detail, imported from its source SVG: crescent wings either side of a lens with a dot matrix, a top crown and a bottom stem. Accents use the signal colour. Close it and the wings slide in and dim.

Import: `src/instruments/wing-reticle.js`

It has no `value`.

```html
<fui-wing-reticle style="--fui-wing-size:480px"></fui-wing-reticle>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `open` | boolean | true | Wings out. Off slides them in and dims the accents. |
| `pulse` | boolean | true | Slow ripple through the dot matrix. |

## Choose

Lets a person pick one of several things.

### `<fui-badge>`

An insignia: a lettered outer ring, a segmented bezel, a plate and a core that pulses. Click it and the layers lift into an exploded isometric stack with a callout for each; click again to close.

Import: `src/marks/badge.js`

It has no `value`.

```html
<fui-badge label="MEMORY ARCHIVE · FUI" code="05"></fui-badge>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `open` | boolean | false | Show the exploded stack. |
| `sides` | number 3 to 12 | 6 | Sides of the plate. |
| `label` | string | "MEMORY ARCHIVE · FUI" | Text round the outer ring. |
| `code` | string | "05" | Figure on the core plate. |

### `<fui-dial>`

One dial with five looks: a ring of records, neon heading strata, a blade wheel, the detailed nib drawing, and a forged one that is new for every seed. Turn it, tap a notch or use the arrow keys.

Import: `src/instruments/dial.js`

`value` moves `index`.

```html
<fui-dial look="ring" value=".3"></fui-dial>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `look` | ring / strata / blade / nib / forge | "ring" | How it is drawn. |
| `index` | number 0 to 359 | 0 | The lit notch, from 0. For strata it is the heading in degrees. |
| `count` | number 0 to 48 | 0 | Notches on ring and blade. 0 is the usual number for the look. |
| `labels` | json | [] | ring: a label for each marker. |
| `label` | string | "" | nib: the caption under the number. |
| `readout` | boolean | true | nib: show the number in the core. |
| `seed` | string | "FUI" | forge and strata: any text. The same seed draws the same dial. |
| `rings` | number 2 to 6 | 4 | strata: how many rings. |
| `glitch` | boolean | false | strata: a short offset now and then. |
| `fold` | auto / 4 / 6 / 8 / 12 | "auto" | forge: its symmetry. auto lets the seed choose. |
| `density` | number 0 to 1 | 0.5 | forge: how tightly the bands pack. |
| `detail` | number 1 to 3 | 1 | forge: 1 or coarse is hairlines, 2 adds tone and weight, 3 or fine packs more bands in. |
| `spec` | json | object | forge: a full plan from forgeSpec(). It is drawn instead of the seed. |
| `spin` | boolean | true | blade and forge: turn the inner rings slowly. |
| `auto` | boolean | false | Move on by itself. |

### `<fui-constellation>`

A polygon of linked stations around whatever sits inside it. Corners are ring nodes with a scatter of sparks, sides carry smaller nodes, and one corner is live. Put a dial or a hologram in the middle.

Import: `src/instruments/constellation.js`

`value` moves `corner`.

```html
<fui-constellation sides="5" corner="2" style="width:min(80vw,420px)"></fui-constellation>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `sides` | number 3 to 10 | 5 | How many corners. |
| `corner` | number 0 to 9 | 0 | Which corner is live. |
| `seed` | string | "K1" | Scatter of the sparks. |
| `sparks` | number 0 to 14 | 5 | Sparks at each corner. |
| `inner` | boolean | true | A second polygon inside, turned half a step. |

### `<fui-knob>`

A knurled metal knob that clicks between stops. Drag up or down, scroll, tap to step, or use the arrow keys.

Import: `src/instruments/knob.js`

`value` moves `stop`.

```html
<fui-knob label="Year" options='["2023","2024","2025","2026"]' stop="3"></fui-knob>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `stop` | number 0 to 100 | 0 | Current stop, counted from 0. |
| `stops` | number 2 to 101 | 8 | How many stops, when there are no named options. |
| `options` | json | [] | Names for the stops, as a JSON array. |
| `sweep` | number 60 to 340 | 270 | Degrees between the first and last stop. |
| `label` | string | "Level" | Name shown under the knob and read aloud. |

### `<fui-toggle>`

A two-position ball switch. The ball rises and lights in the signal colour when it is on.

Import: `src/instruments/toggle.js`

It has no `value`.

```html
<fui-toggle label="Power" on></fui-toggle>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `on` | boolean | false | Whether it is on. |
| `label` | string | "Switch" | Name shown under the switch and read aloud. |

### `<fui-key>`

A metal push key with travel and a small lamp. Round keys keep their label for screen readers only.

Import: `src/instruments/key.js`

It has no `value`.

```html
<fui-key label="Open record" lit></fui-key>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `label` | string | "Go" | Text on the key. |
| `lit` | boolean | false | Light the lamp. |
| `shape` | bar / round | "bar" | Bar with a label, or a round key with only the lamp. |

### `<fui-karbandi>`

Karbandi geometry from Persian vaulting: n points on a circle, each joined to the one k steps along, leaving a medallion at the centre. Move across it to change k; it cycles through divisions on its own.

Import: `src/objects/karbandi.js`

`value` moves `step`.

```html
<fui-karbandi divisions="16" step="6"></fui-karbandi>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `divisions` | number 5 to 30 | 16 | Points on the circle. |
| `step` | number 1 to 15 | 6 | Each point joins the one this many steps on. |
| `cycle` | boolean | false | Change divisions every few seconds. |
| `spin` | number 0 to 4 | 1 | Slow turning of the whole lattice. |

### `<fui-emblem>`

The mech crest at full detail, from its source paths rather than a redraw: mirrored antenna arms, angular wing brackets, a ticked ring, an accent collar and a core. Engaged, the arms fold down, the brackets fade, the collar turns and the ring steps 60° per record.

Import: `src/objects/emblem.js`

`value` moves `step`.

```html
<fui-emblem engaged step="2" style="--fui-emblem-size:420px"></fui-emblem>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `engaged` | boolean | false | Fold the arms and brackets in, ready to frame a reticle. |
| `step` | number 0 to 5 | 0 | Which record: turns the ring 60° each step (when engaged). |
| `spin` | boolean | true | Turn the collar slowly while engaged. |

### `<fui-index-list>`

A numbered list of records. Selecting one fires fui-select.

Import: `src/blocks/index-list.js`

`value` moves `index`.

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

It has no `value`.

```html
<fui-adjust-panel for="#demo" open></fui-adjust-panel>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `for` | string | "" | Selector of the component to control. |
| `open` | boolean | false | Start expanded. |
| `label` | string | "Adjust" | Panel label. |

### `<fui-archive-settings>`

The switchboard for the Memory Archive: presets, one choice for each slot, a switch for each layer, and the link that gives the same page back.

Import: `src/blocks/archive-settings.js`

It has no `value`.

```html
<fui-archive-settings open choices='{"preset":"wreath"}'></fui-archive-settings>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `choices` | json | object | The choices in force, as an object. |
| `open` | boolean | false | Show the panel, not only its button. |

## Frame content

Holds, labels or divides words and pictures.

### `<fui-tick-row>`

A row of ticks with a taller tick every few steps, like a ruler.

Import: `src/marks/tick-row.js`

It has no `value`.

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

It has no `value`.

```html
<fui-bracket style="width:220px;height:120px;--fui-bracket-size:18px"></fui-bracket>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `signal` | boolean | false | Draw the corners in the signal colour. |

### `<fui-chevrons>`

A rail of chevrons pointing one way; the last one is in the signal colour.

Import: `src/marks/chevrons.js`

It has no `value`.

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

It has no `value`.

```html
<fui-tag>Iris · ink</fui-tag>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `signal` | boolean | false | Use the signal colour. |

### `<fui-frame>`

A container frame: chamfered corner brackets, a hairline edge, tick marks along the top and a label tab. The corners draw on at load. Wrap any content in it.

Import: `src/marks/frame.js`

It has no `value`.

```html
<fui-frame label="TELEMETRY · 02" style="width:280px;height:180px"><p style="margin:0">Content</p></fui-frame>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `label` | string | "" | Text on the tab at the top left. Empty hides the tab. |
| `draw` | boolean | true | Draw the corners on at load. |
| `glow` | boolean | false | A faint signal-colour glow on the corners. |
| `size` | number 12 to 120 | 36 | Corner length in px. |

### `<fui-stencil>`

Poster-size display type drawn as vector strokes: squared letters, slashed zero, cut corners. Fits its box, needs no font file. ghost leaves the last letters unlit, slice lets scan gaps through.

Import: `src/marks/stencil.js`

It has no `value`.

```html
<fui-stencil text="V.01" style="width:min(80vw,420px);height:130px"></fui-stencil>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `text` | string | "V.01" | What it says. Capitals, figures and common signs. |
| `weight` | number 0.02 to 0.3 | 0.13 | Stroke thickness, as a share of the letter height. |
| `cut` | number 0 to 2 | 0.7 | How much is cut off each corner. |
| `wide` | number 0.6 to 2 | 1.1 | Letter width. |
| `ghost` | number 0 to 8 | 0 | How many letters at the end are unlit. |
| `slice` | number 0 to 4 | 0 | Thin horizontal gaps cut through the letters. |
| `tone` | ink / dim / signal / signal-2 / signal-3 | "ink" | Which colour it is lit in. |
| `align` | start / middle / end | "start" | Where it sits in the box. |

### `<fui-rail>`

A long instrument edge: a hairline with bright runs, hollow couplings, ticks and ring nodes at its ends. Use it to frame a panel or to divide two. Long side sets the direction.

Import: `src/marks/rail.js`

```html
<fui-rail seed="A7" ends="both" ticks labels style="width:min(84vw,640px);height:44px"></fui-rail>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `seed` | string | "RAIL" | Places the runs and couplings. |
| `ends` | none / start / end / both | "none" | Which ends carry a ring node. |
| `ticks` | boolean | false | Fine divisions along one side. |
| `labels` | boolean | false | Small codes above the line. |
| `density` | number 0 to 1 | 0.5 | How many runs and couplings. |
| `value` | number 0 to 1 | 0 | A marker along the line. 0 hides it. |
| `flip` | boolean | false | Put ticks and labels on the other side. |

### `<fui-data-block>`

A block of very small instrument text with highlighted runs. Give it your own lines (put *stars* around a run to highlight it) or let the seed fill it. Drawn as strokes, so it stays crisp in a render.

Import: `src/marks/data-block.js`

`value` moves `lit`.

```html
<fui-data-block lines="*ARCHIVE*|0.5573 0456 023|DRIFT *LOCKED*|REV 12  0.35364|TR __ 23 0.3" size="8" style="width:220px;height:110px"></fui-data-block>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `lines` | string | "" | Text, one line per | sign. Empty fills it from the seed. |
| `seed` | string | "D1" | Picks the filler when there are no lines. |
| `size` | number 3 to 24 | 5 | Letter height in pixels. |
| `lit` | number 0 to 1 | 0.35 | How often filler lines carry a highlight. |
| `align` | start / end | "start" | Which side the lines hang from. |
| `tone` | ink / signal-2 / signal-3 | "ink" | Colour of the plain text. |

### `<fui-bezel>`

A machined metal border with chamfered corners, ribs and side bolts. The corners keep their shape at any size. Put a whole page or one panel inside.

Import: `src/marks/bezel.js`

It has no `value`.

```html
<fui-bezel style="width:320px;height:200px"><p style="margin:12px">Content</p></fui-bezel>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `margin` | number 16 to 60 | 28 | Border thickness in px. |
| `live` | boolean | true | Light the right-hand bolt in the signal colour. |

### `<fui-emblem-frame>`

Zac's line emblem wrapped round a clear centre: bent into a wreath, mirrored into a four-part crown, or standing straight as a housing.

Import: `src/objects/emblem-frame.js`

`value` moves `angle`.

```html
<fui-emblem-frame shape="wreath"></fui-emblem-frame>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `shape` | wreath / crown / housing | "wreath" | How the emblem is wrapped. |
| `angle` | number -3600 to 3600 | 0 | Rotation in degrees. It turns smoothly to a new value. |

### `<fui-record-sheet>`

The record readout: category and organisation, a big year in dot-matrix numerals and the code; or the headline figure.

Import: `src/blocks/record-sheet.js`

It has no `value`.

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

It has no `value`.

```html
<fui-caption></fui-caption>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `record` | json | object | A record object. |

### `<fui-proof-tile>`

A tile for the proof wall: a headline stat, a one-line claim, or a media image.

Import: `src/blocks/proof-tile.js`

It has no `value`.

```html
<fui-proof-tile kind="stat" figure="27→0" label="minutes of research per client"></fui-proof-tile>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `kind` | stat / claim / media | "stat" | Tile type. |
| `figure` | string | "180" | The big figure (stat). |
| `label` | string | "days of UX, ops and research" | Caption. |
| `text` | string | "Designer who researches." | Claim text. |
| `src` | string | "" | Image URL (media). |

### `<fui-ticker>`

A scrolling strip of short facts. Stops under reduced motion.

Import: `src/blocks/ticker.js`

It has no `value`.

```html
<fui-ticker items='["Designer who researches","NYU Tandon MSc","Singapore to New York"]'></fui-ticker>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `items` | json | [] | A list of strings. |
| `speed` | number 0.2 to 3 | 1 | Scroll speed multiplier. |

## Set the mood

Sits behind or over everything else.

### `<fui-lattice>`

The field behind an instrument: dots, plus signs, a ruled grid, slats, or contours that echo a polygon outward from the centre. hole keeps the middle clear. level lights points from the seed.

Import: `src/marks/lattice.js`

`value` moves `level`.

```html
<fui-lattice kind="contour" sides="5" hole=".34" style="width:min(80vw,460px);height:340px"></fui-lattice>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `kind` | dots / plus / grid / slats / contour | "dots" | What fills the field. |
| `step` | number 4 to 120 | 16 | Spacing in pixels. |
| `sides` | number 3 to 12 | 5 | Corners of the contour. |
| `hole` | number 0 to 1.2 | 0 | Radius kept clear, as a share of half the short side. |
| `level` | number 0 to 1 | 0.12 | How many points are lit, or for a contour how far out it glows. |
| `seed` | string | "F1" | Which points are lit. |
| `turn` | number 0 to 360 | 0 | Turns a contour, in degrees. |

### `<fui-halo>`

A graphite halo: contour lines traced through a slow noise field, held in a ring between clean inner and outer rules, with a tick bezel. The centre stays clear for an object.

Import: `src/objects/halo.js`

`value` moves `warp`.

```html
<fui-halo contours="26"></fui-halo>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `contours` | number 6 to 60 | 26 | Contour lines in the band. |
| `warp` | number 0 to 1 | 0.55 | How far the contours wander from circles. |
| `inner` | number 0.2 to 0.8 | 0.5 | Inner edge of the band, as a share of the radius. |
| `seed` | string | "FUI" | Seeds the field. |
| `drift` | number 0 to 3 | 1 | Speed the field moves. 0 freezes it. |

### `<fui-atmosphere>`

An effect layer over a scene: rain, dust, grain, scanlines, a sweep, slow contour lines, or the ink wash (a vignette and inverted scan that multiply into the paper, with data-fui-ink to print photographs as greyscale ink). It reads the theme for colour and defines none of its own.

Import: `src/atmospheres/atmosphere.js`

It has no `value`.

```html
<div style="position:relative;height:260px;background:var(--fui-surface)"><fui-atmosphere kind="rain"></fui-atmosphere></div>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `kind` | rain / dust / grain / scan / sweep / ink / contours | "grain" | Which effect. |
| `intensity` | number 0.2 to 2 | 1 | How strong. |

### `<fui-dress>`

The structure behind a screen. It measures its siblings and draws to fit them: a toned plate with heavy corners behind every [data-fui-panel], a beaded trace and capsules round the [data-fui-hero], leaders from each panel to the hero, and field detail only where there is empty room. Mark top and bottom bars with data-fui-bar. Detail 1 draws nothing.

Import: `src/atmospheres/dress.js`

It has no `value`.

```html
<div style="position:relative;height:300px;background:var(--fui-surface)"><fui-dress seed="ARC-01"></fui-dress><div data-fui-hero="round" style="position:absolute;left:50%;top:50%;width:150px;height:150px;transform:translate(-50%,-50%)"></div><div data-fui-panel="Log" style="position:absolute;left:12px;top:70px;width:110px;height:160px"></div></div>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `seed` | string | "DRESS-01" | Any text. The same seed and layout draw the same dressing. |
| `detail` | number 1 to 3 | 3 | 1 off, 2 plates, trace and leaders, 3 adds field detail in the empty areas. |
| `pad` | number 0 to 40 | 0 | Extra room in px between a panel and its plate. |

### `<fui-lens>`

A camera over the screen: light blooms, the corners go soft and dark. Put it last inside a positioned box. For stills, the film finish in tools/render.mjs does the same job at full quality.

Import: `src/atmospheres/lens.js`

It has no `value`.

```html
<fui-lens glow=".8" soft=".6"></fui-lens>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `glow` | number 0 to 2 | 0.8 | How far light spreads. |
| `soft` | number 0 to 2 | 0.5 | Blur toward the corners. |
| `shade` | number 0 to 1 | 0.6 | How dark the corners go. |

## Be the hero

The one large thing on a screen.

### `<fui-eye>`

A living mechanical eye: a globe in a bone socket, eight muscles, rib lids and a ring of 24 vertebrae that reads as a light meter. It wanders, blinks and follows the pointer. Tap to blink, hold to lock on, tap a muscle to pull it, drag round the ring to set the light.

Import: `src/objects/eye.js`

`value` moves `pupil`.

```html
<fui-eye></fui-eye>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `view` | whole / head / core | "whole" | Whole shows the stand; head is the ring and the eye; core is the eye and its socket alone, for the middle of a reticle. |
| `seed` | string | "FUI" | Changes the weave and tint of the iris. The default is the original. |
| `pupil` | number 0 to 0.85 | 0 | Pupil size. 0 lets the light decide. |
| `light` | number 1 to 24 | 8 | Light level, lit round the ring. More light closes the pupil. |
| `follow` | number 0 to 2 | 1 | How strongly the eye follows the pointer. 0 turns it off. |
| `lock` | boolean | false | Hold the gaze where it is and open the ring. |
| `asleep` | boolean | false | Close the lids. |
| `apart` | number 0 to 1 | 0 | Pull the parts apart. |
| `ground` | none / studio | "none" | None lets the page show through; studio adds the lit backdrop it was designed on. |
| `yaw` | number -180 to 180 | 0 | Turn from its best view, in degrees. |
| `pitch` | number -60 to 60 | 0 | Tilt from its best view, in degrees. |
| `zoom` | number 0.6 to 3 | 1 | Size in its box. |
| `finish` | original / ceramic / carbon / drawing | "original" | What it is made of. Original is the material it was designed in; ceramic is white shell over black carbon; carbon is all black with bright accents; drawing is line work in the ink of the theme. |
| `tint` | auto / theme / own | "auto" | The colour of its lights and accents. Auto is the theme, or the green that comes with a ceramic or carbon finish; theme is always the theme; own keeps ember orange. |
| `detail` * | auto / fine / coarse / poster | "auto" | How finely the model is built. Auto goes by size on the page; poster shows a still picture and never starts WebGL. |

\* Redraws the texture, so the adjust panel applies it when you release the slider.

### `<fui-spine>`

The spine unlock: seven flat brackets lock together, the drawing becomes a body with cord, muscle and shells, and the shells open from the middle out. Tap to play it either way, or drive progress yourself, for example from scroll.

Import: `src/objects/spine.js`

`value` moves `progress`.

```html
<fui-spine></fui-spine>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `progress` | number 0 to 1 | 1 | 0 is the flat drawing, about .45 is the body coming in, 1 is fully open. |
| `play` | boolean | false | Run from the drawing to open when it first appears. |
| `closeup` | number 0 to 7 | 0 | Move in on one segment, C1 to C7. 0 shows them all. |
| `ground` | none / studio | "none" | None lets the page show through; studio adds the lit backdrop it was designed on. |
| `yaw` | number -180 to 180 | 0 | Turn from its best view, in degrees. |
| `pitch` | number -60 to 60 | 0 | Tilt from its best view, in degrees. |
| `zoom` | number 0.6 to 3 | 1 | Size in its box. |
| `finish` | original / ceramic / carbon / drawing | "original" | What it is made of. Original is the material it was designed in; ceramic is white shell over black carbon; carbon is all black with bright accents; drawing is line work in the ink of the theme. |
| `tint` | auto / theme / own | "auto" | The colour of its lights and accents. Auto is the theme, or the green that comes with a ceramic or carbon finish; theme is always the theme; own keeps ember orange. |
| `detail` * | auto / fine / coarse / poster | "auto" | How finely the model is built. Auto goes by size on the page; poster shows a still picture and never starts WebGL. |

\* Redraws the texture, so the adjust panel applies it when you release the slider.

### `<fui-plated-disc>`

The geared reticle as a real machine: a 72-tooth ring, four planets and a 44-tooth sun in true mesh, under bone plates that fold back as it unlocks. The sight leans toward the pointer. Tap to open or close it.

Import: `src/objects/plated-disc.js`

`value` moves `progress`.

```html
<fui-plated-disc></fui-plated-disc>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `progress` | number 0 to 1 | 1 | 0 is locked and closed, 1 is open and running. |
| `play` | boolean | false | Unlock when it first appears. |
| `speed` | number 0 to 4 | 1 | How fast the gears run. |
| `lock` | boolean | false | Drop the four pawls. The rim first runs on to the next gap. |
| `closeup` | none / ring / planet / sun / sight / pawl | "none" | Move in on one part. |
| `ground` | none / studio | "none" | None lets the page show through; studio adds the lit backdrop it was designed on. |
| `yaw` | number -180 to 180 | 0 | Turn from its best view, in degrees. |
| `pitch` | number -60 to 60 | 0 | Tilt from its best view, in degrees. |
| `zoom` | number 0.6 to 3 | 1 | Size in its box. |
| `finish` | original / ceramic / carbon / drawing | "original" | What it is made of. Original is the material it was designed in; ceramic is white shell over black carbon; carbon is all black with bright accents; drawing is line work in the ink of the theme. |
| `tint` | auto / theme / own | "auto" | The colour of its lights and accents. Auto is the theme, or the green that comes with a ceramic or carbon finish; theme is always the theme; own keeps ember orange. |
| `detail` * | auto / fine / coarse / poster | "auto" | How finely the model is built. Auto goes by size on the page; poster shows a still picture and never starts WebGL. |

\* Redraws the texture, so the adjust panel applies it when you release the slider.

### `<fui-reliquary>`

The Seraph reliquary: a casket of six wings closed by seven seals, inside two wheels of eyes that watch the pointer. Tap to break the next seal; the seventh opens it and lets the light out. Rest on an eye and it holds your gaze.

Import: `src/objects/reliquary.js`

`value` moves `seals`.

```html
<fui-reliquary seals="6"></fui-reliquary>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `seals` | number 0 to 7 | 0 | How many seals are broken. Each of the first six opens a wing; the seventh opens the casket. |
| `ground` | none / studio | "none" | None lets the page show through; studio adds the lit backdrop it was designed on. |
| `yaw` | number -180 to 180 | 0 | Turn from its best view, in degrees. |
| `pitch` | number -60 to 60 | 0 | Tilt from its best view, in degrees. |
| `zoom` | number 0.6 to 3 | 1 | Size in its box. |
| `finish` | original / ceramic / carbon / drawing | "original" | What it is made of. Original is the material it was designed in; ceramic is white shell over black carbon; carbon is all black with bright accents; drawing is line work in the ink of the theme. |
| `tint` | auto / theme / own | "auto" | The colour of its lights and accents. Auto is the theme, or the green that comes with a ceramic or carbon finish; theme is always the theme; own keeps ember orange. |
| `detail` * | auto / fine / coarse / poster | "auto" | How finely the model is built. Auto goes by size on the page; poster shows a still picture and never starts WebGL. |

\* Redraws the texture, so the adjust panel applies it when you release the slider.

### `<fui-aquarium>`

A cybernetic longfin koi swimming in a glass vessel with a holographic shoal. A scan plane divides it: flesh and armour on one side, projected light on the other. Tap the glass and it turns, comes to you and rears up. It keeps its own dark room.

Import: `src/objects/aquarium.js`

`value` moves `flesh`.

```html
<fui-aquarium></fui-aquarium>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `flesh` | number 0 to 1 | 0.62 | How much of it is flesh. 0 is all projection, 1 is fully grown. |
| `open` | boolean | false | Lift the armour to show the spine. |
| `yaw` | number -180 to 180 | 0 | Turn from its best view, in degrees. |
| `pitch` | number -60 to 60 | 0 | Tilt from its best view, in degrees. |
| `zoom` | number 0.6 to 3 | 1 | Size in its box. |
| `finish` | original / ceramic / carbon / drawing | "original" | What it is made of. Original is the material it was designed in; ceramic is white shell over black carbon; carbon is all black with bright accents; drawing is line work in the ink of the theme. |
| `tint` | auto / theme / own | "auto" | The colour of its lights and accents. Auto is the theme, or the green that comes with a ceramic or carbon finish; theme is always the theme; own keeps ember orange. |
| `detail` * | auto / fine / coarse / poster | "auto" | How finely the model is built. Auto goes by size on the page; poster shows a still picture and never starts WebGL. |

\* Redraws the texture, so the adjust panel applies it when you release the slider.

### `<fui-memory-rotor>`

The deep rotor in true 3D: a well of eighteen three-lobed steel frames, each turned a little further than the last, with a six-lens memory gimbal in its mouth. Light climbs the frames as number rises. Drag the lens ring and the deep frames turn with it; tap to advance. The project view throws the memory into the air as light. Set core to hub for the well alone.

Import: `src/objects/memory-rotor.js`

`value` moves `number`.

```html
<fui-memory-rotor></fui-memory-rotor>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `view` | front / angle / side / gimbal / project | "front" | Where the camera stands. |
| `core` | memory / hub | "memory" | The memory gimbal, or the open well. |
| `spread` | number 0 to 1 | 0 | Pull the frames apart along the axis. |
| `lens` | number 0 to 1 | 0.5 | Focus of the memory. The middle is sharp. |
| `spin` | number 0 to 5 | 1 | How fast the well turns. |
| `run` | boolean | false | Advance through the lenses without stopping. |
| `number` | number 0 to 99 | 55 | How far up the light has climbed. |
| `yaw` | number -180 to 180 | 0 | Turn from its best view, in degrees. |
| `pitch` | number -60 to 60 | 0 | Tilt from its best view, in degrees. |
| `zoom` | number 0.6 to 3 | 1 | Size in its box. |
| `finish` | original / ceramic / carbon / drawing | "original" | What it is made of. Original is the material it was designed in; ceramic is white shell over black carbon; carbon is all black with bright accents; drawing is line work in the ink of the theme. |
| `tint` | auto / theme / own | "auto" | The colour of its lights and accents. Auto is the theme, or the green that comes with a ceramic or carbon finish; theme is always the theme; own keeps ember orange. |
| `detail` * | auto / fine / coarse / poster | "auto" | How finely the model is built. Auto goes by size on the page; poster shows a still picture and never starts WebGL. |

\* Redraws the texture, so the adjust panel applies it when you release the slider.

### `<fui-armoured-rotor>`

Concentric rings in hard-surface armour plate, as bone or gilded metal. Rings turn at their own speeds and the hub steps its number on a tap.

Import: `src/objects/armoured-rotor.js`

`value` moves `spread`.

```html
<fui-armoured-rotor></fui-armoured-rotor>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `view` | front / angle / side / close | "front" | Where the camera stands. |
| `count` | number 0 to 99 | 55 | The number on the hub. |
| `spin` | number 0 to 5 | 1 | How fast the rings turn. |
| `spread` | number 0 to 1 | 0 | Pull the layers apart along the axis. |
| `ground` | none / studio | "none" | None lets the page show through; studio adds the lit backdrop it was designed on. |
| `yaw` | number -180 to 180 | 0 | Turn from its best view, in degrees. |
| `pitch` | number -60 to 60 | 0 | Tilt from its best view, in degrees. |
| `zoom` | number 0.6 to 3 | 1 | Size in its box. |
| `finish` | bone / gilded / ceramic / carbon / drawing | "bone" | Bone is pale plate; gilded is gilt openwork with violet inlay. Ceramic is white shell over black carbon; carbon is all black with bright accents; drawing is line work in the ink of the theme. |
| `tint` | auto / theme / own | "auto" | The colour of its lights and accents. Auto is the theme, or the green that comes with a ceramic or carbon finish; theme is always the theme; own keeps ember orange. |
| `detail` * | auto / fine / coarse / poster | "auto" | How finely the model is built. Auto goes by size on the page; poster shows a still picture and never starts WebGL. |

\* Redraws the texture, so the adjust panel applies it when you release the slider.

### `<fui-brass-rotor>`

The winding weight of a watch, made large: a half-moon of slotted brass swings round an open movement of meshing wheels, blued screws, rubies and a beating balance. Tap to push the weight; it swings and settles, and the wheels wind.

Import: `src/objects/brass-rotor.js`

`value` moves `spread`.

```html
<fui-brass-rotor></fui-brass-rotor>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `view` | front / angle / side / close | "front" | Where the camera stands. |
| `run` | boolean | true | Swing by itself. |
| `spread` | number 0 to 1 | 0 | Pull the layers apart along the axis. |
| `sound` | boolean | false | Ticks and a soft whirr. A browser plays them only after a click on the page. |
| `ground` | none / studio | "none" | None lets the page show through; studio adds the lit backdrop it was designed on. |
| `yaw` | number -180 to 180 | 0 | Turn from its best view, in degrees. |
| `pitch` | number -60 to 60 | 0 | Tilt from its best view, in degrees. |
| `zoom` | number 0.6 to 3 | 1 | Size in its box. |
| `finish` | original / ceramic / carbon / drawing | "original" | What it is made of. Original is the material it was designed in; ceramic is white shell over black carbon; carbon is all black with bright accents; drawing is line work in the ink of the theme. |
| `tint` | auto / theme / own | "auto" | The colour of its lights and accents. Auto is the theme, or the green that comes with a ceramic or carbon finish; theme is always the theme; own keeps ember orange. |
| `detail` * | auto / fine / coarse / poster | "auto" | How finely the model is built. Auto goes by size on the page; poster shows a still picture and never starts WebGL. |

\* Redraws the texture, so the adjust panel applies it when you release the slider.

### `<fui-clockwork-orb>`

Memory orb in steampunk clockwork: fourteen records on a brass wheel of gears, walnut and dial rows. Tap a record and the machine unlocks, turns, locks and loads it into the orb. Tap the orb to look inside.

Import: `src/objects/clockwork-orb.js`

`value` moves `record`.

```html
<fui-clockwork-orb></fui-clockwork-orb>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `view` | front / angle / side / orb | "front" | Where the camera stands. |
| `record` | string | "REL" | Code of the record inside the orb, from records/all.json. |
| `run` | boolean | false | Load the next record every few seconds. |
| `spread` | number 0 to 1 | 0 | Pull the layers apart along the axis. |
| `sound` | boolean | false | Ticks and clunks. A browser plays them only after a click on the page. |
| `ground` | none / studio | "none" | None lets the page show through; studio adds the lit backdrop it was designed on. |
| `yaw` | number -180 to 180 | 0 | Turn from its best view, in degrees. |
| `pitch` | number -60 to 60 | 0 | Tilt from its best view, in degrees. |
| `zoom` | number 0.6 to 3 | 1 | Size in its box. |
| `finish` | original / ceramic / carbon / drawing | "original" | What it is made of. Original is the material it was designed in; ceramic is white shell over black carbon; carbon is all black with bright accents; drawing is line work in the ink of the theme. |
| `tint` | auto / theme / own | "auto" | The colour of its lights and accents. Auto is the theme, or the green that comes with a ceramic or carbon finish; theme is always the theme; own keeps ember orange. |
| `detail` * | auto / fine / coarse / poster | "auto" | How finely the model is built. Auto goes by size on the page; poster shows a still picture and never starts WebGL. |

\* Redraws the texture, so the adjust panel applies it when you release the slider.

### `<fui-hex-orb>`

The memory orb in a cleaner, Arcane-like style: black veined marble, pale gold tracery, a floating triangle, blades that part as it unlocks and needles that close over the orb.

Import: `src/objects/hex-orb.js`

`value` moves `record`.

```html
<fui-hex-orb></fui-hex-orb>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `view` | front / angle / side / orb | "front" | Where the camera stands. |
| `record` | string | "REL" | Code of the record inside the orb, from records/all.json. |
| `run` | boolean | false | Load the next record every few seconds. |
| `spread` | number 0 to 1 | 0 | Pull the layers apart along the axis. |
| `sound` | boolean | false | Ticks and clunks. A browser plays them only after a click on the page. |
| `ground` | none / studio | "none" | None lets the page show through; studio adds the lit backdrop it was designed on. |
| `yaw` | number -180 to 180 | 0 | Turn from its best view, in degrees. |
| `pitch` | number -60 to 60 | 0 | Tilt from its best view, in degrees. |
| `zoom` | number 0.6 to 3 | 1 | Size in its box. |
| `finish` | original / ceramic / carbon / drawing | "original" | What it is made of. Original is the material it was designed in; ceramic is white shell over black carbon; carbon is all black with bright accents; drawing is line work in the ink of the theme. |
| `tint` | auto / theme / own | "auto" | The colour of its lights and accents. Auto is the theme, or the green that comes with a ceramic or carbon finish; theme is always the theme; own keeps ember orange. |
| `detail` * | auto / fine / coarse / poster | "auto" | How finely the model is built. Auto goes by size on the page; poster shows a still picture and never starts WebGL. |

\* Redraws the texture, so the adjust panel applies it when you release the slider.

### `<fui-forge-gimbal>`

A mechanical iris built from two Forge dials: eight pistons push rockers, the rockers turn a cam ring, and its slots swing twelve shutter blades. Tap and it closes, indexes the ring and opens on the next of six library pieces. Two finishes, and it comes apart.

Import: `src/objects/forge-gimbal.js`

`value` moves `iris`.

```html
<fui-forge-gimbal></fui-forge-gimbal>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `iris` | number 0 to 1 | 0.74 | How far the shutter is open. |
| `show` | number 1 to 6 | 1 | What is behind it: eye, radar, eclipse, signal wheel, heading or constellation. |
| `tilt` | number 0 to 1 | 0.35 | How far the gimbal swings. |
| `unlatch` | number 0 to 1 | 0 | Slide the armour corners out. |
| `explode` | number 0 to 1 | 0 | Pull the drive train apart along the axis. |
| `run` | boolean | false | Keep advancing. |
| `yaw` | number -180 to 180 | 0 | Turn from its best view, in degrees. |
| `pitch` | number -60 to 60 | 0 | Tilt from its best view, in degrees. |
| `zoom` | number 0.6 to 3 | 1 | Size in its box. |
| `finish` | machine / relic / ceramic / carbon / drawing | "machine" | Machine is lit metal; relic is drawn in coral line with teal where it is live. Ceramic is white shell over black carbon; carbon is all black with bright accents; drawing is line work in the ink of the theme. |
| `tint` | auto / theme / own | "auto" | The colour of its lights and accents. Auto is the theme, or the green that comes with a ceramic or carbon finish; theme is always the theme; own keeps ember orange. |
| `detail` * | auto / fine / coarse / poster | "auto" | How finely the model is built. Auto goes by size on the page; poster shows a still picture and never starts WebGL. |

\* Redraws the texture, so the adjust panel applies it when you release the slider.

### `<fui-orb>`

A glass sphere with a surface texture: seeded contour rings with a record code, an engraved emblem, or a picture or clip. Drag to roll.

Import: `src/objects/orb.js`

`value` moves `glass`.

```html
<fui-orb texture="glyph" seed="AROMA"></fui-orb>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `texture` * | glyph / emblem / media | "glyph" | Surface texture. media shows a picture or clip through the glass, and falls back to glyph without one. |
| `seed` * | string | "FUI" | Record code printed on the plate; also seeds the rings. |
| `emblem` * | string | "" | URL of a white-on-transparent emblem image (texture="emblem"). |
| `media` * | string | "" | Image URL (texture="media"). Also stands in while a clip loads. |
| `video` * | string | "" | Clip URL (texture="media"). Plays silently; skipped under reduced motion. |
| `invert` | boolean | false | Invert the picture, for dark footage on a light theme. |
| `glass` | number 0 to 2.5 | 1 | Refraction strength. |
| `spin` | number 0 to 8 | 1 | Slow turning. |
| `follow` | number 0 to 2 | 1 | Cursor and scroll roll. 0 turns it off. |

\* Redraws the texture, so the adjust panel applies it when you release the slider.

### `<fui-aperture>`

A lens diaphragm: overlapping blades round a polygon opening, inside an f-stop bezel. It stays open at rest and stops down as the cursor comes close, as if looking back. Set open to drive it yourself.

Import: `src/objects/aperture.js`

`value` moves `open`.

```html
<fui-aperture blades="9"></fui-aperture>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `blades` | number 5 to 16 | 9 | Number of blades. |
| `open` | number -1 to 1 | -1 | How open, 0 to 1. -1 lets the cursor drive it. |
| `reach` | number 0.2 to 3 | 1.2 | How far away the cursor is felt, in widths of the element. |

### `<fui-holo>`

A lit 3D hologram in the theme colours: a hauler section, a reactor, half a turbine, an optic, a talon craft or a chart plate. Show it solid, x-ray, wire or as points; pull it apart; cut it open. The seed changes the build. Drag or use the arrow keys to turn it.

Import: `src/objects/holo.js`

`value` moves `explode`.

```html
<fui-holo model="reactor" spin></fui-holo>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `model` | hauler / reactor / turbine / optic / talon / chart | "reactor" | Which machine. |
| `seed` * | string | "H1" | Moves plates, counts and proportions. |
| `look` | solid / xray / wire / points | "solid" | How it is lit. |
| `yaw` | number -180 to 180 | 0 | Turn from its best view, in degrees. |
| `pitch` | number -90 to 90 | 0 | Tilt from its best view, in degrees. |
| `roll` | number -180 to 180 | 0 | Roll in the picture plane. |
| `zoom` | number 0.4 to 3 | 1 | Size in its box. |
| `explode` | number 0 to 1 | 0 | How far the parts fly out. |
| `cut` | number 0 to 1 | 1 | Section plane. 1 is whole; lower shows the inside, hatched. |
| `spin` | boolean | false | Turn slowly. |
| `mirror` | boolean | false | Flip it left to right, for matched pairs. |

\* Redraws the texture, so the adjust panel applies it when you release the slider.

### `<fui-eclipse>`

A small moon held in two crescents of light, inside a corona of fine radial dashes. value is the phase: the crescents open and close as it moves.

Import: `src/objects/eclipse.js`

```html
<fui-eclipse value=".35" spin></fui-eclipse>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `value` | number 0 to 1 | 0.35 | Phase, 0 new to 1 full. |
| `seed` | string | "E1" | Craters and the breaks in the corona. |
| `rays` | number 60 to 360 | 216 | Dashes in one ring of the corona. |
| `spin` | boolean | false | Let the corona drift. |

### `<fui-rotor>`

A twisting well seen from its mouth: fourteen three-lobed frames, each turned a little further than the last, sharp at the bottom and out of focus toward the viewer. Light climbs the frames as number rises. Moving the pointer shifts the depths, and changing number twists the well.

Import: `src/objects/rotor.js`

`value` moves `number`.

```html
<fui-rotor number="55" spin></fui-rotor>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `number` | number 0 to 99 | 55 | How far up the light has climbed. |
| `seed` * | string | "R1" | What hangs on each frame. |
| `focus` | number 0 to 1 | 0 | Which depth is sharp, 0 the bottom to 1 the nearest frame. |
| `blur` | number 0 to 2 | 1 | How soft the rest gets. |
| `zoom` | number 0.4 to 2 | 1 | Size. |
| `spin` | boolean | false | Turn the well slowly, with a wave running up the twist. |

\* Redraws the texture, so the adjust panel applies it when you release the slider.

### `<fui-gimbal>`

A 3D gyroscope whose core opens like an eye onto whatever you put inside: an orb, a picture, a clip. It draws itself, spins up and locks. Drag to spin it.

Import: `src/objects/gimbal.js`

`value` moves `time`.

```html
<fui-gimbal open><fui-orb seed="REL"></fui-orb></fui-gimbal>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `open` | boolean | false | Open the core. Turning it off shuts it again. |
| `intro` | boolean | false | Play the opening from a bare drawing when it first appears. |
| `turn` | number -50 to 50 | 0 | Ring position in whole turns. The rings tumble to a new value and click home. |
| `time` | number -1 to 7 | -1 | Scrub the opening by hand, in seconds. -1 lets it run. |
| `solid` | number 0 to 1 | 1 | Shading strength. 0 leaves only the ink lines. |
| `wire` | boolean | false | Lines only: no fill, no shading. White on black in the blueprint theme. |
| `spin` | boolean | true | Let a pointer spin it. |
| `src` | string | "" | URL of another model baked by tools/bake-model.py. Empty uses the built-in one. |

### `<fui-blueprint>`

Technical drawings of the Orbital Iris Core and the Gripper Claw, one part at a time. Several parts move: blades turn, rods extend, jaws close.

Import: `src/objects/blueprint.js`

`value` moves `amount`.

```html
<fui-blueprint part="blades" amount="0.5"></fui-blueprint>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `part` | housing / blades / bearing / actuator / actuator-ring / manifold / drive-section / piston-section / cutaway / gripper / pivot-section | "blades" | Which drawing to show. |
| `amount` | number 0 to 1 | 0 | How far the part has moved. Parts with nothing to move ignore it. |
| `notes` | boolean | true | Show dimensions and callouts. |

## Whole screens

Finished screens made from the other pieces.

### `<fui-fragments-ladder>`

The Fragments pitch ladder: a sticky stage that steps through records as you scroll, with an object in the middle, lit lanes by kind and readouts.

Import: `src/scenes/fragments-ladder.js`

It has no `value`.

```html
<fui-fragments-ladder records="#projects" filter="tier:secondary" object="orb"></fui-fragments-ladder>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `records` | json | [] | A JSON array, or a #selector of a JSON script. |
| `src` | string | "" | URL of a records JSON file. |
| `filter` | string | "" | key:value, for example tier:secondary. |
| `object` | orb / eye | "orb" | The object in the middle. |
| `reticle` | boolean | false | Frame the object with the reticle. |
| `scale` | boolean | false | Add the SYS | TRG pitch scale. |
| `adjust` | boolean | false | Show the adjust panel for the object. |
| `quiet` | boolean | false | Dim the ladder at rest; it lights up while scrolling. |
| `heading` | string | "Fragments" | Large heading. |
| `kicker` | string | "Fragments · secondary work" | Small line above the heading. |

### `<fui-iris-read>`

The Iris read scene: scroll through records while the mechanical eye blinks and takes in each one. Quiet at rest; reticle and scale appear on scroll or hover.

Import: `src/scenes/iris-read.js`

It has no `value`.

```html
<fui-iris-read records="#projects" filter="tier:secondary" adjust></fui-iris-read>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `records` | json | [] | A JSON array, or a #selector of a JSON script. |
| `src` | string | "" | URL of a records JSON file. |
| `filter` | string | "" | key:value, for example tier:secondary. |
| `object` | orb / eye | "eye" | The object in the middle. |
| `reticle` | boolean | true | Frame the object with the reticle. |
| `scale` | boolean | true | Add the SYS | TRG pitch scale. |
| `adjust` | boolean | false | Show the adjust panel for the object. |
| `quiet` | boolean | true | Dim the ladder at rest; it lights up while scrolling. |
| `heading` | string | "Fragments" | Large heading. |
| `kicker` | string | "Fragments · iris read" | Small line above the heading. |

### `<fui-archive-hero>`

The Memory Archive hero: a glass orb inside a record dial, the record readouts either side, a caption and the index. Pick a record with the dial, the list or the arrow keys.

Import: `src/scenes/archive-hero.js`

It has no `value`.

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

### `<fui-memory-archive>`

The Memory Archive as one page with parts you swap: an orb, the frame round it, a way to move between records, a look, and layers that switch on and off. Presets name the combinations.

Import: `src/scenes/memory-archive.js`

`value` moves `index`.

```html
<fui-memory-archive records="#projects" preset="gimbal"></fui-memory-archive>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `records` | json | [] | A JSON array, or a #selector of a JSON script. |
| `src` | string | "" | URL of a records JSON file. |
| `filter` | string | "" | key:value filter for the records round the orb, for example tier:hero. The index always lists all of them. |
| `base` | string | "" | Prefix for the records’ image and video paths. |
| `index` | number 0 to 99 | 0 | Current record. |
| `preset` | gimbal / six / relic / halo / reticle / ladder / hybrid / wreath / crown / housing / bare | "relic" | A named set of choices. See src/archive/options.js. |
| `orb` |  / glass / glyph / emblem | "" | Surface of the orb. Empty follows the preset. |
| `frame` |  / gimbal / relic / reticle / halo / wreath / crown / housing / none | "" | What stands round it. Empty follows the preset. |
| `nav` |  / ring / orbs / ladder / dial | "" | How to move between records. Empty follows the preset. |
| `look` |  / white / ink / red | "" | Colours. Empty follows the preset. |
| `hardware` |  / on / off | "" | Metal border and knobs. Wide screens only. Empty follows the preset. |
| `readouts` |  / on / off | "" | Title and record count. Empty follows the preset. |
| `background` |  / on / off | "" | Contours and grain. Empty follows the preset. |
| `intro` |  / on / off | "" | Play the opening. Empty follows the preset. |
| `list` |  / on / off | "" | All projects, under the archive. Empty follows the preset. |
| `fragments` |  / on / off | "" | The smaller projects on a ladder, under the archive. Empty follows the preset. |
| `settings` | boolean | false | Show the settings panel. For designing, not for visitors. |
| `link` | boolean | false | Read choices from the page address, and keep the address up to date. |

### `<fui-hybrid>`

The Hybrid page: a reticle-framed orb for the hero projects, then the Fragments ladder for the secondary ones. One records file feeds both.

Import: `src/scenes/hybrid.js`

It has no `value`.

```html
<fui-hybrid src="../records/all.json"></fui-hybrid>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `records` | json | [] | A JSON array, or a #selector of a JSON script, holding both tiers. |
| `src` | string | "" | URL of a records JSON file with tier hero and secondary. |
| `object` | orb / eye | "orb" | The object in the ladder. |
| `frame` | dial / reticle | "reticle" | Instrument round the hero orb. |
| `texture` | glyph / emblem | "glyph" | Hero orb surface. |
| `emblem` | string | "" | Emblem URL for texture="emblem". |

### `<fui-sheet>`

An engineering drawing of a 3D piece, ruled live from the model: a main view you can turn, a section with the cut hatched, a side view, a magnified detail, part names, and dimensions measured as it moves.

Import: `src/scenes/sheet.js`

It has no `value`.

```html
<fui-sheet piece="eye" paper="black"></fui-sheet>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `piece` | eye / spine / plated-disc / reliquary / memory-rotor / forge-gimbal / aquarium / armoured-rotor / brass-rotor / clockwork-orb / hex-orb | "eye" | The 3D piece to draw. |
| `paper` | black / blue / white / theme | "black" | Paper and ink. Theme takes both from the page. |
| `notes` | boolean | true | Show part names, dimensions and degrees. |

### `<fui-cinema>`

A film-title HUD: three tall instrument plates side by side, one plate alone, or the deep rotor full bleed. Six plate designs (survey, specimen, reactor, eclipse, chrono, optics) are built from the library, and the seed fills them. On a narrow screen the plates stack.

Import: `src/scenes/cinema.js`

It has no `value`.

```html
<fui-cinema seed="V-01" panels="survey,specimen,reactor"></fui-cinema>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `seed` | string | "V-01" | Decides the plates, machines and data. The same seed gives the same screen. |
| `layout` | triptych / single / rotor | "triptych" | Three plates, one plate or the rotor. |
| `panels` | string | "" | Name the plates, with an optional seed each: survey:A1,chrono,optics. |
| `gap` | number 0 to 200 | 0 | Space between plates, in design pixels. |
| `live` | boolean | false | Let holograms, rings and signals move. |
| `lens` | boolean | true | Bloom, soft corners and shade over the screen. |

## Old names

These still work and say so once in the console. Use the new name in anything you write now.

| Old | Now |
| --- | --- |
| `<fui-relic-reticle value>` | `<fui-relic-reticle reading>` |
| `<fui-cyberpunk-dial value="3">` | `<fui-dial look="strata" index="3">` |
| `<fui-blade-ring value="3">` | `<fui-dial look="blade" index="3">` |
| `<fui-nib-dial value="3">` | `<fui-dial look="nib" index="3">` |
| `<fui-forge value="3">` | `<fui-dial look="forge" index="3">` |
| `<fui-proof-tile value>` | `<fui-proof-tile figure>` |
