import { expect, test, type Page } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { openTestDatabase } from './legacy-evidence';

const callbacks = '/knowledge/materials/javascript-scheduled-callbacks.md/prejs-04';
const promises = '/knowledge/materials/javascript-promises-and-cancellation.md/prejs-07';
const lecture = '/knowledge/materials/js-04-async-promise-browser-event-loop.md/js-04';
const evidence = process.env.READING_HINTS_EVIDENCE;
const panel = (page: Page) => page.locator('.personal-route');
const hints = (page: Page) => panel(page).locator('[data-reading]');
const localHints = (page: Page) => page.locator('.async-pilot [aria-label="按需补读"] a');
const ready = (page: Page, path?: string) =>
  expect(page.locator(path ? '[data-reader-ready][data-material-path="' + path + '"]' : '[data-reader-ready]')).toBeVisible();
const end = (page: Page) => page.locator('.material-sheet footer').scrollIntoViewIfNeeded();
const routeData = async (page: Page) => (await (await page.request.get('/api/v1/learning/route')).json()).data;

async function prepare(page: Page, frameworkChoice = 'NONE') {
  expect((await page.request.post('/api/v1/import/reset-learning-progress', { data: {} })).ok()).toBe(true);
  const db = openTestDatabase();
  try {
    for (const path of [callbacks, promises]) {
      const [, , , guide, anchor] = path.split('/');
      db.prepare('DELETE FROM material_reading_progress WHERE guide=? AND anchor=?').run(guide, anchor);
    }
  } finally { db.close(); }
  const { revision } = (await (await page.request.get('/api/v1/learning/preferences')).json()).data;
  expect((await page.request.put('/api/v1/learning/preferences', { data: { frameworkChoice, expectedRevision: revision } })).ok()).toBe(true);
  const learned = ['JS-01', 'JS-03', 'JS-02', 'WEB-01'];
  if (frameworkChoice === 'REACT') learned.push('REACT-01', 'REACT-02', 'REACT-03');
  if (frameworkChoice === 'VUE') learned.push('VUE-01', 'VUE-02', 'VUE-03', 'VUE-04');
  for (const code of learned) expect((await page.request.post('/api/v1/learning/points/' + code + '/complete')).ok()).toBe(true);
}

for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
  test('从个人建议补读再回到 JS-04 练习 ' + viewport.width, async ({ page, browser }) => {
    test.setTimeout(90000);
    await prepare(page);
    await page.setViewportSize(viewport);
    const pages = [];
    async function capture(name: string) {
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      pages.push({ name, url: page.url(), focus: await page.evaluate(() => document.activeElement?.getAttribute('href')), scrollY: await page.evaluate(() => scrollY) });
      if (evidence) await page.screenshot({ path: join(evidence, viewport.width + '-' + name + '.png'), animations: 'disabled' });
    }
    await page.goto('/plan');
    await expect(hints(page)).toHaveText(['定时器、事件与稍后执行的回调', 'Promise 与 await 入门']);
    await expect(panel(page)).toContainText('区分登记回调');
    await expect(panel(page)).toContainText('用 await 等待结果');
    await expect(panel(page).locator('.next')).toHaveAttribute('href', '/knowledge/JS-04');
    await panel(page).evaluate(el => el.scrollIntoView({ block: 'center' }));
    await capture('plan');
    for (const [index, path] of [callbacks, promises].entries()) {
      const link = hints(page).first();
      await expect(link).toHaveAttribute('href', path);
      await link.press('Enter');
      await expect(page).toHaveURL(path);
      await ready(page, path);
      await expect(page.locator('.markdown-body pre').first()).toBeVisible();
      await end(page);
      await expect(page.locator('.reading-state')).toHaveAttribute('data-state', 'completed');
      await capture('read-' + index);
      if (!index) await page.goBack();
      else await page.locator('.material-sheet footer button').press('Enter');
      await expect(page).toHaveURL('/plan');
      await expect(panel(page).locator('.next')).toContainText('JS-04');
      await expect(hints(page)).toHaveCount(1 - index);
      const target = index ? panel(page).locator('.next') : hints(page).first();
      await expect(target).toBeFocused();
      await expect(target).toBeInViewport();
      await capture('return-' + index);
    }
    await expect(panel(page).locator('ul')).toHaveCount(0);
    await panel(page).locator('.next').press('Enter');
    await expect(page.locator('.point-hero h1 code')).toHaveText('JS-04');
    await expect(page.locator('.state-row [data-state]')).toHaveText('未开始');
    for (const path of [callbacks, promises]) await expect(page.locator('.async-pilot ol a[href="' + path + '"]')).toHaveText('复习短文');
    await expect(localHints(page)).toHaveCount(0);
    await page.getByRole('button', { name: '在系统中开始并完成 →' }).click();
    await expect(page.locator('.practice-workspace')).toBeVisible();
    await page.locator('.practice-workspace').scrollIntoViewIfNeeded();
    await capture('practice');
    if (evidence) await writeFile(join(evidence, viewport.width + '.json'), JSON.stringify({ viewport, browser: browser.version(), pages }, null, 2));
  });
}

