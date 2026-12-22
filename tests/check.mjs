/* Static checks, no browser needed: node tests/check.mjs
   1. every theme defines every semantic token
   2. every var(--fui-x) with no fallback is defined in tokens.css
   3. every component has well-formed meta and a unique tag
   4. the records have the fields the blocks read */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let failed = 0;
const fail = (m) => { failed++; console.error('FAIL ' + m); };
const ok = (m) => console.log('ok   ' + m);

// 1. themes
const spec = JSON.parse(readFileSync(join(root, 'src/tokens/tokens.json'), 'utf8'));
for (const t of spec.themes) {
  const css = readFileSync(join(root, `src/tokens/themes/${t}.css`), 'utf8');
  const missing = spec.semantic.filter((k) => !new RegExp(`--fui-${k}\\s*:`).test(css));
  missing.length ? fail(`theme ${t} is missing: ${missing.join(', ')}`) : ok(`theme ${t} defines all ${spec.semantic.length} semantic tokens`);
}
const base = readFileSync(join(root, 'src/tokens/tokens.css'), 'utf8');
const baseMissing = spec.semantic.filter((k) => !new RegExp(`--fui-${k}\\s*:`).test(base));
baseMissing.length ? fail(`tokens.css has no default for: ${baseMissing.join(', ')}`) : ok('tokens.css has a default for every semantic token');

// 2. var() usage
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const defined = new Set([...base.matchAll(/--fui-([a-z0-9-]+)\s*:/g)].map((m) => m[1]));
// component-level variables are defined where they are used (a scene sets --fui-dial-size for its own dial)
for (const f of walk(join(root, 'src')).filter((p) => p.endsWith('.js'))) for (const m of readFileSync(f, 'utf8').matchAll(/--fui-([a-z0-9-]+)\s*:/g)) defined.add(m[1]);
let used = 0;
for (const f of walk(join(root, 'src')).filter((p) => p.endsWith('.js') || p.endsWith('.css'))) {
  const s = readFileSync(f, 'utf8');
  for (const m of s.matchAll(/var\(--fui-([a-z0-9-]+)\)/g)) { used++; if (!defined.has(m[1])) fail(`${f.replace(root + '/', '')} uses var(--fui-${m[1]}) with no fallback and no definition`); }
  for (const m of s.matchAll(/tokens\([^)]*?\{([^}]*)\}/g)) for (const k of m[1].matchAll(/:\s*'([a-z-]+)'/g)) if (!defined.has(k[1])) fail(`${f.replace(root + '/', '')} reads token '${k[1]}' which is not defined`);
}
ok(`${used} var(--fui-*) uses resolve`);

// 3. component meta (DOM shims so the modules can be imported in Node)
globalThis.HTMLElement = class {};
globalThis.CustomEvent = class {};
globalThis.customElements = { get() {}, define() {} };
globalThis.document = { addEventListener() {}, hidden: false };
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
globalThis.MutationObserver = class { observe() {} };
const { registry, categories } = await import(pathToFileURL(join(root, 'src/registry.js')));
const tags = new Set(), types = ['string', 'number', 'boolean', 'enum', 'json'];
for (const C of registry) {
  const m = C.meta, where = m.tag || C.name;
  if (!/^fui-[a-z-]+$/.test(m.tag)) fail(`${where}: tag must be fui-kebab-case`);
  if (tags.has(m.tag)) fail(`${where}: duplicate tag`); tags.add(m.tag);
  if (!categories.includes(m.category)) fail(`${where}: unknown category ${m.category}`);
  if (!m.summary || m.summary.length < 20) fail(`${where}: summary is missing or too short`);
  if (!m.example?.includes('<' + m.tag)) fail(`${where}: example must use its own tag`);
  for (const [k, p] of Object.entries(m.props || {})) {
    if (!types.includes(p.type)) fail(`${where}.${k}: bad type ${p.type}`);
    if (!p.summary) fail(`${where}.${k}: missing summary`);
    if (p.default === undefined) fail(`${where}.${k}: missing default`);
    if (p.type === 'number' && !(p.min < p.max && p.step > 0)) fail(`${where}.${k}: number needs min < max and step`);
    if (p.type === 'number' && (p.default < p.min || p.default > p.max)) fail(`${where}.${k}: default outside min..max`);
    if (p.type === 'enum' && !p.options?.includes(p.default)) fail(`${where}.${k}: default not in options`);
    if (['title', 'class', 'style', 'id', 'hidden'].includes(k)) fail(`${where}.${k}: clashes with a native attribute`);
  }
}
ok(`${registry.length} components, ${tags.size} unique tags, meta well formed`);

