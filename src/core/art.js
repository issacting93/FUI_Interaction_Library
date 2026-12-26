/** Shared paint classes for art imported with tools/import-svg.mjs, and a helper to instantiate it. */
import { injectCSS } from './base.js';
const CSS = `
.fui-art{display:block;width:100%;height:100%;overflow:visible;color:inherit}
.fui-art .fs{fill:var(--fui-surface)}.fui-art .ks{stroke:var(--fui-surface)}
.fui-art .fa{fill:var(--fui-signal)}.fui-art .ka{stroke:var(--fui-signal)}
.fui-art .pl{fill:var(--fui-panel);stroke:currentColor;transition:fill .25s}
.fui-art .u.on .pl{fill:var(--fui-signal)}
`;
let uid = 0;
/** Returns an <svg> string for imported art; ids are made unique per instance. */
export function art({ viewBox, markup }, label = '') {
  injectCSS('art', CSS);
  const id = 'fa' + ++uid + '-';
  return `<svg class="fui-art" viewBox="${viewBox}" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${markup.replaceAll('__ID__', id)}</svg>`;
}
