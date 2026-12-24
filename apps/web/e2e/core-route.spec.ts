import { expect, test, type Page } from '@playwright/test';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';
import { AUDITED_PREREQUISITES, FRAMEWORK_CHAINS } from '@career-atlas/shared';

const evidence = fileURLToPath(new URL('../../../tmp/core-route-evidence/', import.meta.url));
const api = '/api/v1';
const oldCopy = /求职优先|先 React\/Vue|核心批次|专项路线|当前批次|旧分组阅读进度/;
const guide = '/knowledge/materials/vue-02-ref-reactive-computed-boundaries.md/vue-02';
const heading = '逐个复现四种筛选故障';
async function read(page: Page, path: string) {
  return (await (await page.request.get(api + path)).json()).data;
}
async function reset(page: Page, choice: string) {
  expect((await page.request.post(api + '/import/reset-learning-progress', { data: {} })).ok()).toBeTruthy();
  const pref = await read(page, '/learning/preferences');
  expect((await page.request.put(api + '/learning/preferences', { data: { frameworkChoice: choice, expectedRevision: pref.revision } })).ok()).toBeTruthy();
}
test.beforeEach(async () => { await mkdir(evidence, { recursive: true }); });

for (const width of [1440, 390]) test(`核心路线键盘往返 ${width}`, async ({ page, browser }) => {
  test.setTimeout(90000);
  await reset(page, 'VUE');
  await page.setViewportSize({ width, height: width === 390 ? 844 : 1000 });
  const paths: string[] = [];
  async function capture(name: string) {
    paths.push(decodeURI(page.url()));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: join(evidence, width + '-' + name + '.png'), animations: 'disabled' });
  }
  await page.goto('/knowledge');
  await expect(page.locator('.card-meta').first()).toBeVisible();
  await expect(page.locator('#main-content')).not.toContainText(oldCopy);
  const trigger = page.getByRole('button', { name: /^快速查找/ });
  await trigger.click();
  const input = page.getByRole('combobox', { name: '搜索页面或知识点' });
  for (const term of ['ROUTE', '核心路线', '学习路线']) {
    await input.fill(term);
    await expect(page.getByRole('listbox').getByRole('option', { selected: true })).toContainText('ROUTE');
    await expect(page.getByRole('listbox')).not.toContainText(oldCopy);
  }
  await input.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(input).toHaveCount(0);
  await page.keyboard.press('Control+k');
  await expect(input).toBeFocused();
  await input.fill('学习路线');
  await expect(page.getByRole('listbox').getByRole('option', { selected: true })).toContainText('ROUTE');
  await input.press('Enter');
  await expect(page).toHaveURL('/plan');
  await expect(page.locator('#next .next')).toContainText('WEB-01');
  await expect(page.locator('#structure')).toContainText('类型、相等');
  await expect(page.locator('.route-reference')).not.toContainText(oldCopy);
  await expect(page.locator('.week-summary .current')).toHaveCount(0);
  await expect(page.locator('[data-capability]')).toHaveCount(Object.keys(AUDITED_PREREQUISITES).length);
  await capture('plan');
  await expect(page.locator('#next')).toContainText('VUE-01');
  await expect(page.locator('[data-capability=JS-03]')).toContainText('建议先学 JS-01');
  await expect(page.locator('[data-capability=JS-03] a[href="/knowledge/JS-02"]')).toContainText('对照阅读');
  await expect(page.locator('[data-capability=JS-04] details p a')).toHaveCount(2);
  for (const [code, prerequisites] of Object.entries(AUDITED_PREREQUISITES)) {
    const card = page.locator('[data-capability="' + code + '"]');
    await expect(card.locator('h4 a')).toHaveAttribute('href', '/knowledge/' + code);
    await expect(card.locator('h4')).not.toContainText('查看知识点详情');
    if (!prerequisites.length) continue;
    await card.locator('summary').press('Enter');
    await expect(card.locator('li')).toHaveCount(prerequisites.length);
    for (const id of prerequisites) await expect(card.locator('ul')).toContainText('补学 ' + id);
  }
  const card = page.locator('[data-capability="VUE-02"]');
  const link = card.locator('h4 a');
  await link.focus();
  await link.evaluate(el => el.scrollIntoView({ block: 'center' }));
  await capture('relationship');
  await link.press('Enter');
  await expect(page.locator('.point-hero h1 code')).toHaveText('VUE-02');
  await capture('detail');
  const section = page.getByLabel('学习资料', { exact: true }).getByRole('link', { name: new RegExp('^' + heading) });
  await section.click();
  await expect(page.locator('[data-reader-ready=true]')).toBeVisible();
  await expect(page.locator('.reader-content').getByRole('heading', { name: heading, exact: true })).toBeFocused();
  expect(decodeURI(page.url())).toContain(guide + '#' + heading);
  await capture('section');
  await expect(page.locator('.reader-content .code-block pre').first()).toBeAttached();
  await expect(page.locator('.markdown-body a[href^="https://"]').first()).toHaveAttribute('rel', /noopener/);
  const diagram = page.locator('.mermaid-diagram[data-mermaid-state=ready] svg').first();
  await diagram.scrollIntoViewIfNeeded();
  await capture('diagram');
  if (width === 390) {
    const chart = page.locator('.mermaid-diagram[data-mermaid-state=ready]').first();
    expect(await chart.evaluate(el => {
      el.scrollLeft = el.scrollWidth;
      return el.scrollLeft;
    })).toBeGreaterThan(0);
    await capture('diagram-right');
  }
  if (width === 390) await page.getByRole('button', { name: '打开本页目录' }).click();
  await page.locator('.toc-rail').getByRole('button', { name: heading, exact: true }).press('Enter');
  await expect(page.locator('.reader-content').getByRole('heading', { name: heading, exact: true })).toBeFocused();
  await page.goBack();
  await expect(page.locator('.point-hero h1 code')).toHaveText('VUE-02');
  await page.goBack();
  await expect(link).toBeFocused();
  await expect(link).toBeInViewport();
  await expect(card.locator('ul')).toBeVisible();
  await page.locator('.route-search input').fill('JS-01');
  await expect(page.locator('.week-summary')).toContainText('B01');
  await page.locator('.week-summary').press('Enter');
  await page.locator('.week-points button').evaluate(el => el.scrollIntoView({ block: 'center' }));
  await capture('legacy');
  await page.locator('.week-points button').press('Enter');
  await expect(page.locator('.point-hero h1 code')).toHaveText('JS-01');
  paths.push(page.url());
  await page.goBack();
  await expect(page.locator('.week-points button')).toBeFocused();
  await expect(page.locator('.week-points button')).toBeInViewport();
  await page.locator('.week-summary').press('Enter');
  await expect(page.locator('.week-points')).toHaveCount(0);
  await page.keyboard.press('Control+k');
  await input.fill('VUE-11');
  await expect(page.getByRole('listbox').getByRole('option', { selected: true })).toContainText('VUE-11');
  await expect(page.getByRole('listbox')).not.toContainText(oldCopy);
  await input.press('Enter');
  await expect(page.locator('.point-hero h1 code')).toHaveText('VUE-11');
  paths.push(page.url());
  await writeFile(join(evidence, width + '.json'), JSON.stringify({ browser: browser.version(), viewport: page.viewportSize(), paths }, null, 2));
});

