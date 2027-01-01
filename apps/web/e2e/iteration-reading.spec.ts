import { expect, test } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { readB01Examples } from '../scripts/learning-material-examples.mjs';
import { openTestDatabase } from './legacy-evidence';

const evidence = process.env.ITERATION_EVIDENCE;
const closure = '/knowledge/materials/js-01-execution-context-scope-closure.md/js-01';
const identity = '/knowledge/materials/js-03-types-equality-copy-immutability.md/js-03';
const js = '/knowledge/materials/js-07-iteration-metaprogramming-resources.md/js-07';
const paths = [
  [closure, 'JS-07：让资源的打开和关闭待在一起', '让资源的打开和关闭待在一起'],
  [identity, '可迭代对象和迭代器的分工', '可迭代对象和迭代器分工不同'],
] as const;

for (const width of [1440, 390]) for (const [source, label, title] of paths) {
  test('同步选读 ' + title + width, async ({ page, browser }) => {
    const viewport = { width, height: width === 390 ? 844 : 1000 };
    await page.setViewportSize(viewport);
    const requests: unknown[] = [];
    page.on('request', r => {
      if (r.url().includes('progress')) requests.push([r.method(), r.url(), r.postData()]);
    });
    const article = page.locator('.reader-content');
    const name = 'after-' + source.slice(-5) + '-' + width;
    await page.goto(source);
    const link = article.getByRole('link', { name: label, exact: true });
    await link.evaluate(el => el.scrollIntoView({ block: 'center' }));
    const origin = { url: page.url(), y: await page.evaluate(() => scrollY) };
    await link.press('Enter');
    await expect(page.locator('[data-reader-ready]')).toHaveAttribute('data-material-path', js);
    await expect(article.locator('h3:focus')).toHaveText(title);
    await expect(page.locator('.section-visit-note')).toHaveCount(1);
    await expect(article.locator('h3:focus')).toBeInViewport();
    await expect(page.locator('.toc-rail')).toContainText('再查多读的一页');
    // 等过阅读器的保存窗口，避免遗漏落点的延迟写入。
    await page.waitForTimeout(900);
    async function shot(suffix: string) {
      if (evidence) await page.screenshot({ path: join(evidence, name + suffix + '.png'), animations: 'disabled' });
    }
    await shot('');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (source === closure) {
      const table = article.locator('table').filter({ hasText: '注入异常' });
      await table.evaluate(el => el.scrollIntoView({ block: 'center' }));
      expect(await table.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
      await shot('-table');
      const block = article.locator('.code-block').filter({ hasText: 'function run(mode, prefetch' });
      await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
      await block.getByRole('button', { name: '复制代码' }).press('Enter');
      await expect(block.getByRole('button', { name: '已复制' })).toBeVisible();
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await block.locator('pre').textContent());
      const offset = await block.locator('pre').evaluate(el => {
        el.scrollLeft = el.scrollWidth;
        return el.scrollLeft;
      });
      if (width === 390) expect(offset).toBeGreaterThan(0);
      await shot('-copy');
    }
    const [second, target] = source === closure
      ? ['生成器的暂停位置', '生成器把暂停位置保存在函数里'] as const
      : ['JS-01 中多次创建独立状态', '两次创建会得到两份独立状态'] as const;
    const more = article.getByRole('link', { name: second, exact: true });
    await more.evaluate(el => el.scrollIntoView({ block: 'center' }));
    const middle = { url: page.url(), y: await page.evaluate(() => scrollY) };
    await more.press('Enter');
    await expect(article.locator('h3:focus')).toHaveText(target);
    const destination = page.url();
    await page.reload();
    await expect(article.locator('h3:focus')).toHaveText(target);
    await expect(article.locator('h3:focus')).toBeInViewport();
    await shot('-detail');
    async function restored(step: typeof origin, anchor: typeof link) {
      await expect(page).toHaveURL(step.url);
      await expect(anchor).toBeFocused();
      await expect(anchor).toBeInViewport();
      await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(step.y, -1);
    }
    const back = page.getByRole('button', { name: '返回原文位置 ↑' });
    await back.press('Enter');
    await restored(middle, more);
    await back.press('Enter');
    await restored(origin, link);
    await shot('-return');
    await page.goForward();
    await restored(middle, more);
    await page.goBack();
    await restored(origin, link);
    expect(JSON.stringify(requests)).not.toContain(js + '/progress');
    if (evidence) await writeFile(join(evidence, name + '.json'), JSON.stringify({
      viewport, browser: browser.version(), origin, label, title, middle, target, destination, requests,
    }, null, 2));
  });
}

test('迭代讲义逐例在站内 Worker 连跑两轮，预取触发页码断言', async ({ page, browser }) => {
  test.setTimeout(120000);
  const examples = (await readB01Examples()).filter(({ id }: { id: string }) =>
    id.startsWith('js07-'));
  const db = openTestDatabase();
  const snapshot = () => ['knowledge_points', 'learning_preferences', 'mastery_events', 'material_reading_progress']
    .map(table => db.prepare('SELECT * FROM ' + table).all());
  try {
    await page.goto('/knowledge/JS-02');
    await page.getByRole('button', { name: '在系统中开始并完成 →' }).click();
    const workspace = page.locator('.practice-workspace');
    const output = workspace.locator('.execution-output');
    const before = snapshot();
    const runs = [];
    async function execute(code: string, status: string) {
      await workspace.getByLabel('练习代码', { exact: true }).fill(code);
      await expect(output).toHaveAttribute('data-status', 'NOT_RUN');
      await workspace.getByRole('button', { name: /执行并捕获输出/ }).click();
      await expect(output).toHaveAttribute('data-status', status);
      return (await output.locator('pre').innerText()).trim().replace(/\n\n\[运行耗时 \d+ms\]$/, '');
    }
    for (const pass of [1, 2]) for (const { id, code, expected } of examples) {
      if (id === 'js07-pending') {
        const missed = await execute(code.replace("mode === '漏传' ? undefined : signal", 'undefined'), 'SUCCESS');
        expect(missed).toContain('响应 借 取1 交1,2/false 取2 停 在读1 交3,4/false');
        const late = await execute(code.replace('if (current) ', ''), 'ERROR');
        expect(late).toContain('迟到写入');
        const twice = await execute(code.replace('closes++;', 'closes++; pool.push(slot);'), 'ERROR');
        expect(twice).toContain('资源不符');
        runs.push({ pass, id, missed, late: late.split('\n    at ')[0], twice: twice.split('\n    at ')[0] });
      }
      if (id === 'js07-pages') {
        const fault = await execute(code.replace("run('停止');", "run('停止', true);"), 'ERROR');
        expect(fault).toContain('多读或漏读');
        expect(fault).toContain('取1 取2 交1 用1 用2');
        runs.push({ pass, id, fault: fault.split('\n    at ')[0] });
      }
      const log = (await execute(code, 'SUCCESS')).split('\n');
      expect(log, id).toEqual(id === 'js07-audit'
        ? [...expected, '[ASSERT PASS] contract-normal', '[ASSERT PASS] contract-boundary'] : expected);
      runs.push({ pass, id, log });
    }
    expect(snapshot()).toEqual(before);
    if (evidence) await writeFile(join(evidence, 'worker.json'), JSON.stringify({ browser: browser.version(), runs }, null, 2));
  } finally { db.close(); }
});
