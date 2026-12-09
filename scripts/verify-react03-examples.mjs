import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';

const requireWeb = createRequire(resolve('apps/web/package.json'));
const { chromium, expect } = requireWeb('@playwright/test');
const guides = 'docs/knowledge/chinese-guides/';
const guide = readFileSync(guides + 'react-03-state-model-derived-controlled.md', 'utf8');
const entry = readFileSync(guides + 'react-01-render-purity-state-snapshot.md', 'utf8');
const evidence = resolve(process.argv[2] ?? 'tmp/react03-evidence/components');
const existingDependencies = process.argv[3] && resolve(process.argv[3]);
const work = mkdtempSync(join(tmpdir(), 'career-react03-'));
// 临时工程也可以放在工作副本内，避免 git apply 使用外层仓库的相对路径。
const env = { ...process.env, NODE_ENV: 'test', GIT_CEILING_DIRECTORIES: tmpdir() };
for (const key of Object.keys(env)) if (key.startsWith('VITE_')) delete env[key];

function example(markdown, id) {
  const matches = Array.from(markdown.matchAll(/^\x60{3}\w+ example=([^\s]+)[^\n]*\n([\s\S]*?)\n\x60{3}$/gm))
    .filter(match => match[1] === id);
  assert.equal(matches.length, 1, id);
  return matches[0][2] + '\n';
}

function run(command, args, input) {
  const result = spawnSync(command, args, { cwd: work, env, encoding: 'utf8', input });
  assert.equal(result.status, 0, result.error?.message ?? result.stdout + result.stderr);
  return result.stdout + result.stderr;
}

function apply(source, patch, reverse = false) {
  writeFileSync(join(work, 'patch-target.tsx'), source);
  run('patch', ['-s', '-F', '0', ...(reverse ? ['-R'] : []), 'patch-target.tsx'], patch);
  const result = readFileSync(join(work, 'patch-target.tsx'), 'utf8');
  rmSync(join(work, 'patch-target.tsx'));
  return result;
}

