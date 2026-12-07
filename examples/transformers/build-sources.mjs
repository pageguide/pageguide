// Generate immutable browser excerpts from an explicitly pinned upstream revision.
// Run: node examples/transformers/build-sources.mjs [--check]
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';

const directory = path.dirname(fileURLToPath(import.meta.url));
const definition = JSON.parse(await readFile(path.join(directory, 'definition.json'), 'utf8'));
assert.match(definition.revision, /^[a-f0-9]{40}$/);
assert.equal(definition.repository, 'huggingface/transformers');
const paths = [...new Set(definition.nodes.flatMap(node => node.excerpts.map(excerpt => excerpt.file || node.file)))].sort();
const files = new Map();
for (const file of paths) {
  assert(file.startsWith('src/transformers/') && !file.includes('..'));
  let text;
  if (process.env.TRANSFORMERS_SOURCE_DIR) {
    text = await readFile(path.join(process.env.TRANSFORMERS_SOURCE_DIR, file), 'utf8');
  } else {
    const response = await fetch(`https://raw.githubusercontent.com/${definition.repository}/${definition.revision}/${file}`);
    if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
    text = await response.text();
  }
  files.set(file, { text, lines: text.replace(/\r\n/g, '\n').split('\n') });
}
const nodes = definition.nodes.map(node => ({ ...node, excerpts: node.excerpts.map(excerpt => {
  const file = excerpt.file || node.file, source = files.get(file);
  assert(excerpt.start > 0 && excerpt.end >= excerpt.start && excerpt.end <= source.lines.length);
  assert(excerpt.focus.every(line => line >= excerpt.start && line <= excerpt.end));
  return { ...excerpt, file, lines: source.lines.slice(excerpt.start - 1, excerpt.end),
    url: `https://github.com/${definition.repository}/blob/${definition.revision}/${file}#L${excerpt.start}-L${excerpt.end}` };
}) }));
assert.equal(new Set(nodes.map(node => node.id)).size, 11);
assert.equal(definition.edges.length, 14);
for (const edge of definition.edges) {
  assert(nodes.some(node => node.id === edge.from) && nodes.some(node => node.id === edge.to));
  assert(edge.label.split(/\s+/).length <= 2);
}
const data = { ...definition, nodes, license: 'Apache-2.0',
  fileHashes: Object.fromEntries([...files].map(([file, source]) => [file, createHash('sha256').update(source.text).digest('hex')])),
  copyrightHeaders: Object.fromEntries([...files].map(([file, source]) => [file, source.lines.filter((line, index) => index < 20 && /^#/.test(line)).join('\n')])) };
const output = '// Generated from pinned upstream source. See NOTICE.md and build-sources.mjs.\nwindow.PageGuideTransformersData = ' + JSON.stringify(data, null, 2) + ';\n';
const target = path.join(directory, 'sources.js');
if (process.argv.includes('--check')) {
  assert.equal(await readFile(target, 'utf8'), output, 'Bundled excerpts differ from the pinned upstream source. Regenerate and review them.');
  console.log(`PASS: all ${nodes.length} components match ${paths.length} upstream files at ${definition.tag} (${definition.revision}).`);
} else {
  await writeFile(target, output);
  console.log(`Generated ${target} from ${paths.length} pinned upstream files.`);
}