// 4. records
const recs = JSON.parse(readFileSync(join(root, 'records/all.json'), 'utf8'));
const heroes = recs.filter((r) => r.tier === 'hero').length, second = recs.filter((r) => r.tier === 'secondary').length;
if (heroes !== 6 || second !== 8) fail(`expected 6 hero and 8 secondary records, found ${heroes} and ${second}`);
const codes = new Set(recs.map((r) => r.code)); if (codes.size !== recs.length) fail('record codes are not unique');
for (const r of recs) for (const k of ['img', 'vid']) if (r[k] && !existsSync(join(root, r[k]))) fail(`record ${r.code}: ${k} ${r[k]} does not exist`);
const need = ['code', 'title', 'org', 'year', 'cat', 'big', 'bigL', 'line'];
for (const r of recs) { const miss = need.filter((k) => !r[k]); if (miss.length) fail(`record ${r.code}: missing ${miss.join(', ')}`); }
ok(`${recs.length} records have the fields the blocks read`);

// 5. the generators obey their own rules over many seeds (micro rules need no DOM; macro rules read the plan)
{
  const { forgeSpec, reroll } = await import(pathToFileURL(join(root, 'src/gen/forge.js')));
  const { compose, CONTEXTS } = await import(pathToFileURL(join(root, 'src/gen/compose.js')));
  const { checkSpec, checkScreen } = await import(pathToFileURL(join(root, 'src/gen/rules.js')));
  let specs = 0, screens = 0;
  for (let i = 0; i < 300; i++) {
    for (const sp of [forgeSpec('T' + i, { density: (i % 11) / 10 }), reroll(forgeSpec('T' + i), 'R' + i, { lock: [0] })]) {
      specs++; for (const r of checkSpec(sp)) if (!r.pass) fail(`forge ${sp.seed}: ${r.id} ${r.rule} (${r.note})`);
    }
  }
  const recs2 = JSON.parse(readFileSync(join(root, 'records/all.json'), 'utf8'));
  for (const id of Object.keys(CONTEXTS)) for (let i = 0; i < 40; i++) {
    const { html, plan } = compose(id, 'S' + i, { records: recs2 }); screens++;
    for (const r of checkScreen(plan, html)) if (!r.pass) fail(`screen ${id}/S${i}: ${r.id} ${r.rule} (${r.note})`);
  }
  ok(`${specs} forged pieces and ${screens} screens pass the guardrails`);
}

