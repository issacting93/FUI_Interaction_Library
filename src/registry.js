/** Every component class, in category order. The gallery and the adjust panel read `meta` from here. */
import { FuiTickRow } from './marks/tick-row.js';
import { FuiBracket } from './marks/bracket.js';
import { FuiCrosshair } from './marks/crosshair.js';
import { FuiChevrons } from './marks/chevrons.js';
import { FuiTag } from './marks/tag.js';
import { FuiFrame } from './marks/frame.js';
import { FuiBadge } from './marks/badge.js';
import { FuiStencil } from './marks/stencil.js';
import { FuiRail } from './marks/rail.js';
import { FuiNode } from './marks/node.js';
import { FuiDataBlock } from './marks/data-block.js';
import { FuiBarStack } from './marks/bar-stack.js';
import { FuiLattice } from './marks/lattice.js';
import { FuiLevelBar } from './marks/level-bar.js';
import { FuiTopBar } from './marks/top-bar.js';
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
import { FuiFan } from './instruments/fan.js';
import { FuiChrono } from './instruments/chrono.js';
import { FuiConstellation } from './instruments/constellation.js';
import { FuiWaveform } from './instruments/waveform.js';
import { FuiSelectorDial } from './instruments/selector-dial.js';
import { FuiBumper } from './instruments/bumper.js';
import { FuiPrompt } from './instruments/prompt.js';
import { FuiHolo } from './objects/holo.js';
import { FuiEclipse } from './objects/eclipse.js';
import { FuiRotor } from './objects/rotor.js';
import { FuiAperture } from './objects/aperture.js';
import { FuiHalo } from './objects/halo.js';
import { FuiKarbandi } from './objects/karbandi.js';
import { FuiEmblem } from './objects/emblem.js';
import { FuiBladeRing } from './objects/blade-ring.js';
import { FuiNibDial } from './objects/nib-dial.js';
import { FuiForge } from './objects/forge.js';
import { FuiRelicReticle } from './instruments/relic-reticle.js';
import { FuiReticle } from './instruments/reticle.js';
import { FuiPitchScale } from './instruments/pitch-scale.js';
import { FuiDial } from './instruments/dial.js';
import { FuiClock } from './instruments/clock.js';
import { FuiEye } from './objects/eye.js';
import { FuiSpine } from './objects/spine.js';
import { FuiPlatedDisc } from './objects/plated-disc.js';
import { FuiReliquary } from './objects/reliquary.js';
import { FuiAquarium } from './objects/aquarium.js';
import { FuiMemoryRotor } from './objects/memory-rotor.js';
import { FuiArmouredRotor } from './objects/armoured-rotor.js';
import { FuiBrassRotor } from './objects/brass-rotor.js';
import { FuiClockworkOrb } from './objects/clockwork-orb.js';
import { FuiHexOrb } from './objects/hex-orb.js';
import { FuiForgeGimbal } from './objects/forge-gimbal.js';
import { FuiOrb } from './objects/orb.js';
import { FuiRecordSheet } from './blocks/record-sheet.js';
import { FuiCaption } from './blocks/caption.js';
import { FuiProofTile } from './blocks/proof-tile.js';
import { FuiTicker } from './blocks/ticker.js';
import { FuiIndexList } from './blocks/index-list.js';
import { FuiStatSheet } from './blocks/stat-sheet.js';
import { FuiTiltPanel } from './blocks/tilt-panel.js';
import { FuiShowcase } from './blocks/showcase.js';
import { FuiAdjustPanel } from './blocks/adjust-panel.js';
import { FuiFragmentsLadder } from './scenes/fragments-ladder.js';
import { FuiIrisRead } from './scenes/iris-read.js';
import { FuiArchiveHero } from './scenes/archive-hero.js';
import { FuiHybrid } from './scenes/hybrid.js';
import { FuiSelectScreen } from './scenes/select-screen.js';
import { FuiCinema } from './scenes/cinema.js';
import { FuiSheet } from './scenes/sheet.js';
import { FuiAtmosphere } from './atmospheres/atmosphere.js';
import { FuiDress } from './atmospheres/dress.js';
import { FuiLens } from './atmospheres/lens.js';

export const registry = [
  FuiTickRow,
  FuiBracket,
  FuiCrosshair,
  FuiChevrons,
  FuiTag,
  FuiFrame,
  FuiBadge,
  FuiStencil,
  FuiRail,
  FuiNode,
  FuiDataBlock,
  FuiBarStack,
  FuiLattice,
  FuiLevelBar,
  FuiTopBar,
  FuiReticle,
  FuiRelicReticle,
  FuiPitchScale,
  FuiDial,
  FuiClock,
  FuiGearedReticle,
  FuiCyberpunkDial,
  FuiSignalWheel,
  FuiRadar,
  FuiHeadingTape,
  FuiCompass,
  FuiLuopan,
  FuiBearingStack,
  FuiHelmDial,
  FuiRangeRing,
  FuiWingReticle,
  FuiFan,
  FuiChrono,
  FuiConstellation,
  FuiWaveform,
  FuiSelectorDial,
  FuiBumper,
  FuiPrompt,
  FuiEye,
  FuiSpine,
  FuiPlatedDisc,
  FuiReliquary,
  FuiAquarium,
  FuiMemoryRotor,
  FuiArmouredRotor,
  FuiBrassRotor,
  FuiClockworkOrb,
  FuiHexOrb,
  FuiForgeGimbal,
  FuiOrb,
  FuiAperture,
  FuiHalo,
  FuiKarbandi,
  FuiEmblem,
  FuiBladeRing,
  FuiNibDial,
  FuiForge,
  FuiHolo,
  FuiEclipse,
  FuiRotor,
  FuiRecordSheet,
  FuiCaption,
  FuiProofTile,
  FuiTicker,
  FuiIndexList,
  FuiStatSheet,
  FuiTiltPanel,
  FuiShowcase,
  FuiAdjustPanel,
  FuiFragmentsLadder,
  FuiIrisRead,
  FuiArchiveHero,
  FuiHybrid,
  FuiSelectScreen,
  FuiSheet,
  FuiCinema,
  FuiAtmosphere,
  FuiDress,
  FuiLens,
];
export const categories = ['mark', 'instrument', 'machine', 'object', 'block', 'scene', 'atmosphere'];

/** What a piece is for. The gallery and the docs are ordered by this. */
export const jobs = {
  read: { name: 'Read a value', note: 'Shows a number, a heading, a time or a signal.' },
  point: { name: 'Point at something', note: 'Aims at a place or marks a target.' },
  choose: { name: 'Choose', note: 'Lets a person pick one of several things.' },
  frame: { name: 'Frame content', note: 'Holds, labels or divides words and pictures.' },
  mood: { name: 'Set the mood', note: 'Sits behind or over everything else.' },
  hero: { name: 'Be the hero', note: 'The one large thing on a screen.' },
  screen: { name: 'Whole screens', note: 'Finished screens made from the other pieces.' },
};
/** Every piece except the old tags that another piece has replaced. */
export const current = registry.filter((C) => !C.meta.replacedBy);
