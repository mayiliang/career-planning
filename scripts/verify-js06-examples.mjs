import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, extname, join, resolve, sep } from 'node:path';

const require = createRequire(new URL('../apps/web/package.json', import.meta.url));
const { chromium, expect } = require('@playwright/test');
const guide = await readFile(new URL('../docs/knowledge/chinese-guides/js-06-es-modules-module-boundaries.md', import.meta.url), 'utf8');
const evidence = new URL('../docs/auto-coding/evidence/js-06/examples/', import.meta.url);
const root = await mkdtemp(join(tmpdir(), 'js06-'));
const browserResults = [];
const baselines = new Map();
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript' };
const server = createServer(async (req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  const path = resolve(root, `.${pathname}${pathname.endsWith('/') ? 'index.html' : ''}`);
  if (!path.startsWith(root + sep)) {
    res.writeHead(404).end();
    return;
  }
  try {
    const content = await readFile(path);
    res.writeHead(200, { 'Content-Type': mime[extname(path)], 'Cache-Control': 'no-store' }).end(content);
  } catch (error) {
    res.writeHead(error.code === 'ENOENT' ? 404 : 500).end();
  }
});
const simpleHTML = guide.match(/^```html\n([\s\S]*?)\n```$/m)[1];
const browserOutputs = {
  'js06-exports': ['CNY 12.50 CNY', 'function', 'currency,default'],
  'js06-evaluation': ['配置模块开始执行', '入口读取：zh-CN', 'true'],
  'js06-live-binding': ['1 1 0 0', '已经开始'],
  'js06-cycle': ['ReferenceError'],
  'js06-directed-dependencies': ['10 13'],
  'js06-dynamic-failure': ['图表暂不可用：图表初始化失败', '资料正文仍可阅读'],
  'js06-top-level-await': ['配置就绪', '入口读取：zh-CN'],
  'js06-lifecycle': ['1', '1'],
};
const card = 'js06-study-card';
const nodeGroup = 'js06-study-package';
const sourceOf = file => baselines.get(`${card}/${file}`);
const cardPath = file => join(root, card, file);
const writeCard = (file, source) => writeFile(cardPath(file), source);

function checkPackage() {
  const node = spawnSync(process.execPath, ['consumer.mjs'], { cwd: join(root, nodeGroup), encoding: 'utf8' });
  assert.equal(node.error, undefined);
  assert.equal(node.status, 0, node.stderr);
  const stdout = node.stdout.trim().split('\n');
  assert.deepEqual(stdout, ['学习资料卡 进度：1', 'ERR_PACKAGE_PATH_NOT_EXPORTED']);
  return { exitCode: node.status, stdout };
}

function replaceLine(source, from, to) {
  assert.ok(source.includes(from), from);
  return source.replace(from, to);
}

const repairOf = file => baselines.get(`${card}-repair/${file}`);

async function rewriteMain(fixedCatch, fixedPath) {
  const source = fixedCatch ? repairOf('main.mjs') : sourceOf('main.mjs');
  const current = fixedCatch ? './chart.mjs' : './missing.mjs';
  const wanted = fixedPath ? './chart.mjs' : './missing.mjs';
  await writeCard('main.mjs', replaceLine(source, current, wanted));
}

async function resetCard() {
  await rm(cardPath('base.mjs'), { force: true });
  for (const [path, source] of baselines) {
    if (path.startsWith(card + '/')) await writeFile(join(root, path), source);
  }
}

let browser;
let origin;
async function openCase(name, check, group = card) {
  const page = await browser.newPage();
  const logs = [];
  const errors = [];
  const requests = [];
  page.on('console', message => { if (message.type() === 'log') logs.push(message.text()); });
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    const path = new URL(response.url()).pathname;
    if (path.endsWith('.mjs')) requests.push([path.split('/').at(-1), response.status()]);
  });
  try {
    await page.goto(`${origin}/${group}/`);
    const observed = await check({ page, logs, requests });
    assert.deepEqual(errors, [], name);
    browserResults.push({ name, logs, ...(observed ?? {}) });
  } finally {
    await page.close();
  }
}

async function checkBoot(page, logs) {
  await expect(page.locator('#boot')).toHaveText('进度已就绪');
  const expected = ['配置等待', '配置就绪', '入口：zh-CN；ready：true', '修改前：0', '实时：1；快照：0'];
  assert.deepEqual(logs.filter(line => expected.includes(line)), expected);
}

async function checkCycle({ page, logs }) {
  await expect(page.locator('#boot')).toHaveText('进度暂不可用：ReferenceError');
  assert.deepEqual(logs.slice(0, 1), ['ReferenceError']);
  assert.match(logs[1], /ReferenceError:[\s\S]*ready[\s\S]*rules\.mjs/);
  await expect(page.getByText('资料正文仍可阅读')).toBeVisible();
}

