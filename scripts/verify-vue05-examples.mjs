import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const { chromium, expect } = createRequire(resolve('apps/web/package.json'))('@playwright/test');
const guides = resolve('docs/knowledge/chinese-guides');
const entry = readFileSync(join(guides, 'vue-01-vite-sfc-project-structure.md'), 'utf8');
const lesson = readFileSync(join(guides, 'vue-05-lifecycle-effects-async-recovery.md'), 'utf8');
function block(markdown, name) {
  const blocks = [...markdown.matchAll(/^```\w+ example=(\S+)[^\n]*\n([\s\S]*?)\n```$/gm)];
  const matches = blocks.filter(match => match[1] === name);
  assert.equal(matches.length, 1, name);
  return matches[0][2] + '\n';
}
const evidence = resolve(process.argv[2] ?? 'tmp/vue05/components');
mkdirSync(resolve('tmp'), { recursive: true });
const work = mkdtempSync(resolve('tmp/vue05-fixture-'));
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
  for (const [, id, file] of lesson.matchAll(/^```(?:vue|ts) example=(\S+) runtime=project file=(\S+)/gm)) {
    assert.match(file, /^src\/[A-Za-z]+\.(?:vue|ts)$/);
    const group = id.split('-')[1];
    const target = ['resize','watch','request','flush','keepalive','async'].includes(group)
      ? (variants[group] ??= {}) : source;
    assert.ok(!Object.hasOwn(target, file));
    target[file] = block(lesson, id);
  }
  const originalIds = ['resize', 'watch-sources', 'request', 'flush', 'keepalive-timer', 'keepalive-app', 'async-report', 'async-app'];
  for (const id of originalIds) block(lesson, 'vue05-' + id);
  assert.equal(Object.values(variants).flatMap(Object.keys).length, originalIds.length);
  source['src/Report.vue'] = variants.async['src/Report.vue'];
  variants.correct = source;
  const read = file => readFileSync(join(work, file), 'utf8');
  for (const [file, body] of Object.entries(source)) write(file, body);
  for (const [name, changes] of Object.entries({
    stale: ['stale'], leak: ['leak'], fatal: ['fatal'], all: ['stale','leak','fatal'], two: ['leak','fatal'], retest: ['retest'],
  })) {
    const patches = changes.map(id => block(lesson,'vue05-' + id));
    for (const patch of patches) {
      run('git',['apply','--check'],patch);
      run('git',['apply'],patch);
    }
    variants[name] = Object.fromEntries(Object.keys(source).map(file => [file, read(file)]));
    for (const patch of patches.reverse()) run('git',['apply','-R'],patch);
    for (const file of Object.keys(source)) assert.equal(read(file), source[file]);
  }
  assert.deepEqual(variants.retest, { ...source, 'src/lab.ts': source['src/lab.ts'].replace('failC = false','failC = true') });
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
  server = await preview({ root: work, preview: { host: '127.0.0.1', port: 42822, strictPort: true } });
  const url = 'http://127.0.0.1:42822/';
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage();
  const errors = [], tests = [];
  page.on('pageerror', error => errors.push(error.message));
  const find = selector => page.locator(selector);
  const click = name => page.getByRole('button', { name, exact: true }).click();
  await page.addInitScript(() => {
    window.disconnects = 0;
    const disconnect = ResizeObserver.prototype.disconnect;
    ResizeObserver.prototype.disconnect = function () { window.disconnects++; disconnect.call(this); };
  });
  const open = async (name, query = '') => {
    await page.goto(url + name + '.html' + query);
    await expect(find('main')).toBeVisible();
  };
  const logs = async () => (await find('pre').innerText()).split('\n');
  const focus = () => page.evaluate(() => document.activeElement.id || document.activeElement.tagName);
  const press = key => page.keyboard.press(key);
  await open('resize');
  await expect(find('p')).toContainText('180');
  const widths = [await find('p').innerText()];
  await click('切换卡片宽度');
  await expect(find('p')).toContainText('320');
  widths.push(await find('p').innerText());
  await page.evaluate(() => document.querySelector('#app').__vue_app__.unmount());
  const disconnects = await page.evaluate(() => window.disconnects);
  assert.equal(disconnects, 1);
  await open('watch');
  await find('select').last().selectOption({ label:'详细' });
  await expect(find('p')).toHaveText(['显式来源：基础 / 简要','自动收集：基础 / 详细']);
  const modeChange = await find('p').allTextContents();
  await find('select').first().selectOption({ label:'进阶' });
  await expect(find('p').first()).toContainText('进阶 / 详细');
  const topicChange = await find('p').allTextContents();
  await open('flush');
  await click('连续增加三次');
  await expect(find('p')).toHaveText(['3','更新前：数据 3，DOM 0','更新后：数据 3，DOM 3']);
  const flush = await find('p').allTextContents();
  await open('request');
  await find('input').check();
  await click('B');
  await expect(find('p')).toHaveText('B 的正文');
  await page.waitForTimeout(750);
  await expect(find('p')).toHaveText('B 的正文');
  await click('故障示例');
  await expect(find('[role=alert]')).toBeVisible();
  await click('重新读取');
  await expect(find('p')).toHaveText('故障示例 的正文');
  await open('keepalive');
  await find('input').fill('草稿');
  await expect(find('p')).toContainText('次数：1');
  await click('离开面板');
  await page.waitForTimeout(1000);
  await click('返回面板');
  await expect(find('input')).toHaveValue('草稿');
  assert.ok(Number((await find('p').innerText()).split('：')[1]) < 4);
  await click('清空缓存实例');
  await expect(find('input')).toHaveValue('');
  await open('async');
  await find('input').fill('保留');
  await expect(find('[role=alert]')).toBeVisible();
  await click('重新加载报告');
  await expect(find('h2')).toHaveText('报告组件已就绪');
  await expect(find('input')).toHaveValue('保留');
  tests.push({ originalIds, widths, disconnects, modeChange, topicChange, flush });
  await open('correct');
  for (const action of ['改后项','改前项','停止观察','改前项']) await click(action);
  assert.deepEqual((await logs()).filter(x=>x.startsWith('依赖')),['依赖 0/0','依赖 1/1']);
  await click('卸载并交付 A');
  const unmounted = await logs();
  assert.deepEqual(unmounted.filter(x=>/清理|取消|交付|结果写入|已卸载/.test(x)),['清理 A','取消 A','交付 A 成功','DOM 0 已卸载']);
  tests.push({ unmounted });
  async function timeline(name, mask = false, cooperate = false) {
    await open(name, cooperate ? '?cancel=1' : '');
    if (mask) await find('[type=checkbox]').check();
    const stale = ['stale','all'].includes(name);
    const result = name === 'retest' ? 'C 读取失败' : 'C 正文';
    const expected = ['等待 A','等待 B','等待 C',result,...(stale ? mask ? ['等待当前资料','等待当前资料'] : ['B 正文','A 正文'] : [result,result])];
    for (const [i,value] of expected.entries()) {
      if (i) await click('下一步');
      if (i < 5 || name !== 'retest') assert.equal(await page.getByRole('button', { name:'重试业务' }).count(), 0);
      await expect(find('#result')).toHaveText(value);
      await expect(find('pre')).toContainText('DOM ' + [0,10,20,120,210,300][i] + ' ' + value);
    }
    const lines = await logs();
    assert.deepEqual(lines.filter(l=>/等待写入|清理|取消/.test(l)),['等待写入 A','清理 A','取消 A','等待写入 B','清理 B','取消 B','等待写入 C']);
    assert.deepEqual(lines.filter(l=>l.startsWith('交付')),['交付 C ' + (name === 'retest' ? '失败' : '成功'),...(cooperate ? [] : ['交付 B 成功','交付 A 成功'])]);
    assert.deepEqual(lines.filter(l=>l.startsWith('结果写入')),['结果写入 C ' + result,...(stale ? ['结果写入 B B 正文','结果写入 A A 正文'] : [])]);
    if (cooperate) assert.deepEqual(lines.filter(l=>l.startsWith('协作停止')),['协作停止 A','协作停止 B']);
    if (name === 'retest') {
      await page.screenshot({ path: join(evidence,'retest-error.png') });
      await click('重试业务');
      await expect(find('#result')).toHaveText('C 正文');
      await expect(find('pre')).toContainText('业务重试 DOM C 正文');
    }
    tests.push({ name, mask, cooperate, timeline: await logs() });
  }
  await timeline('correct',false,true);
  await timeline('stale',true);
  for (const name of ['stale','leak','all','two','fatal','correct','retest']) {
    await timeline(name);
    const leaks = ['leak','all','two'].includes(name);
    const fatal = ['fatal','all','two'].includes(name);
    const counts = [];
    const requestLog = (await logs()).filter(x=>/等待写入|结果写入|交付 /.test(x));
    for (const [i,tab] of ['甲','乙','甲','乙','甲'].entries()) {
      if (i) await click(tab);
      if (i < 2) {
        await expect(find('#draft')).toHaveValue(tab+'初稿');
        await find('#draft').fill(tab+'定稿');
      }
      await expect(find('#draft')).toHaveValue(tab+'定稿');
      const count = leaks ? i+1 : 1;
      await expect(find('output')).toHaveText('监听 '+count);
      const start = (await logs()).length;
      await click('发消息');
      const messages = (await logs()).slice(start);
      assert.deepEqual(messages, (leaks ? ['甲','乙','甲','乙','甲'].slice(0,i+1) : [tab]).map(t=>t+(t==='甲'?'1':'2')+' 收到 '+t+'定稿'));
      counts.push(count);
    }
    await find('#parent').fill('周报定稿');
    await expect(find('[role=status]')).toBeVisible();
    await press('F8');
    const path = [];
    if (fatal) {
      await expect(find('section')).toHaveCount(0);
      assert.equal(await focus(),'BODY');
      assert.equal(await find('#retry,#parent').count(),0);
      path.push(await focus());
    } else {
      await expect(find('[role=alert]')).toHaveText('报表加载失败');
      await expect(find('#retry')).toBeFocused();
      path.push(await focus());
      if (name === 'correct') await page.screenshot({ path: join(evidence,'local-error.png') });
      await press('Enter');
      await press('Enter');
      await expect(find('[role=status]')).toBeVisible();
      await expect(find('#retry')).toBeFocused();
      path.push(await focus());
      await press('F8');
      await expect(find('#ready')).toBeFocused();
      await expect(find('main')).toContainText('报告组件已就绪');
      path.push(await focus());
      if (name === 'correct') await page.screenshot({ path: join(evidence,'recovered.png') });
      await press('Tab');
      await expect(page.getByRole('button',{ name:'继续编辑' })).toBeFocused();
      path.push(await page.evaluate(()=>document.activeElement.textContent));
      await press('Enter');
      await expect(find('#parent')).toHaveValue('周报定稿');
      await expect(find('#draft')).toHaveValue('甲定稿');
      assert.deepEqual((await logs()).filter(l=>l.startsWith('报表加载')),['报表加载 1','报表加载 2']);
      await click('卸载缓存');
      await expect(find('output')).toHaveText('监听 0');
      const before = await logs();
      await click('发消息');
      assert.deepEqual(await logs(),before);
    }
    assert.deepEqual((await logs()).filter(x=>/等待写入|结果写入|交付 /.test(x)), requestLog);
    tests.push({ name,counts,path,lines:await logs() });
    if (!['correct','retest'].includes(name)) continue;
    await open(name);
    await find('#draft').fill('甲定稿');
    await click('乙');
    await find('#draft').fill('乙定稿');
    for (const t of ['甲','丙','乙']) {
      await click(t);
      await expect(find('output')).toHaveText('监听 1');
    }
    await expect(find('#draft')).toHaveValue('乙初稿');
    const eviction = await logs();
    assert.deepEqual(eviction.filter(x=>x.includes('卸载')),['乙2 卸载','甲1 卸载']);
    assert.ok(eviction.includes('乙4 激活订阅 1'));
    for (let i=0;i<4;i++) await click('采样');
    const samples = (await logs()).filter(x=>x.startsWith('{')).map(x=>JSON.parse(x));
    assert.equal(samples.length,8);
    for (const {deep,samples: rows} of samples) {
      assert.deepEqual(rows.map(x=>x.saved),[0,1,1,2]);
      assert.deepEqual(rows.map(x=>x.calls),[0,1,Number(deep),1]);
      assert.ok(rows.every(x=>x.ms>=0 && (!x.calls || x.same===deep)));
    }
    tests.push({ name,eviction,samples });
  }
  assert.deepEqual(errors, []);
  writeFileSync(join(evidence,'components.json'), JSON.stringify({ versions,node:process.version,browser:browser.version(),url,typecheck,build,tests },null,2)+'\n');
} finally {
  await browser?.close();
  await server?.close();
  rmSync(work, { recursive: true, force: true });
}
