import { test, expect, type ConsoleMessage, type Page } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { openTestDatabase } from './legacy-evidence';
import { readB01Examples, readMaterialExamples } from '../scripts/learning-material-examples.mjs';
import { createRequire } from 'node:module';

const evidence = process.env.PROXY_EVIDENCE;
const vue = '/knowledge/materials/vue-02-ref-reactive-computed-boundaries.md/vue-02';
const js = '/knowledge/materials/js-07-iteration-metaprogramming-resources.md/js-07';
const model = '/knowledge/materials/js-02-prototype-object-model-this.md/js-02';
const identity = '/knowledge/materials/js-03-types-equality-copy-immutability.md/js-03';
const proxy = 'Proxy 让普通操作经过一个入口';
const reflect = 'Reflect 保留原本的读取关系';
const invariant = '代理必须尊重目标已经固定的事实';
const getter = 'getter 为什么也要关心接收对象';
const back = '返回原文位置 ↑';

async function save(name: string, data: unknown) {
  if (evidence) await writeFile(join(evidence, name + '.json'), JSON.stringify(data, null, 2));
}

async function landing(page: Page, path: string, title: string) {
  await expect(page.locator('[data-reader-ready]')).toHaveAttribute('data-material-path', path);
  const heading = page.locator('.reader-content h3:focus');
  await expect(heading).toHaveText(title);
  await expect(heading).toBeInViewport();
  expect(decodeURIComponent(new URL(page.url()).hash.slice(1))).toBe(await heading.getAttribute('id'));
  await expect(page.locator('.section-visit-note')).toHaveCount(1);
}

