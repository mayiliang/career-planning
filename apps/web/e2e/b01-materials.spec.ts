import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { readB01Examples } from '../scripts/learning-material-examples.mjs';

const first = '/knowledge/materials/js-01-execution-context-scope-closure.md/js-01';
const third = '/knowledge/materials/js-03-types-equality-copy-immutability.md/js-03';

test('B01 正文全部示例在浏览器中的实际输出与讲义一致', async ({ page }) => {
  const examples = await readB01Examples();
  await page.goto(first);
  const results = await page.evaluate(async (items) => {
    const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
    const results = [];
    for (const item of items) {
      const output: string[] = [];
      const assertions: { id: string; ok: boolean }[] = [];
      try {
        await new AsyncFunction('console', `"use strict";\n${item.code}`)({
          log: (...args: unknown[]) => output.push(args.map(String).join(' ')),
          assert: (ok: boolean, id: string) => assertions.push({ id, ok }),
        });
        results.push({ id: item.id, output, assertions, error: '' });
      } catch (error) {
        results.push({ id: item.id, output, assertions, error: String(error) });
      }
    }
    return results;
  }, examples);
  // 原始 var 实验有意违反逐轮输出目标，浏览器探针保留两次断言，另由站内 Worker 验证中止行为。
  const baselineId = 'js01-binding-v1';
  expect(results.map(result => result.id)).toContain(baselineId);
  const state = {
    empty: false, undone: true, fresh: 0,
    rows: [
      [0, 0, []], [0, 0, []], [1, 0, ['A=1']], [2, 0, ['A=2']],
      [2, 1, ['B=1']], [1, 1, ['A=1']], [1, 1, []], [1, 1, []],
      [1, 2, []], [2, 2, ['A=2']], [2, 2, []], [3, 2, []],
    ],
  };
  const baseline = {
    fixedInput: ['订阅', '空撤销', 'A+', 'A+', 'B+', '撤销 A', '取消 B', '再取消 B', 'B+', 'A+', '取消 A', 'A+'],
    expected: { ...state, loop: [0, 1, 2] },
    actual: { ...state, loop: [3, 3, 3] },
    checks: { loop: false, counts: true, delivery: true, history: true },
  };
  const receiver = results.find(result => result.id === 'js02-receiver-v1')!;
  expect(receiver.error).toBe('');
  expect(receiver.output).toHaveLength(1);
  const { actual, expected } = JSON.parse(receiver.output[0]!);
  expect(actual).toEqual(expected);
  expect(actual.rows).toEqual([['user','Ada'],['undefined','TypeError'],['other','Lin'],['user','Ada'],['user','Ada']]);
  expect(actual.events).toEqual([['user',true,'Ada']]);
  expect(receiver.assertions).toEqual([{ id: 'contract-normal', ok: true }, { id: 'contract-boundary', ok: true }]);
  const button = results.find(result => result.id === 'js02-button')!;
  expect(button).toEqual({ id: 'js02-button', error: '', assertions: [], output: [JSON.stringify([[true,true,'Bell'],[false,true,'Ada']])] });
  const graph = results.find(result => result.id === 'js03-graph-v1')!;
  expect(graph.error).toBe('');
  expect(graph.output).toHaveLength(1);
  expect(JSON.parse(graph.output[0]!)).toEqual({
    fixedInput: { x: 1, n: 1, ids: [7,8] },
    expected: { x: 1, old: [1,1,1], next: 2, rows: [2,4], error: 'DataCloneError' },
    actual: {
      graph: { root: true, date: true, map: true, set: true, child: true, self: true },
      alias: true, error: '', rejected: 'DataCloneError', time: 0, shared: true, x: 1,
      afterA: [1,1,1], a: 2, path: true, beforeB: [1,1,1], afterB: [1,1,1],
      b: 2, same: false, isolated: true, rows: [2,4], original: [1,4], array: true,
    },
  });
  expect(graph.assertions).toEqual([{ id: 'contract-normal', ok: true }, { id: 'contract-boundary', ok: true }]);
  const verified = new Set([receiver.id, button.id, graph.id]);
  expect(results.filter(result => !verified.has(result.id)).map(result => result.id === baselineId
    ? { ...result, output: result.output.map(line => JSON.parse(line)) }
    : result)).toEqual(examples.filter(({ id }: { id: string }) => !verified.has(id)).map(({ id, expected }: { id: string; expected: string[] }) => ({
    id,
    output: id === baselineId ? [baseline] : expected,
    assertions: id === 'js07-audit'
      ? [{ id: 'contract-normal', ok: true }, { id: 'contract-boundary', ok: true }]
      : id === baselineId
      ? [{ id: 'contract-normal', ok: false }, { id: 'contract-boundary', ok: true }]
      : [],
    error: '',
  })));
});

