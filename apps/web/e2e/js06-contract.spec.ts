import { expect, test } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { openTestDatabase, seedLegacyEvidence } from './legacy-evidence';

const guide = 'js-06-es-modules-module-boundaries.md';
const material = '/knowledge/materials/' + guide + '/js-06';
const evidence = fileURLToPath(new URL('../../../tmp/js06-pages/', import.meta.url));
const lab = '组合实验修好资料卡的模块边界';
const start = '用两个文件建立公开入口';

for (const width of [1440, 390]) test('模块实验、框架选读和历史往返 ' + width, async ({ page, browser }) => {
  test.setTimeout(100000);
  await mkdir(evidence, { recursive: true });
  await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
  const paths: Record<string, string> = {};
  const read = async (path: string) => (await (await page.request.get('/api/v1' + path)).json()).data;
  const progress = async () => (await read('/knowledge/material-progress')).find((item: {guide:string}) => item.guide === guide)?.progressPercent;
  const capture = async (name: string) => {
    await expect(page.locator('.route-enter-active')).toHaveCount(0);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    paths[name] = decodeURI(page.url());
    await page.screenshot({ path: join(evidence, width + '-' + name + '.png'), animations: 'disabled' });
  };
  const heading = (name: string) => page.locator('.reader-content').getByRole('heading', { name, exact: true });
  const toc = async (name: string) => {
    if (width === 390) await page.getByRole('button', { name: '打开本页目录' }).click();
    await page.locator('.toc-rail').getByRole('button', { name, exact: true }).press('Enter');
    await expect(heading(name)).toBeFocused();
    await expect(heading(name)).toBeInViewport();
  };
  expect((await page.request.post('/api/v1/import/reset-learning-progress', { data: {} })).ok()).toBe(true);
  const prefs = await read('/learning/preferences');
  expect((await page.request.put('/api/v1/learning/preferences', { data: { frameworkChoice: 'NONE', expectedRevision: prefs.revision } })).ok()).toBe(true);
  const db = openTestDatabase();
  try { db.prepare('DELETE FROM material_reading_progress WHERE guide=?').run(guide); }
  finally { db.close(); }
  const legacy = seedLegacyEvidence('JS-06', 'b');
  expect((await page.request.patch('/api/v1' + material + '/progress', { data: { progressPercent: 31 } })).ok()).toBe(true);
  const inspector = page.locator('.graph-inspector');
  await page.goto('/knowledge/graph');
  await inspector.getByRole('button', { name: /^JS-06/ }).press('Enter');
  await expect(inspector.locator('section').first()).toContainText('动态导入返回 Promise');
  for (const code of ['JS-05', 'REACT-01', 'VUE-01']) {
    const optional = code !== 'JS-05';
    const group = inspector.locator('section').nth(optional ? 2 : 0);
    const jump = group.getByRole('button', { name: new RegExp('^' + code) });
    if (optional) await expect(group).toContainText('推荐补读静态模块导入');
    await jump.press('Enter');
    await expect(inspector.locator(':scope > strong')).toContainText(code);
    await expect(inspector.locator('section').nth(optional ? 2 : 1)).toContainText('JS-06');
    if (optional) await expect(inspector.locator('section').first()).not.toContainText('JS-06');
    await page.goBack();
    await expect(jump).toBeFocused();
    await expect(jump).toBeInViewport();
    await capture('graph-' + code);
    if (!optional) continue;
    await page.goto('/knowledge/' + code);
    await page.getByLabel('框架入口基础').getByRole('link', { name: '阅读讲义' }).press('Enter');
    const link = page.locator('.reader-content').getByRole('link', { name: /^JS-06 模块边界/ });
    await link.press('Enter');
    await expect(heading(start)).toBeFocused();
    await capture('static-' + code);
    await toc('返回框架入口');
    const back = page.locator('.reader-content a[href*="/' + code.toLowerCase() + '-"]').first();
    expect(decodeURI((await back.getAttribute('href'))!)).toContain('#学习前先确认');
    await back.press('Enter');
    await expect(heading('学习前先确认')).toBeFocused();
    await expect(link).toBeInViewport();
    await capture('return-' + code);
    expect(await progress()).toBe(31);
    await page.goto('/knowledge/graph');
    await inspector.getByRole('button', { name: /^JS-06/ }).press('Enter');
  }
  for (const id of ['JS-01','JS-03','JS-02','WEB-01','JS-04','JS-05']) {
    expect((await page.request.post('/api/v1/learning/points/' + id + '/complete')).ok()).toBe(true);
  }
  await page.goto('/plan');
  await expect(page.locator('#next .next')).toContainText('JS-06');
  const card = page.locator('[data-capability="JS-06"]');
  await card.locator('summary').press('Enter');
  await expect(card.locator('li')).toHaveCount(1);
  await card.locator('summary').evaluate(el => el.scrollIntoView({ block: 'center' }));
  await capture('plan');
  await card.getByRole('link', { name: /补学 JS-05/ }).press('Enter');
  await expect(page.locator('.point-hero h1 code')).toHaveText('JS-05');
  const next = page.getByRole('region', { name: '我的下一步' }).locator('a.next');
  await expect(next).toContainText('JS-06');
  await next.press('Enter');
  await expect(page.locator('.assessment-readiness')).toContainText('js06-modules-v1');
  await capture('detail');
  const section = page.locator('.material-reader').getByRole('link', { name: new RegExp('^' + lab) });
  await section.press('Enter');
  await expect(heading(lab)).toBeFocused();
  await expect(page.locator('.reader-content')).toContainText('progress.mjs');
  await capture('lab');
  const reader = page.locator('.reader-content');
  const blocks = reader.locator('.code-block pre');
  const index = await blocks.evaluateAll(els => els.reduce((best, el, i) => el.scrollWidth > els[best].scrollWidth ? i : best, 0));
  const block = blocks.nth(index);
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
  await block.locator('..').getByRole('button', { name: '复制代码' }).press('Enter');
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(await block.textContent());
  await block.scrollIntoViewIfNeeded();
  const scroll = await block.evaluate(el => { el.scrollLeft = el.scrollWidth; return el.scrollLeft; });
  if (width === 390) expect(scroll).toBeGreaterThan(0);
  await capture('code');
  await toc('逐项修复并复测组合故障');
  const graph = reader.locator('pre').filter({ hasText: 'progress → rules → base' });
  await expect(graph).toBeInViewport();
  expect(await graph.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
  await capture('diagram');
  await expect(reader.locator('a[href^="https://"]').first()).toHaveAttribute('rel', /noopener/);
  await page.getByRole('button', { name: '返回上一页 →' }).click();
  await expect(section).toBeInViewport();
  expect(await progress()).toBe(31);
  await page.locator('.material-reader a[href="' + material + '"]').press('Enter');
  await expect(page.locator('[data-reader-ready=true]')).toBeVisible();
  await page.locator('.material-sheet footer').scrollIntoViewIfNeeded();
  await expect.poll(progress).toBeGreaterThanOrEqual(80);
  await page.getByRole('link', { name: '返回详情与练习 →' }).press('Enter');
  await page.locator('.practice-entry').click();
  const workspace = page.locator('.practice-workspace');
  await expect(workspace).toContainText('分文件源码');
  await expect(workspace.locator('.code-lab')).not.toContainText(/Worker|React|Vue|隔离脚本/);
  await expect(workspace.locator('.source-contract')).not.toContainText('只删除图表目标模块');
  await workspace.getByText(/历史练习 · framework-foundation-legacy/).click();
  await expect(workspace.getByText('早期练习原答卷')).toBeVisible();
  await capture('legacy');
  const draft = "// chart.mjs\nexport const label = '图表已显示';";
  await workspace.getByLabel('练习代码').fill(draft);
  await workspace.getByLabel('实现说明与验证记录').fill('# 固定输入\n图表加载成功，待核对拒绝分支。');
  await workspace.getByRole('button', { name: '保存草稿' }).click();
  await expect(workspace).toContainText('练习草稿、代码和执行输出已经保存');
  await workspace.locator('.code-lab').scrollIntoViewIfNeeded();
  await capture('practice');
  expect((await read('/knowledge/points/JS-06')).learningState).toBe('NOT_STARTED');
  await page.getByRole('button', { name: '我的笔记', exact: true }).click();
  await page.getByLabel('Markdown 原始笔记').fill('读取 ready 前先确认导出方是否已完成初始化。');
  await page.getByRole('button', { name: '我已阅读资料并完成笔记' }).click();
  await expect(page.getByText('已学完 ✓', { exact: true })).toBeVisible();
  expect((await read('/learning/route')).outcome).toBe('NO_RECOMMENDATION');
  await page.getByRole('button', { name: '掌握挑战 可选', exact: true }).click();
  await page.route('**/api/v1/system/ai/status', route => route.fulfill({ json: {
    data: { configured: true, provider: 'deepseek', model: 'preflight-only', connectionOk: true }, meta: { requestId: 'js06-test' },
  } }));
  for (const stage of [1,4]) {
    if (stage === 4) {
      const isolated = openTestDatabase();
      try { isolated.prepare("UPDATE knowledge_points SET mastery_level=3, mastered_at='2026-10-02' WHERE code='JS-06'").run(); }
      finally { isolated.close(); }
      await page.goto('/knowledge/JS-06?tab=mastery');
      await page.getByRole('button', { name: /^M4 稳定掌握/ }).click();
    }
    await page.getByRole('button', { name: '检查并开始这一级挑战 →' }).click();
    await page.getByRole('button', { name: '开始挑战', exact: true }).click();
    await expect(page.locator('.question-card')).toHaveCount(5);
    await expect(page.getByText('已完成 0 / 5', { exact: true })).toBeVisible();
    const question = page.locator('.question-card').nth(2);
    await expect(question).toContainText('分文件源码与运行证据');
    await expect(question).not.toContainText(/Worker|React 工程|Vue 工程/);
    if (stage === 4) await expect(question).toContainText('chart.mjs');
    const answer = question.getByLabel(/^代码答案：第/);
    await answer.fill(stage === 1 ? draft : "// main.mjs（保留）\nconst loadChart = () => import('./chart.mjs');\n// 仅删除 chart.mjs");
    await answer.blur();
    await expect(question.getByText('已保存到本地')).toBeVisible();
    await answer.evaluate(el => el.scrollIntoView({ block: 'center' }));
    await capture('M' + stage);
    await page.getByRole('button', { name: '取消本次挑战' }).click();
    await page.getByRole('dialog').getByRole('button', { name: '确认取消' }).click();
    await expect(page.getByText(/本次掌握挑战已中止/)).toBeVisible();
  }
  const restore = openTestDatabase();
  try { restore.prepare("UPDATE knowledge_points SET mastery_level=0, mastered_at=NULL WHERE code='JS-06'").run(); }
  finally { restore.close(); }
  await page.goto('/assessment/' + legacy);
  await expect(page.getByText(/历史依据限制：此挑战/)).toBeVisible();
  await expect(page.locator('.verdict')).toContainText('未通过 · 保留已有状态');
  for (const text of ['发布前的挑战原题', '旧挑战答案保留', '旧挑战评分反馈保留']) await expect(page.getByText(text, { exact: true })).toBeVisible();
  await capture('history');
  await writeFile(join(evidence, width + '.json'), JSON.stringify({
    browser: browser.version(), viewport: page.viewportSize(), paths, scroll, sectionProgress: 31, normalProgress: await progress(),
  }, null, 2));
});