// 6. imported art keeps its geometry and carries no paint of its own
{
  const { readdirSync } = await import('node:fs');
  const files = readdirSync(join(root, 'src/art')).filter((f) => f.endsWith('.js'));
  for (const f of files) {
    const a = await import(pathToFileURL(join(root, 'src/art', f)));
    if (/#[0-9a-f]{6}\b/i.test(a.markup.replace(/url\(#[^)]+\)/g, ''))) fail(`art ${f}: a hard-coded colour survived the import`);
    if (/url\(#(?!__ID__)/.test(a.markup)) fail(`art ${f}: an id reference is not instance-safe`);
    if (/gradient/i.test(a.markup)) fail(`art ${f}: a gradient reference survived`);
    if (!a.viewBox || a.stats.elements < 1) fail(`art ${f}: empty`);
  }
  ok(`${files.length} imported art file(s) are token-only`);
}

// 6b. the Memory Archive's choices and its shared state
{
  const o = await import(pathToFileURL(join(root, 'src/archive/options.js'))), { createArchive } = await import(pathToFileURL(join(root, 'src/archive/state.js')));
  const { FRAMES } = await import(pathToFileURL(join(root, 'src/archive/frames.js'))), { NAVS } = await import(pathToFileURL(join(root, 'src/archive/navs.js')));
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  for (const [name, p] of Object.entries(o.ARCHIVES)) for (const k in p) if (!o.valid(k, p[k])) fail(`archive preset ${name}: ${k}=${p[k]} is not a choice`);
  for (const k in o.SLOTS.frame.options) if (!FRAMES[k]) fail(`archive: no frame called ${k}`);
  for (const k in o.SLOTS.nav.options) if (!NAVS[k]) fail(`archive: no navigation called ${k}`);
  for (const k in o.SLOTS.look.options) if (!spec.themes.includes(o.LOOKS[k])) fail(`archive: look ${k} has no theme`);
  let links = 0;
  for (const preset in o.ARCHIVES) for (const key of o.KEYS) for (const v of o.SLOTS[key] ? Object.keys(o.SLOTS[key].options) : ['on', 'off']) { const c = o.resolve({ preset, [key]: v }); links++; if (!same(o.resolve(o.fromQuery(o.toQuery(c))), c)) fail(`archive: the link for ${preset} with ${key}=${v} does not give it back`); }
  if (!same(o.resolve(o.fromQuery('?frame=nope&look=<b>')), o.resolve())) fail('archive: a bad link changed something');
  const s = createArchive([{}, {}, {}, {}, {}, {}]), heard = []; s.on((w) => heard.push(w)); s.step(-1); if (s.at !== 5 || s.turn !== -1) fail('archive: stepping back from the first record goes the long way');
  s.step(1); s.go(4); if (s.turn !== -2) fail('archive: a jump goes the long way'); s.go(4); s.read(); s.read(); s.close(); s.close();
  if (heard.join() !== 'record,record,record,read,close') fail('archive: state says too much or too little: ' + heard);
  ok(`${Object.keys(o.ARCHIVES).length} archive presets and ${links} links hold`);
}

// 7. the gimbal: its motion maths, its model, and no library behind it
{
  const { gimbalPose, CUES } = await import(pathToFileURL(join(root, 'src/objects/gimbal-motion.js')));
  const { turnDir } = await import(pathToFileURL(join(root, 'src/core/mat4.js')));
  const model = JSON.parse(readFileSync(join(root, 'assets/models/gimbal.json'), 'utf8'));
  const near = (a, b, e = 1e-3) => a.every((v, i) => Math.abs(v - b[i]) < e);
  const home = gimbalPose({ t: CUES.ready });
  if (!near(turnDir(home.groups.inner, [.57923, -.57358, .57923]), [0, -1, 0])) fail('gimbal: the inner ring does not face the viewer once locked');
  if (!near(turnDir(home.groups.core, [.88565, -.2424, -.39606]), [0, -1, 0])) fail('gimbal: the centre port does not face the viewer once locked');
  for (const g of ['outer', 'inner', 'core', 'shA', 'tr0']) if (!near(gimbalPose({ turn: 3 }).groups[g], home.groups[g])) fail(`gimbal: ${g} is not home after whole turns`);
  if (!near(gimbalPose({ t: 0 }).groups.inner, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1])) fail('gimbal: the opening does not start from the drawn pose');
  if (near(gimbalPose({ open: 1 }).groups.shA, home.groups.shA)) fail('gimbal: the shells do not move when it opens');
  for (const [part, group] of model.inst) { if (!model.geo[part]) fail(`gimbal model: no shape for ${part}`); if (!home.groups[group]) fail(`gimbal model: group ${group} never gets a pose`); }
  ok(`gimbal locks, turns and opens; ${model.inst.length} parts all have a pose`);
}

// 8. blueprint parts: complete markup, no paint of their own, and `amount` changes exactly the parts that say they move
{
  const { PARTS } = await import(pathToFileURL(join(root, 'src/objects/blueprint-parts.js')));
  for (const [name, p] of Object.entries(PARTS)) {
    const a = p.draw(0), b = p.draw(1), both = a + b;
    if (/NaN|undefined|null/.test(both)) fail(`blueprint ${name}: broken number in the drawing`);
    if (/#[0-9a-f]{3,6}\b/i.test(both)) fail(`blueprint ${name}: a hard-coded colour survived`);
    if (/url\(#(?!__ID__)/.test(both)) fail(`blueprint ${name}: an id reference is not instance-safe`);
    if ((a !== b) !== !!p.moves) fail(`blueprint ${name}: "moves" does not match what amount does`);
  }
  ok(`${Object.keys(PARTS).length} blueprint parts are token-only`);
}

// 9. no component may pull in a package
for (const f of walk(join(root, 'src')).filter((p) => p.endsWith('.js'))) for (const m of readFileSync(f, 'utf8').matchAll(/^\s*(?:import|export)[^'"]*from\s*['"]([^'"]+)/gm)) if (!m[1].startsWith('.')) fail(`${f.replace(root + '/', '')} imports the package ${m[1]}`);
ok('no dependencies');

if (failed) { console.error(`\n${failed} check(s) failed`); process.exit(1); }
console.log('\nall checks passed');
