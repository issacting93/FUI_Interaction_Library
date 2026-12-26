/* A generated dial: the seed decides the core, the bands and the ornaments, all held to one symmetry. */
import { forgeSpec, drawForge, FORGE_STYLE } from '../../gen/forge.js';

/** Prefix every selector of a flat stylesheet with a scope. */
const scope = (css, pre) =>
  css
    .split('}')
    .map((r) => {
      const [sel, body] = r.split('{');
      return body === undefined
        ? ''
        : sel
            .split(',')
            .map((x) => `${pre} ${x.trim()}`)
            .join(',') + `{${body}}`;
    })
    .join('\n');
/** The plan being drawn: the spec if one is given, otherwise from the seed. */
export const planOf = (el) =>
  el.get('spec') ||
  forgeSpec(el.get('seed'), { fold: el.get('fold'), density: el.get('density'), detail: el.get('detail') });
const planKey = (el) =>
  el.get('spec')
    ? JSON.stringify(el.get('spec'))
    : [el.get('seed'), el.get('fold'), el.get('density'), el.get('detail')].join('|');
/** How many items the lit band has. Drawn once for each plan. */
function items(el) {
  const k = planKey(el);
  if (el._forge?.k !== k) el._forge = { k, n: Math.max(1, drawForge(planOf(el), { value: 0 }).items || 1) };
  return el._forge.n;
}
export default {
  note: 'A new dial for every seed: core, bands and ornaments built from library parts and held to one symmetry.',
  uses: ['seed', 'fold', 'density', 'detail', 'spin'],
  css: `
[data-look=forge]{width:var(--fui-forge-size,var(--fui-dial-size,min(90vw,560px)))}
${scope(FORGE_STYLE(), '[data-look=forge]')}
[data-look=forge] .k{stroke-width:var(--fui-stroke-hair)}
[data-look=forge] .kh{stroke-width:var(--fui-stroke-regular)}
[data-look=forge] .ak{stroke-width:var(--fui-stroke-heavy)}
/* hairlines stay hairlines at any size; a part that sets its own stroke-width keeps it in drawing units */
[data-look=forge] :is(.k,.kh,.ak,.bk,.cell){vector-effect:non-scaling-stroke}
[data-look=forge] [stroke-width]{vector-effect:none}
[data-look=forge] .sp{transform-box:view-box;transform-origin:0 0;animation:fui-forge-spin var(--d,180s) linear infinite var(--dir,normal)}
[data-look=forge][data-still] .sp{animation:none}
@keyframes fui-forge-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){[data-look=forge] .sp{animation:none}}
`,
  size: items,
  key: (el) => `${planKey(el)}|${el.notch}`,
  build(el) {
    const spec = planOf(el);
    const { svg, items: n } = drawForge(spec, { value: el.notch });
    el.emit('fui-forge', { spec, items: n });
    return { box: '-500 -500 1000 1000', svg };
  },
  move() {},
};
