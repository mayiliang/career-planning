import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const { chromium, expect } = createRequire(resolve('apps/web/package.json'))('@playwright/test');
const guides = resolve('docs/knowledge/chinese-guides');
const entry = readFileSync(join(guides, 'vue-01-vite-sfc-project-structure.md'), 'utf8');
const lesson = readFileSync(join(guides, 'vue-02-ref-reactive-computed-boundaries.md'), 'utf8');
function block(markdown, name) {
  const blocks = [...markdown.matchAll(/^```\w+ example=(\S+)[^\n]*\n([\s\S]*?)\n```$/gm)];
  const matches = blocks.filter(match => match[1] === name);
  assert.equal(matches.length, 1, name);
  return matches[0][2] + '\n';
}
const evidence = resolve(process.argv[2] ?? 'tmp/vue02/components');
mkdirSync(resolve('tmp'), { recursive: true });
const work = mkdtempSync(resolve('tmp/vue02-fixture-'));
function write(path, body) { writeFileSync(join(work, path), body); }
function run(cmd, args, input) {
  const result = spawnSync(cmd, args, { cwd: work, input, encoding: 'utf8', env: { ...process.env, GIT_CEILING_DIRECTORIES: resolve('tmp') } });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  return result.stdout;
}
let server;
let browser;
try {
  mkdirSync(evidence, { recursive: true });
  mkdirSync(join(work, 'src'));
  for (const name of ['package', 'tsconfig']) write(name + '.json', block(entry, 'vue01-' + name));
  if (process.argv[3]) symlinkSync(resolve(process.argv[3]), join(work, 'node_modules'));
  else run('npm', ['install', '--no-audit', '--no-fund', '--include=dev']);
  const versions = Object.fromEntries(['vue', 'vue-tsc', '@vitejs/plugin-vue', 'typescript', 'vite'].map(name => [name, JSON.parse(readFileSync(join(work, 'node_modules', name, 'package.json'), 'utf8')).version]));
  const source = block(lesson, 'vue02-filter');
  const snippets = {};
  const predictions = lesson.split('### 十项预测表')[1].split('### ')[0].split('\n')
    .filter(line => /^\| [a-z]/.test(line)).map(line => line.split('|').map(cell => cell.trim()));
  assert.deepEqual(predictions.map(row => row[1]), ['ref', 'proxy', 'raw-write', 'ref-replace', 'reactive-replace',
    'destructure', 'unwrapping', 'writable-computed', 'shallow-ref', 'mark-raw']);
  for (const match of lesson.matchAll(/^```js example=(\S+)/gm)) {
    const id = match[1];
    const code = block(lesson, id);
    write('snippet.mjs', code);
    const actual = run(process.execPath, ['snippet.mjs']).trim().split('\n');
    assert.deepEqual(actual, [...code.matchAll(/\/\/ => (.*)/g)].map(m => m[1]), id);
    snippets[id] = actual;
  }
  assert.equal(Object.keys(snippets).length, 13);
  for (const [, name, , expected] of predictions) assert.equal(snippets['vue02-' + name].join(' / '), expected);
  write('src/App.vue', source);
  const variants = { correct: source, tick: block(lesson, 'vue02-next-tick') };
  for (const id of ['append', 'sort', 'engine', 'copy', 'retest']) {
    const patch = block(lesson, 'vue02-' + id);
    run('git', ['apply', '--check'], patch);
    run('git', ['apply'], patch);
    variants[id] = readFileSync(join(work, 'src/App.vue'), 'utf8');
    run('git', ['apply', '--reverse'], patch);
    assert.equal(readFileSync(join(work, 'src/App.vue'), 'utf8'), source);
  }
  assert.equal(variants.retest, source.replace('filters = ref', 'filters = shallowRef'));
  variants.repaired = readFileSync(join(work, 'src/App.vue'), 'utf8');
  variants.replaceArray = variants.append.replace('lessons.value.push(extra);', 'lessons.value = [...lessons.value, extra];');
  for (const name of ['correct', 'retest']) {
    variants[name + 'Nested'] = variants[name].replace(/filters.value = input.type[^;]+;/, 'filters.value.query = input.value;');
  }
  for (const [name, code] of Object.entries(variants)) {
    mkdirSync(join(work, 'src', name));
    write('src/' + name + '/App.vue', code);
    write('src/' + name + '/main.ts', block(entry, 'vue01-main'));
    write(name + '.html', block(entry, 'vue01-index').replace('/src/main.ts', '/src/' + name + '/main.ts'));
  }
  write('vite.config.ts', block(entry, 'vue01-alias').replace('plugins: [vue()],',
    'plugins: [vue()], build: { rollupOptions: { input: ' + JSON.stringify(Object.keys(variants).map(name => name + '.html')) + ' } },'));
  const typecheck = run('npm', ['run', 'typecheck']);
  const build = run('npm', ['run', 'build']);
  const { preview } = await import(pathToFileURL(join(work, 'node_modules/vite/dist/node/index.js')));
  server = await preview({ root: work, preview: { host: '127.0.0.1', port: 42819, strictPort: true } });
  const url = 'http://127.0.0.1:' + server.httpServer.address().port;
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage();
  const errors = [], tests = [];
  page.on('pageerror', error => errors.push(error.message));
  const click = name => page.getByRole('button', { name, exact: true }).click();
  const all = ['html', 'react', 'vue'];
  for (const name of Object.keys(variants)) {
    const logs = [], snapshots = [];
    const record = msg => logs.push(msg.text());
    page.on('console', record);
    await page.goto(url + '/' + name + '.html');
    async function inspect(received, minutes, query = '', onlyPending = false, source = all) {
      const event = page.waitForEvent('console', msg => msg.text().startsWith('{"filters"'));
      await click('发送并核对');
      const state = JSON.parse((await event).text());
      const dom = `找到 ${received.length} 篇，共 ${minutes} 分钟`;
      assert.deepEqual(state, { filters: { query, onlyPending }, source, count: received.length,
        minutes, dom, same: name !== 'engine', reactive: name === 'engine', received });
      await expect(page.locator('main p')).toHaveText(dom);
      const rows = await page.locator('li').allTextContents();
      assert.deepEqual(rows.map(row => row.split(' ')[0].toLowerCase()), received);
      snapshots.push({ ...state, rows });
    }
    if (name === 'tick') {
      await click('加二并观察');
      await expect(page.locator('output')).toHaveText('2');
      assert.deepEqual(logs, ['赋值后 2 0', 'DOM 更新后 2 2']);
    } else {
      await inspect(all, 90);
      if (['append', 'sort', 'replaceArray', 'repaired'].includes(name)) {
        await click('追加一篇');
        const sorted = ['css', ...all];
        const order = name === 'sort' ? sorted : [...all, 'css'];
        const stale = name === 'append';
        await inspect(stale ? all : sorted, stale ? 90 : 100, '', false, order);
        assert.ok(logs.includes('求值前 html,react,vue,css'));
        assert.ok(logs.includes('求值后 ' + order.join(',')));
        assert.ok(logs.includes('追加后 4 ' + (stale ? 3 : 4)));
      } else if (name.endsWith('Nested')) {
        await page.getByLabel('关键词').fill('vue');
        if (name === 'correctNested') await inspect(['vue'], 35, 'vue');
        else await inspect(all, 90, 'vue');
      } else {
        await page.getByRole('checkbox').check();
        await inspect(['react', 'vue'], 65, '', true);
        await page.getByLabel('关键词').fill('vue');
        await inspect(['vue'], 35, 'vue', true);
        await click('标为完成');
        assert.ok(logs.includes('完成后 true'));
        if (name === 'copy') await inspect(['vue'], 35, 'vue', true);
        else await inspect([], 0, 'vue', true);
      }
    }
    page.off('console', record);
    tests.push({ name, logs, snapshots });
  }
  assert.deepEqual(errors, []);
  writeFileSync(join(evidence, 'components.json'), JSON.stringify({ versions, node: process.version, browser: browser.version(),
    url, typecheck, build, snippets, predictions, tests }, null, 2) + '\n');
} finally {
  await browser?.close();
  await server?.close();
  rmSync(work, { recursive: true, force: true });
}
