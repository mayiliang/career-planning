import { expect, test } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { registerComponentJourney } from './component-contract-journey';

registerComponentJourney('JS-02');

test('JS-02 页面按钮与站内 Worker 分开运行，组合故障逐项撤销', async ({ page, browser }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/knowledge/materials/js-02-prototype-object-model-this.md/js-02#追踪五次调用和一次派发');
  await expect(page.locator('[data-reader-ready="true"]')).toBeVisible();
  const article = page.locator('.reader-content');
  const button = await article.locator('pre').filter({ hasText: "document.createElement('button')" }).textContent();
  if (!button) throw new Error('缺少页面按钮实验');
  const message = page.waitForEvent('console', msg => msg.text().startsWith('[[true,'));
  await page.evaluate(button);
  const rows = JSON.parse((await message).text());
  expect(rows).toEqual([[true,true,'Bell'],[false,true,'Ada']]);
  const reader = page.url();
  const source = (await article.locator('pre').filter({ hasText: 'function experiment()' }).textContent())!;
  const patches = await article.locator('.code-block[data-language="diff"] pre').allTextContents();
  expect(patches).toHaveLength(4);
  function patch(script: string, index: number, reverse = false) {
    const [from, to] = patches[index]!.trimEnd().split('\n').map(line => line.slice(1));
    const [before, after] = reverse ? [to!, from!] : [from!, to!];
    expect(script.split(before)).toHaveLength(2);
    return script.replace(before, after);
  }
  const combined = patch(patch(patch(source, 0), 1), 2);
  const two = patch(combined, 0, true);
  const one = patch(two, 1, true);
  const restored = patch(one, 2, true);
  const unbound = patch(source, 3);
  expect(restored).toBe(source);
  expect(patch(unbound, 3, true)).toBe(source);
  await page.goto('/knowledge/JS-02');
  await page.getByRole('button', { name: '在系统中开始并完成 →' }).click();
  const workspace = page.locator('.practice-workspace');
  const output = workspace.locator('.execution-output');
  const runs = [];
  for (const [name, script] of [['combined', combined], ['two', two], ['one', one], ['restored', restored],
    ['unbound', unbound], ['repeat', patch(unbound, 3, true)]] as const) {
    await workspace.getByLabel('练习代码', { exact: true }).fill(script);
    await expect(output).toHaveAttribute('data-status', 'NOT_RUN');
    await workspace.getByRole('button', { name: /执行并捕获输出/ }).click();
    const broken = ['combined','two','one'].includes(name);
    await expect(output).toHaveAttribute('data-status', broken ? 'ERROR' : 'SUCCESS');
    const log = await output.locator('pre').innerText();
    const { actual } = JSON.parse(log.split('\n')[0]!);
    expect(actual.direct).toEqual(name === 'combined' ? ['undefined','TypeError'] : ['user','Ada']);
    expect(actual.rows[4]).toEqual(['combined','two'].includes(name) ? ['other','Lin'] : ['user','Ada']);
    expect(actual.construction.slice(5, 7)).toEqual([!broken,!broken]);
    expect(actual.events).toEqual(name === 'unbound' ? [['target',true,'Bell']] : [['user',true,'Ada']]);
    runs.push({ name, log });
  }
  await writeFile(info.outputPath('faults.json'), JSON.stringify({
    browser: browser.version(), viewport: page.viewportSize(), reader, rows, workspace: page.url(), runs,
  }, null, 2));
});
