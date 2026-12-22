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
