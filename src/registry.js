/** Every component class, in category order. The gallery and the adjust panel read `meta` from here. */
import { FuiTickRow } from './marks/tick-row.js';
import { FuiBracket } from './marks/bracket.js';
import { FuiCrosshair } from './marks/crosshair.js';
import { FuiChevrons } from './marks/chevrons.js';
import { FuiTag } from './marks/tag.js';
import { FuiReticle } from './instruments/reticle.js';
import { FuiPitchScale } from './instruments/pitch-scale.js';
import { FuiDial } from './instruments/dial.js';
import { FuiClock } from './instruments/clock.js';
import { FuiIris } from './objects/iris.js';
import { FuiOrb } from './objects/orb.js';
import { FuiEmblemOrb } from './objects/emblem-orb.js';
import { FuiRecordSheet } from './blocks/record-sheet.js';
import { FuiCaption } from './blocks/caption.js';
import { FuiProofTile } from './blocks/proof-tile.js';
import { FuiTicker } from './blocks/ticker.js';
import { FuiIndexList } from './blocks/index-list.js';
import { FuiAdjustPanel } from './blocks/adjust-panel.js';
import { FuiFragmentsLadder } from './scenes/fragments-ladder.js';
import { FuiIrisRead } from './scenes/iris-read.js';
import { FuiArchiveHero } from './scenes/archive-hero.js';
import { FuiHybrid } from './scenes/hybrid.js';
import { FuiAtmosphere } from './atmospheres/atmosphere.js';

export const registry = [
  FuiTickRow, FuiBracket, FuiCrosshair, FuiChevrons, FuiTag,
  FuiReticle, FuiPitchScale, FuiDial, FuiClock,
  FuiIris, FuiOrb, FuiEmblemOrb,
  FuiRecordSheet, FuiCaption, FuiProofTile, FuiTicker, FuiIndexList, FuiAdjustPanel,
  FuiFragmentsLadder, FuiIrisRead, FuiArchiveHero, FuiHybrid,
  FuiAtmosphere,
];
export const categories = ['mark', 'instrument', 'object', 'block', 'scene', 'atmosphere'];
