import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const { chromium, expect } = createRequire(resolve('apps/web/package.json'))('@playwright/test');
const guides = resolve('docs/knowledge/chinese-guides');
const entry = readFileSync(join(guides, 'vue-01-vite-sfc-project-structure.md'), 'utf8');
const lesson = readFileSync(join(guides, 'vue-04-typed-components-slots-model-teleport.md'), 'utf8');
function block(markdown, name) {
  const blocks = [...markdown.matchAll(/^```\w+ example=(\S+)[^\n]*\n([\s\S]*?)\n```$/gm)];
  const matches = blocks.filter(match => match[1] === name);
  assert.equal(matches.length, 1, name);
  return matches[0][2] + '\n';
}
const evidence = resolve(process.argv[2] ?? 'tmp/vue04/components');
mkdirSync(resolve('tmp'), { recursive: true });
const work = mkdtempSync(resolve('tmp/vue04-fixture-'));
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
  const source = {};
  const variants = {};
  for (const [, id, file] of lesson.matchAll(/^```(?:vue|html) example=(\S+) runtime=project file=(\S+)/gm)) {
    assert.match(file, /^(?:index\.html|src\/[A-Za-z]+\.vue)$/);
    const group = id.split('-')[1];
    const target = ['props','model','named','slots','scoped','attrs','dialog'].includes(group)
      ? (variants[group] ??= {}) : source;
    assert.ok(!Object.hasOwn(target, file), '重复文件 ' + file);
    target[file] = block(lesson, id);
  }
  assert.equal(Object.keys(variants).length, 7);
  assert.deepEqual(Object.keys(source).sort(), ['index.html','src/App.vue','src/ConfirmNote.vue','src/DateField.vue','src/FilterBox.vue']);
  const read = file => readFileSync(join(work, file), 'utf8');
  for (const [file, body] of Object.entries(source)) write(file, body);
  const diagnostic = {};
  function reject(file, code, pattern) {
    write(file, code);
    const result = spawnSync('npm', ['run','typecheck'], { cwd: work, encoding: 'utf8' });
    assert.notEqual(result.status, 0);
    assert.match(result.stdout, pattern);
    diagnostic[file] = result.stdout;
    write(file, source[file]);
  }
  const app = 'src/App.vue';
  const date = 'src/DateField.vue';
  const dialog = 'src/ConfirmNote.vue';
  reject(date, source[date].replace("'2026-02-30'", '42'), /TS2345.*number/);
  variants.correct = source;
  for (const name of ['nested','payload','slot','copy','duplicate','modal','both','retest']) {
    const patches = (name === 'both' ? ['payload','modal'] : [name]).map(id => block(lesson,'vue04-' + id));
    for (const patch of patches) {
      run('git',['apply','--check'],patch);
      run('git',['apply'],patch);
    }
    variants[name] = Object.fromEntries(Object.keys(source).map(file => [file, read(file)]));
    for (const patch of patches.reverse()) run('git',['apply','-R'],patch);
    for (const file of Object.keys(source)) assert.equal(read(file), source[file]);
  }
  reject(app, variants.slot[app], /TS2339.*duration/);
  assert.deepEqual(variants.retest, { ...source, [app]: source[app].replace('delayed = false','delayed = true') });
  variants.body = { ...source, [dialog]: source[dialog].replace('#overlays','body') };
  for (const [name, files] of Object.entries(variants)) {
    mkdirSync(join(work, 'src', name));
    for (const [file, body] of Object.entries(files)) {
      if (file.startsWith('src/')) write('src/' + name + '/' + file.slice(4), body);
    }
    write('src/' + name + '/main.ts', block(entry, 'vue01-main'));
    write(name + '.html', (files['index.html'] ?? block(entry, 'vue01-index')).replace('/src/main.ts', '/src/' + name + '/main.ts'));
  }
  write('vite.config.ts', block(entry, 'vue01-alias').replace('plugins: [vue()],',
    'plugins: [vue()], build: { rollupOptions: { input: ' + JSON.stringify(Object.keys(variants).map(name => name + '.html')) + ' } },'));
  const typecheck = run('npm', ['run', 'typecheck']);
  const build = run('npm', ['run', 'build']);
  const { preview } = await import(pathToFileURL(join(work, 'node_modules/vite/dist/node/index.js')));
  server = await preview({ root: work, preview: { host: '127.0.0.1', port: 42821, strictPort: true } });
  const url = 'http://127.0.0.1:42821/';
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage();
  const errors = [], tests = [];
  page.on('pageerror', error => errors.push(error.message));
  const find = selector => page.locator(selector);
  const click = name => page.getByRole('button', { name, exact: true }).click();
  async function open(name) {
    await page.goto(url + name + '.html');
    await expect(find('main')).toBeVisible();
  }
  for (const name of ['props','model','named','slots','scoped','attrs','dialog']) {
    await open(name);
    if (name === 'props') {
      await page.getByText('组件协作').click();
      await expect(find('p')).toContainText('component');
    } else if (name === 'model') {
      await find('input').fill('新标题');
      await expect(find('p')).toContainText('新标题');
      await click('从父层重置');
      await expect(find('input')).toHaveValue('恢复后的标题');
    } else if (name === 'named') {
      await find('textarea').fill('周五');
      await expect(find('p')).toHaveText('表单 / 周五');
    } else if (name === 'slots') {
      await click('切换完成状态');
      await expect(find('main')).toContainText('已完成');
      await expect(find('main')).toContainText('暂无内容');
    } else if (name === 'scoped') {
      await expect(find('li')).toHaveText(['1. HTML 表单 · 25 分钟','2. 插槽 · 30 分钟']);
    } else if (name === 'attrs') {
      await find('label[for]').click();
      await expect(find('#reader-email')).toBeFocused();
      await find('[type=checkbox]').check();
      await expect(find('#reader-email')).toBeDisabled();
    } else {
      await click('确认安排');
      await click('确认');
      await expect(find('[role=status]')).toHaveText('已确认');
      await click('确认安排');
      await page.keyboard.press('Escape');
      await expect(find('[role=status]')).toHaveText('已取消');
    }
    tests.push({ name, text: await find('main').innerText() });
  }
  const query = find('#query');
  const field = find('[type=date]');
  const opener = find('#open');
  const box = find('dialog');
  const note = find('dialog input');
  const key = value => page.keyboard.press(value);
  const state = async () => JSON.parse(await find('pre').textContent());
  async function sample(step) {
    const snapshot = { step, input: await query.inputValue(), dateInput: await field.inputValue(), props: JSON.parse(await find('#props').textContent()),
      result: await find('#results').innerText(), focus: await page.evaluate(() => document.activeElement.id || document.activeElement.textContent.slice(0,12)), ...await state() };
    tests.push(snapshot);
    return snapshot;
  }
  async function begin() {
    await opener.focus();
    await key('Enter');
    await expect(box).toBeVisible();
    await expect(find('[autofocus]')).toBeFocused();
    tests.push({ url: page.url(), key: 'Enter', initialFocus: await page.evaluate(() => document.activeElement.textContent) });
  }
  async function background(name) {
    await begin();
    const modal = !['both','modal'].includes(name);
    const target = await find('#overlays > dialog').count();
    assert.equal(target, name === 'body' ? 0 : 1);
    const before = (await state()).submissions.length;
    const submit = page.getByText('提交筛选');
    await submit.scrollIntoViewIfNeeded();
    const rect = await submit.boundingBox();
    await page.mouse.click(rect.x + rect.width / 2, rect.y + rect.height / 2);
    await query.evaluate(el => el.focus());
    const actual = await sample(name + ' 背景');
    assert.equal(actual.submissions.length - before, modal ? 0 : 1, JSON.stringify({name,rect,actual}));
    assert.equal(actual.focus === 'query', !modal);
    assert.equal(await box.evaluate(el => el.matches(':modal')), modal);
    tests.push({ name, target, modal });
    if (modal) await key('Escape');
    else await click('取消');
    await expect(opener).toBeFocused();
    await expect.poll(async () => (await state()).events.at(-1)).toEqual(['cancel']);
  }
  for (const name of ['both','payload','modal','body','correct','retest']) {
    await open(name);
    await expect(field).toHaveValue('');
    await field.fill('2026-12-19');
    await expect(field).toHaveValue('2026-12-19');
    await click('提交筛选');
    await click('注入非法日期');
    await click('提交筛选');
    const invalid = ['payload','both'].includes(name);
    await expect(field).toHaveValue(invalid ? '' : '2026-12-19');
    if (!invalid) {
      await field.fill('');
      await expect(field).toHaveValue('');
      await click('提交筛选');
    }
    const log = await sample(name + ' 日期');
    const dates = ['2026-12-19', invalid ? '2026-02-30' : '2026-12-19', ...invalid ? [] : [null]];
    assert.deepEqual(log.submissions, dates.map(date => ({ query: '书', page: 1, date })));
    assert.deepEqual(log.events, [['update:modelValue','2026-12-19','string',true],['update:modelValue','2026-02-30','string',false],
      ...invalid ? [] : [['update:modelValue',null,'null',true]]]);
    await background(name);
  }
  for (const name of ['nested','correct','retest']) {
    await open(name);
    for (const action of ['取消','Escape','失败','成功','F8']) {
      await begin();
      await key('Tab');
      await expect(note).toBeFocused();
      await expect(note).toHaveValue(action === 'F8' ? '周五' : '原稿');
      await note.fill('周五');
      if (action === '取消') await click('取消');
      else if (action === 'Escape' || action === 'F8') await key(action);
      else {
        await key('Tab');
        await key('Enter');
        await expect(page.getByText('保存中', {exact:true})).toBeVisible();
        await expect(opener).toBeFocused();
        await expect(query).toBeDisabled();
        const saving = await sample(name + ' 保存中');
        assert.equal(saving.saved.note,'原稿');
        assert.deepEqual(saving.events.at(-1), ['save','周五']);
        await click(action);
        if (action === '失败') await expect(find('[role=alert]')).toHaveText('保存失败');
        await expect(query).toBeEnabled();
      }
      await expect(box).not.toBeVisible();
      if (action === 'F8') await expect(box).toHaveCount(0);
      if (!['成功','失败'].includes(action)) await expect(opener).toBeFocused();
      if (action === '取消' || action === 'Escape') await expect.poll(async () => (await state()).events.length).toBe(action === '取消' ? 1 : 2);
      const log = await sample(name + action);
      assert.equal(log.saved.note, name === 'nested' || ['成功','F8'].includes(action) ? '周五' : '原稿');
      if (action === '取消' || action === 'Escape') assert.deepEqual(log.events.at(-1),['cancel']);
      if (name === 'nested') break;
      if (action === 'F8') assert.deepEqual(log.events,[['cancel'],['cancel'],['save','周五'],['完成',false],['save','周五'],['完成',true]]);
    }
  }
  for (const name of ['copy','duplicate','slot','correct','retest']) {
    for (const value of ['图','!','', '无']) {
      await open(name);
      await find('label[for=query]').click();
      await expect(query).toBeFocused();
      await expect(query).toHaveAccessibleDescription('输入 ! 会被拒绝');
      await click('下一页');
      await click('下一页');
      await click('切换排版');
      await expect(find('#results')).toHaveText(name === 'slot' ? '资料 b · 2 · 分钟' : '资料 b · 2 · 30 分钟');
      await click('切换排版');
      await query.evaluate(el => el.addEventListener('input', () => {
        window.requestState = [el.value, document.querySelector('#props').textContent, document.querySelector('#results').innerText,
          JSON.parse(document.querySelector('pre').innerText)];
      }, {capture:true, once:true}));
      await query.fill(value);
      const request = await page.evaluate(() => window.requestState);
      assert.deepEqual(request.slice(0,3),[value,'["书",2]','b 读书']);
      assert.equal(request[3].query,'书');
      tests.push({ name, request });
      if (name === 'retest') {
        await expect(query).toBeDisabled();
        await click('提交筛选');
        const waiting = await sample('待定');
        assert.deepEqual([waiting.input,waiting.props,waiting.query,waiting.result,waiting.pending,waiting.submissions],
          ['书',['书',2],'书','b 读书',value,[{query:'书',page:2,date:null}]]);
        assert.deepEqual(waiting.events.at(-1),['update:query',value]);
        await click('推进 200 ms');
      }
      await click('提交筛选');
      const log = await sample(name + ' ' + value);
      const rejected = value === '!';
      const accepted = rejected ? '书' : value;
      const number = rejected ? 2 : 1;
      assert.deepEqual(log.events,[['update:page',2,true],['update:page',3,false],['update:query',value],[rejected ? '拒绝' : '接受',value]]);
      assert.equal(log.count, name === 'duplicate' ? 2 : 1);
      assert.equal(log.input, name === 'copy' ? value : accepted);
      assert.deepEqual(log.props,[accepted,number]);
      assert.deepEqual([log.query,log.page,log.pending],[accepted,number,null]);
      assert.equal(log.result, { '!': 'b 读书', '图': 'c 地图', '': 'a 书单', '无': '没有匹配' }[value]);
      assert.deepEqual(log.submissions.at(-1),{ query: accepted, page: number, date:null });
    }
  }
  assert.deepEqual(errors, []);
  writeFileSync(join(evidence,'components.json'), JSON.stringify({ versions,node:process.version,browser:browser.version(),url,typecheck,build,diagnostic,tests },null,2)+'\n');
} finally {
  await browser?.close();
  await server?.close();
  rmSync(work, { recursive: true, force: true });
}
