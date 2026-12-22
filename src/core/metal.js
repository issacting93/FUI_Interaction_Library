/**
 * Machined-metal shades for the hardware pieces (bezel, knob, switch, key), mixed from tokens so they follow the theme.
 * --iris-ground is near black and --fibre is light in every theme, so metal stays dark on paper and on night.
 */
const mix = (k) => `color-mix(in srgb,var(--fui-iris-ground) ${k}%,var(--fui-fibre))`;
export const METAL = `--m0:var(--fui-iris-ground);--m1:${mix(92)};--m2:${mix(80)};--m3:${mix(64)};--m4:${mix(42)};--m5:var(--fui-fibre)`;