async function checkChart({ page, requests }, file, status, label, progress = '进度已就绪') {
  await expect(page.getByText('资料正文仍可阅读')).toBeVisible();
  await expect(page.locator('#chart')).toHaveText('图表尚未加载');
  assert.ok(!requests.some(([path]) => path === file), '点击前不请求图表');
  const button = page.getByRole('button', { name: '加载图表' });
  await page.waitForFunction(() => typeof document.querySelector('#load').onclick === 'function');
  // 吞错场景的 DOM 保持初值，因此等待真实点击对应的异步处理器结束。
  await button.evaluate(element => {
    const handler = element.onclick;
    element.onclick = async event => {
      await handler.call(element, event);
      element.dataset.completed = 'yes';
    };
  });
  await button.click();
  await expect(button).toHaveAttribute('data-completed', 'yes');
  await expect.poll(() => requests.filter(([path]) => path === file)).toEqual([[file, status]]);
  await expect(page.locator('#chart')).toHaveText(label);
  await expect(page.getByText('资料正文仍可阅读')).toBeVisible();
  await expect(page.locator('#boot')).toHaveText(progress);
  return { request: [file, status], body: await page.locator('p').first().innerText(), chart: label, progress };
}

async function checkWatcher(page, first, stopped, restart = false) {
  const click = label => page.getByRole('button', { name: label }).click();
  const expectCount = count => expect(page.locator('#count')).toHaveText(String(count));
  await click('启动监听');
  await click('启动监听');
  await click('派发更新');
  await expectCount(first);
  await click('停止监听');
  await click('停止监听');
  await click('派发更新');
  await expectCount(stopped);
  if (restart) {
    await click('启动监听');
    await click('派发更新');
    await expectCount(stopped + 1);
    await click('停止监听');
    await click('派发更新');
    await expectCount(stopped + 1);
  }
  return restart ? [first, stopped, stopped + 1, stopped + 1] : [first, stopped];
}

