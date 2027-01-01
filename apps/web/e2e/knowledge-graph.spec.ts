import { expect, test, type Page, type Locator } from '@playwright/test';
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
    ['JS-05', 'REACT-04', '手动推进房间连接'],
    ['REACT-01', 'WEB-01', '在同一页填写姓名和调整设置'],
  ] as const) {
    await search(page, start);
    await expect(inspector).toBeFocused();
    const group = inspector.locator('section').nth(start === 'JS-05' ? 1 : 0);
    if (start !== 'JS-05') await expect(group.locator('article')).toHaveCount(start === 'VUE-05' ? 2 : 3);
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
    await expect(jump).toBeFocused();
    await expect(jump).toBeInViewport();
    await unobstructed(jump);
    await expect.poll(transform).toBe(originalView);
    await capture(start + '-return');
  }
  await writeFile(join(evidence, width + '.json'), JSON.stringify({ browser: browser.version(), viewport: page.viewportSize(), paths }, null, 2));
});

test('图谱筛选后的画布更新保留刚移入搜索结果的焦点', async ({ page }) => {
  await page.goto(path + '?domain=11&point=VUE-05');
  await expect(page.locator('.graph-inspector')).toBeFocused();
  await page.getByLabel('定位知识点').fill('VUE-04');
  const result = page.locator('.search-results button').filter({ hasText: 'VUE-04' }).first();
  await expect(result).toBeVisible();
  // 在同一帧内完成筛选和焦点移动，稳定覆盖画布回调晚于搜索操作的顺序。
  await result.evaluate(button => {
    const filter = document.querySelector<HTMLSelectElement>('[aria-label="筛选知识状态"]')!;
    filter.focus();
    filter.value = 'MASTERED';
    filter.dispatchEvent(new Event('change', { bubbles: true }));
    button.focus();
  });
  await expect(page).toHaveURL(/status=MASTERED/);
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  await expect(result).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('.graph-inspector > strong')).toContainText('VUE-04');
  await expect(page.getByLabel('筛选知识状态')).toHaveValue('ALL');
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
  await status.selectOption('NOT_STARTED');
  const optional = panel.locator('section').nth(2).getByRole('button', { name: /REACT-04/ });
  await optional.click();
  await expect(status).toHaveValue('ALL');
  await expect(panel.locator('strong').first()).toContainText('REACT-04');
  await page.goBack();
  await expect(status).toHaveValue('NOT_STARTED');
  await expect(optional).toBeFocused();
  await unobstructed(optional);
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
  await expect(panel).toBeFocused();
  await expect(panel.locator('article')).toHaveCount(0);
  await page.unroute(api);
  await panel.getByText('重试关系').click();
  await expect(group).toContainText('已审直接前置 · 2');
  await page.goto(path + '?domain=11&point=MISSING');
  await expect(panel).toContainText('未找到MISSING');
  await expect(panel).toBeFocused();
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

// 视口相交仍可能命中固定导航或浮层，同时检查两侧和中心。
async function unobstructed(target: Locator) {
  await expect(target).toBeInViewport({ ratio: 0.99 });
  await expect.poll(() => target.evaluate(el => {
    const box = el.getBoundingClientRect();
    return [0.1, 0.5, 0.9].every(x => [0.1, 0.5, 0.9].every(y =>
      el.contains(document.elementFromPoint(box.left + x * box.width, box.top + y * box.height))));
  })).toBe(true);
}

for (const change of [false, true]) {
  test('筛选框保持焦点时后退恢复选读 · ' + (change ? '选择尚未开始' : '仅聚焦'), async ({ page, browser }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto(path);
    await search(page, 'VUE-05');
    const panel = page.locator('.graph-inspector');
    await expect(panel).toBeFocused();
    const row = panel.locator('article').filter({ hasText: 'REACT-04' }).first();
    const jump = row.getByRole('button');
    await row.locator('summary').click();
    await expect(row.locator('details')).toHaveAttribute('open', '');
    await row.evaluate(el => el.scrollIntoView({ block: 'center' }));
    await unobstructed(jump);
    const position = () => panel.evaluate(el => [scrollY, el.scrollTop]);
    const before = await position();
    expect(before[1]).toBeGreaterThan(0);
    await jump.click();
    await expect(panel.locator('strong').first()).toContainText('REACT-04');
    await expect(panel).toBeFocused();
    const status = page.getByLabel('筛选知识状态');
    await status.focus();
    await expect(status).toBeFocused();
    if (change) {
      await status.selectOption('NOT_STARTED');
      await expect(page).toHaveURL(/status=NOT_STARTED/);
      await expect(page.locator('.scope button')).toBeVisible();
      await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
    }
    await expect(status).toHaveValue(change ? 'NOT_STARTED' : 'ALL');
    await expect(status).toBeFocused();
    await page.goBack();
    await expect(panel.locator('strong').first()).toContainText('VUE-05');
    await expect(status).toHaveValue('ALL');
    await expect(jump).toBeFocused();
    await expect(row.locator('details')).toHaveAttribute('open', '');
    await expect.poll(position).toEqual(before);
    await unobstructed(jump);
    await unobstructed(row.locator('p').first());
    const result = {
      browser: browser.version(), viewport: page.viewportSize(), filter: change ? 'NOT_STARTED' : 'ALL',
      before, after: await position(), url: page.url(), focus: await jump.innerText(),
      relation: await row.getAttribute('data-relation'), expanded: await row.locator('details').getAttribute('open') !== null,
    };
    await writeFile(join(evidence, 'filter-' + result.filter + '.json'), JSON.stringify(result, null, 2));
    await status.focus();
    await page.goForward();
    await expect(panel.locator('strong').first()).toContainText('REACT-04');
    await expect(status).toHaveValue(result.filter);
    await expect(panel).toBeFocused();
  });
}

for (const [width, height] of [[1440, 1000], [1366, 768], [1024, 768], [390, 844], [320, 640]] as const) {
  test('图谱深处原记录与选读往返 ' + width, async ({ page, browser }) => {
    await page.setViewportSize({ width, height });
    await page.goto(path);
    const launcher = page.getByRole('button', { name: '打开 Atlas AI 助手' });
    await unobstructed(launcher);
    await page.screenshot({ path: join(evidence, width + '-tools.png'), animations: 'disabled' });
    await launcher.press('Enter');
    await expect(page.locator('#atlas-ai-panel textarea')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(launcher).toBeFocused();
    await expect(page.locator('#atlas-ai-panel')).toHaveCount(0);
    await search(page, 'VUE-05');
    const panel = page.locator('.graph-inspector');
    await expect(panel).toBeFocused();
    const row = panel.locator('article').filter({ hasText: 'REACT-04' }).first();
    const jump = row.getByRole('button');
    const summary = row.locator('summary');
    const states: unknown[] = [];
    async function check(target: Locator, step: string) {
      await unobstructed(target);
      states.push(await target.evaluate((el, step) => ({
        step, width: innerWidth, height: innerHeight, url: location.href, target: el.textContent, rect: el.getBoundingClientRect().toJSON(),
        focus: document.activeElement?.textContent?.slice(0, 45), page: scrollY,
        top: el.closest('aside')!.scrollTop, overflow: document.documentElement.scrollWidth - innerWidth,
      }), step));
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    }
    const center = (el: Locator) => el.evaluate(node => node.scrollIntoView({ block: 'center' }));
    await center(summary);
    await check(summary, '原记录');
    await summary.click();
    await expect(row.locator('details')).toHaveAttribute('open', '');
    await center(row);
    await check(jump, '选读');
    await unobstructed(row.locator('p').first());
    const position = () => panel.evaluate(el => [scrollY, el.scrollTop]);
    const before = await position();
    expect(before[width > 760 ? 1 : 0]).toBeGreaterThan(0);
    await jump.click();
    await expect(panel.locator('strong').first()).toContainText('REACT-04');
    await expect(panel).toBeFocused();
    await unobstructed(panel.locator('h2'));
    const base = panel.locator('section').first().getByRole('button', { name: /JS-05/ });
    await center(base);
    await base.click();
    await expect(panel.locator('strong').first()).toContainText('JS-05');
    await page.goBack();
    await expect(base).toBeFocused();
    await unobstructed(base);
    await page.goBack();
    await expect(jump).toBeFocused();
    await expect(row.locator('details')).toHaveAttribute('open', '');
    await expect.poll(position).toEqual(before);
    await check(jump, '返回');
    await unobstructed(row.locator('p').first());
    await page.screenshot({ path: join(evidence, width + '-deep.png'), animations: 'disabled' });
    await page.goForward();
    await expect(base).toBeFocused();
    if (width === 1440) await page.setViewportSize({ width: 390, height: 844 });
    await page.goBack();
    await expect(jump).toBeFocused();
    await check(jump, '再次返回');
    if (width === 1440) await page.setViewportSize({ width, height });
    const last = panel.locator('article').last().getByRole('button');
    await center(last);
    await check(last, '末尾');
    const code = (await last.innerText()).split(' ')[0]!;
    await last.click();
    await expect(panel.locator('strong').first()).toContainText(code);
    await expect(panel).toBeFocused();
    await unobstructed(panel.locator('h2'));
    await page.goBack();
    await expect(last).toBeFocused();
    await check(last, '末尾返回');
    const end = panel.locator('article').last().locator('summary');
    await center(end);
    await check(end, '末尾原记录');
    await end.click();
    const record = panel.locator('article').last().locator('details p').last();
    await center(record);
    await check(record, '末尾说明');
    await writeFile(join(evidence, width + '-deep.json'), JSON.stringify({ browser: browser.version(), width, height, states }, null, 2));
  });
}

test('图谱长标题、说明换行与关系变更后的焦点降级', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const title = '切换组件后检查旧请求的归属与清理 ' + 'AbortController'.repeat(5);
  const description = '重新选择项目后，比较旧请求与当前选择的标识，确认错误和结果仍属于当前项目。'.repeat(3);
  let removed = false;
  await page.route('**/api/v1/knowledge/graph?domainCode=11', async request => {
    const response = await request.fetch();
    const json = await response.json();
    const data = json.data;
    data.nodes.find((node: { data: { code: string } }) => node.data.code === 'VUE-05').data.title = title;
    const row = data.relations.find((r: { id: string }) => r.id.includes('REACT-04') && r.id.includes('VUE-05'));
    if (removed) data.relations.splice(data.relations.indexOf(row), 1);
    else {
      row.description = description;
      (row.source.code === 'REACT-04' ? row.source : row.target).title = title;
    }
    await request.fulfill({ response, json });
  });
  await page.goto(path + '?domain=11&point=VUE-05');
  const panel = page.locator('.graph-inspector');
  await expect(panel).toBeFocused();
  await expect(panel.locator('h2')).toHaveText(title);
  const button = panel.getByRole('button', { name: 'REACT-04 ' + title });
  const reason = panel.getByText(description, { exact: true });
  await reason.evaluate(el => el.scrollIntoView({ block: 'center' }));
  await unobstructed(reason);
  await unobstructed(button);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await button.click();
  await expect(panel.locator('strong').first()).toContainText('REACT-04');
  await page.goBack();
  await expect(button).toBeFocused();
  removed = true;
  await page.reload();
  await expect(panel).toBeFocused();
  await expect(button).toHaveCount(0);
  await expect(panel.locator('article').first()).toBeVisible();
  await unobstructed(panel.locator('h2'));
});

test('JS-02 的课程相邻项和原有相关记录可分别查阅', async ({ page }) => {
  await page.goto(path);
  await search(page, 'JS-02');
  const panel = page.locator('.graph-inspector');
  await expect(panel).toContainText('已审直接前置 · 0');
  await expect(panel).toContainText('已审直接后继 · 0');
  const optional = panel.locator('section').filter({ hasText: '推荐阅读（可选）' });
  for (const pair of ['JS-03:JS-02', 'JS-02:WEB-01']) {
    await expect(optional.locator('[data-relation="SUGGESTED:' + pair + '"]')).toContainText('建议顺序');
  }
  const related = optional.locator('[data-relation="RELATED:JS-02:JS-03"]');
  await related.locator('summary').press('Enter');
  await expect(related.locator('details p').first()).toContainText('RELATED');
  await related.scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(evidence, 'js02-relations.png'), animations: 'disabled' });
});

test('VUE-02 图谱将 JS-07 列在可选阅读中', async ({ page }) => {
  await page.goto(path);
  await search(page, 'VUE-02');
  const panel = page.locator('.graph-inspector');
  await expect(panel).toContainText('已审直接前置 · 1');
  const optional = panel.locator('section').filter({ hasText: '推荐阅读（可选）' });
  const related = optional.locator('[data-relation="RELATED:JS-07:VUE-02"]');
  await related.locator('summary').press('Enter');
  await expect(related).toContainText('代理机制可选补读');
  await related.evaluate(el => el.scrollIntoView({ block: 'center' }));
  if (process.env.PROXY_EVIDENCE) await page.screenshot({ path: join(process.env.PROXY_EVIDENCE, 'graph.png') });
});
