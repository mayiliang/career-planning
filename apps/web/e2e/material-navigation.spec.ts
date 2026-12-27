import { test, expect, type Page } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { readFileSync, readdirSync } from 'node:fs';
import { AUDITED_PREREQUISITES, FOUNDATION_CODES, FRAMEWORK_CHAINS } from '@career-atlas/shared';
import { openTestDatabase } from './legacy-evidence';

const root = new URL('../../../docs/knowledge/materials/', import.meta.url);
const chapters: { id: string; guide: string; anchor: string }[] = readdirSync(root).filter(name => /^b\d+\.json$/.test(name)).flatMap(name => JSON.parse(readFileSync(new URL(name, root), 'utf8')).chapters);
function href(id: string) {
  const item = chapters.find(c => c.id === id)!;
  return '/knowledge/materials/' + item.guide + '/' + item.anchor;
}
const evidence = process.env.READER_EVIDENCE;
for (const viewport of [{ width: 1440, height: 1000 }, { width: 390, height: 844 }]) {
  test('目录相邻反例 ' + viewport.width, async ({ page, browser }) => {
    test.setTimeout(90000);
    await reset(page, 'UNDECIDED');
    await page.setViewportSize(viewport);
    const records = [];
    for (const [id, neighbor] of Object.entries({ 'REACT-01': 'VUE-01', 'REACT-02': 'VUE-03', 'VUE-04': 'REACT-03', 'REACT-04': 'VUE-05' })) {
      await page.goto(href(id));
      await expect(page.locator('[data-reader-ready]')).toBeVisible();
      await expect(page.locator('.batch-switch [aria-current=true]')).toBeInViewport();
      const launcher = page.locator('.workspace-tools .assistant-launcher');
      await expect(launcher).toBeVisible();
      if (id === 'REACT-01') {
        await launcher.press('Enter');
        await page.getByRole('button', { name: '关闭助手', exact: true }).press('Enter');
        await expect(page.locator('#atlas-ai-panel')).toHaveCount(0);
        await expect(launcher).toBeFocused();
        if (evidence) await page.screenshot({ path: join(evidence, viewport.width + '-tools.png'), animations: 'disabled' });
      }
      const nav = page.locator('.chapter-pagination');
      await expect(nav.locator('a').last()).toHaveAttribute('href', href(neighbor));
      await expect(nav).toHaveAttribute('aria-label', '同组资料浏览');
      await expect(page.locator('.course')).toBeVisible();
      await expect(page.locator('.personal-route')).toContainText('请选择框架方向');
      await expect(page.locator('.course [role=status]')).toHaveCount(0);
      await nav.evaluate(el => el.scrollIntoView({ block: 'center' }));
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      records.push({ id, neighbor, url: page.url(), viewport, browser: browser.version(), links: await nav.innerText() });
      if (evidence) {
        await mkdir(evidence, { recursive: true });
        await page.screenshot({ path: join(evidence, viewport.width + '-' + id + '.png'), animations: 'disabled' });
        await page.locator('.reading-actions').evaluate(el => el.scrollIntoView({ block: 'start' }));
        await page.screenshot({ path: join(evidence, viewport.width + '-' + id + '-route.png'), animations: 'disabled' });
        await writeFile(join(evidence, viewport.width + '.json'), JSON.stringify(records, null, 2));
      }
    }
  });
}