test('B01 小节交叉引用保留完整正文，后退恢复原来的阅读位置', async ({ page }) => {
  const materialRequests: string[] = [];
  page.on('request', request => {
    if (request.method() === 'GET' && request.url().includes('/api/v1/knowledge/materials/')) {
      materialRequests.push(new URL(request.url()).pathname);
    }
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(first);
  await expect(page.locator('[data-reader-ready]')).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'B01 旧分组浏览' }).getByRole('link')).toHaveCount(4);
  const link = page.locator('.markdown-body a').filter({ hasText: 'JS-03：浅拷贝只复制一层' });
  await link.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => window.scrollY);
  await link.click();
  await expect(page).toHaveURL(`${third}#${encodeURIComponent('浅拷贝只复制一层')}`);
  const target = page.locator('.markdown-body h3').filter({ hasText: /^浅拷贝只复制一层$/ });
  await expect.poll(async () => Math.abs(((await target.boundingBox())?.y ?? Infinity) - 96)).toBeLessThan(8);
  await expect(page.locator('.markdown-body')).toContainText('先区分原始值和对象');
  await expect(page.locator('.material-hero h1')).toContainText('JS-03');
  await page.goBack();
  await expect(page).toHaveURL(first);
  await expect.poll(async () => Math.abs(await page.evaluate(() => window.scrollY) - before)).toBeLessThan(8);
  await expect(link).toBeInViewport();
  // 路径已由 App 的 key 决定实例身份，离场实例不应重复请求下一篇正文。
  expect(materialRequests.filter(path => path.includes('js-03-types-equality'))).toHaveLength(1);
  expect(materialRequests.filter(path => path.includes('js-01-execution-context'))).toHaveLength(2);

  await page.locator('.toc-rail').getByRole('button', { name: '闭包让函数继续访问创建处的变量', exact: true }).click();
  await expect(page).toHaveURL(`${first}#${encodeURIComponent('闭包让函数继续访问创建处的变量')}`);
  await expect.poll(async () => (await page.locator('.markdown-body h3').filter({ hasText: /^闭包让函数继续访问创建处的变量$/ }).boundingBox())?.y).toBeCloseTo(96, 0);
});

test('B01 旧小节入口和刷新都保留完整讲义与准确定位', async ({ page }) => {
  const progressWrites: string[] = [];
  page.on('request', (request) => {
    if (request.method() !== 'GET' && request.url().includes('js-03-types-equality-copy-immutability.md/js-03/progress')) progressWrites.push(request.url());
  });
  const section = encodeURIComponent('赋值之后谁和谁共用对象');
  await page.goto(`/knowledge/materials/js-03-types-equality-copy-immutability.md/${section}`);
  await expect(page).toHaveURL(`${third}#${section}`);
  const heading = page.locator('.markdown-body h3').filter({ hasText: /^赋值之后谁和谁共用对象$/ });
  await expect.poll(async () => Math.abs(((await heading.boundingBox())?.y ?? Infinity) - 96)).toBeLessThan(8);
  await page.reload();
  await expect.poll(async () => Math.abs(((await heading.boundingBox())?.y ?? Infinity) - 96)).toBeLessThan(8);
  expect(progressWrites).toHaveLength(0);
  await page.locator('.toc-rail').getByRole('button', { name: '从头阅读本篇 →' }).click();
  await expect(page).toHaveURL(third);
  await expect(page.locator('.section-visit-note')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(page.locator('.chapter-pagination')).toContainText('迭代、代理与资源');
  await page.locator('.chapter-pagination a').last().click();
  await expect(page).toHaveURL(/\/js-07$/);
  await expect(page.locator('.concept-connections a')).toHaveCount(3);
});

test('B01 桌面与手机阅读、目录和代码复制可用', async ({ page }) => {
  await mkdir('../../tmp/b01-review', { recursive: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(first);
  await expect(page.locator('[data-reader-ready]')).toBeVisible();
  await page.screenshot({ path: '../../tmp/b01-review/b01-desktop.png' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: '../../tmp/b01-review/b01-mobile.png' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.getByRole('button', { name: '打开本页目录' }).click();
  await page.locator('.toc-rail').getByRole('button', { name: '从一次函数调用看起', exact: true }).click();
  await expect(page.locator('.toc-rail')).not.toBeVisible();
  // 浏览器允许半像素布局；定位到目标顶部 1px 内即可验证滚动行为。
  await expect.poll(async () => {
    const box = await page.locator('.markdown-body h3').filter({ hasText: /^从一次函数调用看起$/ }).boundingBox();
    return box ? Math.abs(box.y - 96) : Infinity;
  }).toBeLessThanOrEqual(1);
  const code = page.locator('.code-block').first();
  await code.getByRole('button', { name: '复制代码' }).click();
  await expect(code.getByRole('button', { name: '已复制' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  await page.screenshot({ path: '../../tmp/b01-review/b01-example-mobile.png' });
});