test('目录失败、空响应和路线失败可分别重试，旧组号不拼接讲义地址', async ({ page }) => {
  await reset(page, 'NONE');
  const points = '**/api/v1/knowledge/points';
  const route = '**/api/v1/learning/route';
  await page.route(points, request => request.abort());
  await page.route(route, request => request.abort());
  await page.goto('/plan');
  await expect(page.locator('#structure')).toContainText('状态未知');
  await expect(page.locator('#structure')).not.toContainText('已学完');
  await expect(page.locator('#next [role=alert]')).toBeVisible();
  await page.unroute(route);
  await page.locator('#next [role=alert] button').click();
  await expect(page.locator('#next .next')).toContainText('JS-01');
  await expect(page.locator('#next [role=alert]')).toHaveCount(0);
  await page.unroute(points);
  let empty = true;
  await page.route(points, async request => {
    const response = await request.fetch();
    const json = await response.json();
    if (empty) json.data = { ...json.data, items: [], total: 0 };
    else json.data.items.find((item: {code: string}) => item.code === 'VUE-02').planWeek = 31;
    await request.fulfill({ response, json });
  });
  await page.getByText('重试目录').click();
  await expect(page.locator('.route-reference > [role=alert]')).toContainText('目录为空');
  empty = false;
  await page.getByText('重试目录').click();
  await page.locator('.route-search input').fill('VUE-02');
  await expect(page.locator('.week-summary')).toContainText('B31');
  await page.locator('.week-summary').click();
  await page.locator('.week-points button').click();
  await page.getByLabel('学习资料', { exact: true }).getByRole('link', { name: /中文主讲义/ }).first().click();
  await expect(page).toHaveURL(guide);
  await expect(page.locator('.batch-path')).toContainText('B04');
});