try {
  for (const match of guide.matchAll(/^```(?:js|html|json) example=(js06-[\w-]+) runtime=(browser|node) file=([^\s]+)\n([\s\S]*?)\n```$/gm)) {
    const [, group, , file, source] = match;
    assert.match(file, /^(?:@?[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.(?:html|mjs|js|json)$/u, `无效示例路径 ${file}`);
    const key = `${group}/${file}`;
    assert.ok(!baselines.has(key), key);
    baselines.set(key, source + '\n');
    const path = join(root, key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, source + '\n');
  }
  assert.equal(baselines.size, 36);
  for (const group of Object.keys(browserOutputs)) await writeFile(join(root, group, 'index.html'), simpleHTML);
  await new Promise((done, reject) => server.once('error', reject).listen(0, '127.0.0.1', done));
  origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({ channel: 'chrome', headless: true });

  for (const [group, output] of Object.entries(browserOutputs)) {
    await openCase(group, async ({ logs }) => expect.poll(() => logs).toEqual(output), group);
  }

  await openCase('初版组合故障', async state => {
    await checkCycle(state);
    return checkChart(state, 'missing.mjs', 404, '图表尚未加载', '进度暂不可用：ReferenceError');
  });
  await writeCard('progress.mjs', replaceLine(sourceOf('progress.mjs'), 'const ready', 'var ready'));
  await openCase('var 循环对照', async ({ page, logs }) => {
    await checkBoot(page, logs);
    assert.ok(logs.includes('规则读取： undefined'));
  });
  await resetCard();
  await writeCard('rules.mjs', replaceLine(sourceOf('rules.mjs'), "console.log('规则读取：', ready);", "export function readReady() { console.log('规则读取：', ready); }"));
  const delayedBoot = replaceLine(sourceOf('boot.mjs'), 'import { config }', "import { readReady } from './rules.mjs';\nimport { config }");
  await writeCard('boot.mjs', replaceLine(delayedBoot, 'function mount() {', 'function mount() {\n  readReady();'));
  await openCase('const 延迟读取对照', async ({ page, logs }) => {
    await checkBoot(page, logs);
    assert.ok(logs.includes('规则读取： true'));
  });

  await resetCard();
  for (const file of ['base.mjs', 'rules.mjs', 'progress.mjs']) await writeCard(file, repairOf(file));
  await openCase('步骤 1 共享规则解决初始化环', async state => {
    await checkBoot(state.page, state.logs);
    return checkChart(state, 'missing.mjs', 404, '图表尚未加载');
  });
  await rewriteMain(true, false);
  await openCase('步骤 2 捕获加载拒绝', async state => {
    await checkBoot(state.page, state.logs);
    return checkChart(state, 'missing.mjs', 404, '图表暂不可用');
  });
  await rewriteMain(true, true);
  await openCase('步骤 3 正文与图表成功，监听仍泄漏', async state => {
    await checkBoot(state.page, state.logs);
    const chart = await checkChart(state, 'chart.mjs', 200, '图表已显示');
    return { ...chart, counts: await checkWatcher(state.page, 2, 4) };
  });
  await writeCard('observer.mjs', repairOf('observer.mjs'));
  await openCase('步骤 4 重复启停、清理和再启动', async state => {
    await checkBoot(state.page, state.logs);
    const chart = await checkChart(state, 'chart.mjs', 200, '图表已显示');
    const counts = await checkWatcher(state.page, 1, 1, true);
    assert.deepEqual(state.logs.filter(log => log.startsWith('回调次数：')), ['回调次数：1', '回调次数：2']);
    return { ...chart, counts };
  });

  await writeCard('chart.mjs', "throw new Error('图表初始化失败');\n" + sourceOf('chart.mjs'));
  await openCase('同路径 200 后顶层抛错', async state => {
    const chart = await checkChart(state, 'chart.mjs', 200, '图表暂不可用');
    assert.ok(state.logs.includes('图表失败：Error：图表初始化失败'));
    await state.page.getByRole('button', { name: '加载图表' }).click();
    await expect.poll(() => state.logs.filter(log => log === '图表失败：Error：图表初始化失败').length).toBe(2);
    assert.deepEqual(state.requests.filter(([file]) => file === 'chart.mjs'), [['chart.mjs', 200]]);
    return chart;
  });
  await rewriteMain(false, true);
  await openCase('只吞掉同一个求值错误', async state => {
    const chart = await checkChart(state, 'chart.mjs', 200, '图表尚未加载');
    assert.ok(!state.logs.some(log => log.startsWith('图表失败')));
    return chart;
  });
  await rewriteMain(true, true);
  await writeCard('chart.mjs', sourceOf('chart.mjs'));
  await openCase('撤销吞错和抛错', state => checkChart(state, 'chart.mjs', 200, '图表已显示'));

  const fixedFiles = [...baselines.keys()].filter(key => key.startsWith(card + '/') || key.startsWith(nodeGroup + '/'));
  fixedFiles.push(`${card}/base.mjs`);
  async function digests() {
    const pairs = await Promise.all(fixedFiles.map(async file => {
      try {
        return [file, createHash('sha256').update(await readFile(join(root, file))).digest('hex')];
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        return [file, null];
      }
    }));
    return Object.fromEntries(pairs);
  }
  const packageChecks = { baseline: checkPackage() };
  const before = await digests();
  assert.ok(Object.values(before).every(Boolean));
  await rename(cardPath('chart.mjs'), join(root, 'chart.mjs'));
  packageChecks.removed = checkPackage();
  const removed = await digests();
  const changed = fixedFiles.filter(file => before[file] !== removed[file]);
  assert.deepEqual(changed, [`${card}/chart.mjs`]);
  assert.equal(removed[`${card}/chart.mjs`], null);
  await openCase('只移除 chart.mjs', async state => {
    await checkBoot(state.page, state.logs);
    const chart = await checkChart(state, 'chart.mjs', 404, '图表暂不可用');
    return { ...chart, counts: await checkWatcher(state.page, 1, 1) };
  });
  await rename(join(root, 'chart.mjs'), cardPath('chart.mjs'));
  packageChecks.restored = checkPackage();
  const restored = await digests();
  assert.deepEqual(restored, before);
  await openCase('恢复同一文件后新加载', async state => {
    await checkBoot(state.page, state.logs);
    return checkChart(state, 'chart.mjs', 200, '图表已显示');
  });

  await resetCard();
  for (const [path, source] of baselines) assert.equal(await readFile(join(root, path), 'utf8'), source, path);
  await openCase('撤销全部补丁恢复初版', checkCycle);

  await mkdir(evidence, { recursive: true });
  const save = (file, data) => writeFile(new URL(file, evidence), JSON.stringify(data, null, 2) + '\n');
  // 服务端口每次随机，证据仅记录稳定的路径、状态与可观察行为。
  for (const result of browserResults) result.logs = result.logs.map(log => log.replaceAll(origin, '<HTTP origin>'));
  await save('browser-results.json', { browser: `Chrome ${browser.version()}`, originalGroups: 8, restoredBaseline: true, deletionCheck: { algorithm: 'SHA-256', before, removed, restored, changed }, results: browserResults });
  await save('node-results.json', { runtime: `Node ${process.version}`, group: nodeGroup, packageChecks });
  console.log(`JS-06：${browserResults.length} 个 Chrome 场景、Node 包与补丁回滚均通过`);
} finally {
  await browser?.close();
  if (server.listening) await new Promise(done => server.close(done));
  await rm(root, { recursive: true, force: true });
}
