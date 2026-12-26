/**
 * Machined-metal shades for the hardware pieces (bezel, knob, switch, key), mixed from tokens so they follow the theme.
 * metal-dark is near black and metal-light is pale in every theme, so metal stays dark on paper and on night.
 */
const mix = (k) => `color-mix(in srgb,var(--fui-metal-dark) ${k}%,var(--fui-metal-light))`;
export const METAL = `--m0:var(--fui-metal-dark);--m1:${mix(92)};--m2:${mix(80)};--m3:${mix(64)};--m4:${mix(42)};--m5:var(--fui-metal-light)`;
