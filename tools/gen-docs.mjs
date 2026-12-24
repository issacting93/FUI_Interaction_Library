/* Writes docs/COMPONENTS.md from each component's meta, so the reference never drifts: node tools/gen-docs.mjs */
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
globalThis.HTMLElement = class {}; globalThis.CustomEvent = class {}; globalThis.customElements = { get() {}, define() {} };
globalThis.document = { addEventListener() {}, hidden: false }; globalThis.matchMedia = () => ({ matches: false, addEventListener() {} }); globalThis.MutationObserver = class { observe() {} };
const { registry, categories } = await import(pathToFileURL(join(root, 'src/registry.js')));
const dir = { mark: 'marks', instrument: 'instruments', object: 'objects', machine: 'objects', block: 'blocks', scene: 'scenes', atmosphere: 'atmospheres' };
let out = '# Component reference\n\nGenerated from each component\'s `meta` by `node tools/gen-docs.mjs`. Do not edit by hand.\n\nEvery prop is an attribute and a JavaScript property. Booleans are on when the attribute is present (`quiet="false"` turns a default-on prop off).\n';
for (const cat of categories) {
  out += `\n## ${cat[0].toUpperCase() + cat.slice(1)}s\n`;
  for (const C of registry.filter((c) => c.meta.category === cat)) {
    const m = C.meta;
    out += `\n### \`<${m.tag}>\`\n\n${m.summary}\n\nImport: \`src/${dir[cat]}/${m.tag.replace('fui-', '')}.js\`\n\n\`\`\`html\n${m.example}\n\`\`\`\n`;
    const rows = Object.entries(m.props || {});
    if (rows.length) {
      out += '\n| Prop | Type | Default | What it does |\n| --- | --- | --- | --- |\n';
      for (const [k, p] of rows) {
        const t = p.type === 'number' ? `number ${p.min} to ${p.max}` : p.type === 'enum' ? p.options.join(' / ') : p.type;
        const d = p.type === 'json' ? (Array.isArray(p.default) ? '[]' : 'object') : JSON.stringify(p.default);
        out += `| \`${k}\`${p.heavy ? ' *' : ''} | ${t} | ${d} | ${p.summary} |\n`;
      }
      if (rows.some(([, p]) => p.heavy)) out += '\n\\* Redraws the texture, so the adjust panel applies it when you release the slider.\n';
    }
  }
}
writeFileSync(join(root, 'docs/COMPONENTS.md'), out);
console.log('wrote docs/COMPONENTS.md');