test('React 补学时整篇保存延迟，快速后退后忽略迟到的旧路线', async ({ page }) => {
  await prepare(page, 'REACT');
  await page.goto('/plan');
  await expect(panel(page).locator('.next')).toContainText('补齐基础 · JS-04');
  let releaseSave!: () => void;
  const delay = new Promise<void>(resolve => { releaseSave = resolve; });
  await page.route('**/api/v1' + callbacks + '/progress', async route => {
    if (route.request().postDataJSON().progressPercent > 80) await delay;
    await route.continue();
  });
  await hints(page).first().click();
  await ready(page);
  const pending = page.waitForRequest(req => req.url().endsWith(callbacks + '/progress') && req.postDataJSON().progressPercent > 80);
  await end(page);
  await pending;
  let releaseRoute!: () => void;
  const held = new Promise<void>(resolve => { releaseRoute = resolve; });
  let captured!: () => void;
  const snapshot = new Promise<void>(resolve => { captured = resolve; });
  await page.route('**/api/v1/learning/route', async route => {
    const response = await route.fetch();
    expect((await response.json()).data.blockers).toHaveLength(2);
    captured();
    await held;
    await route.fulfill({ response });
  }, { times: 1 });
  await page.goBack();
  await snapshot;
  releaseSave();
  await expect(hints(page)).toHaveText(['Promise 与 await 入门']);
  const stale = page.waitForResponse('**/api/v1/learning/route');
  releaseRoute();
  await (await stale).finished();
  await expect(hints(page)).toHaveText(['Promise 与 await 入门']);
  await panel(page).locator('.next').click();
  await expect(panel(page).locator('select')).toHaveValue('REACT');
  await expect(hints(page)).toHaveText(['Promise 与 await 入门']);
  await page.getByRole('button', { name: '设为当前学习' }).click();
  await expect(panel(page).locator('.next')).toContainText('继续学习 · JS-04');
  expect(await routeData(page)).toMatchObject({ frameworkChoice: 'REACT', current: { code: 'JS-04' } });
});

test('小节不推进进度，失败后仍提示，继续滚动重试成功才移除', async ({ page }) => {
  await prepare(page);
  const records = async () => (await (await page.request.get('/api/v1/knowledge/material-progress')).json()).data
    .filter((item: { anchor: string }) => item.anchor === 'prejs-07');
  const before = await records();
  await page.goto(promises + '#' + encodeURIComponent('下一步学习什么'));
  await ready(page);
  await expect(page.locator('.section-visit-note')).toBeVisible();
  await end(page);
  await page.goto('/');
  await expect(hints(page)).toHaveCount(2);
  expect(await records()).toEqual(before);
  let fail = true;
  await page.route('**/api/v1' + promises + '/progress', route =>
    fail && route.request().postDataJSON().progressPercent > 80 ? route.abort() : route.continue());
  await hints(page).last().click();
  await ready(page);
  await end(page);
  await expect(page.locator('.reading-save-feedback')).toContainText('继续阅读时会重试');
  expect((await routeData(page)).blockers).toHaveLength(2);
  fail = false;
  await page.evaluate(() => window.scrollBy(0, -12));
  await expect(page.locator('.reading-state')).toHaveAttribute('data-state', 'completed');
  await page.goBack();
  await expect(hints(page)).toHaveText(['定时器、事件与稍后执行的回调']);
  await page.goto(lecture);
  await ready(page);
  await expect(hints(page)).toHaveText(['定时器、事件与稍后执行的回调']);
  await expect(localHints(page)).toHaveText(['定时器、事件与稍后执行的回调']);
  await expect(panel(page).locator('.next')).toContainText('继续本篇练习');
});