const base = example(guide, 'react03-form-v1');
const broken = example(guide, 'react03-form-broken-v1');
const [headers, ...hunks] = broken.split(/(?=^@@ )/m);
assert.equal(hunks.length, 2);
const stalePatch = headers + hunks[0];
const identityPatch = headers + hunks[1];
const tests = [];
let server;
let browser;
try {
  const both = apply(base, broken);
  const stale = apply(base, stalePatch);
  const identity = apply(base, identityPatch);
  const repairedTotal = apply(both, stalePatch, true);
  const repairedIdentity = apply(both, identityPatch, true);
  const repairedBoth = apply(repairedTotal, identityPatch, true);
  assert.equal(repairedTotal, identity);
  assert.equal(repairedIdentity, stale);
  assert.equal(repairedBoth, base);
  assert.equal(apply(stale, stalePatch, true), base);
  assert.equal(apply(identity, identityPatch, true), base);
  const emptyPatch = example(guide, 'react03-form-empty-v1');
  mkdirSync(join(work, 'src'));
  const emptyTarget = join(work, 'src', 'App.tsx');
  writeFileSync(emptyTarget, base);
  const emptyPatchChecks = [];
  function applyEmptyPatch(...args) {
    run('git', ['apply', ...args], emptyPatch);
    emptyPatchChecks.push(['git', 'apply', ...args].join(' '));
  }
  applyEmptyPatch('--check');
  applyEmptyPatch();
  const empty = readFileSync(emptyTarget, 'utf8');
  assert.equal(empty, base.replace(
    "{ id: 1, label: 'A', price: 10, quantityText: '2', draft: 'x' }",
    "{ id: 1, label: 'A', price: 10, quantityText: '', draft: 'x' }",
  ));
  applyEmptyPatch('--check', '--reverse');
  applyEmptyPatch('--reverse');
  assert.deepEqual(readFileSync(emptyTarget), Buffer.from(base));
  rmSync(emptyTarget);
  const variants = { base, stale, identity, both, repairedTotal, repairedIdentity, repairedBoth, empty };
  for (const file of ['package', 'tsconfig']) {
    writeFileSync(join(work, file + '.json'), example(entry, 'react01-' + file));
  }
  if (existingDependencies) symlinkSync(existingDependencies, join(work, 'node_modules'));
  else run('npm', ['install', '--no-audit', '--no-fund', '--include=dev']);
  const fixtureRequire = createRequire(join(work, 'package.json'));
  const versions = Object.fromEntries(['react', 'react-dom', '@types/react', '@types/react-dom', 'typescript', 'vite']
    .map(name => [name, fixtureRequire(name + '/package.json').version]));
  const manifest = JSON.parse(example(entry, 'react01-package'));
  assert.deepEqual(versions, { ...manifest.dependencies, ...manifest.devDependencies });

  const entries = {};
  for (const [name, source] of Object.entries(variants)) {
    mkdirSync(join(work, 'src', name), { recursive: true });
    writeFileSync(join(work, 'src', name, 'App.tsx'), source);
    writeFileSync(join(work, 'src', name, 'main.tsx'), example(entry, 'react01-main'));
    const file = name + '.html';
    entries[name] = file;
    writeFileSync(join(work, file), example(entry, 'react01-index')
      .replace('快照实验', '同步价格与数量表单')
      .replace('/src/main.tsx', '/src/' + name + '/main.tsx'));
  }

  writeFileSync(join(work, 'vite.config.js'),
    'export default ' + JSON.stringify({ build: { rollupOptions: { input: entries } } }));
  const typecheck = run('npm', ['run', 'typecheck']);
  const build = run('npm', ['run', 'build']);
  mkdirSync(evidence, { recursive: true });
  const dist = join(work, 'dist');
  server = createServer((request, response) => {
    const file = resolve(dist, '.' + new URL(request.url, 'http://127.0.0.1').pathname);
    const type = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript' }[extname(file)];
    if (!file.startsWith(dist + '/') || !type) {
      response.writeHead(404).end();
      return;
    }
    try {
      response.writeHead(200, { 'Content-Type': type }).end(readFileSync(file));
    } catch {
      response.writeHead(404).end();
    }
  });
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  const url = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 960, height: 720 } });
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  const click = name => page.getByRole('button', { name, exact: true }).click();
  const field = name => page.getByLabel(name, { exact: true });
  const log = () => field('提交日志').textContent().then(JSON.parse);
  const submit = () => click('提交');
  const payload = (id, price, quantity, draft, total) => ({ id, price, quantity, draft, total });
  const totalText = total => total === null ? '—' : String(total);

  async function observe(steps, action, label, price, quantityText, draft, total, submissions, rejected = false) {
    await expect(page.getByRole('heading', { name: '编辑 ' + label })).toBeVisible();
    await expect(field('当前价格')).toHaveText(String(price));
    await expect(field('数量')).toHaveValue(quantityText);
    await expect(field('草稿')).toHaveValue(draft);
    await expect(field('总额')).toHaveText(totalText(total));
    await expect(page.getByRole('alert')).toHaveCount(rejected ? 1 : 0);
    if (rejected) await expect(page.getByRole('alert')).toHaveText('数量须为 1 到 999 的整数，未提交。');
    const actual = await log();
    assert.deepEqual(actual, submissions);
    steps.push({
      action, label,
      price: await field('当前价格').textContent(),
      quantityText: await field('数量').inputValue(),
      draft: await field('草稿').inputValue(),
      total: await field('总额').textContent(),
      rejection: rejected ? await page.getByRole('alert').textContent() : null,
      submissions: actual,
    });
  }

  const initial = payload(1, 10, 2, 'x', 20);
  const validB = payload(2, 7, 3, 'y', 21);
  const refreshedA = total => payload(1, 12, 2, 'x 已改', total);
  for (const [name, staleTotal, reusedIdentity] of [
    ['base', false, false], ['stale', true, false], ['identity', false, true],
    ['both', true, true], ['repairedTotal', false, true],
    ['repairedIdentity', true, false], ['repairedBoth', false, false],
  ]) {
    const steps = [];
    const refreshedTotal = staleTotal ? 20 : 24;
    const bQuantity = reusedIdentity ? 2 : 3;
    const bDraft = reusedIdentity ? 'x 已改' : 'y';
    const bTotal = reusedIdentity ? (staleTotal ? 20 : 14) : 21;
    await page.goto(url + '/' + entries[name]);
    await observe(steps, '加载 A', 'A', 10, '2', 'x', 20, []);
    await submit();
    await observe(steps, '提交 A 初值', 'A', 10, '2', 'x', 20, [initial]);
    await field('草稿').fill('x 已改');
    await observe(steps, '编辑 A 草稿', 'A', 10, '2', 'x 已改', 20, [initial]);
    await click('刷新 A 价格');
    await submit();
    const a = refreshedA(refreshedTotal);
    await observe(steps, '同 ID 刷新并提交 A', 'A', 12, '2', 'x 已改', refreshedTotal, [initial, a]);
    if (['base', 'stale'].includes(name)) {
      await page.screenshot({ path: join(evidence, name + '-a-refreshed.png') });
    }
    await click('选择 B');
    await submit();
    await observe(steps, '更换 ID 并提交 B', 'B', 7, String(bQuantity), bDraft, bTotal,
      [initial, a, payload(2, 7, bQuantity, bDraft, bTotal)]);
    if (['base', 'identity', 'repairedBoth'].includes(name)) {
      await page.screenshot({ path: join(evidence, name + '-b-submitted.png') });
    }
    tests.push({ page: entries[name], staleTotal, reusedIdentity, steps });
  }

  const steps = [];
  await page.goto(url + '/' + entries.empty);
  await observe(steps, '加载空数量 A', 'A', 10, '', 'x', null, []);
  await submit();
  await observe(steps, '实际提交被拒', 'A', 10, '', 'x', null, [], true);
  await field('草稿').fill('x 已改');
  // 更改草稿后保留拒绝反馈。更改数量才结束此轮反馈。
  await click('刷新 A 价格');
  await submit();
  await observe(steps, '刷新后再次实际提交被拒', 'A', 12, '', 'x 已改', null, [], true);
  await page.screenshot({ path: join(evidence, 'empty-rejected.png') });
  await field('数量').fill('2');
  await submit();
  const a = refreshedA(24);
  await observe(steps, '恢复合法数量并提交 A', 'A', 12, '2', 'x 已改', 24, [a]);
  await page.screenshot({ path: join(evidence, 'empty-recovered.png') });
  await click('选择 B');
  await submit();
  await observe(steps, '更换 ID 并提交 B', 'B', 7, '3', 'y', 21, [a, validB]);
  tests.push({ page: entries.empty, steps });
  assert.deepEqual(pageErrors, []);
  const results = {
    capturedAt: new Date().toISOString(), url, browser: 'Chrome ' + browser.version(),
    viewport: page.viewportSize(), node: process.version, versions,
    emptyPatch: { commands: emptyPatchChecks, restoredByteForByte: true }, typecheck, build, tests,
  };
  writeFileSync(join(evidence, 'results.json'), JSON.stringify(results, null, 2) + '\n');
  console.log('REACT-03 类型检查、构建及 Chrome 八个变式通过', evidence);
} finally {
  await browser?.close();
  if (server?.listening) await new Promise(resolve => server.close(resolve));
  rmSync(work, { recursive: true, force: true });
}
