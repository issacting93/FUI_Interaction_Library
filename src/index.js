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
import './objects/orb.js';
import './objects/eye.js';
import './objects/spine.js';
import './objects/plated-disc.js';
import './objects/reliquary.js';
import './objects/memory-rotor.js';
import './objects/armoured-rotor.js';
import './objects/brass-rotor.js';
import './objects/clockwork-orb.js';
import './objects/hex-orb.js';
import './objects/forge-gimbal.js';
import './objects/aquarium.js';
import './blocks/record-sheet.js';
import './blocks/caption.js';
import './blocks/proof-tile.js';
import './blocks/ticker.js';
import './blocks/index-list.js';
import './blocks/adjust-panel.js';
import './scenes/fragments-ladder.js';
import './scenes/iris-read.js';
import './scenes/archive-hero.js';
import './scenes/sheet.js';
import './scenes/select-screen.js'; // brings the level bar, top bar, selector dial, bumper, prompt, stat sheet, tilt panel and showcase
import './scenes/cinema.js'; // brings the cinematic marks, instruments, objects and the lens with it
import './atmospheres/atmosphere.js';
import './atmospheres/dress.js';

export * from './core/index.js';
export { presets, applyPreset } from './presets.js';
export { cinema, rerollPanel, PLATE_KINDS } from './gen/cinema.js';
export { toSVG, toCanvas } from './core/export.js';
export { registry, current, categories, jobs } from './registry.js';