test('返回已显示的个人建议后才保存成功，保留未提交的方向选择', async ({ page }) => {
  await prepare(page);
  await page.goto('/knowledge/JS-04');
  let release!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/v1' + promises + '/progress', async route => {
    if (route.request().postDataJSON().progressPercent > 80) await held;
    await route.continue();
  });
  await hints(page).last().click();
  await ready(page);
  const pending = page.waitForRequest(req => req.url().endsWith(promises + '/progress') && req.postDataJSON().progressPercent > 80);
  await end(page);
  await pending;
  await page.goBack();
  await expect(hints(page)).toHaveCount(2);
  const select = panel(page).locator('select');
  await select.selectOption('VUE');
  const link = page.locator('.material-reader a[href="' + lecture + '"]').first();
  const badge = link.locator('.material-reading-badge');
  await expect(badge).toBeVisible();
  const previous = await badge.innerText();
  await page.route('**/api/v1/knowledge/material-progress', route => route.abort(), { times: 1 });
  release();
  const local = page.locator('.async-pilot');
  await expect(local.getByRole('alert')).toContainText('未知');
  await expect(link).toBeVisible();
  await expect(badge).toHaveCount(0);
  await local.getByRole('button', { name: '重试' }).click();
  await expect(badge).toHaveText(previous);
  await expect(hints(page)).toHaveText(['定时器、事件与稍后执行的回调']);
  await expect(localHints(page)).toHaveText(['定时器、事件与稍后执行的回调']);
  await expect(select).toHaveValue('VUE');
  expect((await routeData(page)).frameworkChoice).toBe('NONE');
});

test('仅看完 PREJS-07 时对照真实接口、详情和讲义', async ({ page, browser }) => {
  await prepare(page);
  await page.setViewportSize({ width: 1440, height: 1000 });
  const saved = await page.request.patch('/api/v1' + promises + '/progress', { data: { progressPercent: 81 } });
  expect((await saved.json()).data.completed).toBe(true);
  const { planAsyncPilot } = await import('@career-atlas/shared');
  const plan = planAsyncPilot(new Map([['JS-01', 'LEARNED'], ['JS-04', 'NOT_STARTED']]), new Set(['PREJS-07']), 'JS-04');
  const { next, blockers } = await routeData(page);
  expect(blockers.map((b: {code: string}) => b.code)).toEqual(['PREJS-04']);
  const pages = [];
  for (const [name, path] of [['detail', '/knowledge/JS-04'], ['lecture', lecture]]) {
    await page.goto(path);
    if (path === lecture) await ready(page);
    await expect(hints(page)).toHaveText(['定时器、事件与稍后执行的回调']);
    const local = page.locator('.async-pilot');
    await expect(local).toContainText('已看完');
    await expect(localHints(page)).toHaveText(['定时器、事件与稍后执行的回调']);
    await expect(localHints(page)).toHaveAttribute('href', callbacks);
    await expect(local.locator('ol a[href="' + promises + '"]')).toHaveText('复习短文');
    expect(plan.readings.map(item => item.code)).toEqual(['PREJS-04']);
    pages.push({ url: page.url(), personal: await panel(page).innerText(), local: await local.innerText() });
    if (evidence) for (const area of [panel(page), local]) {
      await area.screenshot({ path: join(evidence, 'after-' + name + '-' + await area.getAttribute('class') + '.png') });
    }
  }
  if (evidence) await writeFile(join(evidence, 'after.json'), JSON.stringify({ browser: browser.version(), viewport: page.viewportSize(), plan, next, blockers, pages }, null, 2));
});

