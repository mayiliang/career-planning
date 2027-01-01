import { expect, test } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { openTestDatabase } from './legacy-evidence';

const evidence = process.env.FORMULA_EVIDENCE;
const diagram = (label: string) => '```mermaid\nflowchart TD\n A["' + label + '"] --> B[结果]\n```';
const math = diagram(String.raw`$$\frac{x_1^2}{2}$$`);
const original = '单次扩容可能是$O(n)$，摊还为$O(1)$。\n\n' + math;
const revised = [
  original, '$$\\sum_{i=1}^{n} i$$', '```math\n\\frac{n(n+1)}{2}\n```',
  '$$' + Array.from({ length: 60 }, (_, i) => 'x_{' + i + '}').join('+') + '$$',
  '```js\nconst literal = "$x$";\n```', '参见[讲义](/knowledge/CS-01)[^1]', '[^1]: 扩容成本',
].join('\n\n');

for (const width of [1440, 390]) test('旧笔记、图内公式与连续修正 ' + width, async ({ page, browser }) => {
  const viewport = { width, height: width === 390 ? 844 : 1000 };
  await page.setViewportSize(viewport);
  const code = width === 390 ? 'CS-02' : 'CS-01';
  const db = openTestDatabase();
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  const editor = page.getByRole('textbox', { name: 'Markdown 原始笔记' });
  const preview = page.getByLabel('笔记实时预览');
  const node = preview.locator('svg .node math');
  const show = page.getByRole('button', { name: '只预览' });
  const edit = page.getByRole('button', { name: '只编辑' });
  const snapshot = () => ({
    note: db.prepare('SELECT * FROM knowledge_notes WHERE knowledge_point_code=?').get(code),
    versions: db.prepare('SELECT * FROM knowledge_note_versions WHERE note_id=? ORDER BY version_no').all('formula-' + code),
  });
  async function shot(name: string) {
    if (evidence) await page.screenshot({ path: join(evidence, name + width + '.png'), animations: 'disabled' });
  }
  try {
    db.prepare(`INSERT INTO knowledge_notes(id,knowledge_point_code,point_title_snapshot,original_md,created_at,updated_at)
      VALUES(?,?,?,?,'2026-12-01','2026-12-01')`).run('formula-' + code, code, code, original);
    db.prepare(`INSERT INTO knowledge_note_versions(id,note_id,version_no,source,content_md,created_at)
      VALUES(?,?,1,'USER',?,'2026-12-01')`).run('v1-' + code, 'formula-' + code, original);
    const before = snapshot();
    await page.goto('/knowledge/' + code + '?tab=notes');
    const url = page.url();
    await expect(editor).toHaveValue(original);
    await show.press('Enter');
    await expect(show).toBeFocused();
    await expect(node.locator('mfrac')).toBeVisible();
    await expect(node.locator('msubsup')).toBeVisible();
    await expect(node).toContainText('x12');
    await node.evaluate(el => el.scrollIntoView({ block: 'center' }));
    const bounds = await node.evaluate(el => [el, el.closest('.node')!, el.closest('svg')!].map(item => item.getBoundingClientRect().toJSON()));
    const [formula, box, svg] = bounds;
    expect(formula.height).toBeGreaterThan(16);
    for (const parent of [box, svg]) {
      expect(formula.left).toBeGreaterThanOrEqual(parent.left - 1);
      expect(formula.right).toBeLessThanOrEqual(parent.right + 1);
      expect(formula.top).toBeGreaterThanOrEqual(parent.top - 1);
      expect(formula.bottom).toBeLessThanOrEqual(parent.bottom + 1);
    }
    await shot('original');
    await page.waitForTimeout(1300);
    expect(snapshot()).toEqual(before);
    async function change(source: string) {
      await edit.click();
      await editor.fill(source);
      await show.click();
    }
    await change('$\\frac{1}$\n\n```mermaid\nflowchart TD\n A[\n```');
    await expect(preview.locator('.katex-error')).toBeVisible();
    await expect(preview.locator('.mermaid-status')).toContainText('暂时无法绘制');
    await shot('error');
    await change(diagram('$$\\frac{1}$$'));
    await expect(preview.locator('.mermaid-status')).toContainText('KaTeX');
    await change(diagram('旧节点'));
    await expect(preview.locator('svg .node').first()).toContainText('旧节点');
    await edit.click();
    await editor.fill(diagram('中间节点'));
    await editor.fill('切换至纯文本');
    await expect(preview.locator('svg')).toHaveCount(0);
    await editor.fill(revised);
    await show.click();
    await expect(node.locator('mfrac')).toBeVisible();
    await expect(preview.locator('svg')).toHaveCount(1);
    await expect(preview).not.toContainText('旧节点');
    await expect(preview.locator('.katex-error')).toHaveCount(0);
    await expect(preview.locator('p:first-child > .katex')).toHaveCount(2);
    await expect(preview.locator('.katex-display munderover')).toHaveCount(1);
    await expect(preview.locator('.katex-block mfrac')).toHaveCount(1);
    await expect(preview.locator('.code-block .katex')).toHaveCount(0);
    await expect(preview.locator('pre.hljs code')).toHaveText('const literal = "$x$";');
    await expect(preview.locator('pre .katex')).toHaveCount(0);
    await expect(preview.locator('.footnotes')).toContainText('扩容成本');
    await expect(preview.getByRole('link', { name: '讲义' })).toHaveAttribute('href', '/knowledge/CS-01');
    const long = preview.locator('.katex-display').last();
    await long.evaluate(el => el.scrollIntoView({ block: 'center' }));
    expect(await long.evaluate(el => { el.scrollLeft = el.scrollWidth; return el.scrollLeft; })).toBeGreaterThan(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await shot('revised');
    await expect(page.getByText('已自动保存', { exact: true })).toBeVisible();
    const saved = snapshot();
    expect(saved.versions[0]).toEqual(before.versions[0]);
    expect(saved.versions.at(-1)).toMatchObject({ content_md: revised, version_no: saved.versions.length });
    await page.reload();
    await expect(node.locator('mfrac')).toBeVisible();
    await edit.click();
    await expect(editor).toHaveValue(revised);
    expect(snapshot()).toEqual(saved);
    await page.goto('/knowledge/materials/vue-02-ref-reactive-computed-boundaries.md/vue-02');
    const flow = page.locator('.reader-content .mermaid-diagram').first();
    const graph = flow.locator('svg').first();
    await expect(graph).toContainText('读取 visibleItems');
    await expect(page.locator('svg .node math')).toHaveCount(0);
    await graph.evaluate(el => el.scrollIntoView({ block: 'center' }));
    await shot('vue');
    if (width === 390) {
      expect(await flow.evaluate(el => {
        el.scrollLeft = el.scrollWidth;
        return el.scrollWidth - el.clientWidth - el.scrollLeft;
      })).toBeLessThanOrEqual(1);
      await shot('vue-right');
    }
    expect(errors).toEqual([]);
    if (evidence) await writeFile(join(evidence, width + '.json'), JSON.stringify({
      browser: browser.version(), viewport, url, guide: page.url(), bounds, errors,
      versions: [before.versions.length, saved.versions.length], original, revised,
    }, null, 2));
  } finally {
    db.close();
  }
});

for (const [name, source, selector, graph] of [
  ['text', '普通笔记', 'p', false],
  ['inline', '相邻$O(n)$正文', '.katex-html', false],
  ['flow', diagram('输入'), 'svg .node', true],
  ['math', math, 'svg .node math mfrac', true],
  ['legacy', math.replace('flowchart', '%%{init: {"forceLegacyMathML":true}}%%\nflowchart'), 'svg .node .katex-html .mfrac', true],
] as const) test('冷启动资源 ' + name, async ({ page, browser }) => {
  const response = await page.request.put('/api/v1/notes/CS-03', { data: { contentMd: source } });
  expect(response.ok()).toBe(true);
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  await page.goto('/knowledge/CS-03?tab=notes');
  await page.getByRole('button', { name: '只预览' }).click();
  await expect(page.getByLabel('笔记实时预览').locator(selector).first()).toBeVisible();
  const assets = await page.evaluate(async () => {
    await document.fonts.ready;
    return performance.getEntriesByType('resource').map(entry => entry as PerformanceResourceTiming)
      .filter(entry => entry.name.includes('/assets/'))
      .map(entry => [new URL(entry.name).pathname, entry.encodedBodySize, entry.decodedBodySize] as const);
  });
  const names = assets.map(([path]) => path);
  expect(names.some(path => path.includes('/mermaid.core-'))).toBe(graph);
  expect(names.some(path => path.includes('/typescript-'))).toBe(false);
  if (name === 'inline') expect(names.some(path => path.includes('/KaTeX_'))).toBe(true);
  expect(errors).toEqual([]);
  if (evidence) await writeFile(join(evidence, name + '.json'), JSON.stringify({
    browser: browser.version(), viewport: page.viewportSize(), url: page.url(), source, errors, assets,
  }, null, 2));
});
