import { expect, test, type Page } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const evidence = fileURLToPath(new URL('../../../tmp/graph-evidence/', import.meta.url));
const path = '/knowledge/graph';
async function read(page: Page, url: string) {
  return (await (await page.request.get('/api/v1' + url)).json()).data;
}
async function search(page: Page, code: string) {
  const input = page.getByLabel('定位知识点');
  await input.fill(code);
  const result = page.locator('.search-results button').filter({ hasText: code }).first();
  await expect(result).toBeVisible();
  await input.press('Tab');
  await expect(result).toBeFocused();
  await result.press('Enter');
  await expect(page.locator('.graph-inspector > strong')).toContainText(code);
}
test.beforeEach(async () => { await mkdir(evidence, { recursive: true }); });

for (const width of [1440, 390]) test('图谱跨域键盘往返 ' + width, async ({ page, browser }) => {
  test.setTimeout(100000);
  await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
  const paths: string[] = [];
  async function capture(name: string) {
    paths.push(decodeURI(page.url()));
    await expect(page.locator('.route-shell')).toHaveCSS('opacity', '1');
    await expect(page.locator('.route-enter-active')).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    await page.screenshot({ path: join(evidence, width + '-' + name + '.png'), animations: 'disabled' });
  }
  const inspector = page.locator('.graph-inspector');
  const detail = page.locator('.open-point-button');
  await page.goto(path);
  await expect(inspector).toContainText('共同基础');
  await expect(inspector.getByRole('button', { name: /VUE-01/ })).toBeEnabled();
  await expect(page.locator('.domain-node').first()).toBeVisible();
  await capture('overview');
  for (const [start, base, heading] of [
    ['VUE-05', 'JS-05', '取消之后仍要判断结果是否过期'],
    ['REACT-01', 'WEB-01', '在同一页填写姓名和调整设置'],
  ] as const) {
    await search(page, start);
    await expect(inspector).toBeFocused();
    const group = inspector.locator('section').first();
    await expect(group.locator('article')).toHaveCount(start === 'VUE-05' ? 2 : 3);
    if (start === 'VUE-05') await expect(group).toContainText('取消旧请求后仍要检查结果归属');
    const original = page.url();
    const jump = group.getByRole('button', { name: new RegExp(base) });
    await jump.focus();
    await capture(start);
    const transform = () => page.locator('.vue-flow__transformationpane').evaluate(el => (el as HTMLElement).style.transform);
    const originalView = await transform();
    await jump.press('Enter');
    await expect(inspector.locator(':scope > strong')).toContainText(base);
    if (base === 'JS-05') {
      await expect(inspector.locator('section').nth(1)).toContainText('REACT-04');
      await expect(inspector.locator('section').nth(1)).toContainText('VUE-05');
    }
    await capture(base);
    await detail.press('Enter');
    await expect(page.locator('.point-hero h1 code')).toHaveText(base);
    await capture(base + '-detail');
    const before = await read(page, '/knowledge/material-progress');
    const material = page.getByLabel('学习资料', { exact: true });
    await material.locator('a[href*="/' + base.toLowerCase() + '"]').first().press('Enter');
    await expect(page.locator('[data-reader-ready=true]')).toBeVisible();
    if (width === 390) await page.getByRole('button', { name: '打开本页目录' }).click();
    const section = page.locator('.toc-rail').getByRole('button', { name: heading, exact: true });
    await section.evaluate(button => (button as HTMLButtonElement).focus({ preventScroll: true }));
    await page.keyboard.press('Enter');
    await expect(page.locator('.reader-content').getByRole('heading', { name: heading, exact: true })).toBeFocused();
    await expect(page.locator('.reader-content .code-block pre').first()).toBeAttached();
    await expect(page.locator('.markdown-body a[href^="https://"]').first()).toHaveAttribute('rel', /noopener/);
    await capture(base + '-section');
    if (base === 'WEB-01') {
      await page.locator('.mermaid-diagram[data-mermaid-state=ready] svg').first().scrollIntoViewIfNeeded();
      await capture('diagram');
    }
    await page.waitForTimeout(750);
    expect(await read(page, '/knowledge/material-progress')).toEqual(before);
    await page.goBack();
    await expect(page.locator('.point-hero h1 code')).toHaveText(base);
    await page.goBack();
    await expect(detail).toBeFocused();
    await expect(detail).toBeInViewport();
    await page.goBack();
    await expect(page).toHaveURL(original);
    await expect(inspector).toBeFocused();
    await expect(jump).toBeInViewport();
    await expect.poll(transform).toBe(originalView);
    await capture(start + '-return');
  }
  await writeFile(join(evidence, width + '.json'), JSON.stringify({ browser: browser.version(), viewport: page.viewportSize(), paths }, null, 2));
});

test('图谱筛选、隐藏目标、迟到请求、缺失与失败重试', async ({ page }) => {
  expect((await page.request.post('/api/v1/import/reset-learning-progress', { data: {} })).ok()).toBe(true);
  const panel = page.locator('.graph-inspector');
  const status = page.getByLabel('筛选知识状态');
  const api = '**/api/v1/knowledge/graph?domainCode=11';
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route(api, async request => { const response = await request.fetch(); await gate; await request.fulfill({ response }); }, { times: 1 });
  await page.goto(path);
  await page.locator('.domain-list button').filter({ hasText: /^11/ }).click();
  await expect(panel).toContainText('正在加载关系');
  await search(page, 'REACT-01');
  const late = page.waitForResponse(r => r.url().endsWith('graph?domainCode=11'));
  release();
  await late;
  await expect(panel.locator('section').first()).toContainText('已审直接前置 · 3');
  await search(page, 'VUE-05');
  const group = panel.locator('section').first();
  await expect(group).toContainText('画布 1');
  const total = await page.locator('.knowledge-node').count();
  await status.selectOption('MASTERED');
  await expect(group).toContainText('已审直接前置 · 2');
  await expect(group).toContainText('画布 0');
  await expect(page.locator('.scope')).toContainText('画布 0 / 全部 ' + total);
  await search(page, 'VUE-04');
  await expect(status).toHaveValue('ALL');
  await page.goBack();
  await expect(status).toHaveValue('MASTERED');
  await expect(panel).toContainText('当前筛选已隐藏');
  await page.getByLabel('定位知识点').fill('missing-xyz');
  await expect(page.locator('.search-results')).toContainText('没有匹配');
  await page.route(api, request => request.abort());
  await page.reload();
  await expect(panel).toContainText('关系加载失败');
  await expect(panel.locator('article')).toHaveCount(0);
  await page.unroute(api);
  await panel.getByText('重试关系').click();
  await expect(group).toContainText('已审直接前置 · 2');
  await page.goto(path + '?domain=11&point=MISSING');
  await expect(panel).toContainText('未找到MISSING');
  await page.goto(path + '?domain=missing');
  await expect(panel).toContainText('未找到');
  await page.route(api, async request => {
    const response = await request.fetch();
    const json = await response.json();
    json.data.nodes.find((node: {data:{code:string}}) => node.data.code === 'VUE-01').data.status = 'UNKNOWN';
    await request.fulfill({ response, json });
  });
  await page.goto(path + '?domain=11&point=VUE-01');
  await expect(panel.locator('strong').first()).toContainText('状态未知');
  await status.selectOption('NOT_STARTED');
  await expect(panel).toContainText('当前筛选已隐藏');
  await expect(page.locator('.knowledge-node').filter({ hasText: 'VUE-01' })).toHaveCount(0);
});