test('加载、失败和目录缺项保留课程入口，重试核对最新状态', async ({ page }) => {
  await prepare(page, 'VUE');
  let release!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/v1/knowledge/material-progress', async route => {
    await held;
    await route.abort();
  });
  await page.goto('/knowledge/JS-04');
  const local = page.locator('.async-pilot');
  await expect(local).toContainText('正在读取');
  await expect(local.locator('ol li')).toHaveCount(4);
  await expect(local).not.toContainText(/未开始|已满足|已看完/);
  await expect(panel(page).locator('.next')).toContainText('补齐基础 · JS-04');
  release();
  await expect(local.getByRole('alert')).toContainText('未知');
  await expect(localHints(page)).toHaveCount(0);
  await page.unroute('**/api/v1/knowledge/material-progress');
  await page.route('**/api/v1/knowledge/points', async route => {
    const response = await route.fetch();
    const body = await response.json();
    body.data.items = body.data.items.filter((item: {code:string}) => item.code !== 'JS-01');
    await route.fulfill({ json: body });
  }, { times: 1 });
  await local.getByRole('button', { name: '重试' }).click();
  const foundation = local.locator('p').filter({ hasText: 'JS-01' });
  await expect(foundation).toContainText('状态未知');
  await local.getByRole('button', { name: '重试' }).click();
  await expect(foundation).toContainText('已学完');
  await expect(localHints(page)).toHaveText(await hints(page).allTextContents());
  await page.request.post('/api/v1/learning/points/JS-06/focus');
  await page.reload();
  await expect(panel(page).locator('.next')).toContainText('继续学习 · JS-06');
  await expect(localHints(page)).toHaveCount(2);
  expect((await routeData(page)).current.code).toBe('JS-06');
});

for (const width of [1440, 390]) {
  test('从课程顺序到练习，再从 JS-05 回查 ' + width, async ({ page, browser }) => {
    test.setTimeout(90000);
    await prepare(page);
    await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
    const steps = [];
    async function capture(name: string) {
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      steps.push({ name, url: page.url(), scrollY: await page.evaluate(() => scrollY) });
      if (evidence) await page.screenshot({ path: join(evidence, width + '-chain-' + name + '.png'), animations: 'disabled' });
    }
    await page.goto('/plan');
    await page.locator('[data-capability=JS-04] h4 a').press('Enter');
    await expect(page).toHaveURL('/knowledge/JS-04');
    await expect(localHints(page)).toHaveCount(2);
    const entry = localHints(page).first();
    await entry.evaluate(el => el.scrollIntoView({ block: 'center' }));
    await entry.focus();
    await expect(entry).toBeFocused();
    await expect(entry).toBeInViewport();
    await capture('detail');
    await entry.press('Enter');
    const nav = page.getByRole('navigation', { name: '异步链连续阅读' });
    for (const path of [callbacks, promises, lecture]) {
      await expect(page).toHaveURL(path);
      await ready(page, path);
      const body = page.locator('.markdown-body');
      await expect(body.locator('pre').first()).toBeVisible();
      if (path === lecture) {
        await expect(body).toContainText('知识点基础');
        for (const link of [callbacks, promises]) await expect(body.locator('a[href="' + link + '"]')).toBeVisible();
        await body.locator('a[href="' + callbacks + '"]').evaluate(el => el.scrollIntoView({ block: 'center' }));
        await capture('lecture');
        await nav.locator('.practice').press('Enter');
      } else {
        await expect(page.locator('.material-hero')).toContainText('可选短文');
        await expect(page.locator('.reading-state')).toHaveAttribute('data-state', /^(unread|reading)$/);
        await end(page);
        await expect(page.locator('.reading-state')).toHaveAttribute('data-state', 'completed');
        await capture(path === callbacks ? 'callbacks' : 'promises');
        await nav.getByRole('link', { name: /接着读/ }).press('Enter');
      }
    }
    await expect(page).toHaveURL('/knowledge/JS-04');
    await expect(page.locator('.point-hero h1 code')).toHaveText('JS-04');
    await expect(page.locator('.async-pilot ol')).toContainText('复习短文');
    await expect(localHints(page)).toHaveCount(0);
    await page.getByRole('button', { name: '在系统中开始并完成 →' }).click();
    await page.locator('.practice-workspace').scrollIntoViewIfNeeded();
    await capture('practice');
    await page.locator('.async-pilot ol a[href="/knowledge/JS-05"]').click();
    await expect(page).toHaveURL('/knowledge/JS-05');
    await expect(page.locator('.point-hero h1 code')).toHaveText('JS-05');
    await expect(page.locator('.async-pilot ol')).toContainText('复习短文');
    const back = page.locator('.async-pilot p a[href="' + lecture + '"]');
    await back.evaluate(el => el.scrollIntoView({ block: 'center' }));
    await back.focus();
    await expect(back).toBeFocused();
    await expect(back).toBeInViewport();
    await capture('review');
    await back.press('Enter');
    await expect(page).toHaveURL(lecture);
    await ready(page, lecture);
    if (evidence) await writeFile(join(evidence, width + '-chain.json'), JSON.stringify({ browser: browser.version(), viewport: page.viewportSize(), steps }, null, 2));
  });
}

