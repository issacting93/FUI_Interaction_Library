# Adding and promoting pieces

The route from idea to library:

1. **Explore** on the design canvas.
2. **Prototype** as a single-file artifact.
3. **Promote** into the library once it has been used in two places or has survived two rounds of feedback. Before that it stays an artifact, so the library does not fill with experiments.
4. The gallery page appears automatically (it reads `registry.js`), and the artifact can be rebuilt from library pieces.

## Promoting a piece

1. Pick the category by size: mark, instrument, object, block, scene or atmosphere. A piece builds only on layers below it.
2. Copy the closest existing file in that folder. Each is self-contained apart from `core/` and tokens.
3. Replace every typed colour with a semantic token. In CSS use `var(--fui-ink)`. In canvas code use `tokens(el, {...})`.
4. Extend `FuiElement`. Declare `static meta = { tag, category, job, summary, example, props }`. `job` is one of `jobs` in `src/registry.js` and decides where the gallery shows it. Each prop needs `type`, `default` and `summary`; numbers need `min`, `max`, `step`; enums need `options`. Set `heavy: true` on props that redraw an expensive texture.
5. Say which prop the shared `value` moves, or leave it out if the piece has no number: `static drive = { prop: 'heading', from: 0, to: 359, snap: true }`. `define()` adds `value`, `state`, `intensity` and `rank` for you. Send what a person does with `this.emit('fui-input', {...})`; `fui-change` follows by itself. Set a number that moves on its own with `this.put(name, v)`.
6. For anything drawn as SVG, extend `FuiPlot` (`src/core/plot.js`) and return markup from `plot(w, h)`. It brings the paint classes, sizing and redraws.
7. Draw with the shared loop (`frame()` from `core/loop.js`), pause when off screen (IntersectionObserver), and draw once and stay still under `reducedMotion`.
8. `define(Class)` at the bottom of the file, add the import to `src/index.js` and the class to `src/registry.js`.
9. `npm run format`, `npm test`, `npm run docs`, then look at it in the gallery in every theme (`gallery/matrix.html`).
10. `npm run looks` saves its picture in `tests/looks/`. Look at the picture before you commit it: the browser tests compare against it from then on.

## When you rename or merge

Keep the old name working. For a prop, `static renamed = { old: 'new' }`. For a tag, keep the class with `replacedBy` in its `meta`; it then leaves the gallery and the reference, and moves to the list of old names.

A new look for the dial is one file in `src/instruments/dial/` and one line in `LOOKS` (`src/instruments/dial.js`). A look only draws. To drop one, delete the file and the line.

## Tests

`npm test` needs no browser. `npm run test:browser` runs six suites, and each can run alone (`npm run test:browser -- looks`): `looks` compares every piece with its picture, `controls` tries the shared controls and old names, `gallery` uses the gallery, `pages` opens every page at phone width, `sheet` draws an engineering sheet, and `machines` builds every 3D piece. When a look changes on purpose, run `npm run looks` and commit the new pictures. What failed is saved in `tests/out/`.

## Rules that keep it consistent

- Names: `fui-` prefix; prop names match the labels in the adjust panel.
- Quiet by default: rest in the quiet state; reveal on scan, scroll or hover (`quiet()` from `core/quiet.js`).
- Accessibility: decorative pieces are `aria-hidden`; scenes expose the record text; focus styles visible; tap targets at least 44 px.
- Events bubble and start with `fui-`.
- No hard-coded facts in components. Project facts live in `records/projects.json`.
- Do not add a dependency or a build step without a decision. three.js was one: it is a file in `src/vendor/`, for the 3D machines only.

## Bringing in a drawn SVG: import, do not redraw

Detailed artwork loses its detail when it is redrawn in code. Keep the geometry and change only the paint:

```
node tools/import-svg.mjs path/to/source.svg my-art --accent=ff7a33
```

This writes `src/art/my-art.js`. Every path is kept. Light colours become ink (`currentColor`, three weights), dark colours become the surface, the colours you name with `--accent` become the signal colour, linear-gradient shapes become flat plates and their groups become numbered units (`.u[data-i]`) you can light or click, and glows are dropped (they belong to the atmosphere layer). `npm test` fails if a hard-coded colour survives.

A component then wraps the art and adds behaviour on top, without touching the paths:

```js
import { art } from '../core/art.js';
import * as ART from '../art/my-art.js';
this.innerHTML = art(ART);                      // themed <svg>, ids unique per instance
this.querySelectorAll('.u')[3].classList.add('on');
```

The `nib` look of `fui-dial` is the worked example. Redraw in code only when the piece is parametric (a count, a sweep, a value drives its shape), as in the `blade` look.

## Adding a 3D machine

A machine is two files. `src/objects/<name>.js` is the element: it extends `Fui3D` (`src/core/three-element.js`), declares its `meta` with `category: 'machine'`, and names its piece. It must not import three.js itself, so pages that never show the piece never load it.

`src/three/<name>/piece.js` is loaded when the element is first on screen:

```js
export async function build({ THREE, renderer }, { fine }) { … return model; }   // built once, shared by every copy on the page
export function live(model, V, el) {                                              // one per element
  return { step(dt) { … }, draw(R) { … }, press() { … }, tap(p) { … } };
}
```

- `V` is the element's own view: size in pixels, eased `yaw`, `pit` and `zoom`, `time`, the pointer, and `still` under reduced motion (`step` is then run until it settles, and drawn once).
- Models are shared, so `draw` must set every uniform and pose it depends on. If two copies cannot share one model, export `single = true`.
- Light it with a studio from `src/three/view.js` and finish with its `Film`, which also gives a clear background when `V.clear` is set.
- `el.hold()` stops the loop and `el.render(seconds)` moves time on and draws once, for tests and stills.
- Add a poster, about 720px, made in the browser console of the gallery and saved as `assets/posters/<name>.webp`: `$0.pixelRatio = 1; $0.render(1); $0.querySelector('canvas').toDataURL('image/webp', .86)`. Do the same with `finish="ceramic"` and `finish="carbon"`, saved as `<name>-ceramic.webp` and `<name>-carbon.webp`, and with `finish="drawing" style="--fui-ink:#fff"` as `<name>-drawing.webp`. Add the piece to `src/scenes/sheet-notes.js` and `sheet.js` so it gets a drawing sheet. `npm test` fails without them.
- Call `suit(scene)` (`src/three/finish.js`) once the model is built. It sorts each material by colour and metalness into shell, frame, metal and accent, and gives the piece both finishes. Look at both; `slots` sets the parts by hand for a model that numbers them.
