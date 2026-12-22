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

A container frame: chamfered corner brackets, a hairline edge, tick marks along the top and a label tab. The corners draw on at load. Wrap any content in it.

Import: `src/marks/frame.js`

```html
<fui-frame label="TELEMETRY · 02" style="width:280px;height:180px"><p style="margin:0">Content</p></fui-frame>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `label` | string | "" | Text on the tab at the top left. Empty hides the tab. |
| `draw` | boolean | true | Draw the corners on at load. |
| `glow` | boolean | false | A faint signal-colour glow on the corners. |
| `size` | number 12 to 120 | 36 | Corner length in px. |

### `<fui-badge>`

An insignia: a lettered outer ring, a segmented bezel, a plate and a core that pulses. Click it and the layers lift into an exploded isometric stack with a callout for each; click again to close.

Import: `src/marks/badge.js`

```html
<fui-badge label="MEMORY ARCHIVE · FUI" code="05"></fui-badge>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `open` | boolean | false | Show the exploded stack. |
| `sides` | number 3 to 12 | 6 | Sides of the plate. |
| `label` | string | "MEMORY ARCHIVE · FUI" | Text round the outer ring. |
| `code` | string | "05" | Figure on the core plate. |

### `<fui-bezel>`

A machined metal border with chamfered corners, ribs and side bolts. The corners keep their shape at any size. Put a whole page or one panel inside.

Import: `src/marks/bezel.js`

```html
<fui-bezel style="width:320px;height:200px"><p style="margin:12px">Content</p></fui-bezel>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `margin` | number 16 to 60 | 28 | Border thickness in px. |
| `live` | boolean | true | Light the right-hand bolt in the signal colour. |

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

A pitch ladder with one rung per step. The twin ladders slide so the current rung sits on the horizon between a pair of brackets, with a SYS | TRG header and a segmented step counter. Quiet until it moves unless told otherwise.

Import: `src/instruments/pitch-scale.js`

```html
<fui-pitch-scale value="3" of="8" reveal style="--fui-pitch-width:640px"></fui-pitch-scale>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `value` | number 0 to 20 | 0 | Current step, 0 based. Fractions slide smoothly. |
| `of` | number 1 to 20 | 8 | Number of steps (rungs). |
| `left` | string | "SYS" | Left header label. |
| `right` | string | "TRG" | Right header label. |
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

### `<fui-luopan>`

A Chinese geomantic compass. The plate carries the eight trigrams and the 24 mountains and turns under a fixed hairline; the readout names the mountain you are facing and the one you sit on. Drag to turn it.

Import: `src/instruments/luopan.js`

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

### `<fui-helm-dial>`

A cockpit console: a large bezel with a smaller aim assembly set low inside it. Drag the aim about the bezel; when it nears the centre the nucleus lights and the dial reads LOCK.

Import: `src/instruments/helm-dial.js`

```html
<fui-helm-dial></fui-helm-dial>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `x` | number -1 to 1 | 0.28 | Aim offset across, -1 to 1. |
| `y` | number -1 to 1 | 0.62 | Aim offset down, -1 to 1. |
| `tolerance` | number 0.05 to 0.5 | 0.18 | How close to the centre counts as locked. |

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

### `<fui-wing-reticle>`

A symmetrical winged visor HUD at full detail, imported from its source SVG: crescent wings either side of a lens with a dot matrix, a top crown and a bottom stem. Accents use the signal colour. Close it and the wings slide in and dim.

Import: `src/instruments/wing-reticle.js`

```html
<fui-wing-reticle style="--fui-wing-size:480px"></fui-wing-reticle>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `open` | boolean | true | Wings out. Off slides them in and dims the accents. |
| `pulse` | boolean | true | Slow ripple through the dot matrix. |

### `<fui-knob>`

A knurled metal knob that clicks between stops. Drag up or down, scroll, tap to step, or use the arrow keys.

Import: `src/instruments/knob.js`

```html
<fui-knob label="Year" options='["2023","2024","2025","2026"]' value="3"></fui-knob>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `value` | number 0 to 100 | 0 | Current stop, counted from 0. |
| `stops` | number 2 to 101 | 8 | How many stops, when there are no named options. |
| `options` | json | [] | Names for the stops, as a JSON array. |
| `sweep` | number 60 to 340 | 270 | Degrees between the first and last stop. |
| `label` | string | "Level" | Name shown under the knob and read aloud. |

### `<fui-toggle>`

A two-position ball switch. The ball rises and lights in the signal colour when it is on.

Import: `src/instruments/toggle.js`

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

```html
<fui-key label="Open record" lit></fui-key>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `label` | string | "Go" | Text on the key. |
| `lit` | boolean | false | Light the lamp. |
| `shape` | bar / round | "bar" | Bar with a label, or a round key with only the lamp. |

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

A glass sphere with a surface texture: seeded contour rings with a record code, an engraved emblem, or a picture or clip. Drag to roll.

Import: `src/objects/orb.js`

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

```html
<fui-aperture blades="9"></fui-aperture>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `blades` | number 5 to 16 | 9 | Number of blades. |
| `open` | number -1 to 1 | -1 | How open, 0 to 1. -1 lets the cursor drive it. |
| `reach` | number 0.2 to 3 | 1.2 | How far away the cursor is felt, in widths of the element. |

### `<fui-halo>`

A graphite halo: contour lines traced through a slow noise field, held in a ring between clean inner and outer rules, with a tick bezel. The centre stays clear for an object.

Import: `src/objects/halo.js`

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

### `<fui-emblem>`

The mech crest at full detail, from its source paths rather than a redraw: mirrored antenna arms, angular wing brackets, a ticked ring, an accent collar and a core. Engaged, the arms fold down, the brackets fade, the collar turns and the ring steps 60° per record.

Import: `src/objects/emblem.js`

```html
<fui-emblem engaged step="2" style="--fui-emblem-size:420px"></fui-emblem>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `engaged` | boolean | false | Fold the arms and brackets in, ready to frame a reticle. |
| `step` | number 0 to 5 | 0 | Which record: turns the ring 60° each step (when engaged). |
| `spin` | boolean | true | Turn the collar slowly while engaged. |

