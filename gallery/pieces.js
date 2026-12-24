/* What the gallery shows for each piece: its cards, its tag, and a screen it could sit in. */
import { current, jobs } from '../src/index.js';
import { LOOKS, lookNotes } from '../src/instruments/dial.js';

const FOLDER = {
  mark: 'marks',
  instrument: 'instruments',
  object: 'objects',
  machine: 'objects',
  block: 'blocks',
  scene: 'scenes',
  atmosphere: 'atmospheres',
};
/** Where a piece lives under src/. */
export const fileOf = ({ meta }) => `${FOLDER[meta.category]}/${meta.tag.slice(4)}.js`;
export const importsOf = (C) =>
  `<link rel="stylesheet" href="fui/src/tokens/themes/all.css">\n<script type="module" src="fui/src/${fileOf(C)}"></script>`;

/** Words people may search for that are not in a piece's own text. */
const ALSO = {
  machine: '3d three webgl model',
  scene: 'page scroll screen',
  atmosphere: 'background overlay',
  mark: 'small line svg',
  block: 'text content words',
};

/** A lens only shows over something, so here it lies over a photograph. */
const under = (tag) =>
  `<div class="under"><img alt="" src="${new URL('../assets/forge/eye.jpg', import.meta.url)}">${tag}</div>`;
const OVER = {
  'fui-lens': under('<fui-lens glow=".8" soft=".6"></fui-lens>'),
};

/** One entry for each card. The dial has five looks, so it has five cards. */
export const cards = current.flatMap((C) => {
  const { meta } = C;
  const base = {
    C,
    tag: meta.tag,
    name: meta.tag.slice(4),
    job: meta.job,
    html: OVER[meta.tag] || meta.example,
    note: '',
  };
  const words = (more = '') =>
    `${base.name} ${meta.summary} ${meta.category} ${ALSO[meta.category] || ''} ${jobs[meta.job].name} ${more}`.toLowerCase();
  if (meta.category === 'machine') base.note = '3D';
  if (meta.tag !== 'fui-dial') return [{ ...base, id: base.name, text: words() }];
  return ['ring', 'strata', 'blade', 'nib', 'forge']
    .filter((look) => LOOKS[look])
    .map((look) => ({
      ...base,
      id: `dial-${look}`,
      note: look,
      html: `<fui-dial look="${look}"${look === 'forge' ? ' detail="fine"' : ''}></fui-dial>`,
      text: words(`${look} ${lookNotes[look]}`),
      about: lookNotes[look],
    }));
});

/** Make the element of a card, with its own content. */
export function make(card) {
  const box = document.createElement('div');
  box.innerHTML = card.html;
  return box.firstElementChild;
}
export const pieceIn = (el, tag) => (el.localName === tag ? el : el.querySelector(tag));

/** The tag as a person would write it: only the piece's own attributes, and what it was given to hold. */
export function tagOf(el, card) {
  const { props } = card.C.meta;
  const copy = el.cloneNode(false);
  for (const n of copy.getAttributeNames()) if (!(n in props) && n !== 'style') copy.removeAttribute(n);
  // pieces write sizes of their own into style, so keep only what the example had
  const given = pieceIn(make(card), card.tag);
  if (given.hasAttribute('style')) copy.setAttribute('style', given.getAttribute('style'));
  else copy.removeAttribute('style');
  copy.innerHTML = given.innerHTML;
  return copy.outerHTML.replace(/=""/g, '');
}

const words = (big, sub) => `<div><p class="big">${big}</p><p class="sub">${sub}</p></div>`;
const shot = (name) => `<img class="shot" alt="" src="${new URL(`../assets/${name}`, import.meta.url)}">`;
/** A believable screen for each kind of job. The piece goes in the slot; everything round it stays quiet. */
export const SCREENS = {
  read: `<div class="scr read"><div class="grid">
    <div class="stack"><fui-chrono rank="quiet" value=".4"></fui-chrono></div>
    <div class="slot"></div>
    <div class="stack"><fui-waveform rank="quiet" style="height:70px"></fui-waveform><fui-data-block rank="quiet"></fui-data-block><fui-bar-stack rank="quiet" row="3"></fui-bar-stack></div>
  </div></div>`,
  point: `<div class="scr point">${shot('forge/eye.jpg')}<div class="slot"></div></div>`,
  choose: `<div class="scr choose"><div class="grid"><div class="slot"></div>
    <div class="stack"><fui-index-list records="#projects"></fui-index-list><fui-record-sheet part="subject"></fui-record-sheet></div></div></div>`,
  frame: `<div class="scr frame"><div class="grid">
    <div class="stack">${words('Chatbots are given one role and end up playing another.', '99,872 turns from 7,515 conversations, coded into eight role states.')}</div>
    <div class="slot"></div></div></div>`,
  mood: `<div class="scr mood"><div class="slot"></div><div class="words"><p class="big">Memory archive</p><p class="sub">Fourteen records, one room.</p></div></div>`,
  hero: `<div class="scr hero"><div class="grid">
    <div class="stack"><fui-tag rank="quiet">Record 03</fui-tag>${words('One large thing, and room round it.', 'The words, the scale and the numbers stay quiet, so the eye goes to one place.')}<fui-tick-row rank="quiet"></fui-tick-row></div>
    <div class="slot"></div></div></div>`,
};

/** Every piece fills the box it is given: its size comes from one of these. */
const NAMES =
  'dial reticle radar aperture halo karbandi emblem badge wing blade nib forge orb relic crosshair eclipse holo ' +
  'eye spine plated-disc data-ladder reliquary memory-rotor forge-gimbal winged-relic living-relic aquarium ' +
  'armoured-rotor brass-rotor clockwork-orb hex-orb';
export function size(box, px) {
  for (const n of NAMES.split(' ')) box.style.setProperty(`--fui-${n}-size`, `${px}px`);
  for (const n of ['reticle', 'pitch', 'rotor'])
    box.style.setProperty(`--fui-${n}-width`, `${Math.round(px * 1.25)}px`);
}
/** Shrink whatever still does not fit, such as an example with a size of its own. */
export function fit(show, el) {
  el.style.zoom = '';
  const k = Math.min(1, (show.clientWidth - 20) / el.scrollWidth, (show.clientHeight - 16) / el.scrollHeight);
  if (k < 0.99) el.style.zoom = k;
}
