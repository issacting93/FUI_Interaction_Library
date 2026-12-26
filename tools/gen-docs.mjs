/* Writes docs/COMPONENTS.md from each component's meta, so the reference never drifts: node tools/gen-docs.mjs */
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
globalThis.HTMLElement = class {};
globalThis.CustomEvent = class {};
globalThis.customElements = { get() {}, define() {} };
globalThis.document = { addEventListener() {}, hidden: false };
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
globalThis.MutationObserver = class {
  observe() {}
};
const { registry, current, jobs } = await import(pathToFileURL(join(root, 'src/registry.js')));
const dir = {
  mark: 'marks',
  instrument: 'instruments',
  object: 'objects',
  machine: 'objects',
  block: 'blocks',
  scene: 'scenes',
  atmosphere: 'atmospheres',
};
const typeOf = (p) =>
  p.type === 'number' ? `number ${p.min} to ${p.max}` : p.type === 'enum' ? p.options.join(' / ') : p.type;
const defaultOf = (p) => (p.type === 'json' ? (Array.isArray(p.default) ? '[]' : 'object') : JSON.stringify(p.default));

const common = current[0].meta.props;
let out = `# Component reference

Generated from each component's \`meta\` by \`node tools/gen-docs.mjs\`. Do not edit by hand.

Every prop is an attribute and a JavaScript property. Booleans are on when the attribute is present (\`quiet="false"\` turns a default-on prop off).

## On every piece

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| \`value\` | number 0 to 1 | | The number the piece shows. Each piece below says what its value moves. |
${['state', 'intensity', 'rank'].map((k) => `| \`${k}\` | ${typeOf(common[k])} | ${JSON.stringify(common[k].default)} | ${common[k].summary} |`).join('\n')}

Whatever a person does to a piece arrives as one event, \`fui-change\`, with \`value\` and \`state\` in its detail.
`;
for (const [job, { name, note }] of Object.entries(jobs)) {
  out += `\n## ${name}\n\n${note}\n`;
  for (const C of current.filter((c) => c.meta.job === job)) {
    const m = C.meta;
    out += `\n### \`<${m.tag}>\`\n\n${m.summary}\n\nImport: \`src/${dir[m.category]}/${m.tag.replace('fui-', '')}.js\`\n`;
    if (C.drive && C.drive.prop !== 'value') out += `\n\`value\` moves \`${C.drive.prop}\`.\n`;
    else if (!C.drive && !m.props.value) out += '\nIt has no `value`.\n';
    out += `\n\`\`\`html\n${m.example}\n\`\`\`\n`;
    const rows = Object.entries(m.props).filter(([, p]) => !p.shared);
    if (rows.length) {
      out += '\n| Prop | Type | Default | What it does |\n| --- | --- | --- | --- |\n';
      for (const [k, p] of rows)
        out += `| \`${k}\`${p.heavy ? ' *' : ''} | ${typeOf(p)} | ${defaultOf(p)} | ${p.summary} |\n`;
      if (rows.some(([, p]) => p.heavy))
        out += '\n\\* Redraws the texture, so the adjust panel applies it when you release the slider.\n';
    }
  }
}
out +=
  '\n## Old names\n\nThese still work and say so once in the console. Use the new name in anything you write now.\n\n';
out += '| Old | Now |\n| --- | --- |\n';
for (const C of registry) {
  const { meta: m } = C;
  if (m.replacedBy) out += `| \`<${m.tag} value="3">\` | \`${m.replacedBy.replace(/>$/, '')} index="3">\` |\n`;
  else
    for (const [old, now] of Object.entries(C.renamed || {}))
      out += `| \`<${m.tag} ${old}>\` | \`<${m.tag} ${now}>\` |\n`;
}
writeFileSync(join(root, 'docs/COMPONENTS.md'), out);
console.log('wrote docs/COMPONENTS.md');