const read = async (page: Page, path: string) => (await (await page.request.get('/api/v1/' + path)).json()).data;
async function reset(page: Page, frameworkChoice: string) {
  expect((await page.request.post('/api/v1/import/reset-learning-progress', { data: {} })).ok()).toBe(true);
  const { revision } = await read(page, 'learning/preferences');
  expect((await page.request.put('/api/v1/learning/preferences', { data: { frameworkChoice, expectedRevision: revision } })).ok()).toBe(true);
}
async function mark(page: Page, code: string, action = 'complete') {
  expect((await page.request.post('/api/v1/learning/points/' + code + '/' + action,
    action === 'defer' ? { data: { reason: '导航测试' } } : {})).ok()).toBe(true);
}
const ready = async (page: Page, code: string) => {
  await expect(page.locator('[data-reader-ready]')).toHaveAttribute('data-material-path', href(code));
  await expect(page.locator('.practice')).toHaveAttribute('href', '/knowledge/' + code);
};
test('全部已审讲义与服务端建议一致，按课程链接走完各方向', async ({ page }) => {
  test.setTimeout(180000);
  const visited = new Set<string>();
  for (const [choice, chain] of Object.entries({ NONE: FOUNDATION_CODES, ...FRAMEWORK_CHAINS })) {
    await reset(page, choice);
    if (choice === 'REACT') for (const code of AUDITED_PREREQUISITES['REACT-01']!) await mark(page, code);
    if (choice === 'VUE') {
      await page.goto(href('WEB-01'));
      await ready(page, 'WEB-01');
      await mark(page, 'WEB-01');
      await page.locator('.course a[href="' + href('VUE-01') + '"]').click();
    } else await page.goto(href(chain[0]!));
    for (const [index, code] of chain.entries()) {
      visited.add(code);
      await ready(page, code);
      const route = await read(page, 'learning/route');
      expect(route.next.code).toBe(code);
      await expect(page.locator('.personal-route .next')).toHaveAttribute('href', '/knowledge/' + code);
      await expect(page.locator('.personal-route .next')).toContainText('继续本篇练习');
      await mark(page, code);
      const next = chain[index + 1];
      if (!next) {
        await expect(page.locator('.course')).toContainText('最后一篇');
        await page.reload();
        await expect(page.locator('.personal-route')).toContainText(choice === 'NONE' ? '已审共同基础已完成' : '已审学习链已完成');
        await expect(page.locator('.personal-route .next')).toHaveCount(0);
        break;
      }
      if (choice !== 'NONE' && AUDITED_PREREQUISITES[next]!.includes('JS-05')) {
        await expect(page.locator('.course')).toContainText('补学 JS-05');
        for (const id of ['JS-01', 'JS-04']) await mark(page, id);
        await page.reload();
        await expect(page.locator('.personal-route .next')).toContainText('补齐基础 · JS-05');
        await page.locator('.course a[href="/knowledge/JS-05"]').click();
        await expect(page.locator('.point-hero h1 code')).toHaveText('JS-05');
        await mark(page, 'JS-05');
        await page.goBack();
        await ready(page, code);
        await expect(page.locator('.personal-route .next')).toHaveAttribute('href', '/knowledge/' + next);
      }
      await page.locator('.course a[href="' + href(next) + '"]').click();
    }
  }
  expect([...visited].sort()).toEqual(Object.keys(AUDITED_PREREQUISITES).sort());
});

test('阅读不写方向或焦点，暂缓、失败重试和迟到结果独立于目录', async ({ page }) => {
  test.setTimeout(90000);
  await reset(page, 'UNDECIDED');
  await page.goto(href('WEB-01'));
  await expect(page.locator('.personal-route')).toContainText('请选择框架方向');
  await expect(page.locator('.course a[href^="/knowledge/materials/"]')).toHaveCount(1);
  await expect(page.locator('.course')).not.toContainText(/REACT|VUE/);
  await reset(page, 'VUE');
  await mark(page, 'WEB-01', 'defer');
  await page.reload();
  await expect(page.locator('.personal-route')).toContainText('所需基础已暂缓');
  await mark(page, 'VUE-01', 'defer');
  await page.reload();
  await expect(page.locator('.personal-route')).toContainText('下一项已暂缓');
  await mark(page, 'REACT-02', 'focus');
  const before = await read(page, 'learning/route');
  const pref = await read(page, 'learning/preferences');
  let release!: () => void;
  const hold = new Promise<void>(resolve => { release = resolve; });
  let finished!: () => void;
  const settled = new Promise<void>(resolve => { finished = resolve; });
  let count = 0;
  await page.route('**/api/v1/learning/route', async route => {
    if (++count === 1) {
      await hold;
      await route.fulfill({ json: { data: { ...before, next: { code: 'JS-01', kind: 'START' } } } }).catch(() => { });
      finished();
    } else if (count === 2) await route.abort();
    else await route.continue();
  });
  await page.reload();
  await expect(page.locator('.personal-route')).toContainText('正在读取个人建议');
  await page.locator('.chapter-pagination .forward').click();
  await ready(page, 'REACT-01');
  await page.locator('.personal-route').getByText('重试').click();
  await expect(page.locator('.personal-route .next')).toContainText('REACT-02');
  release();
  await settled;
  await expect(page.locator('.personal-route .next')).toContainText('REACT-02');
  await expect(page.locator('.personal-route')).toContainText('位于其他方向');
  await page.locator('.personal-route summary').click();
  await page.locator('.chapter-pagination .forward').click();
  await ready(page, 'VUE-01');
  await expect(page.locator('.personal-route .next')).toContainText('REACT-02');
  expect(await read(page, 'learning/preferences')).toEqual(pref);
  expect(await read(page, 'learning/route')).toEqual(before);
  await page.goto(href('JS-07'));
  await ready(page, 'JS-07');
  await expect(page.locator('.personal-route,.course,.chapter-pagination .forward')).toHaveCount(0);
  await page.locator('.back-link').click();
  await expect(page).toHaveURL('/knowledge/JS-07');
});

