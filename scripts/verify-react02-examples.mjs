import { readFileSync, writeFileSync, mkdirSync, existsSync, symlinkSync } from 'node:fs';
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import assert from 'node:assert/strict';
const require = createRequire(resolve('apps/web/package.json'));
const { chromium, expect } = require('@playwright/test');
const root = resolve('tmp/react02-examples');
const evidence = resolve('tmp/react02-evidence/components');
mkdirSync(root, { recursive: true }); mkdirSync(evidence, { recursive: true });
const guide = readFileSync('docs/knowledge/chinese-guides/react-02-component-boundaries-data-flow-composition.md', 'utf8');
const entry = readFileSync('docs/knowledge/chinese-guides/react-01-render-purity-state-snapshot.md', 'utf8');
function block(text, id) {
  const match = [...text.matchAll(/```\w+ example=([^\s]+)[^\n]*\n([\s\S]*?)\n```/g)].find(m => m[1] === id);
  assert.ok(match, `缺少正文示例 ${id}`); return match[2];
}
function replaceOnce(text, before, after) { assert.equal(text.split(before).length, 2, `补丁目标须唯一: ${before}`); return text.replace(before, after); }
const single = block(guide, 'react02-orders-single');
const broken = replaceOnce(single, 'function editableOrders(state: State) {\n  return visibleOrders(state.query);\n}', block(guide, 'react02-orders-broken'));
let multi = replaceOnce(single, 'selectedId: number | null;', 'openIds: number[];');
multi = replaceOnce(multi, 'selectedId: 1', 'openIds: [1, 2]');
multi = replaceOnce(multi, single.slice(single.indexOf('function filterOrders'), single.indexOf('function Panel')), block(guide, 'react02-orders-multi-functions') + '\n');
multi = replaceOnce(multi, single.slice(single.indexOf('  const selected ='), single.indexOf('  function changeDraft')), block(guide, 'react02-orders-multi-selection') + '\n');
multi = replaceOnce(multi, single.slice(single.indexOf('    <Panel'), single.indexOf('</Panel>') + 8), block(guide, 'react02-orders-multi-panel'));
const unchecked = replaceOnce(single, '  if (previous.selectedId !== payload.id ||\n      !editableOrders(previous).some(order => order.id === payload.id)) return previous;\n', '');
const identity = block(guide, 'react02-list-identity');
const indexed = replaceOnce(identity, 'items.map(item => <Row key={item.id}', 'items.map((item, index) => <Row key={index}');
const variants = { single, broken, multi, unchecked, identity, indexed };
writeFileSync(resolve(root, 'package.json'), block(entry, 'react01-package'));
writeFileSync(resolve(root, 'tsconfig.json'), block(entry, 'react01-tsconfig'));
// 使用已安装的同版本入口工程依赖；不读取配置或安装升级依赖。
if (!existsSync(resolve(root, 'node_modules'))) symlinkSync(resolve('tmp/framework-entry-examples/react/node_modules'), resolve(root, 'node_modules'));
for (const [name, source] of Object.entries(variants)) {
  mkdirSync(resolve(root, 'src', name), { recursive: true });
  writeFileSync(resolve(root, 'src', name, 'App.tsx'), source);
  writeFileSync(resolve(root, 'src', name, 'main.tsx'), block(entry, 'react01-main'));
  writeFileSync(resolve(root, `${name}.html`), block(entry, 'react01-index').replace('/src/main.tsx', `/src/${name}/main.tsx`));
}
writeFileSync(resolve(root, 'index.html'), block(entry, 'react01-index').replace('/src/main.tsx', '/src/single/main.tsx'));
const env = { ...process.env, NODE_ENV: 'test' };
for (const key of Object.keys(env)) if (key.startsWith('VITE_')) delete env[key];
const checks = [];
for (const command of ['typecheck', 'build']) {
  const r = spawnSync('npm', ['run', command], { cwd: root, env, encoding: 'utf8' });
  checks.push({ command, status: r.status, output: r.stdout + r.stderr });
  assert.equal(r.status, 0, r.stdout + r.stderr);
}
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '42744', '--strictPort'], { cwd: root, env, stdio: 'pipe' });
let browser;
try {
  for (let i = 0; i < 100; i++) { try { if ((await fetch('http://127.0.0.1:42744')).ok) break; } catch {} await new Promise(r => setTimeout(r, 100)); }
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage();
  const click = name => page.getByRole('button', { name, exact: true }).click();
  const filter = value => page.getByLabel('筛选订单', { exact: true }).fill(value);
  const log = () => page.getByLabel('保存日志');
  const open = name => page.goto(`http://127.0.0.1:42744/${name}.html`);
  await open('single');
  await page.getByLabel('A 订单 草稿', { exact: true }).fill('A 未保存');
  await click('保留 A 订单 提交入口'); await filter('B');
  await expect(page.getByText('未选择订单')).toBeVisible();
  await click('调用保留的提交入口'); await expect(log()).toHaveText('[]');
  await filter(''); await expect(page.getByText('未选择订单')).toBeVisible();
  await click('选择 A 订单'); await expect(page.getByLabel('A 订单 草稿', { exact: true })).toHaveValue('A 未保存');
  await click('选择 B 订单'); await expect(page.getByLabel('B 订单 草稿', { exact: true })).toHaveValue('B 草稿');
  await page.getByLabel('B 订单 草稿', { exact: true }).fill('B 已改'); await click('保存 B 订单');
  await expect(log()).toHaveText('[{"id":2,"title":"B 已改"}]');
  await page.screenshot({ path: resolve(evidence, 'single.png') });
  checks.push({ variant: 'single', assertions: ['筛掉A关闭且不选B', '旧入口不保存', '清空不恢复选择', '草稿按ID保留', '切换B初值正确', 'B同步保存精确载荷'] });
  for (const name of ['broken', 'unchecked']) {
    await open(name); await page.getByLabel('A 订单 草稿', { exact: true }).fill('A 未保存');
    await click('保留 A 订单 提交入口'); await filter('B');
    if (name === 'broken') await expect(page.getByLabel('A 订单 草稿', { exact: true })).toBeVisible();
    else await expect(page.getByText('未选择订单')).toBeVisible();
    await click('调用保留的提交入口'); await expect(log()).toHaveText('[{"id":1,"title":"A 未保存"}]');
    assert.notEqual(await log().textContent(), '[]');
    checks.push({ variant: name, rejectedBy: '旧入口调用后日志应为[]', actual: await log().textContent() });
    await page.screenshot({ path: resolve(evidence, `${name}.png`) });
  }
  await open('multi'); await page.getByLabel('B 订单 草稿', { exact: true }).fill('B 未保存');
  await click('保留 A 订单 提交入口'); await filter('B');
  await expect(page.getByLabel('A 订单 草稿', { exact: true })).toHaveCount(0);
  await expect(page.getByLabel('B 订单 草稿', { exact: true })).toHaveValue('B 未保存');
  await click('调用保留的提交入口'); await expect(log()).toHaveText('[]');
  await click('保存 B 订单'); await expect(log()).toHaveText('[{"id":2,"title":"B 未保存"}]');
  await filter(''); await expect(page.getByLabel('A 订单 草稿', { exact: true })).toHaveCount(0);
  await click('选择 A 订单'); await expect(page.getByLabel('A 订单 草稿', { exact: true })).toHaveValue('A 草稿');
  await expect(page.getByLabel('B 订单 草稿', { exact: true })).toHaveValue('B 未保存');
  await page.screenshot({ path: resolve(evidence, 'multi.png') });
  checks.push({ variant: 'multi', assertions: ['A关闭', 'B草稿保留', '旧A拒绝', 'B载荷准确', '清空不恢复A', '重开A草稿正确'] });
  for (const name of ['identity', 'indexed']) {
    await open(name); await page.getByLabel('HTML 表单 的备注').fill('周末复习'); await click('反转顺序');
    await expect(page.getByLabel(name === 'identity' ? 'HTML 表单 的备注' : '状态快照 的备注')).toHaveValue('周末复习');
    checks.push({ variant: name, draftOwner: name === 'identity' ? 'form' : 'snapshot' });
  }
  const fixtureRequire = createRequire(resolve(root, 'package.json'));
  writeFileSync(resolve(evidence, 'results.json'), JSON.stringify({ time: new Date().toISOString(), node: process.version, browser: browser.version(), viewport: page.viewportSize(), url: 'http://127.0.0.1:42744', versions: Object.fromEntries(['react','react-dom','typescript','vite'].map(name => [name, fixtureRequire(`${name}/package.json`).version])), checks }, null, 2));
  console.log('REACT-02：类型检查、构建、六个真实浏览器变式通过。');
} finally { await browser?.close(); server.kill(); }
