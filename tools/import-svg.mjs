/* Turns a source SVG into theme-able art without redrawing it: every path is kept, only paint changes.
     node tools/import-svg.mjs <in.svg> <name> [--accent=ff7a33,36e8c8] [--digits=2]
   Writes src/art/<name>.js exporting { viewBox, markup, stats }.

   Paint mapping (the art is assumed light-on-dark, the way HUD sources usually are):
     accent colours            -> signal            (class fa / ka)
     dark colours (lum < .13)  -> surface           (class fs / ks), so knock-outs still knock out
     everything else           -> ink, currentColor, with three weights from its lightness
     linear gradients          -> a flat plate      (class pl); its parent <g> becomes a unit (class u, data-i)
     radial gradients          -> dropped (glows and vignettes belong to the atmosphere layer)
     patterns, clip paths      -> kept, ids prefixed, recoloured
   Open paths lose their accidental fill. Numbers are rounded. */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const [, , file, name, ...flags] = process.argv;
if (!file || !name) {
  console.error('usage: node tools/import-svg.mjs <in.svg> <name> [--accent=hex,hex] [--digits=2]');
  process.exit(1);
}
const opt = Object.fromEntries(flags.map((f) => f.replace(/^--/, '').split('=')));
const accents = (opt.accent || '')
  .toLowerCase()
  .split(',')
  .filter(Boolean)
  .map((h) => h.replace('#', ''));
const digits = +(opt.digits ?? 2);

const src = readFileSync(file, 'utf8');
const viewBox = (src.match(/viewBox="([^"]+)"/) || [])[1];
const defsSrc = (src.match(/<defs>([\s\S]*?)<\/defs>/) || [, ''])[1];
let body = src
  .slice(src.indexOf('>', src.indexOf('<svg')) + 1, src.lastIndexOf('</svg>'))
  .replace(/<defs>[\s\S]*?<\/defs>/, '')
  .replace(/<title>[\s\S]*?<\/title>/, '');

const hex = (c) => {
  c = c.replace('#', '');
  if (c.length === 3) c = [...c].map((x) => x + x).join('');
  return c.toLowerCase();
};
const lum = (c) => {
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const stats = { elements: 0, ink: 0, surface: 0, accent: 0, plates: 0, dropped: 0 };
/** Role of one paint value. */
function role(v) {
  if (!v || v === 'none') return { r: 'none' };
  if (/^url\(#radial/.test(v)) return { r: 'drop' };
  if (/^url\(#linear/.test(v)) return { r: 'plate' };
  if (/^url\(#/.test(v)) return { r: 'ref', id: v.slice(5, -1) };
  if (!/^#/.test(v)) return { r: 'ink', w: 1 };
  const c = hex(v);
  if (accents.includes(c)) return { r: 'accent' };
  const l = lum(c);
  if (l < 0.13) return { r: 'surface' };
  return { r: 'ink', w: l > 0.6 ? 1 : l > 0.36 ? 0.72 : 0.5 };
}
const attr = (tag, k) => (tag.match(new RegExp(`\\s${k}="([^"]*)"`)) || [])[1];
const strip = (tag, k) => tag.replace(new RegExp(`\\s${k}="[^"]*"`), '');
function paint(tag) {
  const d = attr(tag, 'd'),
    open = d && !/z\s*$/i.test(d.trim());
  let fill = role(attr(tag, 'fill') ?? '#000'),
    stroke = role(attr(tag, 'stroke'));
  if (open && fill.r !== 'none' && stroke.r !== 'none') fill = { r: 'none' };
  if (fill.r === 'drop' || (fill.r === 'none' && stroke.r === 'none')) {
    stats.dropped++;
    return '';
  }
  if (stroke.r === 'plate') stroke = { r: 'ink', w: 1 };
  let t = strip(strip(tag, 'fill'), 'stroke');
  const cls = [];
  const put = (kind, p) => {
    const a = kind === 'f' ? 'fill' : 'stroke';
    if (p.r === 'none') {
      if (kind === 'f') t = t.replace(/(\s*\/?>)$/, ` fill="none"$1`);
      return;
    }
    if (p.r === 'ink') {
      t = t.replace(/(\s*\/?>)$/, ` ${a}="currentColor"${p.w < 1 ? ` ${a}-opacity="${p.w}"` : ''}$1`);
      stats.ink++;
    }
    if (p.r === 'surface') {
      cls.push(kind + 's');
      stats.surface++;
    }
    if (p.r === 'accent') {
      cls.push(kind + 'a');
      stats.accent++;
    }
    if (p.r === 'plate') {
      cls.push('pl');
      stats.plates++;
    }
    if (p.r === 'ref') t = t.replace(/(\s*\/?>)$/, ` ${a}="url(#__ID__${p.id})"$1`);
  };
  put('f', fill);
  put('k', stroke);
  if (cls.length) t = t.replace(/^<(\w+)/, `<$1 class="${cls.join(' ')}"`);
  stats.elements++;
  return t;
}
const round = (s) => s.replace(/-?\d+\.\d+/g, (n) => String(+(+n).toFixed(digits)));
const SHAPES = /<(path|circle|rect|ellipse|line|polygon|polyline)\b[^>]*\/?>/g;
body = body.replace(SHAPES, paint);
// a <g> that directly holds a plate becomes a unit, numbered in document order
let unit = 0;
body = body.replace(/<g>(\s*<\w+ class="pl[ "])/g, (_, rest) => `<g class="u" data-i="${unit++}">${rest}`);
// keep patterns and clip paths
let defs = '';
for (const m of defsSrc.matchAll(/<(pattern|clipPath)\b[\s\S]*?<\/\1>/g)) defs += m[0].replace(SHAPES, paint);
const fix = (s) =>
  round(s)
    .replace(/\s(id)="([^"]+)"/g, ' id="__ID__$2"')
    .replace(/url\(#(?!__ID__)([^)]+)\)/g, 'url(#__ID__$1)')
    .replace(/\s+xmlns(:\w+)?="[^"]*"/g, '')
    .replace(/>\s+</g, '><')
    .replace(/<g>\s*<\/g>/g, '')
    .trim();
const markup = (defs ? `<defs>${fix(defs)}</defs>` : '') + fix(body);
stats.units = unit;
stats.bytes = markup.length;
stats.sourceBytes = src.length;
mkdirSync(join(root, 'src/art'), { recursive: true });
writeFileSync(
  join(root, `src/art/${name}.js`),
  `/* Imported by tools/import-svg.mjs from a source SVG: geometry untouched, paint mapped to tokens. Do not edit by hand. */\nexport const viewBox = ${JSON.stringify(viewBox)};\nexport const stats = ${JSON.stringify(stats)};\nexport const markup = ${JSON.stringify(markup)};\n`,
);
console.log(name, stats);