test('保存迟到后个人路线刷新失败，重试与旧课程响应互不覆盖', async ({ page }) => {
  await prepare(page, 'REACT');
  await page.goto('/knowledge/JS-04');
  await expect(localHints(page)).toHaveCount(2);
  await localHints(page).first().click();
  await ready(page);
  let releaseSave!: () => void;
  const heldSave = new Promise<void>(resolve => { releaseSave = resolve; });
  await page.route('**/api/v1' + callbacks + '/progress', async route => {
    if (route.request().postDataJSON().progressPercent > 80) await heldSave;
    await route.continue();
  });
  const saving = page.waitForRequest(req => req.url().endsWith(callbacks + '/progress') && req.postDataJSON().progressPercent > 80);
  await end(page);
  await saving;
  let releaseOld!: () => void;
  const heldOld = new Promise<void>(resolve => { releaseOld = resolve; });
  let captured!: () => void;
  const snapshot = new Promise<void>(resolve => { captured = resolve; });
  await page.route('**/api/v1/knowledge/material-progress', async route => {
    const response = await route.fetch();
    captured();
    await heldOld;
    await route.fulfill({ response });
  }, { times: 1 });
  await page.goBack();
  await snapshot;
  await expect(hints(page)).toHaveCount(2);
  await page.route('**/api/v1/learning/route', route => route.abort(), { times: 1 });
  releaseSave();
  await expect(localHints(page)).toHaveText(['Promise 与 await 入门']);
  await expect(panel(page).getByRole('alert')).toContainText('刷新失败');
  await expect(hints(page)).toHaveCount(0);
  await panel(page).getByRole('button', { name: '重试' }).click();
  await expect(hints(page)).toHaveText(['Promise 与 await 入门']);
  const late = page.waitForResponse('**/api/v1/knowledge/material-progress');
  releaseOld();
  await (await late).finished();
  await expect(localHints(page)).toHaveText(['Promise 与 await 入门']);
  await expect(panel(page).locator('.next')).toContainText('补齐基础 · JS-04');
});

test('切换到 JS-05 后忽略 JS-04 的迟到记录，学过的基础不追溯短文', async ({ page }) => {
  await prepare(page);
  let release!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  let capture!: () => void;
  const captured = new Promise<void>(resolve => { capture = resolve; });
  await page.route('**/api/v1/knowledge/points', async route => {
    const response = await route.fetch();
    capture();
    await held;
    await route.fulfill({ response });
  }, { times: 1 });
  await page.goto('/knowledge/JS-04');
  await captured;
  await expect(page.locator('.async-pilot')).toContainText('状态未知');
  expect((await page.request.post('/api/v1/learning/points/JS-04/complete')).ok()).toBe(true);
  await page.locator('.async-pilot ol a[href="/knowledge/JS-05"]').click();
  await expect(page).toHaveURL('/knowledge/JS-05');
  const source = page.locator('.async-pilot p').filter({ hasText: 'JS-04 ·' });
  await expect(source).toContainText('已学完');
  const late = page.waitForResponse('**/api/v1/knowledge/points');
  release();
  await (await late).finished();
  await expect(source).toContainText('已学完');
  await expect(localHints(page)).toHaveCount(0);
  await expect(panel(page).locator('.next')).toContainText('JS-05');
  await expect(hints(page)).toHaveCount(0);
  await expect(page.locator('.async-pilot ol li')).toHaveCount(4);
});