for (const width of [1440, 390]) test('选读定位与原链接焦点 ' + width, async ({ page }) => {
  test.setTimeout(120000);
  await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
  const progress = async (id: string) => (await read(page, 'knowledge/material-progress')).find((r: { anchor: string }) => r.anchor === id.toLowerCase())?.progressPercent;
  for (const [from, to, label] of [
    ['JS-03', 'JS-02', '访问器'],
    ['JS-03', 'JS-07', '可迭代对象和迭代器的分工'], ['JS-03', 'JS-07', 'Proxy 怎样拦截操作'],
    ['JS-05', 'TS-02', 'TS-02 的状态转换'], ['REACT-04', 'REACT-05', 'REACT-05 的 useSyncExternalStore'],
    ['VUE-05', 'VUE-06', 'VUE-06 的异步组合式函数'],
  ] as const) {
    await page.goto(href(from));
    await ready(page, from);
    const before = await progress(to);
    const link = page.locator('.reader-content').getByRole('link', { name: label, exact: true });
    await link.evaluate(el => el.scrollIntoView({ block: 'center' }));
    await link.press('Enter');
    await ready(page, to);
    await expect(page.locator('.reader-content h3:focus')).toBeInViewport();
    expect(decodeURIComponent(new URL(page.url()).hash.slice(1))).toBe(await page.locator('h3:focus').getAttribute('id'));
    if (to === 'JS-02') {
      await expect(page.locator('.course a[href="' + href('WEB-01') + '"]')).toBeVisible();
    } else {
      await expect(page.locator('.course')).toHaveCount(0);
    }
    if (evidence) await page.screenshot({ path: join(evidence, width + '-' + from + '-' + label + '.png'), animations: 'disabled' });
    await page.getByRole('button', { name: '返回原文位置 ↑' }).press('Enter');
    await ready(page, from);
    await expect(link).toBeFocused();
    await expect(link).toBeInViewport();
    expect(await progress(to)).toBe(before);
    if (to === 'JS-02' && evidence) await page.screenshot({ path: join(evidence, width + '-getter-return.png'), animations: 'disabled' });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test('缺少目标记录时保留正文、目录及当前练习', async ({ page }) => {
  await reset(page, 'NONE');
  await mark(page, 'JS-01');
  const db = openTestDatabase();
  try {
    db.prepare("UPDATE knowledge_points SET code='JS-99' WHERE code='JS-03'").run();
    await page.goto(href('JS-01'));
    await ready(page, 'JS-01');
    expect((await read(page, 'learning/route')).outcome).toBe('DATA_GAP');
    await expect(page.locator('.personal-route')).toContainText('目录记录缺失');
    await expect(page.locator('.personal-route .next,.course a')).toHaveCount(0);
    await expect(page.locator('.course')).toContainText('JS-03 目录缺失');
    await expect(page.locator('.chapter-pagination .forward')).toHaveAttribute('href', href('JS-02'));
    await expect(page.locator('.chapter-pagination a')).toHaveCount(1);
  } finally {
    db.prepare("UPDATE knowledge_points SET code='JS-03' WHERE code='JS-99'").run();
    db.close();
  }
});

test('从定时回调短文接到 Promise、JS-04 和 JS-05', async ({ page }) => {
  test.setTimeout(60000);
  await page.goto('/knowledge/materials/javascript-scheduled-callbacks.md/prejs-04');
  const nav = page.getByRole('navigation', { name: '异步链连续阅读' });
  for (const code of ['prejs-07', 'js-04', 'js-05']) {
    await nav.getByRole('link', { name: /接着读/ }).click();
    await expect(page).toHaveURL(new RegExp('/' + code + '$'));
    await expect(page.locator('.material-hero')).toContainText(code.toUpperCase());
  }
});

test('状态目录失败与重试不替换个人建议', async ({ page }) => {
  await reset(page, 'VUE');
  await page.route('**/api/v1/knowledge/points', route => route.abort(), { times: 1 });
  await page.goto(href('VUE-04'));
  await ready(page, 'VUE-04');
  const course = page.locator('.course');
  const next = page.locator('.personal-route .next');
  await expect(course).toContainText('暂时无法核对学习状态');
  await expect(course).toContainText('状态未知');
  await expect(next).toHaveAttribute('href', '/knowledge/WEB-01');
  await course.getByRole('button', { name: '重试' }).click();
  await expect(course).toContainText('未开始');
  await expect(course).not.toContainText('状态未知');
  await expect(next).toHaveAttribute('href', '/knowledge/WEB-01');
});
