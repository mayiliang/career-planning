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
const ready = (page: Page) => expect(page.locator('[data-reader-ready]')).toBeVisible();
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
      await ready(page);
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
    for (const path of [callbacks, promises]) await expect(page.locator('.async-pilot p a[href="' + path + '"]')).toBeVisible();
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
  release();
  await expect(hints(page)).toHaveText(['定时器、事件与稍后执行的回调']);
  await expect(select).toHaveValue('VUE');
  expect((await routeData(page)).frameworkChoice).toBe('NONE');
});