test('讲义进度不可用时可读正文，重试后恢复短文标记及原文焦点', async ({ page }) => {
  await prepare(page);
  await page.request.patch('/api/v1' + promises + '/progress', { data: { progressPercent: 81 } });
  await page.route('**/api/v1/knowledge/material-progress', route => route.abort(), { times: 1 });
  await page.goto(lecture);
  await ready(page, lecture);
  const local = page.locator('.async-pilot');
  await expect(local.getByRole('alert')).toContainText('未知');
  const link = page.locator('.markdown-body a[href="' + promises + '"]');
  await expect(link).toBeVisible();
  await expect(link.locator('.material-reading-badge')).toHaveCount(0);
  await local.getByRole('button', { name: '重试' }).click();
  await expect(link.locator('.material-reading-badge')).toHaveText('已看完');
  await expect(localHints(page)).toHaveText(['定时器、事件与稍后执行的回调']);
  await link.evaluate(el => el.scrollIntoView({ block: 'center' }));
  await link.press('Enter');
  await ready(page, promises);
  await page.goBack();
  await ready(page, lecture);
  await expect(link).toBeFocused();
  await expect(link).toBeInViewport();
});

test('较早的进度保存迟到失败，不覆盖已看完反馈和补读建议', async ({ page, browser }) => {
  await prepare(page);
  const endpoint = '**/api/v1' + callbacks + '/progress';
  let release!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  await page.route(endpoint, async route => {
    await held;
    await route.fulfill({ status: 503, json: {} });
  }, { times: 1 });
  const first = page.waitForRequest(endpoint);
  await page.goto(callbacks);
  await ready(page, callbacks);
  await page.locator('.reader-content .markdown-body').evaluate(el => {
    const rect = el.getBoundingClientRect();
    window.scrollBy(0, rect.top + rect.height / 2 - innerHeight);
  });
  expect((await first).postDataJSON().progressPercent).toBeLessThanOrEqual(80);
  await end(page);
  const feedback = page.locator('.reading-save-feedback[aria-live="polite"]');
  await expect(feedback).toContainText('已自动标记为看完');
  const late = page.waitForResponse(res => res.url().endsWith(callbacks + '/progress') && res.status() === 503);
  release();
  await (await late).finished();
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await expect(feedback).toContainText('已自动标记为看完');
  await expect(page.locator('.reading-state')).toHaveAttribute('data-state', 'completed');
  await expect(page.locator('.async-pilot ol a[href="' + callbacks + '"]')).toHaveText('复习短文');
  const result = { browser: browser.version(), viewport: page.viewportSize(), url: page.url(), feedback: await feedback.textContent() };
  await page.locator('.async-pilot ol a[href="' + lecture + '"]').click();
  await ready(page, lecture);
  for (const links of [hints(page), localHints(page)]) await expect(links).toHaveText(['Promise 与 await 入门']);
  if (evidence) await writeFile(join(evidence, 'late-failure.json'), JSON.stringify({
    ...result, lecture: page.url(), personal: await hints(page).allTextContents(), local: await localHints(page).allTextContents(),
  }, null, 2));
});

test('返回原文后保存迟到，刷新失败时撤下旧徽标，重试后恢复', async ({ page }) => {
  await prepare(page);
  await page.goto(promises);
  await ready(page, promises);
  const link = page.locator('.markdown-body a[href="' + callbacks + '"]').first();
  const badge = link.locator('.material-reading-badge');
  await expect(badge).toHaveText('未读');
  let release!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/v1' + callbacks + '/progress', async route => {
    await held;
    await route.continue();
  });
  await link.press('Enter');
  await ready(page, callbacks);
  const pending = page.waitForRequest(req => req.url().endsWith(callbacks + '/progress') && req.postDataJSON().progressPercent > 80);
  await end(page);
  await pending;
  await page.goBack();
  await ready(page, promises);
  await expect(badge).toHaveText('未读');
  await page.route('**/api/v1/knowledge/material-progress', route => route.abort());
  release();
  const local = page.locator('.async-pilot');
  await expect(local.getByRole('alert')).toContainText('未知');
  await expect(link).toBeInViewport();
  if (evidence) await link.locator('..').screenshot({ path: join(evidence, 'refresh-failed.png') });
  await expect(badge).toHaveCount(0);
  await page.unroute('**/api/v1/knowledge/material-progress');
  await local.getByRole('button', { name: '重试' }).click();
  await expect(local.locator('ol a[href="' + callbacks + '"]')).toHaveText('复习短文');
  await expect(badge).toHaveText('已看完');
  await expect(badge).toBeVisible();
  if (evidence) await link.locator('..').screenshot({ path: join(evidence, 'refresh-retried.png') });
});
