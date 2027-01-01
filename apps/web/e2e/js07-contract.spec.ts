import { expect, test } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { openTestDatabase, seedLegacyEvidence } from './legacy-evidence';

const guide = 'js-07-iteration-metaprogramming-resources.md';
const evidence = fileURLToPath(new URL('../../../tmp/js07-pages/', import.meta.url));
for (const width of [1440, 390]) test('异步分页、专项练习、挑战和历史往返 ' + width, async ({ page, browser }) => {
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
  expect((await page.request.post('/api/v1/import/reset-learning-progress', { data: {} })).ok()).toBe(true);
  const legacy = seedLegacyEvidence('JS-07', '7');
  const prefs = await read('/learning/preferences');
  const initial = await progress();
  await page.goto('/knowledge/materials/js-05-promise-errors-async-control-flow.md/js-05#可取消的等待需要处理开始前和结束后的情况');
  await page.getByRole('link', { name: 'JS-07 的异步分页', exact: true }).press('Enter');
  await expect(page.locator('.reader-content h3:focus')).toHaveText('异步迭代把等待也纳入协议');
  await capture('reading');
  const script = (await page.locator('.reader-content pre').filter({ hasText: 'const faults = []' }).textContent())!;
  await page.getByRole('link', { name: '返回详情与练习 →' }).press('Enter');
  await expect(page.getByText('专项选修 · js07-iteration-v1').first()).toBeVisible();
  await page.getByRole('button', { name: '在系统中开始并完成 →' }).click();
  const workspace = page.locator('.practice-workspace');
  await workspace.getByText(/历史练习 · js07-legacy/).click();
  await expect(workspace.getByText('早期练习原答卷')).toBeVisible();
  const code = workspace.getByLabel('练习代码', { exact: true });
  const output = workspace.locator('.execution-output');
  const runs = [];
  for (const flags of [['预取'], ['重复'], ['伪造'], ['预取','重复','伪造'], ['重复','伪造'], ['伪造'], []]) {
    await code.fill(script.replace('faults = []', 'faults = ' + JSON.stringify(flags)));
    await expect(output).toHaveAttribute('data-status', 'NOT_RUN');
    await workspace.getByRole('button', { name: /执行并捕获输出/ }).click();
    await expect(output).toHaveAttribute('data-status', flags.length ? 'ERROR' : 'SUCCESS');
    const actual = JSON.parse((await output.locator('pre').innerText()).split('actual ')[1]!.split('\n')[0]!);
    const twice = flags.includes('重复');
    expect(actual).toEqual([flags.includes('预取') ? '推进 取1 取2 交1,2' : '推进 取1 交1,2', '1,2', 1, 1, 'A',
      twice ? 'A,A' : 'A', twice ? 2 : 1, twice ? 'A,A' : 'A', flags.includes('伪造') ? 'TypeError' : 7]);
    runs.push({ flags, actual });
  }
  await output.scrollIntoViewIfNeeded();
  await capture('practice');
  await code.fill(script + '// 编辑');
  await expect(output).toHaveAttribute('data-status', 'NOT_RUN');
  expect(await progress()).toEqual(initial);
  expect(await read('/learning/preferences')).toEqual(prefs);
  expect((await read('/knowledge/points/JS-07')).learningState).toBe('NOT_STARTED');
  await page.getByRole('button', { name: '我的笔记', exact: true }).click();
  await page.getByLabel('Markdown 原始笔记').fill('关闭通知与实际归还要分开记录。');
  await page.getByRole('button', { name: '我已阅读资料并完成笔记' }).click();
  await expect(page.getByText('已学完 ✓', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: '掌握挑战 可选', exact: true }).click();
  await page.route('**/api/v1/system/ai/status', route => route.fulfill({ json: {
    data: { configured: true, provider: 'deepseek', model: 'preflight-only', connectionOk: true }, meta: { requestId: 'js07-test' },
  } }));
  for (const stage of [1,4]) {
    if (stage === 4) {
      const isolated = openTestDatabase();
      try { isolated.prepare("UPDATE knowledge_points SET mastery_level=3, mastered_at='2026-10-02' WHERE code='JS-07'").run(); }
      finally { isolated.close(); }
      await page.goto('/knowledge/JS-07?tab=mastery');
      await page.getByRole('button', { name: /^M4 稳定掌握/ }).click();
    }
    await page.getByRole('button', { name: '检查并开始这一级挑战 →' }).click();
    await page.getByRole('button', { name: '开始挑战', exact: true }).click();
    await expect(page.locator('.question-card')).toHaveCount(5);
    await expect(page.getByText('已完成 0 / 5', { exact: true })).toBeVisible();
    const question = page.locator('.question-card').nth(2);
    await expect(question).toContainText(stage === 1 ? '禁止预取' : 'iterator.throw');
    const answer = question.getByLabel(/^代码答案：第/);
    const injected = script.replace(/for \(const page of iterator\) \{[^}]+\}/,
      "consume(iterator.next().value); const stop = new Error('stop'); let caught; try { iterator.throw(stop); } catch (error) { caught = error; } if (caught !== stop) throw stop;")
      .replace("'1,2', 1, 1,", "'1,2', 1, 0,");
    expect(injected).toContain('iterator.throw(stop)');
    const baseline = stage === 1 ? script : injected;
    await answer.fill(baseline);
    await question.getByRole('button', { name: /运行本地自检/ }).click();
    await expect(question.locator('.challenge-execution-output')).toContainText('本地自检结果 · 通过');
    await answer.blur();
    await expect(question.getByText('已保存到本地')).toBeVisible();
    await answer.evaluate(el => el.scrollIntoView({ block: 'center' }));
    await capture('M' + stage);
    const status = question.locator('.challenge-execution-output');
    const edited = baseline.trim() + '\n// 修改后须重新运行';
    await page.reload();
    await expect(status).toHaveAttribute('data-status', 'SUCCESS');
    await answer.fill(edited);
    await expect(status).toHaveAttribute('data-status', 'NOT_RUN');
    const saved = page.waitForResponse(r => r.request().method() === 'PUT' && r.request().postDataJSON().answerContent === edited);
    await answer.blur();
    expect((await (await saved).json()).data.deterministicResult).toBeNull();
    await page.reload();
    await expect(answer).toHaveValue(edited);
    await expect(status).toHaveAttribute('data-status', 'NOT_RUN');
    await answer.evaluate(el => el.scrollIntoView({ block: 'center' }));
    await capture('M' + stage + '-edited');
    await question.getByRole('button', { name: /运行本地自检/ }).click();
    await expect(status).toHaveAttribute('data-status', 'SUCCESS');
    for (const entry of await page.locator('.question-card textarea').all()) {
      if (!(await entry.inputValue())) await entry.fill('隔离测试的其他答案');
    }
    await answer.fill(edited + '。');
    // 实际写入所有答案，在锁卷边界模拟失败，以便继续核对重载与重跑。
    await page.route('**/assessments/*/submit', route => route.fulfill({ status: 500,
      json: { error: { code: 'SUBMIT_FAILED', message: '模拟锁卷失败', retryable: false }, meta: { requestId: 'test' } } }), { times: 1 });
    await page.getByRole('button', { name: '提交并查看掌握反馈' }).click();
    await page.getByRole('button', { name: '提交并生成反馈', exact: true }).click();
    await expect(page.getByRole('alert')).toContainText('模拟锁卷失败');
    await expect(status).toHaveAttribute('data-status', 'NOT_RUN');
    await page.reload();
    await expect(answer).toHaveValue(edited + '。');
    await expect(status).toHaveAttribute('data-status', 'NOT_RUN');
    await question.getByRole('button', { name: /运行本地自检/ }).click();
    await expect(status).toHaveAttribute('data-status', 'SUCCESS');
    await expect(answer).toBeEnabled();
    await page.reload();
    await expect(status).toHaveAttribute('data-status', 'SUCCESS');
    await page.getByRole('button', { name: '取消本次挑战' }).click();
    await page.getByRole('dialog').getByRole('button', { name: '确认取消' }).click();
    await expect(page.getByText(/本次掌握挑战已中止/)).toBeVisible();
  }
  const restore = openTestDatabase();
  try { restore.prepare("UPDATE knowledge_points SET mastery_level=0, mastered_at=NULL WHERE code='JS-07'").run(); }
  finally { restore.close(); }
  await page.goto('/assessment/' + legacy);
  await expect(page.getByText(/历史依据限制：此挑战/)).toBeVisible();
  await expect(page.locator('.verdict')).toContainText('未通过 · 保留已有状态');
  for (const text of ['发布前的挑战原题', '旧挑战答案保留', '旧挑战评分反馈保留']) await expect(page.getByText(text, { exact: true })).toBeVisible();
  await capture('history');
  await writeFile(join(evidence, width + '.json'), JSON.stringify({
    browser: browser.version(), viewport: page.viewportSize(), paths, runs, initial, final: await progress(),
  }, null, 2));
});
