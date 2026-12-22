/* Importing this file defines every component. Import single files for a smaller page. */
import './core/index.js';
import './marks/tick-row.js';
import './marks/bracket.js';
import './marks/crosshair.js';
import './marks/chevrons.js';
import './marks/tag.js';
import './instruments/reticle.js';
import './instruments/pitch-scale.js';
import './instruments/dial.js';
import './instruments/clock.js';
import './objects/iris.js';
import './objects/orb.js';
import './blocks/record-sheet.js';
import './blocks/caption.js';
import './blocks/proof-tile.js';
import './blocks/ticker.js';
import './blocks/index-list.js';
import './blocks/adjust-panel.js';
import './scenes/fragments-ladder.js';
import './scenes/iris-read.js';
import './scenes/archive-hero.js';
import './scenes/cinema.js'; // brings the cinematic marks, instruments, objects and the lens with it
import './atmospheres/atmosphere.js';
import './atmospheres/dress.js';

export * from './core/index.js';
export { presets, applyPreset } from './presets.js';
export { cinema, rerollPanel, PLATE_KINDS } from './gen/cinema.js';
export { toSVG, toCanvas } from './core/export.js';
export { registry, categories } from './registry.js';
