import { expect, test, type Page } from '@playwright/test';

import { expectMaterialPronunciations, playFirstPronunciation } from './helpers/pronunciation';

async function mockAIReady(page: Page) {
  await page.route('**/api/v1/system/ai/status', async (route) => {
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        data: { configured: true, provider: 'deepseek', model: 'e2e-model', connectionOk: true },
        meta: { requestId: 'e2e-ai-ready' },
      }),
    });
  });
}

test.describe.serial('核心使用体验', () => {
  test('知识脑图展示完整能力体系并可逐层展开', async ({ page }) => {
    await page.goto('/knowledge/map');
    await expect(page.getByRole('heading', { name: '把知识连成一张图' })).toBeVisible();
    await expect(page.locator('.map-stats')).toContainText('223');
    await expect(page.locator('.map-stats')).toContainText('7');
    await expect(page.locator('.group-branch')).toHaveCount(7);

    const aiDomain = page.getByRole('button', { name: /12 AI 原生前端与模型应用工程/ });
    await aiDomain.click();
    await expect(page.getByRole('button', { name: /AIAPP-01/ })).toBeVisible();
  });

  test('首次进入直接给出可完成、可验收的具体学习任务', async ({ page }) => {
    const reset = await page.request.post('/api/v1/import/reset-learning-progress', { data: {} });
    expect(reset.ok()).toBe(true);
    await page.goto('/');
    const personal = page.getByRole('region', { name: '我的下一步', exact: true });
    await personal.getByLabel('框架方向').selectOption('NONE');
    await personal.getByRole('button', { name: '保存方向', exact: true }).click();
    const firstStep = page.locator('.empty-current');
    await expect(firstStep).toContainText('FIRST CONCRETE STEP');
    await expect(firstStep).toContainText('JS-01');
    await expect(firstStep).toContainText('先完成：');
    await expect(firstStep).toContainText('固定输入');
    await expect(firstStep).toContainText('交付结果');
    await expect(firstStep).toContainText('完成判定');
    await expect(page.getByRole('button', { name: '开始这项具体任务 →' })).toBeVisible();
  });

  test('资料学习、笔记和掌握状态彼此独立', async ({ page }) => {
    await page.goto('/knowledge/AIAPP-01');
    await expect(page.getByText('AIAPP-01', { exact: true }).first()).toBeVisible();
    const localResource = page.locator('.markdown-content a[href^="/knowledge/materials/"]').first();
    await expect(localResource).toBeVisible();
    await expect(localResource).toHaveAttribute('href', '/knowledge/materials/aiapp-01-model-interface-instructions-context-boundaries.md/aiapp-01');
    await expect(localResource).not.toHaveAttribute('target', '_blank');
    const externalResource = page.locator('.markdown-content a[href^="https://"]').first();
    await expect(externalResource).toBeVisible();
    await expect(externalResource).toHaveAttribute('target', '_blank');
    await expect(externalResource).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(page.getByText('推荐学习方式', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: '学完资料后，可以这样练' })).toBeVisible();
    await expect(page.getByRole('button', { name: '在系统中开始并完成 →' }).first()).toBeVisible();
    await expect(page.getByText(/不再用没有入口的“项目时间”占位/)).toBeVisible();
    const panelWidths = await page.locator('.materials-layout > .content-card').evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().width)));
    expect(Math.abs((panelWidths[0] ?? 0) - (panelWidths[1] ?? 0))).toBeLessThanOrEqual(1);
    const activityHeights = await page.locator('.activity-panel > article').evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().height)));
    expect(Math.max(...activityHeights) - Math.min(...activityHeights)).toBeLessThanOrEqual(1);

    await page.getByRole('button', { name: '我的笔记' }).click();
    await expect(page.getByRole('heading', { name: '专心写作，需要时切换完整预览' })).toBeVisible();
    await expect(page.getByRole('button', { name: '只编辑' })).toBeVisible();
    await expect(page.getByRole('button', { name: '只预览' })).toBeVisible();
    await expect(page.getByRole('button', { name: '编辑 + 预览' })).toHaveCount(0);
    await page.getByRole('button', { name: '只预览' }).click();
    await expect(page.getByLabel('Markdown 实时预览')).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Markdown 原始笔记' })).toBeHidden();
    await page.getByRole('button', { name: '只编辑' }).click();
    await expect(page.getByText(/只会生成新稿，不覆盖你的文字/)).toBeVisible();

    await page.getByRole('button', { name: /掌握挑战/ }).last().click();
    await expect(page.getByText('M3', { exact: true })).toBeVisible();
    await expect(page.getByText('已掌握', { exact: true })).toBeVisible();
    await expect(page.getByText('M4', { exact: true })).toBeVisible();
    await expect(page.getByText('稳定掌握', { exact: true })).toBeVisible();
  });

  test('代码练习在站内执行、保存输出并提供明确任务契约', async ({ page }) => {
    await page.goto('/knowledge/JS-01');
    await page.getByRole('button', { name: '在系统中开始并完成 →' }).first().click();
    await expect(page.getByText('00 · 具体任务题干')).toBeVisible();
    await expect(page.getByText('01 · 固定输入与约束')).toBeVisible();
    await expect(page.getByText('02 · 必须提交')).toBeVisible();
    await expect(page.getByText('03 · 验证清单')).toBeVisible();
    await expect(page.getByText('本地结构检查', { exact: true })).toBeVisible();
    await expect(page.getByText('AI 语义复核', { exact: true })).toBeVisible();
    await expect(page.getByText('完全通过', { exact: true })).toBeVisible();
    const codeEditor = page.getByRole('textbox', { name: '练习代码' });
    await expect(codeEditor).toBeVisible();
    await codeEditor.fill("const input = 2;\nconst expected = 3;\nconst actual = input + 1;\nconsole.log({ input, expected, actual });\nconsole.assert(actual === expected, '固定样例通过');");
    await page.getByRole('button', { name: '▶ 执行并捕获输出' }).click();
    await expect(page.locator('.execution-output')).toContainText('SUCCESS');
    await expect(page.locator('.execution-output')).toContainText('ASSERT PASS');
    await page.locator('.submission-editor textarea').fill('# 固定输入\n输入为 2。\n# 预期输出\n预期为 3。\n# 实际输出\n脚本输出为 3。\n# 资料机制映射\n依据学习资料解释执行上下文、作用域与闭包机制。\n# 边界与异常验证\n补充边界输入、异常条件、验证动作和可复核证据。');
    await page.getByRole('button', { name: '保存草稿' }).click();
    await expect(page.getByText('练习草稿、代码和执行输出已经保存。')).toBeVisible();
    const validationStream = page.waitForResponse((response) => response.url().includes('/validate/stream'));
    await page.getByRole('button', { name: '提交并验证' }).click();
    expect((await validationStream).headers()['content-type']).toContain('text/event-stream');
    await expect(page.locator('.validation-result')).toBeVisible();
    await expect(page.locator('.validation-result')).toContainText(/本地结构检查|AI 语义复核|完全通过/);
    await page.setViewportSize({ width: 390, height: 844 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test('本地结构失败不能被未参与的 AI 复核伪装为完全通过', async ({ page }) => {
    await page.goto('/knowledge/TS-01');
    await page.getByRole('button', { name: '在系统中开始并完成 →' }).click();

    // 故意保留空模板和未执行代码：服务端只能返回本地结构失败，不能把它升级为 AI 通过。
    const validationStream = page.waitForResponse((response) => response.url().includes('/validate/stream'));
    await page.getByRole('button', { name: '提交并验证' }).click();
    expect((await validationStream).headers()['content-type']).toContain('text/event-stream');

    const result = page.locator('.validation-result');
    await expect(result).toBeVisible();
    await expect(result.locator('header strong')).toHaveText('本地结构检查待补充');
    await expect(result.locator('header span')).toHaveText('仅本地结构检查');
    await expect(result).not.toHaveClass(/passed/);
    await expect(result.locator('li:not(.passed)')).not.toHaveCount(0);
    await expect(page.locator('.validation-rail li').nth(1)).toContainText('未参与；不能替代为完全通过。');
    await expect(page.locator('.validation-rail li').nth(2)).toHaveClass(/pending/);
    await expect(page.locator('.workspace-header > span')).not.toHaveText('完全通过');
  });

  test('自建中文讲义能从知识点、练习与挑战共用的站内地址打开', async ({ page }) => {
    await page.goto('/knowledge/JS-04');
    const materialLink = page.getByRole('link', { name: /中文核心讲义：JS-04/ }).first();
    await expect(materialLink).toHaveAttribute('href', '/knowledge/materials/js-04-async-promise-browser-event-loop.md/js-04');
    await materialLink.click();
    await expect(page).toHaveURL(/\/knowledge\/materials\/js-04-async-promise-browser-event-loop\.md\/js-04$/);
    await expect(page.locator('.material-hero')).toContainText(/B02.*第 4 \/ 4 篇.*JS-04/);
    await expect(page.getByRole('heading', { name: /JS-04/ }).first()).toBeVisible();
    await expect(page.getByText(/任务、微任务|事件循环/).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: '学习前先确认' })).toBeVisible();
    await expect(page.getByRole('button', { name: '初学者术语讲义', exact: true })).toHaveCount(0);
  });

  test('B01 主讲义从头部按需打开独立前置短文，不再跳转总术语讲义', async ({ page }) => {
    await page.goto('/knowledge/JS-01');
    const materialLink = page.getByRole('link', { name: /中文主讲义：JS-01/ }).first();
    await expect(materialLink).toHaveAttribute('href', '/knowledge/materials/js-01-execution-context-scope-closure.md/js-01');
    await materialLink.click();

    await expect(page).toHaveURL(/\/knowledge\/materials\/js-01-execution-context-scope-closure\.md\/js-01$/);
    await expect(page.getByRole('heading', { name: '学习前先确认' })).toBeVisible();
    await expect(page.getByRole('button', { name: '初学者术语讲义', exact: true })).toHaveCount(0);

    const prerequisiteLink = page.locator('a[href="/knowledge/materials/javascript-functions-and-callbacks.md/prejs-02"]').first();
    await expect(prerequisiteLink).toContainText('函数、参数、返回值与回调');
    await prerequisiteLink.click();

    await expect(page).toHaveURL(/\/knowledge\/materials\/javascript-functions-and-callbacks\.md\/prejs-02$/);
    const nestedPrerequisiteLink = page.locator('a[href="/knowledge/materials/javascript-variables-and-bindings.md/prejs-01"]').first();
    await expect(nestedPrerequisiteLink).toContainText('变量、绑定、声明与赋值');
    await nestedPrerequisiteLink.click();
    await expect(page).toHaveURL(/\/knowledge\/materials\/javascript-variables-and-bindings\.md\/prejs-01$/);
    await expect(page.getByRole('heading', { name: /PREJS-01 变量、绑定、声明与赋值/ }).first()).toBeVisible();

    const bindingPronunciation = page.getByRole('button', { name: '播放“binding”的美式发音' }).first();
    await expect(bindingPronunciation).toBeVisible();
    await expect(page.getByRole('button', { name: '播放“temporal dead zone”的美式发音' })).toBeVisible();
    await expect(page.getByRole('button', { name: '播放“price”的美式发音' })).toHaveCount(0);
    await expect(page.locator('.pronunciation-button')).toHaveCount(2);
    await expect(page.locator('pre .pronunciation-button')).toHaveCount(0);
    const audioResponse = page.waitForResponse((response) => /\/pronunciation\/b01\/[a-f0-9]+\.wav$/.test(response.url()));
    await bindingPronunciation.click();
    expect([200, 206]).toContain((await audioResponse).status());
    await expect(bindingPronunciation).toHaveClass(/is-playing/);
    await expect(page.locator('.pronunciation-feedback')).toContainText('正在播放“binding”的美式发音');

    const materialSheetBox = await page.locator('.material-sheet').boundingBox();
    expect(materialSheetBox).not.toBeNull();
    expect(materialSheetBox!.width).toBeGreaterThan(600);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

    await page.setViewportSize({ width: 1920, height: 1080 });
    const wideLayout = await page.evaluate(() => {
      const hero = document.querySelector('.material-hero')!.getBoundingClientRect();
      const sheet = document.querySelector('.material-sheet')!.getBoundingClientRect();
      const support = document.querySelector('.support-rail')!.getBoundingClientRect();
      return {
        sheetLeftOffset: Math.abs(sheet.left - hero.left),
        supportRightOffset: Math.abs(support.right - hero.right),
        sheetWidth: sheet.width,
      };
    });
    expect(wideLayout.sheetLeftOffset).toBeLessThanOrEqual(1);
    expect(wideLayout.supportRightOffset).toBeLessThanOrEqual(1);
    expect(wideLayout.sheetWidth).toBeGreaterThan(900);
    expect(wideLayout.sheetWidth).toBeLessThan(1100);

    await page.goto('/knowledge/materials/beginner-prerequisites-and-glossary.md/primer-00');
    await expect(page.getByRole('heading', { name: /初学者前置知识与术语讲义/ }).first()).toBeVisible();
    await expect(page.locator('.pronunciation-button')).toHaveCount(0);
  });

  test('B01 四份主讲义及其全部站内前置资料都覆盖英文发音按钮', async ({ page }) => {
    const materials = [
      '/knowledge/materials/js-01-execution-context-scope-closure.md/js-01',
      '/knowledge/materials/js-02-prototype-object-model-this.md/js-02',
      '/knowledge/materials/js-03-types-equality-copy-immutability.md/js-03',
      '/knowledge/materials/js-07-iteration-metaprogramming-resources.md/js-07',
      '/knowledge/materials/javascript-variables-and-bindings.md/prejs-01',
      '/knowledge/materials/javascript-functions-and-callbacks.md/prejs-02',
      '/knowledge/materials/javascript-objects-properties-methods.md/prejs-03',
      '/knowledge/materials/javascript-scheduled-callbacks.md/prejs-04',
      '/knowledge/materials/javascript-strict-mode.md/prejs-05',
      '/knowledge/materials/javascript-exceptions-and-finally.md/prejs-06',
      '/knowledge/materials/javascript-promises-and-cancellation.md/prejs-07',
      '/knowledge/materials/javascript-property-descriptors.md/prejs-08',
    ];

    for (const materialPath of materials) {
      await expectMaterialPronunciations(page, materialPath);
    }
  });

  test('B02 四份主讲义及其新增站内前置资料只为关键名词提供英文发音', async ({ page }) => {
    const materials = [
      '/knowledge/materials/cs-01-complexity-scale-engineering-cost.md/cs-01',
      '/knowledge/materials/cs-02-data-structures-algorithms-correctness.md/cs-02',
      '/knowledge/materials/cs-03-large-data-workers-incremental-memory.md/cs-03',
      '/knowledge/materials/js-04-async-promise-browser-event-loop.md/js-04',
      '/knowledge/materials/algorithm-input-size-and-growth.md/precs-01',
      '/knowledge/materials/javascript-collections-keys-membership.md/precs-02',
      '/knowledge/materials/browser-main-thread-messages-memory.md/precs-03',
    ];

    for (const materialPath of materials) {
      await expectMaterialPronunciations(page, materialPath);
    }

    await page.goto('/knowledge/materials/cs-01-complexity-scale-engineering-cost.md/cs-01');
    await playFirstPronunciation(page, 'b02');
  });

  test('B03 四份独立主讲义只为关键名词提供英文发音', async ({ page }) => {
    const materials = [
      '/knowledge/materials/js-05-promise-errors-async-control-flow.md/js-05',
      '/knowledge/materials/js-06-es-modules-module-boundaries.md/js-06',
      '/knowledge/materials/ts-01-type-system-structural-strict-mode.md/ts-01',
      '/knowledge/materials/ts-02-unions-narrowing-never-exhaustiveness.md/ts-02',
    ];

    for (const materialPath of materials) {
      await expectMaterialPronunciations(page, materialPath);
    }

    await page.goto('/knowledge/materials/js-05-promise-errors-async-control-flow.md/js-05');
    await playFirstPronunciation(page, 'b03');
  });

  test('B04～B08 二十二份主讲义只为关键名词提供英文发音', async ({ page }) => {
    // 22 次独立页面加载共用用例预算，逐页就绪与发音断言保持不变。
    test.setTimeout(90_000);
    const materials = [
      '/knowledge/materials/ts-03-generics-constraints-keyof-indexed-access.md/ts-03',
      '/knowledge/materials/web-01-html-semantics-forms-accessibility.md/web-01',
      '/knowledge/materials/react-01-render-purity-state-snapshot.md/react-01',
      '/knowledge/materials/vue-01-vite-sfc-project-structure.md/vue-01',
      '/knowledge/materials/vue-02-ref-reactive-computed-boundaries.md/vue-02',
      '/knowledge/materials/react-02-component-boundaries-data-flow-composition.md/react-02',
      '/knowledge/materials/vue-03-template-directives-events-forms.md/vue-03',
      '/knowledge/materials/vue-04-typed-components-slots-model-teleport.md/vue-04',
      '/knowledge/materials/react-03-state-model-derived-controlled.md/react-03',
      '/knowledge/materials/react-04-effects-external-sync-cleanup.md/react-04',
      '/knowledge/materials/vue-05-lifecycle-effects-async-recovery.md/vue-05',
      '/knowledge/materials/react-05-hooks-rules-custom-hooks.md/react-05',
      '/knowledge/materials/vue-06-composables-injection-reuse.md/vue-06',
      '/knowledge/materials/react-06-reducer-context-state-domains.md/react-06',
      '/knowledge/materials/vue-08-pinia-state-layers.md/vue-08',
      '/knowledge/materials/react-08-error-boundaries-suspense-recovery.md/react-08',
      '/knowledge/materials/react-10-router-data-framework-modes.md/react-10',
      '/knowledge/materials/vue-07-router-navigation-boundaries.md/vue-07',
      '/knowledge/materials/react-07-performance-memo-large-lists.md/react-07',
      '/knowledge/materials/vue-10-testing-performance-production-build.md/vue-10',
      '/knowledge/materials/react-09-compiler-rsc-security-upgrades.md/react-09',
      '/knowledge/materials/vue-11-nuxt-rendering-data-performance.md/vue-11',
    ];

    for (const materialPath of materials) {
      await expectMaterialPronunciations(page, materialPath);
    }

    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/knowledge/materials/vue-11-nuxt-rendering-data-performance.md/vue-11');
    await expect(page.locator('.material-sheet')).toBeVisible();
    await expect(page.locator('.support-rail')).toBeVisible();
    const mediumLayout = await page.evaluate(() => {
      const sheet = document.querySelector<HTMLElement>('.material-sheet')!.getBoundingClientRect();
      const support = document.querySelector<HTMLElement>('.support-rail')!.getBoundingClientRect();
      return {
        sheetWidth: sheet.width,
        supportStartsAfterSheet: support.top >= sheet.bottom - 1,
        hasOverflow: document.documentElement.scrollWidth > window.innerWidth,
      };
    });
    expect(mediumLayout.sheetWidth).toBeGreaterThan(680);
    expect(mediumLayout.supportStartsAfterSheet).toBe(true);
    expect(mediumLayout.hasOverflow).toBe(false);

    await page.goto('/knowledge/materials/vue-11-nuxt-rendering-data-performance.md/vue-11');
    await playFirstPronunciation(page, 'b08');
  });

  test('B09～B12 十七份主讲义只为关键名词提供英文发音', async ({ page }) => {
    const materials = [
      '/knowledge/materials/git-01-object-index-references-recovery.md/git-01',
      '/knowledge/materials/git-02-branches-merge-rebase-conflicts.md/git-02',
      '/knowledge/materials/git-03-commits-remotes-pr-worktrees-collaboration.md/git-03',
      '/knowledge/materials/debug-01-systematic-debugging-evidence-causality.md/debug-01',
      '/knowledge/materials/eng-01-module-graph-build-output-source-maps.md/eng-01',
      '/knowledge/materials/eng-02-dev-production-environments-assets-cache.md/eng-02',
      '/knowledge/materials/eng-03-dependencies-lockfile-workspaces-peer.md/eng-03',
      '/knowledge/materials/eng-05-quality-gates-lint-types-tests-ci.md/eng-05',
      '/knowledge/materials/test-01-test-design-oracles-properties-mutation.md/test-01',
      '/knowledge/materials/test-02-component-testing-user-behavior-accessibility.md/test-02',
      '/knowledge/materials/test-03-e2e-visual-regression-isolation-flakiness.md/test-03',
      '/knowledge/materials/career-01-project-evidence-causal-storytelling.md/career-01',
      '/knowledge/materials/career-02-architecture-diagrams-boundaries-adrs.md/career-02',
      '/knowledge/materials/career-04-incident-response-postmortem-learning.md/career-04',
      '/knowledge/materials/career-05-code-review-risk-communication.md/career-05',
      '/knowledge/materials/web-02-layout-cascade-responsive-logical-properties.md/web-02',
      '/knowledge/materials/web-03-modern-css-architecture-container-progressive.md/web-03',
    ];

    for (const materialPath of materials) {
      await expectMaterialPronunciations(page, materialPath);
    }

    await page.goto('/knowledge/materials/career-02-architecture-diagrams-boundaries-adrs.md/career-02');
    await playFirstPronunciation(page, 'b12');
  });

  test('B13～B16 十七份主讲义只为关键名词提供英文发音', async ({ page }) => {
    const materials = [
      '/knowledge/materials/a11y-01-wcag-testing-governance.md/a11y-01',
      '/knowledge/materials/browser-01-render-events-storage.md/browser-01',
      '/knowledge/materials/browser-02-observers-scheduling-lifecycle-coordination.md/browser-02',
      '/knowledge/materials/web-04-native-layered-ui-view-transitions.md/web-04',
      '/knowledge/materials/web-05-web-components-shadow-dom-interoperability.md/web-05',
      '/knowledge/materials/net-01-browser-network-fetch-reliability.md/net-01',
      '/knowledge/materials/sec-01-xss-csrf-trust-boundaries.md/sec-01',
      '/knowledge/materials/sec-02-csp-trusted-types-reporting.md/sec-02',
      '/knowledge/materials/sec-04-cross-origin-isolation-embedding-permissions.md/sec-04',
      '/knowledge/materials/sec-03-webauthn-passkeys-authentication.md/sec-03',
      '/knowledge/materials/sec-05-web-crypto-key-lifecycle.md/sec-05',
      '/knowledge/materials/ts-04-mapped-utility-template-literal-types.md/ts-04',
      '/knowledge/materials/ts-05-conditional-infer-distribution.md/ts-05',
      '/knowledge/materials/ts-06-functions-overloads-variance-component-apis.md/ts-06',
      '/knowledge/materials/ts-07-runtime-contracts-validation-error-models.md/ts-07',
      '/knowledge/materials/ts-08-domain-state-permission-modeling.md/ts-08',
      '/knowledge/materials/ts-09-version-migration-module-governance.md/ts-09',
    ];

    for (const materialPath of materials) {
      await expectMaterialPronunciations(page, materialPath);
    }

    await page.goto('/knowledge/materials/sec-03-webauthn-passkeys-authentication.md/sec-03');
    await playFirstPronunciation(page, 'b15');
  });

  test('B17 四份主讲义只为关键名词提供英文发音', async ({ page }) => {
    const materials = [
      '/knowledge/materials/identity-01-session-cookie-token-browser-boundaries.md/identity-01',
      '/knowledge/materials/identity-02-oauth-oidc-pkce-security.md/identity-02',
      '/knowledge/materials/privacy-01-data-minimization-consent-retention-rights.md/privacy-01',
      '/knowledge/materials/privacy-02-cross-region-classification-engineering-controls.md/privacy-02',
    ];

    for (const materialPath of materials) {
      await expectMaterialPronunciations(page, materialPath);
    }

    await page.goto('/knowledge/materials/identity-02-oauth-oidc-pkce-security.md/identity-02');
    await playFirstPronunciation(page, 'b17');
  });

  test('B18～B19 八份主讲义只为关键名词提供英文发音', async ({ page }) => {
    const materials = [
      '/knowledge/materials/node-01-runtime-event-loop-nonblocking-io.md/node-01',
      '/knowledge/materials/node-02-files-streams-buffers-errors.md/node-02',
      '/knowledge/materials/node-04-http-bff-production-engineering.md/node-04',
      '/knowledge/materials/aidev-01-specification-controlled-agent-loop.md/aidev-01',
      '/knowledge/materials/aidev-02-context-engineering-repository-instructions.md/aidev-02',
      '/knowledge/materials/aidev-03-ai-generated-code-verification.md/aidev-03',
      '/knowledge/materials/biz-01-domain-objects-relations-ubiquitous-language.md/biz-01',
      '/knowledge/materials/biz-02-state-machines-business-invariants.md/biz-02',
    ];

    for (const materialPath of materials) {
      await expectMaterialPronunciations(page, materialPath);
    }

    await page.goto('/knowledge/materials/node-01-runtime-event-loop-nonblocking-io.md/node-01');
    await playFirstPronunciation(page, 'b18');

    await page.goto('/knowledge/materials/aidev-02-context-engineering-repository-instructions.md/aidev-02');
    await playFirstPronunciation(page, 'b19');
  });

  test('B20～B24 二十二份主讲义只为关键名词提供英文发音', async ({ page }) => {
    // 单例包含 22 次正文导航和 5 次音频检查，保留每次断言的默认超时。
    test.slow();
    const materials = [
      '/knowledge/materials/biz-03-rbac-abac-data-permissions.md/biz-03',
      '/knowledge/materials/biz-04-api-contract-dto-frontend-model.md/biz-04',
      '/knowledge/materials/biz-05-form-table-detail-state-consistency.md/biz-05',
      '/knowledge/materials/biz-06-async-jobs-import-export-progress.md/biz-06',
      '/knowledge/materials/biz-07-errors-idempotency-eventual-consistency.md/biz-07',
      '/knowledge/materials/biz-08-requirement-acceptance-traceability.md/biz-08',
      '/knowledge/materials/test-04-api-contract-consumer-driven-testing.md/test-04',
      '/knowledge/materials/render-01-spa-ssr-ssg-isr-hybrid-decisions.md/render-01',
      '/knowledge/materials/render-02-streaming-ssr-hydration-islands.md/render-02',
      '/knowledge/materials/data-01-server-state-cache-keys-invalidation-deduplication.md/data-01',
      '/knowledge/materials/data-02-optimistic-updates-conflicts-offline-mutations.md/data-02',
      '/knowledge/materials/realtime-01-sse-websocket-webtransport-reliability.md/realtime-01',
      '/knowledge/materials/comp-01-component-responsibility-api-composition.md/comp-01',
      '/knowledge/materials/comp-02-controlled-uncontrolled-state-imperative.md/comp-02',
      '/knowledge/materials/ux-01-interaction-states-usability-validation.md/ux-01',
      '/knowledge/materials/eng-08-software-supply-chain-sbom-provenance.md/eng-08',
      '/knowledge/materials/linux-01-filesystem-permissions-safe-commands.md/linux-01',
      '/knowledge/materials/linux-02-process-port-log-network-diagnostics.md/linux-02',
      '/knowledge/materials/linux-03-shell-environment-automation.md/linux-03',
      '/knowledge/materials/linux-04-server-security-ssh-users-firewall.md/linux-04',
      '/knowledge/materials/docker-01-images-containers-dockerfile-cache.md/docker-01',
      '/knowledge/materials/docker-02-compose-network-volumes-environments.md/docker-02',
    ];

    for (const materialPath of materials) {
      await expectMaterialPronunciations(page, materialPath);
    }

    const samples = [
      ['/knowledge/materials/biz-03-rbac-abac-data-permissions.md/biz-03', 'b20'],
      ['/knowledge/materials/biz-08-requirement-acceptance-traceability.md/biz-08', 'b21'],
      ['/knowledge/materials/data-01-server-state-cache-keys-invalidation-deduplication.md/data-01', 'b22'],
      ['/knowledge/materials/comp-02-controlled-uncontrolled-state-imperative.md/comp-02', 'b23'],
      ['/knowledge/materials/linux-02-process-port-log-network-diagnostics.md/linux-02', 'b24'],
    ] as const;
    for (const [materialPath, batch] of samples) {
      await page.goto(materialPath);
      await playFirstPronunciation(page, batch);
    }
  });

  test('B25～B27 十二份主讲义只为关键名词提供英文发音', async ({ page }) => {
    const materials = [
      '/knowledge/materials/eng-06-ci-cd-artifact-promotion-release-rollback.md/eng-06',
      '/knowledge/materials/deploy-01-nginx-static-assets-reverse-proxy-https-cdn.md/deploy-01',
      '/knowledge/materials/obs-01-frontend-observability-slo-alerting-privacy.md/obs-01',
      '/knowledge/materials/perf-01-core-web-vitals-performance-budgets.md/perf-01',
      '/knowledge/materials/perf-02-network-resource-loading-cache-optimization.md/perf-02',
      '/knowledge/materials/perf-03-main-thread-rendering-long-tasks-inp.md/perf-03',
      '/knowledge/materials/perf-04-memory-listeners-resource-leaks.md/perf-04',
      '/knowledge/materials/h5-01-viewport-responsive-safe-area-orientation.md/h5-01',
      '/knowledge/materials/h5-02-scroll-soft-keyboard-pointer-gestures.md/h5-02',
      '/knowledge/materials/mcp-01-server-tools-resources-prompts-schema.md/mcp-01',
      '/knowledge/materials/aiprod-01-ai-task-model-selection-value-validation.md/aiprod-01',
      '/knowledge/materials/aiprod-02-high-risk-automation-human-in-the-loop.md/aiprod-02',
    ];

    for (const materialPath of materials) {
      await expectMaterialPronunciations(page, materialPath);
    }

    const samples = [
      ['/knowledge/materials/eng-06-ci-cd-artifact-promotion-release-rollback.md/eng-06', 'b25'],
      ['/knowledge/materials/perf-02-network-resource-loading-cache-optimization.md/perf-02', 'b26'],
      ['/knowledge/materials/mcp-01-server-tools-resources-prompts-schema.md/mcp-01', 'b27'],
    ] as const;
    for (const [materialPath, batch] of samples) {
      await page.goto(materialPath);
      await playFirstPronunciation(page, batch);
    }
  });

  test('B28 五份主讲义只为关键名词提供英文发音', async ({ page }) => {
    const materials = [
      '/knowledge/materials/aisafe-01-output-validation-content-safety-guardrails.md/aisafe-01',
      '/knowledge/materials/aisafe-02-threat-modeling-red-teaming-abuse-defense.md/aisafe-02',
      '/knowledge/materials/aigov-01-data-model-change-audit-accountability.md/aigov-01',
      '/knowledge/materials/aiapp-01-model-interface-instructions-context-boundaries.md/aiapp-01',
      '/knowledge/materials/aiapp-02-streaming-sse-incremental-rendering.md/aiapp-02',
    ];

    for (const materialPath of materials) {
      await expectMaterialPronunciations(page, materialPath);
    }

    await page.goto('/knowledge/materials/aisafe-01-output-validation-content-safety-guardrails.md/aisafe-01');
    await playFirstPronunciation(page, 'b28');
  });

  test('B29～B32 十七份主讲义只为关键名词提供英文发音', async ({ page }) => {
    const materials = [
      '/knowledge/materials/aiapp-03-structured-output-schema-validation.md/aiapp-03',
      '/knowledge/materials/aiapp-04-tool-calling-execution-result-ui.md/aiapp-04',
      '/knowledge/materials/aiapp-05-generative-ui-view-model-host-safety.md/aiapp-05',
      '/knowledge/materials/aiui-01-agent-ui-protocol-interoperability.md/aiui-01',
      '/knowledge/materials/aiapp-06-rag-citations-source-trust.md/aiapp-06',
      '/knowledge/materials/aiapp-07-prompt-injection-untrusted-content.md/aiapp-07',
      '/knowledge/materials/aiapp-08-evaluation-observability-release-gates.md/aiapp-08',
      '/knowledge/materials/aiapp-09-cost-quota-cache-reliability.md/aiapp-09',
      '/knowledge/materials/aiapp-10-ai-interaction-trust-recovery.md/aiapp-10',
      '/knowledge/materials/aiapp-12-conversation-state-context-compression-privacy.md/aiapp-12',
      '/knowledge/materials/aiapp-13-long-term-memory-personalization-forgetting.md/aiapp-13',
      '/knowledge/materials/agent-01-loop-planning-stopping-recovery.md/agent-01',
      '/knowledge/materials/agent-03-mcp-transport-stateless-state-versioning.md/agent-03',
      '/knowledge/materials/agent-04-mcp-client-discovery-compatibility.md/agent-04',
      '/knowledge/materials/agent-05-human-in-the-loop-risk-approval.md/agent-05',
      '/knowledge/materials/agent-06-tasks-long-running-recovery-idempotency.md/agent-06',
      '/knowledge/materials/agent-07-multi-agent-coordination-context-isolation.md/agent-07',
    ];

    for (const materialPath of materials) {
      await expectMaterialPronunciations(page, materialPath);
    }

    const samples = [
      ['/knowledge/materials/aiapp-03-structured-output-schema-validation.md/aiapp-03', 'b29'],
      ['/knowledge/materials/aiapp-06-rag-citations-source-trust.md/aiapp-06', 'b30'],
      ['/knowledge/materials/agent-01-loop-planning-stopping-recovery.md/agent-01', 'b31'],
      ['/knowledge/materials/agent-03-mcp-transport-stateless-state-versioning.md/agent-03', 'b32'],
    ] as const;
    for (const [materialPath, batch] of samples) {
      await page.goto(materialPath);
      await playFirstPronunciation(page, batch);
    }
  });

  test('B33～B35 十三份主讲义只为关键名词提供英文发音', async ({ page }) => {
    const materials = [
      '/knowledge/materials/agent-08-tool-contract-schema-discoverability.md/agent-08',
      '/knowledge/materials/agent-09-observability-read-only-replay.md/agent-09',
      '/knowledge/materials/agent-10-identity-authorization-runtime-isolation.md/agent-10',
      '/knowledge/materials/aidev-04-ai-code-review-risk-evidence.md/aidev-04',
      '/knowledge/materials/aidev-07-dependency-source-security.md/aidev-07',
      '/knowledge/materials/aidev-10-ai-tool-data-team-governance.md/aidev-10',
      '/knowledge/materials/compat-01-baseline-progressive-enhancement-device-testing.md/compat-01',
      '/knowledge/materials/arch-01-quality-attributes-constraints-tradeoffs.md/arch-01',
      '/knowledge/materials/arch-02-technical-proposal-adr-review.md/arch-02',
      '/knowledge/materials/arch-03-progressive-migration-strangler-compatibility.md/arch-03',
      '/knowledge/materials/arch-04-technical-debt-prioritization-governance.md/arch-04',
      '/knowledge/materials/arch-05-framework-selection-lifecycle-migration.md/arch-05',
      '/knowledge/materials/lead-01-technical-roadmap-delegation-influence.md/lead-01',
    ];

    for (const materialPath of materials) {
      await expectMaterialPronunciations(page, materialPath);
    }

    const samples = [
      ['/knowledge/materials/agent-08-tool-contract-schema-discoverability.md/agent-08', 'b33'],
      ['/knowledge/materials/compat-01-baseline-progressive-enhancement-device-testing.md/compat-01', 'b34'],
      ['/knowledge/materials/arch-02-technical-proposal-adr-review.md/arch-02', 'b35'],
    ] as const;
    for (const [materialPath, batch] of samples) {
      await page.goto(materialPath);
      await playFirstPronunciation(page, batch);
    }
  });

  test('B01～B35 资料超过正文 80% 后自动标记看完，并在返回后保持状态', async ({ page }) => {
    const materialPath = '/knowledge/materials/lead-01-technical-roadmap-delegation-influence.md/lead-01';
    const progressPath = '/api/v1/knowledge/materials/lead-01-technical-roadmap-delegation-influence.md/lead-01/progress';

    await page.goto(materialPath);
    await expect(page.locator('.material-hero .reading-state')).toBeVisible();
    await expect(page.locator('.markdown-body')).toBeVisible();

    const progressResponse = page.waitForResponse((response) => (
      response.request().method() === 'PATCH'
      && new URL(response.url()).pathname === progressPath
    ));
    await page.evaluate(() => {
      const article = document.querySelector<HTMLElement>('.markdown-body');
      if (!article) throw new Error('未找到学习资料正文');
      const rect = article.getBoundingClientRect();
      const articleTop = rect.top + window.scrollY;
      window.scrollTo({ top: articleTop + rect.height * 0.85 - window.innerHeight, behavior: 'instant' });
    });

    const response = await progressResponse;
    expect(response.ok()).toBe(true);
    const payload = await response.json() as { data: { progressPercent: number; completed: boolean } };
    expect(payload.data.progressPercent).toBeGreaterThan(80);
    expect(payload.data.completed).toBe(true);
    await expect(page.locator('.material-hero .reading-state')).toContainText('已看完');
    await expect(page.locator('.reading-save-feedback')).toContainText('已自动标记为看完');

    await page.reload();
    await expect(page.locator('.material-hero .reading-state')).toContainText('已看完');

    await page.goto('/knowledge/LEAD-01');
    const materialLink = page.locator('a[href="/knowledge/materials/lead-01-technical-roadmap-delegation-influence.md/lead-01"]').first();
    await expect(materialLink).toBeVisible();
    await expect(materialLink.locator('.material-reading-badge')).toHaveText('已看完');
  });

  test('重复进入掌握挑战会恢复会话并展示资料与作答契约', async ({ page }) => {
    await mockAIReady(page);
    await page.goto('/knowledge/JS-02');
    // 只有显式开始才改变当前焦点；保存笔记或标记学完不隐式抢占。
    await page.getByRole('button', { name: '设为当前学习', exact: true }).click();
    await page.getByRole('button', { name: '我的笔记' }).click();
    await page.locator('.note-editor textarea').fill('会话恢复回归测试笔记：原型、对象模型与 this。');
    await page.getByRole('button', { name: '我已阅读资料并完成笔记' }).click();
    await page.getByRole('button', { name: /掌握挑战/ }).last().click();
    await page.getByRole('button', { name: '检查并开始这一级挑战 →' }).click();
    await page.getByRole('button', { name: '开始挑战' }).click();
    await expect(page.getByText('相关知识点').first()).toBeVisible();
    await expect(page.getByText('题目输入').first()).toBeVisible();
    await expect(page.getByText('必须输出').first()).toBeVisible();
    await expect(page.getByText('指定格式').first()).toBeVisible();
    await expect(page.getByText(/原题任务 · 首考题/).first()).toBeVisible();
    await expect(page.getByText('M 阶段 / 复测').first()).toBeVisible();
    await expect(page.getByText('本地 Worker 自检（非安全沙箱 / 非服务端证明）').first()).toBeVisible();
    await expect(page.getByText('本题不启用本地自检；将按题目合同和语义评分复核。').first()).toBeVisible();
    await expect(page.getByText('否决项').first()).toBeVisible();
    await expect(page.getByText('本题对应的学习资料与具体位置').first()).toBeVisible();
    const hintStream = page.waitForResponse((response) => response.url().includes('/hints/stream'));
    await page.getByRole('button', { name: '给一个提示' }).first().click();
    expect((await hintStream).headers()['content-type']).toContain('text/event-stream');
    await expect(page.getByText(/题目规则提示|AI 针对本题生成/).first()).toBeVisible();
    const firstSessionPath = new URL(page.url()).pathname;

    await page.goto('/knowledge/JS-02?tab=mastery');
    await page.getByRole('button', { name: '检查并开始这一级挑战 →' }).click();
    await expect(page).toHaveURL(new RegExp(`${firstSessionPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\?resumed=1`));
    await expect(page.getByText(/已找到正在进行的 M1 掌握挑战/)).toBeVisible();
  });

  test('取消挑战保留旧答卷，并允许按当前合同新建会话', async ({ page }) => {
    await mockAIReady(page);
    await page.goto('/knowledge/JS-02?tab=mastery');
    await page.getByRole('button', { name: '检查并开始这一级挑战 →' }).click();
    await expect(page).toHaveURL(/\/assessment\//);
    const cancelledSessionPath = new URL(page.url()).pathname;
    const cancelledSessionId = cancelledSessionPath.split('/').at(-1);
    expect(cancelledSessionId).toBeTruthy();

    const firstAnswer = page.locator('.question-list textarea').first();
    await firstAnswer.fill('取消前保留的首题作答：原型链、调用形式与 this 绑定均已逐项说明。');
    await firstAnswer.blur();
    await expect(page.getByText('已保存到本地')).toBeVisible();

    await page.getByRole('button', { name: '取消本次挑战' }).click();
    await page.getByRole('dialog', { name: '取消本次挑战？' }).getByRole('button', { name: '确认取消' }).click();
    await expect(page.getByText('本次掌握挑战已中止。')).toBeVisible();
    await expect(page.getByText(/题目和已保存的答案不会被删除/)).toBeVisible();

    const cancelled = await page.evaluate(async (id) => {
      const response = await fetch(`/api/v1/assessments/${id}`);
      return response.json() as Promise<{ data: { session: { status: string }; answers: Array<{ answerContent: string }> } }>;
    }, cancelledSessionId!);
    expect(cancelled.data.session.status).toBe('CANCELLED');
    expect(cancelled.data.answers.some((answer) => answer.answerContent.includes('取消前保留的首题作答'))).toBe(true);

    await page.goto('/knowledge/JS-02?tab=mastery');
    await page.getByRole('button', { name: '检查并开始这一级挑战 →' }).click();
    await expect(page).toHaveURL(/\/assessment\//);
    expect(new URL(page.url()).pathname).not.toBe(cancelledSessionPath);
    await expect(page.getByText('待开始', { exact: true })).toBeVisible();
  });

  test('AI 不可用时在答题前说明影响、数据边界和修复入口', async ({ page }) => {
    await page.goto('/knowledge/JS-02?tab=mastery');
    await expect(page.getByText(/挑战题目合同、本点学习资料/)).toBeVisible();
    await page.getByRole('button', { name: '检查并开始这一级挑战 →' }).click();
    const dialog = page.getByRole('dialog', { name: '掌握挑战暂时无法完整评分' });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('尚未配置 AI 密钥');
    await expect(dialog).toContainText('资料阅读、笔记和站内练习仍可正常使用');
    await dialog.getByRole('button', { name: '去设置 AI' }).click();
    await expect(page).toHaveURL(/\/settings$/);
  });

  test('M4 明示七天稳定性门槛，并以真实变式取代旧题附录', async ({ page }) => {
    await page.goto('/knowledge/JS-01?tab=mastery');
    await expect(page.getByRole('button', { name: /M4.*稳定掌握.*至少 7 天后通过变式挑战/ })).toBeVisible();

    const sessionId = '00000000-0000-4000-8000-000000000004';
    const questionId = '00000000-0000-4000-8000-000000000003';
    await page.route(`**/api/v1/assessments/${sessionId}`, async (route) => {
      await route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({
          data: {
            session: {
              id: sessionId, knowledgePointCode: 'JS-01', assessmentType: 'RETEST', status: 'IN_PROGRESS',
              durationMinutes: 60, masteryStage: 4, challengeMode: 'MIXED', challengeProfile: 'CODING', assistanceLevel: 0,
              startedAt: '2026-08-16T00:00:00.000Z', submittedAt: null, gradedAt: null, resultId: null,
              provider: 'fake', model: 'fake', createdAt: '2026-08-16T00:00:00.000Z', updatedAt: '2026-08-16T00:00:00.000Z',
            },
            questions: [{
              id: questionId, sessionId, questionType: 'CODE_WRITE', dimension: 'practice', maxScore: 35, orderIndex: 2,
              createdAt: '2026-08-16T00:00:00.000Z',
              questionContent: JSON.stringify({
                level: '最小产出', sourceQuestion: '首考题 3（最小产出）',
                question: '针对复测变式完成最小实现或操作产出，并在固定输入和边界输入下各验证一次。复测变式依据：仅将循环声明从 `var` 改为 `let`，保持两个计数器 `A/B`、订阅/取消时机和其余 fixture 不变；预期循环输出为 `[0,1,2]`，取消后的 B 仍无通知。【M4 变式挑战合同】本题以变式为主任务，不要求重做首考题。',
                stageContract: 'M4 稳定掌握：独立完成该点已配置的延迟复测变式，不提供题目帮助。',
                retestVariant: '仅将循环声明从 `var` 改为 `let`，保持两个计数器 `A/B`、订阅/取消时机和其余 fixture 不变；预期循环输出为 `[0,1,2]`，取消后的 B 仍无通知；提交新的循环输出、隔离计数与取消断言作为新证据。',
                givenInput: '固定输入：仅将循环声明从 `var` 改为 `let`。',
                expectedOutput: '变式最小产出、固定输入结果、边界输入结果及两者差异解释。',
                answerRequirements: ['只完成本题的变式动作，不复写首考作答'],
                answerFormat: '## 变式最小产出',
                failureFixture: 'M4 变式故障夹具：采用变式后，故意遗漏一个关键条件；不得改用首考故障。',
                verificationChecklist: ['实际输出必须针对本题变式，且能与首考题干区分'],
                vetoItems: ['不得以旧题答案代替变式产出。'],
                deterministicRequired: true,
                testCases: [{ id: 'contract-normal', input: 'let 循环', expectedOutput: '[ASSERT PASS] contract-normal', isHidden: false }],
              }),
            }],
            answers: [],
          },
          meta: { requestId: 'm4-variant-e2e' },
        }),
      });
    });

    await page.goto(`/assessment/${sessionId}`);
    await expect(page.getByText('M4 稳定掌握：独立完成该点已配置的延迟复测变式，不提供题目帮助。')).toBeVisible();
    await expect(page.getByText(/仅将循环声明从 `var` 改为 `let`/).first()).toBeVisible();
    await expect(page.locator('.challenge-contract')).toContainText('M4 变式故障夹具');
    await expect(page.locator('.question-body h2')).toContainText('本题以变式为主任务，不要求重做首考题。');
    await expect(page.locator('.question-body h2')).not.toContainText('固定 fixture 为上述循环、两个独立计数器');
  });

  test('兼容批次保留真实知识点，路线明确按能力与基础编排', async ({ page }) => {
    await page.goto('/plan');
    await expect(page.getByRole('heading', { name: '核心学习路线' })).toBeVisible();
    await expect(page.getByText(/原编号仅供查找，不决定下一步/)).toBeVisible();
    await expect(page.getByText(/两个框架可以独立学习/)).toBeVisible();
    const catalog = (await (await page.request.get('/api/v1/knowledge/points')).json()).data.items;
    const groups = new Set(catalog.map((item: {planWeek: number | null}) => item.planWeek).filter(Boolean));
    await expect(page.locator('.week-list article')).toHaveCount(groups.size);
    const pairedHeights = await page.locator('.week-list article:not(.open)').evaluateAll((items) => items.slice(0, 2).map((item) => item.getBoundingClientRect().height));
    expect(Math.abs((pairedHeights[0] ?? 0) - (pairedHeights[1] ?? 0))).toBeLessThanOrEqual(1);
    const firstWeek = page.locator('.week-list article').first();
    if (!await firstWeek.evaluate((element) => element.classList.contains('open'))) await firstWeek.locator('.week-summary').click();
    const firstPoint = firstWeek.locator('.week-points button').first();
    await expect(firstPoint).toBeVisible();
    await expect(firstPoint).toContainText('JS-01');
    const frameworkBatch = page.locator('.week-list article').nth(3);
    if (!await frameworkBatch.evaluate((element) => element.classList.contains('open'))) await frameworkBatch.locator('.week-summary').click();
    await expect(frameworkBatch).toContainText('REACT-01');
    await expect(frameworkBatch).toContainText('VUE-01');
    const interviewBatch = page.locator('.week-list article').nth(8);
    if (!await interviewBatch.evaluate((element) => element.classList.contains('open'))) await interviewBatch.locator('.week-summary').click();
    await expect(interviewBatch).toContainText('GIT-01');
    await expect(page.getByText(/自主复盘与机动学习|综合实践参考|自由复盘/)).toHaveCount(0);
  });

  test('详情下一步与路线一致，关系分支按知识点去重', async ({ page }) => {
    const preference = (await (await page.request.get('/api/v1/learning/preferences')).json()).data;
    await page.request.put('/api/v1/learning/preferences', { data: { frameworkChoice: 'NONE', expectedRevision: preference.revision } });
    const route = (await (await page.request.get('/api/v1/learning/route')).json()).data;
    for (const code of ['JS-01', 'A11Y-01', 'REACT-01']) {
      await page.goto(`/knowledge/${code}`);
      await expect(page.getByRole('heading', { name: '个人推荐操作' })).toBeVisible();
      const branches = page.locator('.branch-grid article');
      await expect(branches).toHaveCount(route.next ? 1 : 0);
      if (route.next) {
        await expect(branches.first()).toContainText(route.next.code);
        if (route.next.kind === 'PREREQUISITE') {
          await expect(branches.first()).toContainText('待补硬前置');
          await expect(branches.first().getByRole('button', { name: '查看前置 →' })).toBeVisible();
        } else await expect(branches.first().getByRole('button', { name: '学习下一个 →' })).toBeVisible();
      }
      await expect(page.getByRole('button', { name: '暂缓整条路线' })).toHaveCount(0);
    }

  });

  test('路线建议、学习完成和学习台当前现场形成连续闭环', async ({ page }) => {
    // 独立准备已完成焦点与方向，单独重跑也不依赖先前用例的学习现场。
    const preference = (await (await page.request.get('/api/v1/learning/preferences')).json()).data;
    await page.request.put('/api/v1/learning/preferences', { data: { frameworkChoice: 'NONE', expectedRevision: preference.revision } });
    await page.request.post('/api/v1/learning/points/JS-02/focus');
    await page.request.post('/api/v1/learning/points/JS-02/complete');
    // 已审路线从未完成基础开始；明确准备 JS-01，不以旧数组当前位置跳过它。
    const foundation = await page.request.post('/api/v1/learning/points/JS-01/complete');
    expect(foundation.ok()).toBe(true);
    await page.goto('/');
    await expect(page.locator('.current-card')).toContainText('JS-02');
    await expect(page.locator('.current-card')).toContainText('最近完成');
    await page.getByRole('button', { name: /学习下一个 · JS-03/ }).click();
    await expect(page).toHaveURL(/\/knowledge\/JS-03$/);

    await page.getByRole('button', { name: '我的笔记' }).click();
    await page.locator('.note-editor textarea').fill('端到端测试笔记：类型、相等、拷贝与不可变更新。');
    await page.getByRole('button', { name: '我已阅读资料并完成笔记' }).click();
    await expect(page.getByText('已学完 ✓', { exact: true })).toBeVisible();

    await page.goto('/');
    await expect(page.locator('.current-card')).toContainText('JS-03');
    await expect(page.locator('.current-card')).toContainText('最近完成');
    const nextPointButton = page.getByRole('button', { name: /^学习下一个 · / });
    await expect(nextPointButton).toBeVisible();
    await nextPointButton.click();
    await expect(page).toHaveURL(/\/knowledge\/[^/?]+$/);
    await page.getByRole('button', { name: '暂时不学' }).click();
    await expect(page.getByRole('dialog', { name: '暂时搁置这个知识点？' })).toBeVisible();
    await page.getByRole('button', { name: '取消' }).click();
  });

  test('知识清单支持全局命令导航，笔记中心按体系归档', async ({ page }) => {
    await page.goto('/knowledge');
    await page.getByRole('button', { name: /快速查找/ }).click();
    await page.getByRole('combobox', { name: '搜索页面或知识点' }).fill('VUE-11');
    await expect(page.getByRole('option', { name: /VUE-11/ })).toBeVisible();

    await page.goto('/notes');
    await expect(page.getByRole('heading', { name: '把零散记录，沉淀成自己的工程手册' })).toBeVisible();
    await expect(page.getByText(/知识点里保存的 Markdown 会自动归档/)).toBeVisible();
  });

  test('笔记服务端保存失败后保留本地草稿，刷新仍可恢复', async ({ page }) => {
    const noteEndpoint = '**/api/v1/notes/WEB-01';
    await page.route(noteEndpoint, async (route) => {
      if (route.request().method() !== 'PUT') { await route.continue(); return; }
      await route.fulfill({
        status: 503,
        contentType: 'application/json',
        body: JSON.stringify({
          error: { code: 'E2E_NOTE_FAILURE', message: '模拟服务端暂时不可用', retryable: true },
          meta: { requestId: 'e2e-note-failure' },
        }),
      });
    });

    await page.goto('/knowledge/WEB-01?tab=notes');
    const editor = page.getByRole('textbox', { name: 'Markdown 原始笔记' });
    const draft = `# 本地恢复验证\n\n${Date.now()} · 这段文字不能因保存失败而丢失。`;
    await editor.fill(draft);
    await expect(page.getByText('本地草稿已保留，服务端保存失败', { exact: true })).toBeVisible({ timeout: 5_000 });

    await page.reload();
    await expect(page.getByText(/已恢复上次未写入服务端的本地草稿/)).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Markdown 原始笔记' })).toHaveValue(draft);

    await page.unroute(noteEndpoint);
    await page.getByRole('button', { name: '立即保存' }).click();
    await expect(page.getByText('已自动保存', { exact: true })).toBeVisible();
  });

  test('Markdown 笔记可在只编辑与只预览间切换，AI 流式整理并可切换排序', async ({ page }) => {
    await page.goto('/knowledge/JS-03?tab=notes');
    const editor = page.getByRole('textbox', { name: 'Markdown 原始笔记' });
    await editor.fill('# 类型与不可变更新\n\n- [x] 理解浅拷贝\n\n| 输入 | 输出 |\n| --- | --- |\n| state | next |\n\n$$T(n) = O(n)$$\n\n```js\nconst next = { ...state };\n```\n\n```mermaid\nflowchart LR\n  A[原对象] --> B[新对象]\n```\n\n::: thinking\n先核对引用边界。\n:::');
    await page.getByRole('button', { name: '只预览' }).click();
    await expect(editor).toBeHidden();
    await expect(page.getByLabel('Markdown 实时预览').getByRole('heading', { name: '类型与不可变更新' })).toBeVisible();
    await expect(page.getByLabel('Markdown 实时预览').locator('pre.hljs code')).toContainText('const next');
    await expect(page.getByLabel('Markdown 实时预览').locator('table')).toBeVisible();
    await expect(page.getByLabel('Markdown 实时预览').locator('.katex-display')).toBeVisible();
    await expect(page.getByLabel('Markdown 实时预览').locator('.mermaid-diagram[data-mermaid-state="ready"] svg')).toBeVisible();
    await expect(page.getByLabel('Markdown 实时预览').locator('details.thinking-block')).toContainText('先核对引用边界');
    await expect(page.getByText('已自动保存', { exact: true })).toBeVisible({ timeout: 5_000 });

    await page.route('**/notes/JS-03/organize/stream', async (route) => {
      const response = await route.fetch();
      const body = await response.text();
      const longThinking = Array.from({ length: 90 }, (_, index) => `第 ${index + 1} 步：核对原始笔记与学习资料的对应关系。`).join('\n\n');
      const thinkingEvent = `event: thinking\ndata: ${JSON.stringify({ delta: longThinking })}\n\n`;
      await route.fulfill({ response, body: body.replace('event: done', `${thinkingEvent}event: done`) });
    });
    const streamResponse = page.waitForResponse((response) => response.url().includes('/notes/JS-03/organize/stream'));
    await page.getByRole('button', { name: '用 AI 整理并核对' }).click();
    const response = await streamResponse;
    expect(response.headers()['content-type']).toContain('text/event-stream');
    expect((await response.body()).toString()).toContain('event: progress');
    await expect(page.getByText(/已生成安全排版稿/)).toBeVisible();
    await expect(page.locator('.organized .markdown-content')).toContainText('类型与不可变更新');
    const thinkingPanel = page.locator('.organized details.thinking-panel');
    await expect(thinkingPanel).toHaveJSProperty('open', false);
    await thinkingPanel.locator('summary').click();
    const thinkingViewport = thinkingPanel.locator('.thinking-panel__content');
    const thinkingMetrics = await thinkingViewport.evaluate((element) => ({ clientHeight: element.clientHeight, scrollHeight: element.scrollHeight }));
    expect(thinkingMetrics.scrollHeight).toBeGreaterThan(thinkingMetrics.clientHeight);
    expect(thinkingMetrics.clientHeight).toBeLessThanOrEqual(360);
    const noteCardHeights = await page.locator('.notes-layout > .content-card').evaluateAll((items) => items.map((item) => item.getBoundingClientRect().height));
    expect(Math.abs((noteCardHeights[0] ?? 0) - (noteCardHeights[1] ?? 0))).toBeLessThanOrEqual(1);

    await page.goto('/notes');
    expect(await page.locator('.notes-header').evaluate((element) => element.getBoundingClientRect().height)).toBeLessThan(240);
    const sort = page.getByLabel('笔记排序');
    await expect(sort).toHaveValue('knowledge');
    await expect(page.locator('.notes-index section button code').first()).toHaveText('JS-02');
    await sort.selectOption('updated_desc');
    await expect(page.locator('.notes-index section button code').first()).toHaveText('JS-03');
  });

  test('学习台不分配每日任务并支持回顾式打卡', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: '学习台' })).toBeVisible();
    await expect(page.getByText('这里没有泛化每日任务', { exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: '按你的节奏积累' })).toBeVisible();
    await expect(page.getByText('M3 已掌握', { exact: true })).toBeVisible();
    await expect(page.getByText('M4 稳定掌握', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: /记录今日学习|修改今日打卡/ }).click();
    await expect(page.getByRole('heading', { name: '今天实际学了什么？' })).toBeVisible();
    await expect(page.getByText(/系统只记录事实，不检查计划/)).toBeVisible();
  });

  test('关系图可浏览路径、搜索知识点并进入局部关系', async ({ page }) => {
    await page.goto('/knowledge/graph');
    await expect(page.getByRole('heading', { name: '沿着关系理解知识' })).toBeVisible();
    const domains = (await (await page.request.get('/api/v1/knowledge/domains')).json()).data;
    const points = (await (await page.request.get('/api/v1/knowledge/points')).json()).data.items;
    const domain = points.find((p: {code:string}) => p.code === 'AIAPP-03').domainCode;
    await expect(page.locator('.domain-node')).toHaveCount(domains.length);
    await expect(page.locator('.vue-flow__edge')).toHaveCount(0);
    await page.locator('.domain-node').filter({ hasText: domains.find((d: {code:string}) => d.code === domain).title }).click();
    await expect(page.locator('.knowledge-node')).toHaveCount(points.filter((p: {domainCode:string}) => p.domainCode === domain).length);
    await expect(page.locator('.vue-flow__edge')).not.toHaveCount(0);

    await page.getByLabel('定位知识点').fill('AIAPP-03');
    await page.locator('.search-results button').filter({ hasText: 'AIAPP-03' }).click();
    await expect(page.getByText('AIAPP-03', { exact: true }).last()).toBeVisible();
    await expect(page.getByText('单击选择 · 双击打开知识点')).toBeVisible();
    await expect(page.locator('.graph-inspector')).toContainText('AIAPP-03');
    await page.locator('.open-point-button').click();
    await expect(page.locator('.point-hero h1 code')).toHaveText('AIAPP-03');
  });

  test('系统页说明自主节奏、数据备份和重置保留笔记', async ({ page }) => {
    await page.route('**/api/v1/system/ai/status', async (route) => {
      await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ data: { configured: true, provider: 'deepseek', model: 'e2e-model', connectionOk: false }, meta: { requestId: 'e2e-ai-failed' } }) });
    });
    await page.route('**/api/v1/system/executor/status', async (route) => {
      await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ data: { available: false, type: 'disabled', warnings: ['Executor disabled by configuration', 'Code execution is disabled for security reasons', 'Assessment will require manual review for code questions'] }, meta: { requestId: 'e2e-executor-safe' } }) });
    });
    await page.goto('/settings');
    await expect(page.getByRole('heading', { name: '系统与数据' })).toBeVisible();
    await expect(page.getByText(/旧分组仅供查阅，个人建议依据学习状态和方向生成/)).toBeVisible();
    await expect(page.locator('#main-content')).not.toContainText(/核心批次|求职优先|先 React\/Vue/);
    await expect(page.getByText('223 个知识点')).toBeVisible();
    await expect(page.getByText('20 个领域已入库')).toBeVisible();
    await expect(page.getByText(/每天自动创建一次一致性快照/)).toBeVisible();
    await expect(page.getByText(/清空进度，但保留全部笔记/)).toBeVisible();
    const aiCard = page.locator('.status-card').filter({ hasText: 'DeepSeek' });
    await expect(aiCard).toHaveClass(/status-bad/);
    await expect(aiCard).toContainText('连接失败');
    await expect(page.getByText('当前采用保守复核模式')).toBeVisible();
    await expect(page.getByText('代码执行器已在当前配置中关闭。')).toBeVisible();
    await expect(page.getByText('Executor disabled by configuration')).toHaveCount(0);
  });

  test('岗位创建与 CSV 导入先预览再写入，并符合键盘对话框契约', async ({ page }) => {
    await page.goto('/jobs');
    await expect(page.locator('.empty-guide li')).toHaveCount(3);
    await expect(page.getByText('记录事实', { exact: true })).toBeVisible();

    await page.keyboard.press('Tab');
    const skipLink = page.getByRole('link', { name: '跳到主要内容' });
    await expect(skipLink).toBeFocused();
    await skipLink.press('Enter');
    await expect(page.locator('#main-content')).toBeFocused();

    const createTrigger = page.getByRole('button', { name: '新增岗位' });
    await createTrigger.click();
    const createDialog = page.getByRole('dialog', { name: '新增一个真实岗位' });
    await expect(createDialog.getByLabel('公司名称')).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(createDialog.getByRole('button', { name: '关闭' })).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(createDialog.getByRole('button', { name: '取消' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(createTrigger).toBeFocused();

    await createTrigger.click();
    await createDialog.getByLabel('公司名称').fill('质量验收科技');
    await createDialog.getByLabel('岗位名称').fill('高级前端工程师');
    await createDialog.getByLabel('来源平台').fill('公司官网');
    await createDialog.getByRole('button', { name: '创建岗位' }).click();
    await expect(page.getByRole('status')).toContainText('已创建 质量验收科技 · 高级前端工程师');
    await expect(page.getByRole('button', { name: /质量验收科技.*高级前端工程师/ })).toBeVisible();
    expect(await page.locator('.kanban-column').count()).toBeGreaterThanOrEqual(4);
    await expect(page.locator('.empty-column').first()).toBeVisible();

    await page.getByRole('button', { name: '导入 CSV' }).click();
    const importDialog = page.getByRole('dialog', { name: '先预览，再导入岗位' });
    await importDialog.getByRole('button', { name: '填入格式示例' }).click();
    await importDialog.getByRole('button', { name: '先检查并预览' }).click();
    await expect(importDialog).toContainText('全部通过服务端校验');
    await expect(importDialog.getByRole('button', { name: /确认导入 \d+ 个岗位/ })).toBeEnabled();
    await importDialog.getByRole('button', { name: /确认导入 \d+ 个岗位/ }).click();
    await expect(page.getByRole('status')).toContainText('导入');
  });

  test('恢复数据必须先展示当前值、恢复后值和差异', async ({ page }) => {
    await page.goto('/settings');
    const note = `端到端恢复预览 ${Date.now()}`;
    await page.getByPlaceholder('给这份快照加一句备注（可选）').fill(note);
    await page.getByRole('button', { name: '创建本地快照' }).click();
    await expect(page.getByRole('status')).toContainText('本地数据库快照已创建');

    const backup = page.locator('.backup-list article').filter({ hasText: note });
    await backup.getByRole('button', { name: '预览恢复' }).click();
    const dialog = page.getByRole('dialog', { name: '确认按预览结果恢复？' });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('当前');
    await expect(dialog).toContainText('恢复后');
    await expect(dialog).toContainText('变化');
    await expect(dialog).toContainText('知识点');
    await expect(dialog.getByRole('button', { name: '按此差异恢复' })).toBeVisible();
    await dialog.getByRole('button', { name: '取消' }).click();
    await expect(backup.getByRole('button', { name: '预览恢复' })).toBeFocused();
  });

  test('本地个人数据 JSON 必须完整校验并预览后才能导入', async ({ page }) => {
    const exportResponse = await page.request.get('/api/v1/data/export');
    expect(exportResponse.ok()).toBe(true);
    const snapshot = (await exportResponse.json() as { data: unknown }).data;
    await page.goto('/settings');

    const chooseButton = page.getByRole('button', { name: '选择 JSON 并预览' });
    const fileChooserPromise = page.waitForEvent('filechooser');
    await chooseButton.click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles({
      name: 'career-atlas-existing-export.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(snapshot)),
    });

    const dialog = page.getByRole('dialog', { name: '确认导入这份个人数据？' });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('career-atlas-existing-export.json');
    await expect(dialog).toContainText('文件导出时间');
    await expect(dialog).toContainText('个人数据类别');
    await expect(dialog).toContainText('知识点进度');
    await expect(dialog).toContainText('当前');
    await expect(dialog).toContainText('导入后');
    await expect(dialog.getByRole('button', { name: '按预览结果导入' })).toBeVisible();
    await dialog.getByRole('button', { name: '取消' }).click();
    await expect(chooseButton).toBeFocused();
  });

  test('窄屏下主导航和脑图没有页面级横向溢出', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/knowledge/map');
    await expect(page.getByRole('heading', { name: '把知识连成一张图' })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    await expect(page.getByRole('link', { name: /学习台/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /笔记中心/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /核心路线/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /知识体系/ })).toHaveAttribute('aria-current', 'page');
  });

  test('未知地址提供可恢复入口，跨页面导航回到顶部', async ({ page }) => {
    await page.goto('/this-route-does-not-exist');
    await expect(page.getByRole('heading', { name: '这条路线还没有内容' })).toBeVisible();
    await expect(page.getByRole('button', { name: '回到学习台' })).toBeVisible();
    await page.getByRole('button', { name: '打开知识体系' }).click();
    await expect(page).toHaveURL(/\/knowledge\/map$/);

    await page.goto('/plan');
    await expect(page.getByRole('heading', { name: '核心学习路线' })).toBeVisible();
    await page.locator('.week-list article').last().scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    await page.getByRole('link', { name: /学习台/ }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  });

  test('窄屏下新学习路径没有页面级横向溢出', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    for (const path of ['/', '/knowledge', '/knowledge/graph', '/notes', '/plan', '/knowledge/WEB-01']) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${path} 存在横向溢出`).toBeLessThanOrEqual(1);
    }
  });
});
