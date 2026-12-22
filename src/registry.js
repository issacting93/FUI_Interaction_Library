/** Every component class, in category order. The gallery and the adjust panel read `meta` from here. */
import { FuiTickRow } from './marks/tick-row.js';
import { FuiBracket } from './marks/bracket.js';
import { FuiCrosshair } from './marks/crosshair.js';
import { FuiChevrons } from './marks/chevrons.js';
import { FuiTag } from './marks/tag.js';
import { FuiFrame } from './marks/frame.js';
import { FuiBadge } from './marks/badge.js';
import { FuiBezel } from './marks/bezel.js';
import { FuiGearedReticle } from './instruments/geared-reticle.js';
import { FuiCyberpunkDial } from './instruments/cyberpunk-dial.js';
import { FuiSignalWheel } from './instruments/signal-wheel.js';
import { FuiRadar } from './instruments/radar.js';
import { FuiHeadingTape } from './instruments/heading-tape.js';
import { FuiCompass } from './instruments/compass.js';
import { FuiLuopan } from './instruments/luopan.js';
import { FuiBearingStack } from './instruments/bearing-stack.js';
import { FuiHelmDial } from './instruments/helm-dial.js';
import { FuiRangeRing } from './instruments/range-ring.js';
import { FuiWingReticle } from './instruments/wing-reticle.js';
import { FuiKnob } from './instruments/knob.js';
import { FuiToggle } from './instruments/toggle.js';
import { FuiKey } from './instruments/key.js';
import { FuiAperture } from './objects/aperture.js';
import { FuiHalo } from './objects/halo.js';
import { FuiKarbandi } from './objects/karbandi.js';
import { FuiEmblem } from './objects/emblem.js';
import { FuiBladeRing } from './objects/blade-ring.js';
import { FuiNibDial } from './objects/nib-dial.js';
import { FuiForge } from './objects/forge.js';
import { FuiGimbal } from './objects/gimbal.js';
import { FuiEmblemFrame } from './objects/emblem-frame.js';
import { FuiArchiveSettings } from './blocks/archive-settings.js';
import { FuiBlueprint } from './objects/blueprint.js';
import { FuiRelicReticle } from './instruments/relic-reticle.js';
import { FuiReticle } from './instruments/reticle.js';
import { FuiPitchScale } from './instruments/pitch-scale.js';
import { FuiDial } from './instruments/dial.js';
import { FuiClock } from './instruments/clock.js';
import { FuiIris } from './objects/iris.js';
import { FuiOrb } from './objects/orb.js';
import { FuiRecordSheet } from './blocks/record-sheet.js';
import { FuiCaption } from './blocks/caption.js';
import { FuiProofTile } from './blocks/proof-tile.js';
import { FuiTicker } from './blocks/ticker.js';
import { FuiIndexList } from './blocks/index-list.js';
import { FuiAdjustPanel } from './blocks/adjust-panel.js';
import { FuiFragmentsLadder } from './scenes/fragments-ladder.js';
import { FuiIrisRead } from './scenes/iris-read.js';
import { FuiArchiveHero } from './scenes/archive-hero.js';
import { FuiMemoryArchive } from './scenes/memory-archive.js';
import { FuiHybrid } from './scenes/hybrid.js';
import { FuiAtmosphere } from './atmospheres/atmosphere.js';

export const registry = [
  FuiTickRow, FuiBracket, FuiCrosshair, FuiChevrons, FuiTag, FuiFrame, FuiBadge, FuiBezel,
  FuiReticle, FuiRelicReticle, FuiPitchScale, FuiDial, FuiClock, FuiGearedReticle, FuiCyberpunkDial, FuiSignalWheel, FuiRadar, FuiHeadingTape, FuiCompass, FuiLuopan, FuiBearingStack, FuiHelmDial, FuiRangeRing, FuiWingReticle, FuiKnob, FuiToggle, FuiKey,
  FuiIris, FuiOrb, FuiAperture, FuiHalo, FuiKarbandi, FuiEmblem, FuiBladeRing, FuiNibDial, FuiForge, FuiGimbal, FuiBlueprint, FuiEmblemFrame,
  FuiRecordSheet, FuiCaption, FuiProofTile, FuiTicker, FuiIndexList, FuiAdjustPanel, FuiArchiveSettings,
  FuiFragmentsLadder, FuiIrisRead, FuiArchiveHero, FuiMemoryArchive, FuiHybrid,
  FuiAtmosphere,
];
export const categories = ['mark', 'instrument', 'object', 'block', 'scene', 'atmosphere'];
