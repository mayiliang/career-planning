import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const { chromium, expect } = createRequire(resolve('apps/web/package.json'))('@playwright/test');
const guides = resolve('docs/knowledge/chinese-guides');
const entry = readFileSync(join(guides, 'vue-01-vite-sfc-project-structure.md'), 'utf8');
const lesson = readFileSync(join(guides, 'vue-03-template-directives-events-forms.md'), 'utf8');
function block(markdown, name) {
  const blocks = [...markdown.matchAll(/^```\w+ example=(\S+)[^\n]*\n([\s\S]*?)\n```$/gm)];
  const matches = blocks.filter(match => match[1] === name);
  assert.equal(matches.length, 1, name);
  return matches[0][2] + '\n';
}
const evidence = resolve(process.argv[2] ?? 'tmp/vue03/components');
mkdirSync(resolve('tmp'), { recursive: true });
const work = mkdtempSync(resolve('tmp/vue03-fixture-'));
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
  const source = block(lesson, 'vue03-editor-v1');
  const variants = { correct: source };
  for (const [, id] of lesson.matchAll(/^```vue example=(\S+)/gm)) {
    if (id !== 'vue03-editor-v1') variants[id] = block(lesson, id);
  }
  assert.equal(Object.keys(variants).length, 9);
  write('src/App.vue', source);
  for (const id of ['index', 'scope', 'zero', 'ime', 'retest']) {
    const patch = block(lesson, 'vue03-' + id);
    run('git', ['apply', '--check'], patch);
    run('git', ['apply'], patch);
    variants[id] = readFileSync(join(work, 'src/App.vue'), 'utf8');
    run('git', ['apply', '--reverse'], patch);
    assert.equal(readFileSync(join(work, 'src/App.vue'), 'utf8'), source);
  }
  assert.equal(variants.retest, source.replace('allowReverse = false', 'allowReverse = true'));
  write('src/App.vue', variants.scope);
  const diagnostic = spawnSync('npm', ['run', 'typecheck'], { cwd: work, encoding: 'utf8' });
  assert.notEqual(diagnostic.status, 0);
  assert.match(diagnostic.stdout, /TS2339: Property 'row'/);
  delete variants.scope;
  write('src/App.vue', source);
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
  server = await preview({ root: work, preview: { host: '127.0.0.1', port: 42820, strictPort: true } });
  const url = 'http://127.0.0.1:' + server.httpServer.address().port;
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ recordVideo: { dir: work } });
  const errors = [], tests = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    window.actions = [];
    const nodes = new Map();
    const log = console.log;
    console.log = (...args) => {
      if (args[1]?.before) {
        window.actions.push(JSON.parse(JSON.stringify(args, (key, value) => {
          if (key !== 'node' || !value) return value;
          if (!nodes.has(value)) nodes.set(value, nodes.size + 1);
          return { tag: value.tagName, reference: nodes.get(value) };
        })));
      }
      log(...args);
    };
  });
  async function open(name) {
    await page.goto(url + '/' + name + '.html');
    await expect(page.locator('main')).toBeVisible();
  }
  const field = id => page.locator('#' + id);
  const payload = async () => JSON.parse(await page.locator('pre').innerText());
  const state = async id => JSON.parse(await field(id).locator('output').innerText());
  const press = async (key, target, same) => {
    await page.keyboard.press(key);
    await expect(field(target)).toBeFocused();
    const action = await page.evaluate(() => window.actions.at(-1));
    assert.equal(action[1].same, same);
    assert.equal(action[1].before.node.reference === action[1].after.node.reference, same);
    assert.equal(action[1].after.field, target);
    tests.push(action);
    return action[1];
  };
  const order = async ids => assert.deepEqual(await page.locator('form').evaluateAll(forms => forms.map(f => f.id)), [...ids]);
  for (const name of Object.keys(variants).filter(id => id.startsWith('vue03-'))) {
    await open(name);
    const button = text => page.getByRole('button', { name: text, exact: true }).click();
    switch (name) {
      case 'vue03-bindings':
        await expect(page.locator('strong')).toHaveCount(0);
        await page.getByRole('checkbox').check();
        await expect(page.getByRole('button')).toBeDisabled();
        break;
      case 'vue03-visibility':
        for (const input of await page.locator('input').all()) await input.fill('周末');
        await button('切换显示'); await button('切换显示');
        await expect(page.locator('input').first()).toHaveValue('初始备注');
        await expect(page.locator('input').last()).toHaveValue('周末');
        break;
      case 'vue03-list-key':
        await page.locator('input').first().fill('周末');
        await button('反转顺序');
        await expect(page.locator('input').last()).toHaveValue('周末');
        break;
      case 'vue03-events':
        await button('允许冒泡'); await button('停止冒泡');
        await expect(page.locator('main')).toContainText('子层 2 次，父层 1 次');
        break;
      case 'vue03-model-controls':
        await page.getByLabel('HTML').check();
        await expect(page.locator('main')).toContainText('主题：html');
        break;
      case 'vue03-editing-number':
        await field('minutes').fill(''); await button('保存计划');
        await expect(field('minutes-error')).toBeVisible();
        await field('minutes').fill('30'); await button('保存计划');
        await expect(page.locator('main')).toContainText('已保存：30 分钟');
        break;
      case 'vue03-ime-search':
        await field('query').fill('组件'); await field('query').press('Enter');
        await expect(page.locator('main')).toContainText('提交次数：1');
        break;
      case 'vue03-focus-directive':
        await button('开始编辑'); await expect(page.locator('input')).toBeFocused();
        break;
      default: assert.fail(name);
    }
    tests.push(name);
  }
  for (const name of ['index', 'correct', 'retest']) {
    await open(name);
    await order('abc');
    tests.push(name);
    const reverse = name === 'retest';
    const expected = [];
    if (reverse) {
      await field('note-c').fill('周末读');
      await press('F6', 'note-c', true);
      await order('cba');
      await expect(field('note-c')).toHaveValue('周末读');
      await page.keyboard.press('Enter');
      expected.push({ id: 'c', note: '周末读', quantity: 2, checked: false, date: null });
      assert.deepEqual(await payload(), expected);
    }
    await field('note-a').fill('明早看');
    await field('note-b').fill('先读');
    const result = await press('F2', 'note-b', name !== 'index');
    await order(reverse ? 'cb' : 'bc');
    await expect(field('note-b')).toHaveValue('先读');
    if (name === 'index') { assert.equal(result.natural.id, 'c'); continue; }
    await press('F2', 'note-b', true);
    await expect(field('note-a')).toHaveValue('明早看');
    await field('count-b').fill('');
    await page.keyboard.press('Enter');
    expected.push({ id: 'b', note: '先读', quantity: null, checked: false, date: null });
    assert.deepEqual(await payload(), expected);
    for (const raw of ['0','-1','1.5','3x',' ','9007199254740992']) {
      await field('count-b').fill(raw);
      await field('save-b').click();
      await expect(field('error-b')).toContainText('正整数');
      assert.equal((await state('b')).count, raw);
      assert.deepEqual(await payload(), expected);
      tests.push({ rejected: raw, length: expected.length });
    }
    await field('count-b').fill('3');
    await field('checked-b').check();
    await field('date-b').fill('2026-12-18');
    await field('save-b').click();
    expected.push({ id: 'b', note: '先读', quantity: 3, checked: true, date: '2026-12-18' });
    assert.deepEqual(await payload(), expected);
    tests.push(await payload());
    await field('note-b').focus();
    const removed = await press('F8', 'note-b', true);
    assert.ok(!removed.after.drafts.some(([id]) => id === 'a'));
    await press('F2', 'note-b', true); await press('F2', 'note-b', true);
    await order(reverse ? 'cb' : 'bc');
    if (reverse) await field('note-c').focus();
    await press('F4', reverse ? 'note-b' : 'note-c', false);
    await press('F4', 'filter', false);
    await order('');
    await open(name);
    if (reverse) { await field('note-c').focus(); await press('F6','note-c',true); }
    await field(reverse ? 'note-a' : 'note-c').focus();
    await press('F4', 'note-b', false);
    await open(name);
    await page.keyboard.press('Tab'); await page.keyboard.press('Tab');
    await expect(field('note-a')).toBeFocused();
    await press('F2', 'note-b', false);
    await field('filter').focus(); await press('Space', 'filter', true);
    await open(name);
    if (reverse) { await field('note-c').focus(); await press('F6','note-c',true); }
    await field('note-b').fill('键盘删除');
    await field('remove-b').focus();
    await press('Enter', reverse ? 'note-a' : 'note-c', false);
    await order(reverse ? 'ca' : 'ac');
  }
  for (const name of ['zero','correct']) {
    await open(name);
    await field('count-b').fill('');
    await page.keyboard.press('Enter');
    const observation = { input: await field('count-b').inputValue(), draft: (await state('b')).count, saved: await payload() };
    assert.deepEqual(observation, { input: '', draft: '', saved: [{ id:'b', note:'', quantity:name === 'zero' ? 0 : null, checked:false, date:null }] });
    tests.push({name, observation});
  }
  for (const name of ['ime','correct','retest']) {
    await open(name);
    if (name === 'retest') { await field('note-c').focus(); await press('F6','note-c',true); }
    const logs = [];
    const log = msg => logs.push(msg.text());
    page.on('console', log);
    await page.evaluate('(async () => {' + block(lesson, 'vue03-sequence') + '})()');
    page.off('console', log);
    assert.deepEqual(logs, name === 'ime' ? ['1','1','2'] : ['0','0','1']);
    const saved = await payload();
    assert.deepEqual(saved.at(-1), {id:'b', note:'资料', quantity:2, checked:false, date:null});
    tests.push({ name, synthetic: logs, saved });
  }
  assert.deepEqual(errors, []);
  await page.close();
  await page.video().saveAs(join(evidence, 'interaction.webm'));
  writeFileSync(join(evidence, 'components.json'), JSON.stringify({ versions, node: process.version, browser: browser.version(),
    url, typecheck, build, scope: diagnostic.stdout, tests }, null, 2) + '\n');
} finally {
  await browser?.close();
  await server?.close();
  rmSync(work, { recursive: true, force: true });
}