for (const width of [1440, 390]) test('从 Vue 逐层查阅与返回 ' + width, async ({ page, browser }) => {
  test.setTimeout(90000);
  const viewport = { width, height: width === 390 ? 844 : 1000 };
  await page.setViewportSize(viewport);
  const requests: unknown[] = [];
  page.on('request', r => {
    if (r.url().includes('progress')) requests.push([r.method(), r.url(), r.postData()]);
  });
  const chain = [];
  const article = page.locator('.reader-content');
  async function shot(name: string) {
    if (evidence) await page.screenshot({ path: join(evidence, name + '-' + width + '.png'), animations: 'disabled' });
  }
  await page.goto(vue);
  for (const [label, path, title] of [
    ['JS-07 的页码实验，验证直接写原对象如何绕过代理', js, proxy], ['Reflect 的接收对象', js, reflect], ['JS-02 的 getter 接收对象', model, getter],
  ] as const) {
    const link = article.getByRole('link', { name: label, exact: true });
    await link.evaluate(el => el.scrollIntoView({ block: 'center' }));
    chain.push({ label, url: page.url(), y: await page.evaluate(() => scrollY) });
    await link.press('Enter');
    await landing(page, path, title);
    await shot(title === proxy ? 'after' : title === reflect ? 'reflect' : 'getter');
    if (title !== proxy) continue;
    await expect(article).toContainText('生成器把暂停位置保存在函数里');
    await expect(page.locator('.toc-rail')).toContainText(invariant);
    const table = article.locator('table').filter({ hasText: '代理写 2' });
    await table.evaluate(el => el.scrollIntoView({ block: 'center' }));
    expect(await table.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await shot('paths');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const block = article.locator('.code-block').filter({ hasText: 'function report(value)' });
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await block.getByRole('button', { name: '复制代码' }).press('Enter');
    await expect(block.getByRole('button', { name: '已复制' })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await block.locator('pre').textContent());
    const offset = await block.locator('pre').evaluate(el => {
      el.scrollLeft = el.scrollWidth;
      return el.scrollLeft;
    });
    if (width === 390) expect(offset).toBeGreaterThan(0);
    await shot('copy');
    const launcher = page.locator('.workspace-tools .assistant-launcher');
    await launcher.press('Enter');
    await page.getByRole('button', { name: '关闭助手', exact: true }).press('Enter');
    await expect(launcher).toBeFocused();
    await expect(page.locator('#atlas-ai-panel')).toHaveCount(0);
  }
  for (const source of [...chain].reverse()) {
    await page.getByRole('button', { name: back }).press('Enter');
    await expect(page).toHaveURL(source.url);
    const link = article.getByRole('link', { name: source.label, exact: true });
    await expect(link).toBeFocused();
    await expect(link).toBeInViewport();
    await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(source.y, -1);
    await shot('return-' + chain.indexOf(source));
  }
  await page.goForward();
  await expect(page).toHaveURL(chain[1]!.url);
  await expect(page.locator('[data-reader-ready]')).toHaveAttribute('data-material-path', js);
  const restored = article.getByRole('link', { name: chain[1]!.label });
  await expect(restored).toBeFocused();
  await expect(restored).toBeInViewport();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(chain[1]!.y, -1);
  await shot('forward');
  await page.goBack();
  await expect(page).toHaveURL(chain[0]!.url);
  await expect(article.getByRole('link', { name: chain[0]!.label })).toBeFocused();
  await save('after-' + width, { viewport, browser: browser.version(), chain, requests });
});

// 分页实验加长了正文，代理入口已越过 80%。用前半篇的两个链接另外验证未完成记录。
for (const [label, title, name, completed] of [
  ['生成器的暂停位置', '生成器把暂停位置保存在函数里', 'same-generator', false],
  ['分页与读取失败', 'next 出错和消费者退出不是一回事', 'same-pages', false],
  ['Reflect 的接收对象', reflect, 'same-reflect', true],
  ['代理的不变量', invariant, 'same-invariant', true],
] as const) {
  test('整篇 JS-07 正文选读后恢复进度保存 · ' + label, async ({ page, browser }) => {
    test.setTimeout(60000);
    const viewport = { width: 1440, height: 1000 };
    await page.setViewportSize(viewport);
    const db = openTestDatabase();
    const progress = () => db.prepare("SELECT * FROM material_reading_progress WHERE anchor='js-07'").get();
    const writes: number[] = [];
    page.on('request', request => {
      if (request.method() === 'PATCH' && request.url().endsWith(js + '/progress')) {
        writes.push(request.postDataJSON().progressPercent);
      }
    });
    const note = page.locator('.section-visit-note');
    const link = page.locator('.reader-content').getByRole('link', { name: label, exact: true });
    const steps: unknown[] = [];
    async function record(step: string) {
      steps.push({ step, url: page.url(), y: await page.evaluate(() => scrollY), notes: await note.count(),
        writes: [...writes], progress: progress() });
      await save(name, { viewport, browser: browser.version(), steps });
    }
    try {
      db.prepare("DELETE FROM material_reading_progress WHERE anchor='js-07'").run();
      await page.goto(js);
      await expect(page.locator('[data-reader-ready]')).toBeVisible();
      await expect(link).toHaveAttribute('href', new RegExp('^' + js + '#'));
      await link.evaluate(el => el.scrollIntoView({ block: 'center' }));
      await expect(page.locator('.reading-save-feedback')).toContainText(completed ? '已自动标记为看完' : '阅读进度已保存到');
      await page.waitForTimeout(800);
      const before = progress();
      const saved = [...writes];
      expect(saved.length).toBeGreaterThan(0);
      expect(before).toMatchObject({
        progress_percent: saved.at(-1), completed: Number(completed), completed_at: completed ? expect.any(String) : null,
      });
      const y = await page.evaluate(() => scrollY);
      await record('整篇保存');
      async function unchanged(step: string) {
        // 等过阅读器的 650 ms 防抖窗口，检查请求和已落库记录。
        await page.waitForTimeout(800);
        await record(step);
        expect(writes).toEqual(saved);
        expect(progress()).toEqual(before);
      }
      async function restored() {
        await expect(page).toHaveURL(js);
        await expect(note).toHaveCount(0);
        await expect(link).toBeFocused();
        await expect(link).toBeInViewport();
        await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(y, -1);
        await unchanged('返回整篇');
      }
      await link.click();
      await expect(page.locator('.reader-content h3:focus')).toHaveText(title);
      await unchanged('正文跳转');
      await landing(page, js, title);
      await expect(page.getByRole('button', { name: back })).toBeVisible();
      if (evidence) await page.screenshot({ path: join(evidence, name + '.png'), animations: 'disabled' });
      await page.goBack();
      await restored();
      await page.goForward();
      await expect(note).toHaveCount(1);
      await expect(page.getByRole('heading', { name: title })).toBeInViewport();
      await page.locator('.material-sheet footer').scrollIntoViewIfNeeded();
      await unchanged('前进后到底');
      await page.reload();
      await landing(page, js, title);
      await page.locator('.material-sheet footer').scrollIntoViewIfNeeded();
      await unchanged('刷新后到底');
      await page.getByRole('button', { name: back }).press('Enter');
      await restored();
      await page.locator('.material-sheet footer').scrollIntoViewIfNeeded();
      await expect(page.locator('.reading-state')).toHaveAttribute('data-state', 'completed');
      if (completed) {
        await unchanged('已看完的整篇到底');
      } else {
        expect(writes.length).toBeGreaterThan(saved.length);
      }
      expect(progress()).toMatchObject({ completed: 1, completed_at: expect.any(String) });
      await record('整篇到底');
    } finally { db.close(); }
  });
}

test('六个入口分别查阅未读、部分和已读讲义，只在主动从头阅读后保存', async ({ page }) => {
  test.setTimeout(150000);
  const db = openTestDatabase();
  const writes: string[] = [];
  page.on('request', r => {
    if (r.url().endsWith(js + '/progress')) writes.push(r.postData()!);
  });
  const progress = () => db.prepare("SELECT * FROM material_reading_progress WHERE anchor='js-07'").all();
  const records = [];
  const snapshot = () => Object.fromEntries(['knowledge_points', 'knowledge_edges', 'knowledge_notes',
    'knowledge_note_versions', 'learning_preferences', 'learning_route_choices', 'learning_practice_attempts',
    'assessment_sessions', 'assessment_questions', 'assessment_results', 'assessment_answers', 'mastery_events',
    'learning_checkins', 'learning_checkin_points'].map(table => [table, db.prepare('SELECT * FROM ' + table).all()]));
  try {
    const initial = snapshot();
    for (const percent of [0, 42, 95]) {
      db.prepare("DELETE FROM material_reading_progress WHERE anchor='js-07'").run();
      if (percent) expect((await page.request.patch('/api/v1' + js + '/progress', { data: { progressPercent: percent } })).ok()).toBe(true);
      const before = progress();
      expect(before).toEqual(percent ? [expect.objectContaining({
        progress_percent: percent, completed: Number(percent > 80),
      })] : []);
      for (const [source, label, title] of [
        ['/knowledge/materials/js-05-promise-errors-async-control-flow.md/js-05#可取消的等待需要处理开始前和结束后的情况',
          'JS-07 的异步分页', '异步迭代把等待也纳入协议'],
        [vue, 'JS-07 的页码实验，验证直接写原对象如何绕过代理', proxy],
        [identity, 'Proxy 怎样拦截操作', proxy],
        [identity, '可迭代对象和迭代器的分工', '可迭代对象和迭代器分工不同'],
        ['/knowledge/materials/js-01-execution-context-scope-closure.md/js-01',
          'JS-07：让资源的打开和关闭待在一起', '让资源的打开和关闭待在一起'], [model, 'JS-07：Reflect 保留原本的读取关系', reflect]] as const) {
        await page.goto(source);
        const link = page.locator('.reader-content').getByRole('link', { name: label, exact: true });
        await link.evaluate(el => el.scrollIntoView({ block: 'center' }));
        await link.press('Enter');
        await landing(page, js, title);
        const url = decodeURI(page.url());
        await page.locator('.material-sheet footer').scrollIntoViewIfNeeded();
        const target = source.includes('js-05-') ? '取消请求和停止消费需要合作' : invariant;
        await page.locator('.toc-rail').getByRole('button', { name: target }).click();
        await landing(page, js, target);
        await page.reload();
        await landing(page, js, target);
        await page.getByRole('button', { name: back }).press('Enter');
        await expect(link).toBeFocused();
        await expect(link).toBeInViewport();
        expect(progress()).toEqual(before);
        expect(writes).toEqual([]);
        records.push({ source, url, before, after: progress() });
      }
    }
    expect(snapshot()).toEqual(initial);
    db.prepare("DELETE FROM material_reading_progress WHERE anchor='js-07'").run();
    await page.goto(js + '#proxy-让普通操作经过一个入口');
    await landing(page, js, proxy);
    await expect(page.getByRole('button', { name: back })).toHaveCount(0);
    await page.getByRole('button', { name: '从头阅读本篇', exact: true }).click();
    await expect(page).toHaveURL(js);
    await page.locator('.material-sheet footer').scrollIntoViewIfNeeded();
    await expect(page.locator('.reading-state')).toHaveAttribute('data-state', 'completed');
    expect(writes.length).toBeGreaterThan(0);
    expect(snapshot()).toEqual(initial);
    await save('progress', { records, preserved: Object.keys(initial), fullReading: progress(), writes });
  } finally { db.close(); }
});

test('从讲义提取三组对照在站内 Worker 重跑，并在 Chrome 执行 Vue 模块', async ({ page, browser }) => {
  test.setTimeout(90000);
  const examples = await readB01Examples();
  const expected = {
    'js07-proxy': ['false', '1 get page', '1 无', '2 set page=2', '3 无', '3 get page'],
    'js07-receiver': ['true false 子对象', 'false true 目标对象', 'true false 子对象'],
    'js07-invariant': ['false false 7 7 7', 'false false 7 99 TypeError', 'true false 7 99 99'],
  };
  await page.goto('/knowledge/JS-02');
  await page.getByRole('button', { name: '在系统中开始并完成 →' }).click();
  const workspace = page.locator('.practice-workspace');
  const output = workspace.locator('.execution-output');
  const runs = [];
  for (const pass of [1, 2]) for (const [id, lines] of Object.entries(expected)) {
    const { code } = examples.find((item: { id: string }) => item.id === id)!;
    await workspace.getByLabel('练习代码', { exact: true }).fill(code);
    await expect(output).toHaveAttribute('data-status', 'NOT_RUN');
    await workspace.getByRole('button', { name: /执行并捕获输出/ }).click();
    await expect(output).toHaveAttribute('data-status', 'SUCCESS');
    const log = (await output.locator('pre').innerText()).trim().replace(/\n\n\[运行耗时 \d+ms\]$/, '').split('\n');
    expect(log).toEqual(lines);
    runs.push({ pass, id, log });
  }
  const require = createRequire(import.meta.url);
  const version = require('vue/package.json').version;
  await page.route('**/vue-browser.js', route => route.fulfill({
    path: require.resolve('vue/dist/vue.esm-browser.prod.js'), contentType: 'text/javascript',
  }));
  const modules = await readMaterialExamples('b04');
  for (const id of ['vue02-proxy', 'vue02-raw-write']) {
    const item = modules.find((example: { id: string }) => example.id === id)!;
    const log: string[] = [];
    const capture = (message: ConsoleMessage) => { if (message.type() === 'log') log.push(message.text()); };
    page.on('console', capture);
    await page.addScriptTag({ type: 'module', content: item.files[0].code.replace("'vue'", "'/vue-browser.js'") });
    await expect.poll(() => log).toEqual(item.expected);
    page.off('console', capture);
    runs.push({ id, log });
  }
  await save('runs', { browser: browser.version(), version, runs });
});