### `<fui-blade-ring>`

A dense mechanical wheel in concentric bands: a hex core with a number, a ring of medallions, two rings of fine digits, a wheel of cells divided by T-headed spokes, and a beaded rim, with a forked stem at each cardinal point. Four-fold symmetric. One cell is lit; click a cell or use the arrow keys to move it.

Import: `src/objects/blade-ring.js`

```html
<fui-blade-ring value="5"></fui-blade-ring>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `value` | number 0 to 47 | 0 | Which cell is lit, 0 based. |
| `count` | number 12 to 48 | 24 | Number of cells (a multiple of four keeps it symmetric). |
| `spin` | boolean | true | Turn the digit rings slowly, in opposite directions. |
| `auto` | boolean | false | Step round the cells on its own. |

### `<fui-nib-dial>`

The 36-blade nib dial at full detail, imported from its source SVG rather than redrawn: every path is kept and only the paint is mapped to the theme. One blade is lit; click a blade or use the arrow keys to move it.

Import: `src/objects/nib-dial.js`

```html
<fui-nib-dial value="8"></fui-nib-dial>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `value` | number 0 to 35 | 0 | Which blade is lit, 0 to 35, clockwise from the top. |
| `label` | string | "BLADE" | Caption under the number. |
| `readout` | boolean | true | Show the number in the core. |
| `auto` | boolean | false | Step round the blades on its own. |

### `<fui-forge>`

A procedurally generated instrument: a core, concentric bands and outer ornaments drawn from parts of other library components (blade-ring cells, range-ring strokes, luopan plates, karbandi lattices and more), kept to one symmetry. The seed decides everything, so the same seed always gives the same piece. Arrow keys step the lit item.

Import: `src/objects/forge.js`

```html
<fui-forge seed="ARC-07" fold="8"></fui-forge>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `seed` | string | "FORGE-01" | Any text. The same seed draws the same piece. |
| `fold` | auto / 4 / 6 / 8 / 12 | "auto" | Symmetry. auto lets the seed choose. |
| `density` | number 0 to 1 | 0.5 | How tightly the bands pack, 0 sparse to 1 dense. |
| `value` | number 0 to 95 | 0 | Which item of the accent band is lit. |
| `spin` | boolean | true | Turn the digit rings, segments and lattices slowly. |
| `spec` | json | object | A full plan from forgeSpec() or reroll(); when set it is drawn instead of the seed. |

### `<fui-gimbal>`

A 3D gyroscope whose core opens like an eye onto whatever you put inside: an orb, an iris, a picture. It draws itself, spins up and locks. Drag to spin it.

Import: `src/objects/gimbal.js`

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

```html
<fui-blueprint part="blades" amount="0.5"></fui-blueprint>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `part` | housing / blades / bearing / actuator / actuator-ring / manifold / drive-section / piston-section / cutaway / gripper / pivot-section | "blades" | Which drawing to show. |
| `amount` | number 0 to 1 | 0 | How far the part has moved. Parts with nothing to move ignore it. |
| `notes` | boolean | true | Show dimensions and callouts. |

### `<fui-emblem-frame>`

Zac's line emblem wrapped round a clear centre: bent into a wreath, mirrored into a four-part crown, or standing straight as a housing.

Import: `src/objects/emblem-frame.js`

```html
<fui-emblem-frame shape="wreath"></fui-emblem-frame>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `shape` | wreath / crown / housing | "wreath" | How the emblem is wrapped. |
| `angle` | number -3600 to 3600 | 0 | Rotation in degrees. It turns smoothly to a new value. |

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

### `<fui-archive-settings>`

The switchboard for the Memory Archive: presets, one choice for each slot, a switch for each layer, and the link that gives the same page back.

Import: `src/blocks/archive-settings.js`

```html
<fui-archive-settings open choices='{"preset":"wreath"}'></fui-archive-settings>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `choices` | json | object | The choices in force, as an object. |
| `open` | boolean | false | Show the panel, not only its button. |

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

### `<fui-memory-archive>`

The Memory Archive as one page with parts you swap: an orb, the frame round it, a way to move between records, a look, and layers that switch on and off. Presets name the combinations.

Import: `src/scenes/memory-archive.js`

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
| `preset` | gimbal / six / relic / halo / reticle / ladder / hybrid / wreath / crown / housing / bare | "gimbal" | A named set of choices. See src/archive/options.js. |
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

An effect layer over a scene: rain, dust, grain, scanlines, a sweep, slow contour lines, or the ink wash (a vignette and inverted scan that multiply into the paper, with data-fui-ink to print photographs as greyscale ink). It reads the theme for colour and defines none of its own.

Import: `src/atmospheres/atmosphere.js`

```html
<div style="position:relative;height:260px;background:var(--fui-surface)"><fui-atmosphere kind="rain"></fui-atmosphere></div>
```

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `kind` | rain / dust / grain / scan / sweep / ink / contours | "grain" | Which effect. |
| `intensity` | number 0.2 to 2 | 1 | How strong. |
