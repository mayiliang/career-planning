import { expect, test } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const evidence = process.env.ASYNC_EVIDENCE;
const wait = '可取消的等待需要处理开始前和结束后的情况';
const pages = '异步迭代把等待也纳入协议';
const cancel = '取消请求和停止消费需要合作';
const js05 = '/knowledge/materials/js-05-promise-errors-async-control-flow.md/js-05';
const js07 = '/knowledge/materials/js-07-iteration-metaprogramming-resources.md/js-07';

for (const width of [1440, 390]) test('小节直达 ' + width, async ({ page, browser }) => {
  const viewport = { width, height: width === 390 ? 844 : 1000 };
  await page.setViewportSize(viewport);
  const requests: string[] = [];
  page.on('request', r => { if (r.url().includes('progress')) requests.push(r.method() + ' ' + r.url()); });
  const visits = [];
  for (const [path, title, name] of [[js05, wait, 'wait'], [js07, pages, 'pages'], [js07, cancel, 'cancel']] as const) {
    await page.goto(path + '#' + title);
    const heading = page.locator('.reader-content h3:focus');
    await expect(heading).toHaveText(title);
    await expect(heading).toBeInViewport();
    await page.waitForTimeout(950);
    visits.push({ url: decodeURI(page.url()), y: await page.evaluate(() => scrollY), title });
    if (evidence) await page.screenshot({ path: join(evidence, 'after-' + width + name + '.png') });
  }
  expect(requests.every(request => request.startsWith('GET '))).toBe(true);
  if (evidence) await writeFile(join(evidence, 'after-' + width + '.json'),
    JSON.stringify({ viewport, browser: browser.version(), visits, requests }, null, 2));
});

const js01 = '/knowledge/materials/js-01-execution-context-scope-closure.md/js-01';
const cleanup = '让资源的打开和关闭待在一起';
for (const width of [1440, 390]) for (const source of [js05, js01]) {
  test('从 ' + source.slice(-5) + ' 键盘进入异步选读并逐层返回 ' + width, async ({ page, browser }) => {
    test.setTimeout(60000);
    const viewport = { width, height: width === 390 ? 844 : 1000 };
    await page.setViewportSize(viewport);
    const writes: string[] = [];
    page.on('request', r => {
      if (r.method() === 'PATCH' && r.url().endsWith(js07 + '/progress')) writes.push(r.url());
    });
    const article = page.locator('.reader-content');
    const chain: [string, string][] = source === js05
      ? [['JS-07 的异步分页', pages], ['第二页等待中的取消实验', cancel], ['JS-05 的可取消等待', wait]]
      : [['JS-07：让资源的打开和关闭待在一起', cleanup], ['异步迭代', pages]];
    const steps: Array<{ label: string; y: number; url: string; title: string; target: string }> = [];
    await page.goto(source === js05 ? source + '#' + wait : source);
    for (const [label, title] of chain) {
      const link = article.getByRole('link', { name: label, exact: true });
      await link.evaluate(el => el.scrollIntoView({ block: 'center' }));
      const origin = { label, y: await page.evaluate(() => scrollY), url: page.url() };
      if (evidence && title === pages && source === js05) {
        await page.screenshot({ path: join(evidence, 'entry-' + width + '.png') });
      }
      await link.press('Enter');
      const heading = article.locator('h3:focus');
      await expect(heading).toHaveText(title);
      await expect(heading).toBeInViewport();
      await expect(page.getByRole('button', { name: '从头阅读本篇', exact: true })).toBeVisible();
      await expect(page.getByText('本次查阅小节，不改变整篇阅读进度')).toBeVisible();
      if (width === 1440) await expect(page.locator('.section-visit-note')).toBeVisible();
      expect(decodeURI(page.url())).toContain((title === wait ? js05 : js07) + '#' + title);
      steps.push({ ...origin, title, target: page.url() });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      if (title === pages && source === js05) {
        const table = article.locator('table').filter({ hasText: '两页用完' });
        await table.evaluate(el => el.scrollIntoView({ block: 'center' }));
        expect(await table.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
        if (evidence) await page.screenshot({ path: join(evidence, 'table-' + width + '.png') });
      }
      if (title === cancel) {
        await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
        const block = article.locator('.code-block').filter({ hasText: 'async function inspect(mode)' });
        await block.getByRole('button', { name: '复制代码' }).press('Enter');
        await expect(block.getByRole('button', { name: '已复制' })).toBeVisible();
        expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await block.locator('pre').textContent());
        const offset = await block.locator('pre').evaluate(el => {
          el.scrollLeft = el.scrollWidth;
          const right = el.scrollLeft;
          el.scrollLeft = 0;
          return right;
        });
        if (width === 390) expect(offset).toBeGreaterThan(0);
        if (evidence) await page.screenshot({ path: join(evidence, 'copy-' + width + '.png') });
      }
    }
    await page.reload();
    await expect(article.locator('h3:focus')).toHaveText(steps.at(-1)!.title);
    const restored = async (step: typeof steps[number]) => {
      await expect(page).toHaveURL(step.url);
      const link = article.getByRole('link', { name: step.label, exact: true });
      await expect(link).toBeFocused();
      await expect(link).toBeInViewport();
      await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(step.y, -1);
    };
    for (const step of [...steps].reverse()) {
      await page.getByRole('button', { name: '返回原文位置 ↑' }).press('Enter');
      await restored(step);
    }
    await page.goForward();
    await restored(steps[1]!);
    await page.goBack();
    await restored(steps[0]!);
    expect(writes).toEqual([]);
    if (evidence) await writeFile(join(evidence, source.slice(-5) + '-' + width + '.json'),
      JSON.stringify({ viewport, browser: browser.version(), steps, writes }, null, 2));
  });
}