test('服务端建议、真实焦点和 SQLite 记录相互独立', async ({ page }) => {
  test.setTimeout(90000);
  await reset(page, 'UNDECIDED');
  const dir = process.env.CAREER_ATLAS_E2E_DATA_DIR!;
  expect(dir).toContain('/tmp/e2e/career-atlas-e2e-');
  const Database = createRequire(new URL('../../server/package.json', import.meta.url))('better-sqlite3');
  const db = new Database(join(dir, 'career-atlas.db'));
  const tables = ['knowledge_domains', 'knowledge_edges', 'knowledge_points', 'learning_route_choices', 'knowledge_notes', 'knowledge_note_versions',
    'learning_practice_attempts', 'assessment_sessions', 'mastery_events', 'learning_checkins', 'learning_checkin_points', 'material_reading_progress'];
  const snapshot = () => Object.fromEntries(tables.map(table => [table, db.prepare('SELECT * FROM ' + table + ' ORDER BY id').all()]));
  const panel = page.locator('#next');
  const samples: unknown[] = [];
  async function check(outcome: string, code?: string) {
    const route = await read(page, '/learning/route');
    expect(route.outcome).toBe(outcome);
    expect(route.next?.code).toBe(code);
    await expect(panel.locator('select')).toHaveValue(route.frameworkChoice);
    if (code) await expect(panel.locator('.next')).toHaveAttribute('href', '/knowledge/' + code);
    else await expect(panel.locator('.next')).toHaveCount(0);
    samples.push({ choice: route.frameworkChoice, outcome, code, current: route.current?.code, blockers: route.blockers.map((b: {code:string}) => b.code) });
  }
  async function choose(choice: string) {
    await panel.locator('select').selectOption(choice);
    await panel.getByText('保存方向', { exact: true }).click();
    await expect(panel.locator('select')).toBeEnabled();
  }
  // 重置学习状态会保留阅读进度。全套运行时 B01 可能已经读过这篇讲义。
  const readingKey = ['js-03-types-equality-copy-immutability.md', 'js-03'];
  const progress = db.prepare('SELECT * FROM material_reading_progress WHERE guide=? AND anchor=?')
    .bind(...readingKey);
  const existingProgress = progress.get();
  try {
    db.exec(`
      INSERT INTO learning_route_choices (id,source_code,target_code,state,created_at,updated_at) VALUES ('p26','JS-01','JS-03','CHOSEN','2026-01-01T00:00:00.000Z','2026-01-01T00:00:00.000Z');
      INSERT OR IGNORE INTO knowledge_notes (id,knowledge_point_code,point_title_snapshot,original_md,created_at,updated_at) VALUES ('p26','JS-03','隔离样本','测试笔记','2026-01-01T00:00:00.000Z','2026-01-01T00:00:00.000Z');
      INSERT INTO knowledge_note_versions (id,note_id,version_no,source,content_md,created_at) SELECT 'p26',id,99,'ORIGINAL','历史版本','2026-01-01T00:00:00.000Z' FROM knowledge_notes WHERE knowledge_point_code='JS-03';
      INSERT INTO learning_practice_attempts (id,knowledge_point_code,activity_id,created_at,updated_at) VALUES ('p26','JS-03','strict-practice','2026-01-01T00:00:00.000Z','2026-01-01T00:00:00.000Z');
      INSERT INTO assessment_sessions (id,knowledge_point_code,assessment_type,duration_minutes,created_at,updated_at) VALUES ('p26','JS-03','FIRST',30,'2026-01-01T00:00:00.000Z','2026-01-01T00:00:00.000Z');
      INSERT INTO mastery_events (id,knowledge_point_code,action,from_status,to_status,created_at) VALUES ('p26','JS-03','start','NOT_STARTED','LEARNING','2026-01-01T00:00:00.000Z');
      INSERT INTO learning_checkins (id,checkin_date,created_at,updated_at) VALUES ('p26','2026-01-01','2026-01-01T00:00:00.000Z','2026-01-01T00:00:00.000Z');
      INSERT INTO learning_checkin_points (id,checkin_id,knowledge_point_code,created_at) VALUES ('p26','p26','JS-03','2026-01-01T00:00:00.000Z');
      UPDATE knowledge_points SET learning_state='LEARNED',mastery_level=3 WHERE code='JS-02';
      UPDATE knowledge_points SET learning_state='DEFERRED' WHERE code='JS-07';
    `);
    if (!existingProgress) {
      db.prepare(`INSERT INTO material_reading_progress (id,guide,anchor,progress_percent,created_at,updated_at)
        VALUES ('p26',?,?,45,'2026-01-01T00:00:00.000Z','2026-01-01T00:00:00.000Z')`)
        .run(...readingKey);
    }
    expect(progress.get()).toEqual(existingProgress ?? expect.objectContaining({ id: 'p26', progress_percent: 45 }));
    const before = snapshot();
    const pref = await read(page, '/learning/preferences');
    for (let pass = 0; pass < 2; pass++) {
      expect((await page.request.post(api + '/import/execute')).ok()).toBeTruthy();
      expect(snapshot()).toEqual(before);
    }
    await page.goto('/plan');
    await expect(panel).toContainText('请选择框架方向');
    await check('CHOOSE_FRAMEWORK');
    await page.locator('[data-capability=REACT-01] summary').click();
    await page.locator('.route-search input').fill('JS-02');
    await expect(page.locator('.week-summary')).toContainText('已学完 1 项');
    await page.locator('.week-summary').click();
    await expect(page.locator('.week-points button')).toContainText('已学完 · M3');
    await page.locator('.week-summary').click();
    await page.locator('.route-search input').fill('JS-03');
    await expect(page.locator('.week-summary')).toContainText('已学完 0 项');
    await page.locator('.week-summary').click();
    await page.locator('.week-points button').click();
    await expect(page.locator('.point-hero h1 code')).toHaveText('JS-03');
    await page.goBack();
    await expect(panel).toContainText('请选择框架方向');
    expect(snapshot()).toEqual(before);
    expect(await read(page, '/learning/preferences')).toEqual(pref);
    await choose('NONE');
    await check('STEP', 'JS-01');
    expect(snapshot()).toEqual(before);
    expect(await read(page, '/learning/preferences')).toMatchObject({ frameworkChoice: 'NONE', revision: pref.revision + 1 });
    await page.request.post(api + '/learning/points/JS-01/complete');
    await page.goto('/plan');
    await check('STEP', 'JS-03');
    await choose('REACT');
    await check('STEP', 'JS-03');
    await choose('VUE');
    await check('STEP', 'WEB-01');
    await page.request.post(api + '/learning/points/REACT-03/focus');
    await page.reload();
    await check('STEP', 'REACT-03');
    await expect(panel).toContainText('位于其他方向');
    await page.locator('.route-search input').clear();
    const focus = await read(page, '/knowledge/points/REACT-03');
    await expect(page.locator('.week-summary .current')).toHaveCount(1);
    await expect(page.locator('.week-summary .current')).toContainText('B' + String(focus.planWeek).padStart(2, '0'));
    const graphSamples = [];
    for (const choice of ['UNDECIDED', 'NONE', 'REACT', 'VUE']) {
      const current = await read(page, '/learning/preferences');
      expect((await page.request.put(api + '/learning/preferences', {
        data: { frameworkChoice: choice, expectedRevision: current.revision },
      })).ok()).toBeTruthy();
      const preference = await read(page, '/learning/preferences');
      const route = await read(page, '/learning/route');
      const records = snapshot();
      await page.goto('/knowledge/graph');
      const target = choice === 'VUE' ? 'REACT-01' : 'VUE-01';
      const inspector = page.locator('.graph-inspector');
      await inspector.getByRole('button', { name: new RegExp(target) }).click();
      await expect(inspector.locator('section').first().locator('article')).toHaveCount(target === 'VUE-01' ? 1 : 3);
      const web = inspector.getByRole('button', { name: /WEB-01/ });
      await inspector.locator('summary').first().click();
      await web.focus();
      await page.keyboard.press('Control+Shift+a');
      await expect(page.locator('#atlas-ai-panel textarea')).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(web).toBeFocused();
      await web.click();
      await expect(inspector.locator(':scope > strong')).toContainText('WEB-01');
      await page.goBack();
      await expect(web).toBeFocused();
      await expect(inspector.locator('details[open]')).toHaveCount(1);
      expect(snapshot()).toEqual(records);
      expect(await read(page, '/learning/preferences')).toEqual(preference);
      expect(await read(page, '/learning/route')).toEqual(route);
      graphSamples.push({ choice, target, revision: preference.revision, focus: route.current.code, next: route.next.code });
    }
    await writeFile(join(evidence, 'graph-states.json'), JSON.stringify({ graphSamples,
      rows: Object.fromEntries(tables.map(table => [table, before[table].length])) }, null, 2));
    await page.goto('/plan');
    await page.request.post(api + '/learning/points/REACT-03/complete');
    await page.request.post(api + '/learning/points/WEB-01/defer', { data: { reason: '隔离样本' } });
    await page.reload();
    await expect(panel).toContainText('所需基础已暂缓');
    await check('PAUSED_PREREQUISITE');
    db.prepare("UPDATE knowledge_points SET code='WEB-26' WHERE code='WEB-01'").run();
    try {
      await page.reload();
      await expect(panel).toContainText('目录记录缺失');
      await check('DATA_GAP');
    } finally { db.prepare("UPDATE knowledge_points SET code='WEB-01' WHERE code='WEB-26'").run(); }
    for (const code of FRAMEWORK_CHAINS.VUE) await page.request.post(api + '/learning/points/' + code + '/complete');
    await page.reload();
    await expect(panel).toContainText('已审学习链已完成');
    await check('AUDITED_CHAIN_COMPLETE');
    await writeFile(join(evidence, 'states.json'), JSON.stringify({ samples, reusedReadingProgress: Boolean(existingProgress), comparedRows: Object.fromEntries(tables.map(table => [table, before[table].length])), unchangedAfterBrowse: true, onlyPreferenceChangedAfterSave: true }, null, 2));
  } finally {
    for (const table of [...tables].reverse()) {
      if (!['knowledge_domains', 'knowledge_edges', 'knowledge_points'].includes(table)) db.prepare("DELETE FROM " + table + " WHERE id='p26'").run();
    }
    const remainingProgress = progress.get();
    db.close();
    await reset(page, 'UNDECIDED');
    expect(remainingProgress).toEqual(existingProgress);
  }
});
