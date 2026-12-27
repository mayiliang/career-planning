import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { compactLearningCatalogs } from './compact-learning-catalog.ts';
const moduleUrl = source => `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`;

async function decode(plugin, path) {
  const catalogDecoderSource = await plugin.load(plugin.resolveId('virtual:learning-catalog-decoder'));
  const transformed = await plugin.transform('', path);
  return import(moduleUrl(transformed.code.replace("'virtual:learning-catalog-decoder'", JSON.stringify(moduleUrl(catalogDecoderSource)))));
}

test('production modules preserve every catalog field, concept and relationship', async () => {
  const root = new URL('../../../docs/knowledge/materials/', import.meta.url);
  const plugin = compactLearningCatalogs();
  for (const name of (await readdir(root)).filter(name => /^b\d{2}\.json$/.test(name))) {
    const path = fileURLToPath(new URL(name, root));
    const expected = JSON.parse(await readFile(path, 'utf8'));
    const actual = await decode(plugin, path);
    assert.deepEqual(actual.default, expected, name);
    assert.deepEqual(actual.chapters, expected.chapters, `${name} named export`);
  }
  assert.equal(await plugin.transform('{}', '/other/data.json'), undefined);
});

test('custom guide paths and anchors survive alongside conventional names', async t => {
  const tmp = new URL('../../../tmp/', import.meta.url);
  await mkdir(tmp, { recursive: true });
  const dir = await mkdtemp(fileURLToPath(new URL('catalog-', tmp)));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const root = dir + '/docs/knowledge/materials';
  await mkdir(root, { recursive: true });
  const catalog = JSON.parse(await readFile(new URL('../../../docs/knowledge/materials/b05.json', import.meta.url), 'utf8'));
  catalog.chapters[0].guide = '-custom-guide.md';
  catalog.chapters[0].concepts[0].heading = '名称 | 描述';
  catalog.chapters[0].prerequisites.push('custom.md#unlisted');
  catalog.chapters[0].anchor = 'custom-anchor';
  const path = root + '/b05.json';
  await writeFile(path, JSON.stringify(catalog));
  const actual = await decode(compactLearningCatalogs(), path);
  assert.deepEqual(actual.default, catalog);
  assert.deepEqual(actual.chapters, catalog.chapters);
});

test('发音清单按编号复用路径，保留独立组号、顺序及无知识点编号的短文', async () => {
  const root = new URL('../../../docs/knowledge/materials/', import.meta.url);
  const catalogs = await Promise.all((await readdir(root)).filter(name => /^b\d{2}\.json$/.test(name))
    .map(async name => JSON.parse(await readFile(new URL(name, root), 'utf8'))));
  const path = fileURLToPath(new URL('pronunciation-batches.json', import.meta.url));
  const expected = JSON.parse(await readFile(path, 'utf8'));
  const result = await compactLearningCatalogs().transform('', path);
  const source = result.code.replace("import { learningMaterialCatalogs } from '@/content/learning-material-catalog';",
    `const learningMaterialCatalogs = ${JSON.stringify(catalogs.reverse())};`);
  assert.deepEqual((await import(moduleUrl(source))).default, expected);
});
