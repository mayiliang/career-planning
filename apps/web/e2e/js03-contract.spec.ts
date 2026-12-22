import { expect, test } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { registerComponentJourney } from './component-contract-journey';

registerComponentJourney('JS-03');

test('JS-03 窄屏可查看预测末列，组合故障能逐个撤销', async ({ page, browser }, testInfo) => {
  const evidence = testInfo.outputPath('evidence');
  await mkdir(evidence, { recursive: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/knowledge/materials/js-03-types-equality-copy-immutability.md/js-03#先预测十五次比较');
  await expect(page.locator('[data-reader-ready="true"]')).toBeVisible();
  const article = page.locator('.reader-content');
  const table = article.locator('table').first();
  await table.locator('th').first().scrollIntoViewIfNeeded();
  const scroll = await table.evaluate(el => {
    el.scrollLeft = el.scrollWidth;
    return el.scrollLeft;
  });
  expect(scroll).toBeGreaterThan(0);
  await expect(table.getByRole('columnheader', { name: '原因' })).toBeInViewport();
  await page.screenshot({ path: join(evidence, 'prediction-end.png') });
  const source = (await article.locator('pre').filter({ hasText: 'function experiment()' }).textContent())!;
  const patches = await article.locator('.code-block[data-language="diff"] pre').allTextContents();
  expect(patches).toHaveLength(4);
  function patch(script: string, index: number, undo = false) {
    const lines = patches[index]!.split('\n');
    const [before, after] = (undo ? ['+', '-'] : ['-', '+']).map(sign =>
      lines.filter(line => line.startsWith(sign)).map(line => line.slice(1)).join('\n'));
    expect(script.split(before!)).toHaveLength(2);
    return script.replace(before!, after!);
  }
  const combined = patch(patch(source, 1), 2);
  const remaining = patch(combined, 2, true);
  const restored = patch(remaining, 1, true);
  expect(restored).toBe(source);
  const reader = page.url();
  await page.goto('/knowledge/JS-03');
  await page.getByRole('button', { name: '在系统中开始并完成 →' }).click();
  const workspace = page.locator('.practice-workspace');
  const output = workspace.locator('.execution-output');
  const runs = [];
  for (const [name, script] of [['array', patch(source, 0)], ['combined', combined], ['remaining', remaining], ['restored', restored]] as const) {
    await workspace.getByLabel('练习代码', { exact: true }).fill(script);
    await expect(output).toHaveAttribute('data-status', 'NOT_RUN');
    await workspace.getByRole('button', { name: /执行并捕获输出/ }).click();
    await expect(output).toHaveAttribute('data-status', name === 'restored' ? 'SUCCESS' : 'ERROR');
    const log = await output.locator('pre').innerText();
    const { actual } = JSON.parse(log.split('\n')[0]!);
    const leaked = name === 'combined' || name === 'remaining';
    expect(actual).toMatchObject({
      error: name === 'combined' ? 'TypeError' : '', isolated: !leaked,
      beforeB: [1,1,1], afterB: leaked ? [2,2,2] : [1,1,1],
      array: name !== 'array', original: name === 'array' ? [2,4] : [1,4],
    });
    runs.push({ name, log });
  }
  await writeFile(join(evidence, 'faults.json'), JSON.stringify({
    browser: browser.version(), viewport: page.viewportSize(), reader, scroll, workspace: page.url(), runs,
  }, null, 2));
});

test('JS-03 编辑即撤下通过状态，迟到的语义通过不会触发完成通知', async ({ page, browser }, testInfo) => {
  // 模拟取消已来不及的传输，确保旧 done 真正到达页面，不能只靠断开请求。
  await page.addInitScript(() => {
    const validationSignals = new WeakSet<AbortSignal>();
    const originalFetch = window.fetch;
    window.fetch = (url, options) => {
      if (String(url).endsWith('/validate/stream') && options?.signal) validationSignals.add(options.signal);
      return originalFetch(url, options);
    };
    const abort = AbortController.prototype.abort;
    AbortController.prototype.abort = function(reason) {
      if (!validationSignals.has(this.signal)) abort.call(this, reason);
    };
  });
  let release!: () => void;
  const delayed = new Promise<void>(resolve => { release = resolve; });
  let count = 0;
  await page.route('**/JS-03/practice-attempts/*/validate/stream', async route => {
    const request = route.request();
    const index = ++count;
    if (index === 1) await delayed;
    const validation = { mode: 'AI', validationLevel: 'SEMANTIC', passed: true,
      summary: '模拟通过 ' + index, checks: [], nextAction: '核对当前版本' };
    const attempt = { id: 'sample', knowledgePointCode: 'JS-03',
      activityId: decodeURIComponent(request.url().split('/').at(-3)!), ...request.postDataJSON(),
      status: 'COMPLETED', createdAt: 'sample', updatedAt: 'sample', validation, validationJson: JSON.stringify(validation) };
    await route.fulfill({ contentType: 'text/event-stream', body: 'event: done\ndata: ' + JSON.stringify({ attempt }) + '\n\n' });
  });
  await page.goto('/knowledge/JS-03');
  await page.getByRole('button', { name: '在系统中开始并完成 →' }).click();
  const workspace = page.locator('.practice-workspace');
  const code = workspace.getByLabel('练习代码', { exact: true });
  const explanation = workspace.locator('.submission-editor textarea');
  const submit = workspace.getByRole('button', { name: '提交并验证' });
  const notice = page.locator('.notice').filter({ hasText: '练习已验证并保存' });
  const badge = workspace.locator('.workspace-header > span');
  async function expectDraft() {
    await expect(badge).toHaveAttribute('data-status', 'DRAFT');
    await expect(workspace.locator('.validation-rail .done, .validation-result, .error')).toHaveCount(0);
    await expect(notice).toHaveCount(0);
  }
  await code.fill('console.log(1)');
  await workspace.getByRole('button', { name: /执行并捕获输出/ }).click();
  await expect(workspace.locator('.execution-output')).toHaveAttribute('data-status', 'SUCCESS');
  await submit.click();
  await expect.poll(() => count).toBe(1);
  await explanation.fill('更新说明，不改变已执行代码');
  const response = page.waitForResponse(r => r.url().endsWith('/validate/stream'));
  release();
  expect(await (await response).finished()).toBeNull();
  await expectDraft();
  await expect(workspace.locator('.execution-output')).toHaveAttribute('data-status', 'SUCCESS');
  for (const editor of [explanation, code]) {
    await submit.click();
    await expect(badge).toHaveText('完全通过');
    await expect(notice).toBeVisible();
    await expect(workspace.locator('.validation-result')).toContainText('模拟通过 ' + count);
    await editor.fill((await editor.inputValue()) + '\n// 修改');
    await expectDraft();
  }
  await expect(workspace.locator('.execution-output')).toHaveAttribute('data-status', 'NOT_RUN');
  await workspace.locator('.validation-rail').scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath('edited-draft.png') });
  await writeFile(testInfo.outputPath('review.json'), JSON.stringify({
    browser: browser.version(), viewport: page.viewportSize(), url: page.url(), responses: count,
    status: await badge.getAttribute('data-status'), completedSteps: await workspace.locator('.validation-rail .done').count(),
  }, null, 2));
});
