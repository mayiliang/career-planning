import { expect, test, type Locator, type Page } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';

export function registerComponentJourney(code: 'REACT-03' | 'REACT-04' | 'VUE-02' | 'VUE-03' | 'VUE-04' | 'VUE-05' | 'WEB-01' | 'JS-01' | 'JS-03') {
  const graph = code === 'JS-03';
  const js = graph || code === 'JS-01';
  const web = code === 'WEB-01';
  test.use({ actionTimeout: 8_000 });
  const recovery = code === 'VUE-05';
  const design = code === 'VUE-04';
  const editor = code === 'VUE-03';
  const vue = code.startsWith('VUE-');
  const debugging = recovery || code === 'VUE-02';
  const profile = design ? 'DESIGN_CASE' : debugging ? 'DEBUGGING' : 'CODING';
  const origin = js || web ? 'https://developer.mozilla.org/zh-CN/docs/' : vue ? 'https://cn.vuejs.org/' : 'https://zh-hans.react.dev/';
  const room = code === 'REACT-04';
  const guide = graph ? 'js-03-types-equality-copy-immutability.md' : js ? 'js-01-execution-context-scope-closure.md' : web ? 'web-01-html-semantics-forms-accessibility.md' : recovery ? 'vue-05-lifecycle-effects-async-recovery.md' : design ? 'vue-04-typed-components-slots-model-teleport.md' : editor ? 'vue-03-template-directives-events-forms.md' : vue ? 'vue-02-ref-reactive-computed-boundaries.md' : room ? 'react-04-effects-external-sync-cleanup.md' : 'react-03-state-model-derived-controlled.md';
  const previous = graph ? 'JS-01' : js ? '共同基础入口' : web ? 'JS-03' : recovery ? 'VUE-04' : design ? 'VUE-03' : editor ? 'VUE-02' : vue ? 'VUE-01' : room ? 'REACT-03' : 'REACT-02';
  const version = graph ? 'js03-graph-v1' : js ? 'js01-binding-v1' : web ? 'web01-name-v1' : recovery ? 'vue05-recovery-v1' : design ? 'vue04-contract-v1' : editor ? 'vue03-editor-v1' : vue ? 'vue02-filter-v1' : room ? 'react04-room-v1' : 'react03-form-v1';
  const materialPath = `/knowledge/materials/${guide}/${code.toLowerCase()}`;
  const detailPath = '/knowledge/' + code;
  const formSection = graph ? '从共享对象到独立快照' : js ? '等三个回调到齐再核对' : web ? '在同一页填写姓名和调整设置' : recovery ? '手动推进资料工作区' : design ? '谁决定筛选结果' : editor ? '三份同名资料的编辑页' : vue ? '筛选实验' : room ? '手动推进房间连接' : '同步价格与数量表单';
  const diagnosisSection = graph ? '分开排查串改和克隆异常' : js ? '分开修复三处故障' : web ? '分别破坏名称归焦和描述' : recovery ? '沿日志核对六个时刻' : design ? '六个独立反例' : editor ? '四份独立的表单故障' : vue ? '十项预测表' : room ? '从同一轮日志排除故障' : '独立排错与空数量复测';
  const practiceId = 'strict-practice@' + version;
  const historicalSession = (graph ? 'a' : js ? '9' : web ? '8' : recovery ? '7' : design ? '6' : editor ? '5' : vue ? '2' : room ? '4' : '3') + '8107d0d-8a15-4f08-95ef-19a44cdd8f13';
  const historicalQuestion = (graph ? 'a' : js ? '9' : web ? '8' : recovery ? '7' : design ? '6' : editor ? '5' : vue ? '2' : room ? '4' : '3') + '4d48728-2190-430c-8588-20afacdf913c';
  const historicalAnswer = (graph ? 'a' : js ? '9' : web ? '8' : recovery ? '7' : design ? '6' : editor ? '5' : vue ? '2' : room ? '4' : '3') + '431792c-2574-4e21-8cf7-24f943c9d513';
  const historicalResult = (graph ? 'a' : js ? '9' : web ? '8' : recovery ? '7' : design ? '6' : editor ? '5' : vue ? '2' : room ? '4' : '3') + '5cc1f75-3242-414a-b0fb-d98982b65e13';
  const officialSources = graph ? [
    {'title': 'MDN 数据类型', 'path': 'Web/JavaScript/Guide/Data_structures', 'heading': '访问器属性', 'focus': '读取属性时执行的代码'},
    {'title': 'MDN 相等比较', 'path': 'Web/JavaScript/Guide/Equality_comparisons_and_sameness', 'heading': '注意：Object.is() 和 NaN', 'focus': '同值比较的数字边界'},
    {'title': 'MDN 结构化克隆', 'path': 'Web/API/Window/structuredClone', 'heading': '描述', 'focus': '克隆后的自引用'},
    {'title': 'MDN 数组映射', 'path': 'Web/JavaScript/Reference/Global_Objects/Array/map', 'heading': '返回值', 'focus': '返回新数组与元素身份'},
    {'title': 'MDN JSON 序列化', 'path': 'Web/JavaScript/Reference/Global_Objects/JSON/stringify', 'heading': '关于序列化循环引用的问题', 'focus': '循环图抛错的原因'},
    {'title': 'MDN Worker 克隆', 'path': 'Web/API/WorkerGlobalScope/structuredClone', 'heading': '异常', 'focus': '不可克隆的函数属性'},
    {'title': 'MDN 带键集合', 'path': 'Web/JavaScript/Guide/Keyed_collections', 'heading': 'Map 和 Set 的键值相等', 'focus': '集合识别键的规则'}
  ] : js ? [
    { title: 'MDN 闭包', path: 'Web/JavaScript/Guide/Closures', heading: '在循环中创建闭包：一个常见错误', focus: '区分共享与独立绑定' },
    { title: 'MDN 移除监听', path: 'Web/API/EventTarget/removeEventListener', heading: '匹配要删除的事件监听器', focus: '核对函数身份和捕获标志' },
  ] : web ? [
    { title: 'MDN ARIA', path: 'Web/Accessibility/ARIA', heading: '支持', focus: '原生语义优先' },
    { title: 'MDN dialog 元素', path: 'Web/HTML/Reference/Elements/dialog', heading: '无障碍考虑', focus: '初始焦点和退出' },
    { title: 'MDN label', path: 'Web/HTML/Reference/Elements/label', heading: '属性', focus: '核对 for 与 id' },
    { title: 'MDN 表单数据校验', path: 'Learn_web_development/Extensions/Forms/Form_validation', heading: 'required 属性', focus: '核对必填约束' },
    { title: 'MDN FormData', path: 'Web/API/FormData/FormData', heading: '参数', focus: '核对表单取值' },
  ] : recovery ? [
    { title: '生命周期', path: 'guide/essentials/lifecycle#registering-lifecycle-hooks', heading: '注册周期钩子', focus: '核对同步注册' },
    { title: '侦听器', path: 'guide/essentials/watchers#side-effect-cleanup', heading: '副作用清理', focus: '核对旧轮失效' },
    { title: '缓存', path: 'guide/built-ins/keep-alive#max-cached-instances', heading: '最大缓存实例数', focus: '区分停用和淘汰' },
    { title: '异步组件', path: 'guide/components/async#loading-and-error-states', heading: '加载与错误状态', focus: '区分等待和失败' },
    { title: '错误捕获', path: 'api/composition-api-lifecycle#onerrorcaptured', heading: 'onErrorCaptured()', focus: '追踪后代错误传播' },
    { title: 'Suspense', path: 'guide/built-ins/suspense#error-handling', heading: '错误处理', focus: '核对实验性等待边界' },
  ] : design ? [
    { title: 'Props', path: 'guide/components/props#one-way-data-flow', heading: '单向数据流', focus: '检查嵌套写入' },
    { title: '组件事件', path: 'guide/components/events#emitting-and-listening-to-events', heading: '触发与监听事件', focus: '确认直接监听者' },
    { title: '组件模型', path: 'guide/components/v-model#under-the-hood', heading: '底层机制', focus: '拆开值与请求' },
    { title: '插槽', path: 'guide/components/slots#scoped-slots', heading: '作用域插槽', focus: '核对资料和索引' },
    { title: '透传属性', path: 'guide/components/attrs#disabling-attribute-inheritance', heading: '禁用 Attributes 继承', focus: '检查监听落点' },
    { title: '类型化宏', path: 'api/sfc-script-setup#defineslots', heading: 'defineSlots()', focus: '检查参数类型' },
    { title: 'Teleport', path: 'guide/built-ins/teleport#using-with-components', heading: '搭配组件使用', focus: '区分组件树和 DOM' },
  ] : editor ? [
    { title: '模板语法', path: 'guide/essentials/template-syntax#calling-functions', heading: '调用函数', focus: '避免绑定表达式产生副作用' },
    { title: '列表渲染', path: 'guide/essentials/list#maintaining-state-with-key', heading: '通过 key 管理状态', focus: '区分节点与位置' },
    { title: '事件处理', path: 'guide/essentials/event-handling#event-modifiers', heading: '事件修饰符', focus: '区分默认行为与传播' },
    { title: '表单输入绑定', path: 'guide/essentials/forms#text', heading: '文本', focus: '组合输入时机' },
  ] : vue ? [
    { title: '响应式基础', path: 'guide/essentials/reactivity-fundamentals#dom-update-timing', heading: 'DOM 更新时机', focus: '状态写入与 DOM 提交' },
    { title: '计算属性', path: 'guide/essentials/computed#best-practices', heading: '最佳实践', focus: '计算时保留源数据' },
    { title: '响应式 API 进阶', path: 'api/reactivity-advanced#shallowref', heading: 'shallowRef()', focus: '整体替换与对象身份' },
  ] : room ? [
    { title: 'useEffect', path: 'reference/react/useEffect#parameters', heading: '参数', focus: '依赖改变与卸载时逐轮清理的顺序' },
    { title: '使用 Effect 进行同步', path: 'learn/synchronizing-with-effects#what-are-effects-and-how-are-they-different-from-events', heading: '什么是 Effect，它与事件（event）有何不同？', focus: '区分渲染计算、用户意图与外部同步' },
  ] : [
    {
      title: '选择 State 结构',
      path: 'learn/choosing-the-state-structure#avoid-redundant-state',
      heading: '避免冗余的 state',
      focus: '用当前价格和有效数量在渲染时计算 total',
    },
    {
      title: '在组件间共享状态',
      path: 'learn/sharing-state-between-components#lifting-state-up-by-example',
      heading: '举例说明一下状态提升',
      focus: '区分 App 负责的记录和当前选择与 Editor 自己的数量文本和草稿',
    },
    {
      title: '对 state 进行保留和重置',
      path: 'learn/preserving-and-resetting-state#resetting-a-form-with-a-key',
      heading: '使用 key 重置表单',
      focus: '同一记录刷新保留输入，切换记录身份重置输入',
    },
  ] as const;
  const require = createRequire(new URL('../../server/package.json', import.meta.url));
  const Database = require('better-sqlite3');

  function openTestDatabase() {
    const directory = process.env.CAREER_ATLAS_E2E_DATA_DIR;
    if (!directory) throw new Error(code + ' 测试需要 globalSetup 的隔离数据库');
    return new Database(join(directory, 'career-atlas.db'));
  }

  function seedLegacyEvidence() {
    const db = openTestDatabase();
    try {
      db.transaction(() => {
        const savePractice = db.prepare(
          `INSERT OR REPLACE INTO learning_practice_attempts
          (id,knowledge_point_code,activity_id,submission_md,code,execution_output,status,created_at,updated_at)
          VALUES (?,'${code}',?,?,?,'旧输出','DRAFT','2026-10-02','2026-10-02')`,
        );
        savePractice.run(code+'-legacy', 'strict-practice', '早期练习原答卷', '旧源码');
        savePractice.run(code+'-structure', 'foundation-structure-draft', '待修订期结构草稿原文', '结构草稿源码');
        db.prepare(
          `INSERT OR IGNORE INTO assessment_sessions
          (id,knowledge_point_code,assessment_type,status,duration_minutes,created_at,updated_at)
          VALUES (?,'${code}','FIRST','GRADED',30,'2026-10-02','2026-10-02')`,
        ).run(historicalSession);
        db.prepare(
          `INSERT OR IGNORE INTO assessment_questions
          (id,session_id,question_type,dimension,question_content,max_score,order_index,created_at)
          VALUES (?,?,'ESSAY','practice',?,20,0,'2026-10-02')`,
        ).run(historicalQuestion, historicalSession, JSON.stringify({ question: '发布前的挑战原题' }));
        db.prepare(
          `INSERT OR IGNORE INTO assessment_answers
          (id,session_id,question_id,answer_content,answered_at,created_at,updated_at)
          VALUES (?,?,?,'旧挑战答案保留','2026-10-02','2026-10-02','2026-10-02')`,
        ).run(historicalAnswer, historicalSession, historicalQuestion);
        db.prepare(
          `INSERT OR IGNORE INTO assessment_results
          (id,session_id,verdict,confidence,feedback,created_at)
          VALUES (?,?,'PASS','0.9','旧挑战评分反馈保留','2026-10-02')`,
        ).run(historicalResult, historicalSession);
        db.prepare('UPDATE assessment_sessions SET result_id=? WHERE id=?').run(historicalResult, historicalSession);
      })();
    } finally {
      db.close();
    }
  }

  async function pointState(page: Page) {
    const response = await page.request.get('/api/v1/knowledge/points/' + code);
    expect(response.ok()).toBe(true);
    const point = (await response.json()).data;
    return { code: point.code, id: point.id, profile: point.challengeProfile, state: point.learningState, focus: point.currentFocus, mastery: point.masteryLevel };
  }

  async function readingState(page: Page) {
    const response = await page.request.get('/api/v1/knowledge/material-progress');
    expect(response.ok()).toBe(true);
    return (await response.json()).data.find((record: { guide: string; anchor: string }) => record.guide === guide && record.anchor === code.toLowerCase());
  }

  async function verifyOfficialSources(panel: Locator) {
    await expect(panel.locator(`a[href^="${origin}"]`)).toHaveCount(officialSources.length);
    const verified = [];
    for (const { title, path, heading, focus } of officialSources) {
      const url = origin + path;
      const source = panel.locator('div').filter({ has: panel.page().locator(`a[href="${url}"]`) });
      const link = source.getByRole('link', { name: `${title} ↗`, exact: true });
      const locator = `打开后定位到“${heading}”小节`;
      await expect(link).toBeVisible();
      await expect(link).toHaveAttribute('target', '_blank');
      await expect(source).toContainText(locator);
      await expect(source).toContainText(focus);
      verified.push({ title, href: await link.getAttribute('href'), locator, focus });
    }
    return verified;
  }

  for (const [size, viewport] of [
    ['desktop', { width: 1440, height: 1000 }],
    ['narrow', { width: 390, height: 844 }],
  ] as const) {
    test(`${code} 在 ${size} 承接 ${previous}，按小节阅读并查看练习、挑战与历史`, async ({ page, browser }, testInfo) => {
      test.setTimeout(75_000);
      await page.setViewportSize(viewport);
      const evidence = testInfo.outputPath('evidence');
      await mkdir(evidence, { recursive: true });
      const pages: Record<string, string> = {};
      async function capture(name: string) {
        pages[name] = page.url();
        await page.screenshot({ path: join(evidence, `${name}.png`), animations: 'disabled' });
      }

      expect((await page.request.post('/api/v1/import/reset-learning-progress', { data: {} })).ok()).toBe(true);
      const pref = (await (await page.request.get('/api/v1/learning/preferences')).json()).data;
      expect((await page.request.put('/api/v1/learning/preferences', {
        data: { frameworkChoice: js || web ? 'NONE' : vue ? 'UNDECIDED' : 'REACT', expectedRevision: pref.revision },
      })).ok()).toBe(true);
      if (vue) {
        await page.goto('/');
        const panel = page.getByRole('region', { name: '我的下一步', exact: true });
        await panel.getByLabel('框架方向').selectOption('VUE');
        await panel.getByRole('button', { name: '保存方向', exact: true }).click();
        await expect(panel).toContainText('补齐基础 · WEB-01');
        await capture('choice');
      }
      for (const code of graph ? ['JS-01'] : js ? [] : web ? ['JS-01', 'JS-03'] : vue ? ['WEB-01', 'VUE-01', ...(recovery ? ['VUE-02','VUE-03','VUE-04','JS-01','JS-04','JS-05'] : design ? ['VUE-02','VUE-03'] : editor ? ['VUE-02'] : [])] : ['JS-01', 'JS-03', 'WEB-01', 'REACT-01', 'REACT-02', ...(room ? ['REACT-03', 'JS-04', 'JS-05'] : [])]) {
        expect((await page.request.post(`/api/v1/learning/points/${code}/complete`)).ok()).toBe(true);
      }
      if (web || js) {
        // 前序框架用例可能已通读此篇，进度 API 只允许前进。仅重建隔离库的本条样本。
        const db = openTestDatabase();
        try { db.prepare('DELETE FROM material_reading_progress WHERE guide=? AND anchor=?').run(guide, code.toLowerCase()); }
        finally { db.close(); }
      }
      expect((await page.request.patch(`/api/v1${materialPath}/progress`, { data: { progressPercent: 31 } })).ok()).toBe(true);
      seedLegacyEvidence();
      const initial = await pointState(page);
      expect(initial).toMatchObject({ code, profile, mastery: 0 });
      const readingBefore = await readingState(page);
      expect(readingBefore).toMatchObject({ progressPercent: 31, completed: false });

      if (web || js) {
        const entry = js ? 'REACT-01' : 'VUE-01';
        await page.goto('/knowledge/' + entry);
        const panel = page.getByRole('region', { name: '框架入口基础' });
        await panel.getByRole('link', { name: '补学 ' + code, exact: true }).press('Enter');
        await expect(page.locator('.point-hero h1 code')).toHaveText(code);
        await capture('supplement');
        if (graph) {
          await page.getByRole('button', { name: '暂缓此知识点', exact: true }).click();
          await expect(page.getByRole('button', { name: '恢复学习', exact: true })).toBeVisible();
          await capture('deferred');
        }
        await page.getByRole('link', { name: '← 返回框架入口 ' + entry }).press('Enter');
        await expect(page.locator('.point-hero h1 code')).toHaveText(entry);
        if (graph) await expect(panel).toContainText('已暂缓，依赖仍需补齐');
        await capture('entry-return');
        if (graph) {
          await panel.getByRole('link', { name: '补学 JS-03', exact: true }).press('Enter');
          await page.getByRole('button', { name: '恢复学习', exact: true }).click();
          await expect(page.getByRole('button', { name: '暂缓此知识点', exact: true })).toBeVisible();
          expect(await pointState(page)).toEqual(initial);
        }
      }
      await page.goto(js && !graph ? '/' : '/knowledge/' + previous);
      const next = page.getByRole('region', { name: '我的下一步', exact: true }).getByRole('link', { name: new RegExp(code) });
      await expect(next).toBeVisible();
      if (graph) {
        const scope = page.getByRole('region', { name: '我的下一步', exact: true }).locator('details');
        await expect(scope).toContainText('已审 14 项，其中 14 项已发布考核');
        await expect(scope).toContainText('另有 209 项尚未纳入推荐');
      }
      await capture('previous-next');
      await next.click();
      await expect(page.locator('.point-hero h1 code')).toHaveText(code);
      const readiness = page.getByLabel('练习合同状态');
      await expect(readiness).toContainText('已发布考核合同 · ' + version);
      if (web || js) await expect(readiness).toContainText('无需站内前置');
      else await expect(readiness.getByRole('link', { name: previous, exact: true })).toHaveAttribute('href', recovery ? '/knowledge/VUE-04?entryReturn=VUE-05' : vue ? '/knowledge/' + previous : room ? '/knowledge/REACT-03?entryReturn=REACT-04' : '/knowledge/REACT-02');
      await capture('detail');
      if (room || recovery) {
        await readiness.getByRole('link', { name: 'JS-05', exact: true }).click();
        await expect(page.locator('.point-hero h1 code')).toHaveText('JS-05');
        const jsGuide = page.getByLabel('学习资料', { exact: true }).getByRole('link', { name: /中文主讲义/ }).first();
        await jsGuide.click();
        await expect(page.locator('.reader-content')).toContainText('取消之后仍要判断结果是否过期');
        await capture('js05');
        await page.getByRole('button', { name: '返回上一页 →', exact: true }).click();
        await page.getByRole('link', { name: recovery ? '← 返回 VUE-05 资料工作区' : '← 返回 REACT-04 房间实验' }).click();
        await expect(page.locator('.point-hero h1 code')).toHaveText(code);
      }

      const formLink = page.getByLabel('学习资料', { exact: true }).getByRole('link', { name: new RegExp(`^${formSection}`) });
      await formLink.click();
      await expect.poll(() => decodeURI(page.url())).toContain(`${materialPath}#${formSection}`);
      await expect(page.locator('[data-reader-ready="true"]')).toBeVisible();
      const article = page.locator('.reader-content');
      const formHeading = article.getByRole('heading', { name: formSection, exact: true });
      await expect(formHeading).toBeFocused();
      if (room) {
        const setupLink = article.getByRole('link', { name: '已建立的 React 工程' });
        const href = await setupLink.getAttribute('href');
        expect(decodeURIComponent(href ?? '')).toMatch(/react-01-render-purity-state-snapshot\.md\/(?:react-01#)?建立可复现的练习工程$/);
      }
      await expect(article.getByRole('heading', { name: web || js ? diagnosisSection : recovery ? '逐项复现工作区故障' : design ? '日期组件附件' : editor ? '三份同名资料的编辑页' : vue ? '十项预测表' : room ? '一次监听对应一份清理函数' : '先列事实再决定哪些需要 state', exact: true })).toBeAttached();
      await capture('material-form-section');
      const stateDiagram = js ? article.locator('pre').filter({ hasText: graph ? 'C2 (n=2)' : '同一次登记调用的 i' }) : article.locator('.mermaid-diagram[data-mermaid-state="ready"] svg');
      await expect(stateDiagram).toBeVisible();
      await stateDiagram.scrollIntoViewIfNeeded();
      if (js) expect(await stateDiagram.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
      await capture('material-state-diagram');
      if ((web || room || vue) && size === 'narrow') {
        const chart = article.locator('.mermaid-diagram');
        expect(await chart.evaluate(el => {
          el.scrollLeft = el.scrollWidth;
          return el.scrollLeft;
        })).toBeGreaterThan(0);
        await capture('material-state-diagram-b');
      }
      const tsx = article.locator(js ? '.code-block' : web ? '.code-block[data-language="html"]' : vue ? '.code-block[data-language="vue"]' : '.code-block[data-language="tsx"]').filter({ hasText: graph ? 'function experiment()' : js ? 'async function experiment()' : web ? 'function showError()' : recovery ? 'function advance()' : design ? 'function decide(' : editor ? 'function snapshot()' : vue ? 'class ReaderEngine' : room ? 'class RoomService' : 'function Editor({ record, onSubmit }' });
      await expect(tsx).toBeAttached();
      await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
      const copy = tsx.getByRole('button', { name: '复制代码' });
      await copy.focus();
      await page.keyboard.press('Enter');
      await expect(tsx.getByRole('button', { name: '已复制' })).toBeVisible();
      const pre = tsx.locator('pre');
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await pre.textContent());
      const blockOverflow = await pre.evaluate((el) => {
        const overflow = el.scrollWidth - el.clientWidth;
        el.scrollLeft = el.scrollWidth;
        const scrolled = el.scrollLeft;
        el.scrollLeft = 0;
        return { overflow, scrolled };
      });
      if (size === 'narrow') {
        expect(blockOverflow.overflow).toBeGreaterThan(0);
        expect(blockOverflow.scrolled).toBeGreaterThan(0);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
      await capture('material-code');
      const lab = js ? (await pre.textContent())! : '';
      const fixed = graph ? '// 原始预测：FTTFFTTFTTTTTFF\n' + lab : lab.replace('setTimeout(() => out(i), 0);', 'schedule(i);')
        .replace('for (var i', 'function schedule(value) { setTimeout(() => out(value), 0); }\n    for (var i');
      if (js) {
        for (const anchor of graph ? ['prejs-03'] : ['prejs-02','prejs-04']) {
          const link = article.locator('a[href$="/' + anchor + '"]').first();
          await link.press('Enter');
          await expect(page).toHaveURL(new RegExp('/' + anchor + '$'));
          await expect(page.locator('[data-reader-ready="true"]')).toBeVisible();
          await capture(anchor);
          await page.getByRole('button', { name: '返回上一页 →', exact: true }).click();
          await expect(link).toBeInViewport();
          await capture(anchor + '-return');
        }
      }

      if (size === 'narrow') await page.getByRole('button', { name: '打开本页目录' }).click();
      const toc = page.getByLabel('本页目录');
      await expect(toc.getByText('正在查阅相关小节')).toBeVisible();
      if (design) {
        await toc.getByRole('button', { name: '日期组件附件', exact: true }).press('Enter');
        await expect(article.getByRole('heading', { name: '日期组件附件', exact: true })).toBeFocused();
        await expect(article.locator('table').nth(1).locator('tbody tr')).toHaveCount(3);
        await capture('material-date');
        if (size === 'narrow') await page.getByRole('button', { name: '打开本页目录' }).click();
      }
      if (graph) {
        await toc.getByRole('button', { name: '先预测十五次比较', exact: true }).press('Enter');
        await expect(article.getByRole('heading', { name: '先预测十五次比较', exact: true })).toBeFocused();
        await expect(article.locator('table').first().locator('tbody tr')).toHaveCount(15);
        await expect(article.getByRole('link', { name: '原型查找', exact: true })).toHaveAttribute('href', /js-02-prototype/);
        await capture('predictions');
        const cloneDiagram = article.locator('pre').filter({ hasText: 'C3 (n=1)' });
        await cloneDiagram.scrollIntoViewIfNeeded();
        expect(await cloneDiagram.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
        await capture('clone-diagram');
        if (size === 'narrow') await page.getByRole('button', { name: '打开本页目录' }).click();
      }
      const diagnosisEntry = toc.getByRole('button', { name: diagnosisSection, exact: true });
      await diagnosisEntry.focus();
      await page.keyboard.press('Enter');
      await expect(article.getByRole('heading', { name: diagnosisSection, exact: true })).toBeFocused();
      expect(decodeURI(page.url())).toContain(`${materialPath}#${diagnosisSection}`);
      if (vue) {
        await expect(article.locator('table').first().locator('tbody tr')).toHaveCount(design || recovery ? 6 : editor ? 3 : 10);
        await expect(article.getByRole('link', { name: 'VUE-01 的练习工程' })).toHaveAttribute('href', /vue-01-vite-sfc/);
      }
      await capture('material-diagnosis-section');
      if (vue && size === 'narrow') {
        expect(await article.locator('table').first().evaluate(table => {
          table.scrollLeft = table.scrollWidth;
          return table.scrollLeft;
        })).toBeGreaterThan(0);
        await capture('prediction-reasons');
      }
      // 官方参考链接沿用阅读器对外部链接的安全属性。
      if (web) await expect(article.getByRole('link', { name: 'React 的渲染与提交' })).toHaveAttribute('href', /react-01-render/);
      const reference = article.locator(graph ? 'a[href$="/Equality_comparisons_and_sameness"]' : js ? 'a[href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Closures"]' : web ? 'a[href="https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog"]' : recovery ? 'a[href="https://cn.vuejs.org/guide/essentials/watchers.html"]' : design ? 'a[href="https://cn.vuejs.org/guide/components/props.html"]' : editor ? 'a[href="https://cn.vuejs.org/guide/essentials/list.html"]' : vue ? 'a[href="https://cn.vuejs.org/guide/essentials/computed.html"]' : room ? 'a[href="https://react.dev/reference/react/useEffect"]' : 'a[href="https://zh-hans.react.dev/learn/preserving-and-resetting-state"]');
      await expect(reference.first()).toHaveAttribute('target', '_blank');
      await expect(reference.first()).toHaveAttribute('rel', /noopener/);
      await expect(page.getByText('本次查阅小节，不改变整篇阅读进度')).toBeAttached();
      await page.getByRole('button', { name: '返回上一页 →', exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${detailPath}$`));
      await expect(formLink).toBeInViewport();
      expect(await readingState(page)).toEqual(readingBefore);
      expect(await pointState(page)).toEqual(initial);

      await page.getByRole('button', { name: '在系统中开始并完成 →' }).click();
      const workspace = page.locator('.practice-workspace');
      await expect(workspace.getByLabel('具体任务题干')).toContainText(js ? formSection : recovery ? '手动推进资料工作区' : design ? '谁决定筛选结果' : editor ? '三份同名资料的编辑页' : vue ? '十项预测表' : room ? '房间' : '表单');
      if (!js && !debugging && !design) await expect(workspace.getByText(room ? '房间实验源码' : '表单源码', { exact: true })).toBeVisible();
      await expect(workspace.getByRole('button', { name: /执行并捕获输出/ })).toHaveCount(js ? 1 : 0);
      if (editor) await expect(workspace).toContainText('在 Vue 工程运行组件');
      if (web) {
        await expect(workspace).toContainText('在浏览器打开原生 HTML');
        await expect(workspace).not.toContainText('工程运行组件');
      }
      const practiceSources = workspace.locator('.source-contract');
      const practiceOfficialSources = await verifyOfficialSources(practiceSources);
      await practiceSources.screenshot({ path: join(evidence, 'practice-official-sources.png'), animations: 'disabled' });
      const practiceSource = workspace.getByRole('link', { name: new RegExp(`^${formSection}`) });
      const [practiceReader] = await Promise.all([page.waitForEvent('popup'), practiceSource.click()]);
      const openedHeading = practiceReader.locator('.reader-content').getByRole('heading', { name: formSection, exact: true });
      await expect(openedHeading).toBeFocused();
      await expect.poll(() => decodeURI(practiceReader.url())).toContain(`${materialPath}#${formSection}`);
      await practiceReader.close();
      const report = workspace.getByLabel('实现说明与验证记录', { exact: true });
      // 页面可能恢复前一用例保存的部分答卷。以本次导入的活动模板构造结构完整的对照组。
      const template: string = js
        ? (await (await page.request.get('/api/v1/knowledge/points/' + code)).json()).data.learningActivities
          .find((item: { id: string }) => item.id === practiceId).submissionTemplate
        : web ? await report.inputValue() : '';
      const draft = graph ? '# 固定输入\n从 A 更新，旧 B 仍为 1。' : js ? '# 固定输入\nA/B 分别订阅，三次定时交付。' : web ? '# 浏览器运行记录\n空提交回到姓名。' : recovery ? '# 复现基线\n逐轮核对写入。' : design ? '# 首考题 3：方案产出\n在 Vue 工程核对日期提交与焦点。' : editor ? '# 浏览器运行记录\n隐藏 a 后检查 b 的原节点和草稿。' : vue ? '# 复现基线\n比较源数组和派生计数。' : room ? `# 浏览器运行记录\n${size}：记录 A 退订、B 建立和旧消息交付。` : `# 浏览器运行记录\n${size}：A 价格刷新为 12 后总额为 24；切换 B。\n\n提交日志将随实际实现补充。`;
      const executions: Record<string,string> = {};
      if (js) {
        const editor = workspace.getByLabel('练习代码', { exact: true });
        const output = workspace.locator('.execution-output');
        const retest = lab.replace('fixture.self = fixture;', "fixture.self = fixture;\n  fixture.map.set('x', fixture);");
        for (const [name, script, status] of graph ? [
          ['wrong-root', retest.replace('clone = structuredClone(fixture);', "clone = structuredClone(fixture); clone.map.set('x', fixture);"), 'ERROR'],
          ['retest', retest, 'SUCCESS'], ['baseline', fixed, 'SUCCESS'],
        ] : [
          ['baseline', lab, 'ERROR'], ['missing', lab.replace('i < 3', 'i < 2'), 'TIMEOUT'],
          ['retest', lab.replace('for (var i', 'for (let i'), 'SUCCESS'], ['parameter', fixed, 'SUCCESS'],
        ]) {
          await editor.fill(script);
          await expect(output).toHaveAttribute('data-status', 'NOT_RUN');
          await workspace.getByRole('button', { name: /执行并捕获输出/ }).click();
          await expect(workspace.getByRole('button', { name: /执行并捕获输出/ })).toBeEnabled();
          await expect(output).toHaveAttribute('data-status', status);
          const log = await output.locator('pre').innerText();
          executions[name] = log;
          if (status === 'TIMEOUT') expect(log).toMatch(/自动终止/);
          else {
            const { actual, expected } = JSON.parse(log.split('\n')[0]);
            if (graph) {
              expect(actual).toMatchObject({
                x: name === 'wrong-root' ? 'fixture' : name === 'retest' ? 'clone' : 1,
                graph: { root: true, date: true, set: true, child: true, self: true, map: name !== 'wrong-root' },
                alias: true, afterA: [1,1,1], afterB: [1,1,1], shared: true, isolated: true, array: true, path: true,
                original: [1,4], time: 0, rejected: 'DataCloneError',
              });
            } else expect(actual.loop).toEqual(name === 'baseline' ? [3,3,3] : [0,1,2]);
            expect(actual.rows).toEqual(expected.rows);
            if (status === 'SUCCESS') expect(log).toContain('[ASSERT PASS] contract-boundary');
            else expect(log).toContain('Assertion failed');
          }
          await output.scrollIntoViewIfNeeded();
          await capture('worker-' + name);
        }
      } else if (!debugging && !design) await workspace.getByLabel('练习代码', { exact: true }).fill(web ? '<!doctype html><title>登记草稿</title>' : editor ? '// 待补 Vue 组件源码' : '// 待补完整 React 组件源码');
      await workspace.getByLabel(debugging || design ? '在系统中完成练习' : '实现说明与验证记录', { exact: true }).fill(draft);
      await workspace.getByRole('button', { name: '保存草稿', exact: true }).click();
      await expect(workspace.getByText('练习草稿、代码和执行输出已经保存。')).toBeVisible();
      await capture('practice');
      for (const [version, content] of [
        ['framework-foundation-legacy', '早期练习原答卷'],
        ['framework-foundation-draft', '待修订期结构草稿原文'],
      ] as const) {
        await workspace.getByText(`历史练习 · ${version} · 只读证据`, { exact: true }).click();
        await expect(workspace.getByText(content, { exact: true })).toBeVisible();
      }
      await workspace.getByText('早期练习原答卷', { exact: true }).scrollIntoViewIfNeeded();
      await capture('practice-history');
      const stateAfterPractice = await pointState(page);
      expect(stateAfterPractice).toEqual(initial);
      const db = openTestDatabase();
      try {
        expect(db.prepare('SELECT submission_md FROM learning_practice_attempts WHERE activity_id=?').get(practiceId))
          .toEqual({ submission_md: draft });
      } finally {
        db.close();
      }

      if (js || web) {
        // 暂时移除隔离库的主讲义链接，真实服务应返回结构通过的 DRAFT。
        const isolated = openTestDatabase();
        const source = isolated.prepare('SELECT study_material_md FROM knowledge_points WHERE code=?').pluck().get(code);
        const replace = isolated.prepare('UPDATE knowledge_points SET study_material_md=? WHERE code=?');
        try {
          replace.run('缺少主讲义的隔离样本', code);
          await report.fill(template.replace(/^# .+$/gm, '$&\n隔离结构检查，暂时缺少主讲义资料。'));
          await workspace.getByRole('button', { name: '提交并验证', exact: true }).click();
          await expect(workspace).toContainText('仅通过结构检查，已保存草稿，未记为完成。');
          await expect(workspace).not.toContainText('已通过系统验证并保存为完成证据');
          await expect(workspace.locator('.validation-result')).toContainText('必需机制正文缺失或超出预算');
          expect(isolated.prepare('SELECT status FROM learning_practice_attempts WHERE activity_id=?').pluck().get(practiceId)).toBe('DRAFT');
          await workspace.locator('.validation-result').scrollIntoViewIfNeeded();
          await capture('structure-draft');
        } finally {
          replace.run(source, code);
          isolated.close();
        }
        expect(await pointState(page)).toEqual(initial);
      }

      await page.getByRole('button', { name: '我的笔记', exact: true }).click();
      await page.getByLabel('Markdown 原始笔记', { exact: true }).fill(graph ? '共用对象时沿修改路径复制。' : js ? '闭包读取变量绑定。' : web ? '标签与描述分开检查。' : recovery ? '核对失效清理。' : design ? '分开验证放置与模态。' : editor ? '用业务 ID 验证焦点与提交。' : vue ? '整体替换筛选条件。' : room ? '卸载后核对旧回调的交付和写入日志。' : '价格来自记录；总额从当前值计算，编辑器按记录身份重建。');
      await page.getByRole('button', { name: '我已阅读资料并完成笔记', exact: true }).click();
      await expect(page.getByText('已学完 ✓', { exact: true })).toBeVisible();
      expect(await pointState(page)).toMatchObject({ state: 'LEARNED', mastery: 0 });
      const routeAfterCompletion = (await (await page.request.get('/api/v1/learning/route')).json()).data;
      if (js) expect(routeAfterCompletion.next.code).toBe(graph ? 'WEB-01' : 'JS-03');
      if (graph) {
        const nextStep = page.getByRole('region', { name: '我的下一步', exact: true }).locator('a.next');
        await expect(nextStep).toContainText('WEB-01');
        await nextStep.press('Enter');
        await expect(page.locator('.point-hero h1 code')).toHaveText('WEB-01');
        await capture('web01');
        await page.goBack();
        await expect(page.locator('.point-hero h1 code')).toHaveText(code);
      }
      if (room || recovery) expect(routeAfterCompletion).toMatchObject({ outcome: 'AUDITED_CHAIN_COMPLETE', next: null });
      await page.getByRole('button', { name: '掌握挑战 可选', exact: true }).click();
      const launch = page.getByRole('button', { name: '检查并开始这一级挑战 →' });
      await launch.click();
      await expect(page.getByRole('dialog')).toContainText('尚未配置 AI 密钥');
      await capture('challenge-preflight');
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toHaveCount(0);
      // 仅替换浏览器的连通性预检，真服务仍负责创建、开始和保存。这里不触发评分。
      await page.route('**/api/v1/system/ai/status', route => route.fulfill({
        json: {
          data: { configured: true, provider: 'deepseek', model: 'e2e-preflight-only', connectionOk: true },
          meta: { requestId: 'react03-e2e-preflight' },
        },
      }));
      const hintRequests: string[] = [];
      const stageOptions: Record<number, string[]> = {};
      if (recovery) page.on('request', request => {
        if (/\/questions\/[^/]+\/hints(?:\/|$)/.test(new URL(request.url()).pathname)) hintRequests.push(request.url());
      });
      async function verifyHelp(stage: number) {
        const cards = page.locator('.question-card');
        await expect(cards).toHaveCount(5);
        const options = ['解释题意', '给一个提示', '拆解步骤', '给回答提纲'].slice(0, stage === 1 ? 4 : stage === 2 ? 2 : 0);
        const buttons = cards.locator('.assistance-ladder button');
        await expect(buttons).toHaveText(Array(5).fill(options).flat());
        stageOptions[stage] = await cards.first().locator('.assistance-ladder button').allTextContents();
        if (stage < 4) {
          await expect(cards.nth(1).locator('h2')).toContainText(/先独立解释.*再核对本题资料，标注支持判断的具体小节/);
          await expect(cards.nth(1)).not.toContainText('闭卷');
          await expect(cards.nth(1).locator('.derivation-guide')).toHaveCount(0);
        }
        if (stage >= 3) {
          await expect(cards.locator('.assistance-ladder')).toHaveCount(0);
          await expect(page.getByText(/卡住时再按需展开帮助/)).toHaveCount(0);
          await expect(cards.first().locator('.question-scope')).toContainText('不提供题目帮助');
          await expect(cards.first().locator('.question-materials summary')).toBeVisible();
        }
      }
      const creationResponse = page.waitForResponse(response =>
        new URL(response.url()).pathname === '/api/v1/assessments' && response.request().method() === 'POST',
      );
      await launch.click();
      const creation = await creationResponse;
      expect(creation.ok()).toBe(true);
      const challengeRequest = creation.request().postDataJSON();
      expect(challengeRequest).toMatchObject({ knowledgePointCode: code, challengeProfile: profile, type: 'FIRST' });
      await page.getByRole('button', { name: '开始挑战', exact: true }).click();
      await expect(page.locator('.question-card')).toHaveCount(5);
      await expect(page.getByText(/历史依据限制：此挑战/)).toHaveCount(0);
      if (recovery) await verifyHelp(1);
      const firstQuestion = page.locator('.question-card').first();
      await expect(firstQuestion).toContainText('原题任务 · 首考题 1（资料定位）');
      await expect(firstQuestion.getByRole('heading', { level: 2 })).toContainText(recovery ? '清理、淘汰和错误传播的断言' : design ? '类型与两棵树的断言' : editor ? '事件和表单对应的断言' : vue ? '解包、纯度和身份检查' : room ? '逐项说明对应操作与断言' : '逐项写出资料名、小节名及用途');
      const questionSources = firstQuestion.locator('.question-materials');
      await questionSources.locator('summary').click();
      const firstQuestionOfficialSources = await verifyOfficialSources(questionSources);
      expect(firstQuestionOfficialSources).toEqual(practiceOfficialSources);
      await questionSources.screenshot({ path: join(evidence, 'challenge-question-1-official-sources.png'), animations: 'disabled' });
      const question = debugging || design ? page.locator('.question-card').nth(2) : page.locator('.question-card').filter({ has: page.getByLabel(/^代码答案：第/) }).first();
      if (design) await expect(question).toContainText('在 Vue 工程实现');
      else if (debugging) await expect(question).toContainText(recovery ? '手动推进资料工作区' : 'ReaderEngine');
      else if (!js) await expect(question.getByText(room ? '房间源码与浏览器证据' : '表单源码与浏览器证据')).toBeVisible();
      await expect(question.getByRole('button', { name: /运行本地自检/ })).toHaveCount(js ? 1 : 0);
      if (editor) await expect(question).toContainText('在 Vue 工程运行组件');
      const answer = debugging || design ? question.locator('textarea') : question.getByLabel(/^代码答案：第/);
      if (web) await expect(question).toContainText('在浏览器打开原生 HTML');
      if (web || js) {
        await expect(answer).toHaveValue('');
        await expect(page.getByText('已完成 0 / 5', { exact: true })).toBeVisible();
      }
      await answer.fill(js ? fixed : web ? '<!doctype html><title>暂存登记页</title>' : recovery ? '暂存请求时间线。' : editor ? '暂存 Vue 源码与节点日志。' : vue ? '暂存筛选操作日志。' : '暂存的 React 组件源码与浏览器日志。');
      if (editor) {
        await answer.hover();
        await expect(answer).toBeFocused();
        await expect(answer).toHaveCSS('background-color', 'rgb(16, 24, 33)');
        await expect(answer).toHaveCSS('color', 'rgb(220, 232, 245)');
        await capture('challenge-code-focus');
      }
      await answer.blur();
      await expect(question.getByText('已保存到本地')).toBeVisible();
      if (js) {
        await question.getByRole('button', { name: /运行本地自检/ }).click();
        await expect(question.locator('.challenge-execution-output')).toContainText('本地自检结果 · 通过');
      }
      await capture('challenge');
      await page.getByRole('button', { name: '取消本次挑战' }).click();
      await page.getByRole('dialog').getByRole('button', { name: '确认取消', exact: true }).click();
      await expect(page.getByText(/本次掌握挑战已中止/)).toBeVisible();

      if (recovery) {
        for (const stage of [2, 3]) {
          await page.goto(`${detailPath}?tab=mastery`);
          await page.getByRole('button', { name: new RegExp(`^M${stage} `) }).click();
          await launch.click();
          await expect(page.locator('.briefing')).toContainText(stage === 2 ? '给一个提示' : '不提供题目帮助');
          await page.getByRole('button', { name: '开始挑战', exact: true }).click();
          await verifyHelp(stage);
          await capture(`challenge-m${stage}`);
          await page.getByRole('button', { name: '取消本次挑战' }).click();
          await page.getByRole('dialog').getByRole('button', { name: '确认取消', exact: true }).click();
          await expect(page.getByText(/本次掌握挑战已中止/)).toBeVisible();
        }
      }
      if (js || web || design || recovery || size === 'narrow') {
        const eligible = openTestDatabase();
        try {
          eligible.prepare("UPDATE knowledge_points SET mastery_level=3, mastered_at='2026-10-02' WHERE code=?").run(code);
        } finally {
          eligible.close();
        }
        await page.goto(`${detailPath}?tab=mastery`);
        await page.getByRole('button', { name: /^M4 稳定掌握/ }).click();
        await launch.click();
        if (recovery) await expect(page.locator('.briefing')).toContainText('不提供题目帮助');
        await page.getByRole('button', { name: '开始挑战', exact: true }).click();
        await expect(page.locator('.exam-meta')).toContainText('M4 复测变式');
        const variant = graph ? 'js03-retest' : js ? 'js01-retest' : web ? 'web01-retest' : recovery ? 'vue05-retest' : design ? 'vue04-retest' : editor ? 'vue03-retest' : vue ? 'vue02-retest' : room ? '立即失败' : '空数量';
        const retestCard = page.locator('.question-card').filter({ hasText: variant }).first();
        await expect(retestCard).toBeVisible();
        if (recovery) {
          await verifyHelp(4);
          const prompt = retestCard.getByRole('heading', { level: 2 });
          await expect(prompt).toContainText('《清理属于每一轮工作必须尽早登记》');
          await expect(prompt).toContainText(/性能。\s*原题能力追溯/);
        }
        await retestCard.scrollIntoViewIfNeeded();
        await capture('challenge-retest');
        if (web || js) {
          await expect(page.getByText('已完成 0 / 5', { exact: true })).toBeVisible();
          await expect(retestCard).toContainText(graph ? '只改已有键的值' : js ? '从原版只改循环声明' : '只把首次提示提前到失焦');
          await expect(retestCard).not.toContainText(diagnosisSection);
        }
        if (recovery) {
          const title = '清理属于每一轮工作必须尽早登记';
          const refs = retestCard.locator('.question-materials');
          await refs.locator('summary').click();
          await expect(refs).not.toContainText('逐项复现工作区故障');
          const link = refs.getByRole('link', { name: new RegExp('^' + title) });
          const [reader] = await Promise.all([page.waitForEvent('popup'), link.click()]);
          await reader.setViewportSize(viewport);
          const heading = reader.locator('.reader-content').getByRole('heading', { name: title, exact: true });
          await expect(heading).toBeFocused();
          await expect(heading).toBeInViewport();
          await expect.poll(() => decodeURI(reader.url())).toContain(`${materialPath}#${title}`);
          pages['retest-cleanup'] = reader.url();
          await reader.screenshot({ path: join(evidence, 'retest-cleanup.png'), animations: 'disabled' });
          await reader.close();
          expect(hintRequests).toEqual([]);
        }
        await page.getByRole('button', { name: '取消本次挑战' }).click();
        await page.getByRole('dialog').getByRole('button', { name: '确认取消', exact: true }).click();
        await expect(page.getByText(/本次掌握挑战已中止/)).toBeVisible();
        const restore = openTestDatabase();
        try {
          restore.prepare("UPDATE knowledge_points SET mastery_level=0, mastered_at=NULL WHERE code=?").run(code);
        } finally {
          restore.close();
        }
      }

      await page.goto(`/assessment/${historicalSession}`);
      await expect(page.getByText(/历史依据限制：此挑战/)).toBeVisible();
      await expect(page.getByText('发布前的挑战原题', { exact: true })).toBeVisible();
      await expect(page.getByText('旧挑战答案保留', { exact: true })).toBeVisible();
      await expect(page.getByText('旧挑战评分反馈保留', { exact: true })).toBeVisible();
      await page.getByText('发布前的挑战原题', { exact: true }).scrollIntoViewIfNeeded();
      await capture('challenge-history');
      await page.getByRole('button', { name: '← 返回知识点', exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${detailPath}$`));

      await writeFile(join(evidence, 'pages.json'), JSON.stringify({
        time: new Date().toISOString(), browser: browser.version(), viewport, pages,
        ...(js ? { executions } : {}), initial, stateAfterPractice, routeAfterCompletion, afterChallenge: await pointState(page),
        readingBefore, readingAfter: await readingState(page), blockOverflow, challengeRequest,
        ...(recovery ? { stageOptions, hintRequests } : {}),
        officialSources: { practice: practiceOfficialSources, firstQuestion: firstQuestionOfficialSources },
        preflight: '首先检查真实未配置预检，随后仅替换浏览器的连通状态响应；挑战、草稿及题目使用真实隔离工作台 API，不触发评分。',
      }, null, 2));
    });
  }
}
