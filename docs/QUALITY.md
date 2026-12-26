# Quality bar

Every component is held to the same seven checks. `gallery/review.html` shows them all on one sheet, in any theme, so they can be compared side by side.

1. Reads at 190px and at 600px: no detail collapses, nothing overflows its box.
2. Has at least three line weights or tones, not one uniform hairline.
3. One lead accent (`signal`) at most, used for the thing that is live. Support accents (`signal-2`, `signal-3`) only from detail 2: readings and leaders, limits and status lights.
4. Symmetric where the form implies symmetry.
5. Holds in every theme with no colour of its own.
6. Does something: a value, a state or a pointer changes it.
7. Drawn art is imported, not redrawn. Code draws only what a value reshapes.

## Imported or drawn in code

A component is **imported** when its look is artwork: the source SVG is kept path for path by `tools/import-svg.mjs` and only its paint is mapped to tokens (see CONTRIBUTING). It is **code-drawn** only when a prop changes its geometry, so no fixed drawing could serve.

| Imported (art, `meta.drawn = 'imported'`) | Why |
|---|---|
| `fui-reticle`, `fui-relic-reticle` | pasted reticle artwork, layers revealed by state |
| `fui-wing-reticle` | pasted visor artwork; wings slide, matrix pulses |
| `fui-emblem` | the mech crest's source paths; layers fold and turn |
| `fui-dial look="nib"` | the 36-blade dial; blades are lit and clicked |
| `fui-emblem-frame` | the emblem bent into a wreath, a crown and a housing |
| `fui-blueprint` | the Orbital Iris Core and Gripper Claw sheets, path for path; blades, rods and jaws move |

| Code-drawn | The value that reshapes it |
|---|---|
| `fui-tick-row`, `fui-chevrons`, `fui-frame`, `fui-badge` | count, size, sides, label length |
| `fui-pitch-scale`, `fui-heading-tape`, `fui-compass`, `fui-luopan`, `fui-bearing-stack` | steps, heading, bearing arithmetic |
| `fui-dial` (ring, strata), `fui-geared-reticle`, `fui-range-ring`, `fui-signal-wheel`, `fui-radar`, `fui-helm-dial` | count, teeth, rings, value, sweep |
| `fui-eye`, `fui-spine`, `fui-plated-disc`, `fui-reliquary`, `fui-memory-rotor`, `fui-forge-gimbal`, `fui-aquarium`, `fui-armoured-rotor`, `fui-brass-rotor`, `fui-clockwork-orb`, `fui-hex-orb` | progress, seals, level, pose, light. Check 5 does not apply: they keep their own materials |
| `fui-orb`, `fui-aperture`, `fui-halo`, `fui-karbandi` | seed, blades, divisions, noise |
| `fui-dial` (blade, forge) | cell count, generated bands |
| `fui-stencil`, `fui-rail`, `fui-node`, `fui-data-block`, `fui-bar-stack`, `fui-lattice` | text, box size, rows, value, spacing |
| `fui-fan`, `fui-chrono`, `fui-constellation`, `fui-waveform` | span, value, points, samples |
| `fui-holo`, `fui-eclipse`, `fui-rotor` | model, seed, angle, depth |
| `fui-gimbal` | clock, turns and openness pose a baked CAD model |
| `fui-bezel`, `fui-knob`, `fui-toggle`, `fui-key` | box size, stop, state |
| `fui-dress` | the size and place of the panels and hero it measures |

22 December: `fui-geared-reticle`, `fui-cyberpunk-dial`, `fui-radar` and `fui-signal-wheel` were redrawn on `FuiPlot` with mass, stroke lettering and a simpler drawing below 250px.

In `fui-cinema` each plate has its own lead, so check 3 is read per plate.

## Audit, 21 December

Fixed: `fui-geared-reticle` and `fui-dial` were one uniform hairline (check 2) and gained a heavy rim, a tone band, dotted inner ring and filled teeth or dividers. `fui-karbandi` drew every chord in the accent (check 3); chords are ink now and only the points keep the accent. `fui-caption` overflowed narrow boxes (check 1). `fui-nib-dial`'s readout now scales with the dial. `fui-wing-reticle` and `fui-emblem` were redraws (check 7) and are now imported.

24 December: the five overlapping dials became the looks of one `fui-dial`. Which looks stay is still to be chosen. `tests/looks/` now holds a picture of every piece, compared on every pull request.

Open: `fui-proof-tile` is plain by design. `fui-index-list` and `fui-adjust-panel` need data or a target, so they show empty on the sheet.
