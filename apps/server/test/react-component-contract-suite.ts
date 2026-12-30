import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import Database from 'better-sqlite3';
import { ASSESSMENT_PENDING, ASSESSMENT_READY_CODES, AUDITED_PREREQUISITES, practiceActivityId, practiceRecordVersion } from '@career-atlas/shared';
import { closeDatabase, rawDb } from '../src/db/index.js';
import { config, projectRoot } from '../src/config/index.js';
import { syncKnowledgeRelations } from '../src/services/knowledge-relations.service.js';
import { executeImport } from '../src/services/import.service.js';
import { getKnowledgePointByCode } from '../src/services/knowledge.service.js';
import { buildAsyncPilotContext } from '../src/services/async-pilot-context.js';
import { asyncGradingSources, legacyAsyncContract } from '../src/services/async-pilot-contract.js';
import { buildAssessmentQuestions, extractFirstAssessmentQuestions } from '../src/services/assessment/questions.js';
import {
  createAssessmentSession, getAssessmentSession, saveAnswer, startAssessmentSession, submitAssessmentSession,
} from '../src/services/assessment.service.js';
import { gradeAssessment, regradeAssessment } from '../src/services/grading.service.js';
import { savePracticeAttempt, listPracticeAttempts, validatePracticeAttempt } from '../src/services/practice.service.js';
import { PRACTICE_SECTION_HEADINGS } from '../src/services/learning-content.service.js';
import { savePointNote, saveCheckin } from '../src/services/learning.service.js';
import { updateMaterialReadingProgress } from '../src/services/knowledge-material-progress.service.js';

vi.mock('../src/config/index.js', async importOriginal => {
  const original = await importOriginal<typeof import('../src/config/index.js')>();
  const { mkdtempSync } = await import('node:fs');
  const { resolve } = await import('node:path');
  const dataDir = mkdtempSync(resolve(original.projectRoot, 'tmp', 'react-component-contract-'));
  return {
    ...original,
    config: { ...original.config, DATA_DIR: dataDir, DEEPSEEK_API_KEY: 'test-key', DEEPSEEK_BASE_URL: 'http://react03-test.invalid' },
    getConfig: () => ({ ...original.getConfig(), dataDir }),
  };
});
vi.mock('node:fs', async importOriginal => {
  const original = await importOriginal<typeof import('node:fs')>();
  return { ...original, readFileSync: vi.fn(original.readFileSync) };
});

export function registerComponentContractTests(code: 'REACT-03' | 'REACT-04' | 'VUE-02' | 'VUE-03' | 'VUE-04' | 'VUE-05' | 'WEB-01' | 'JS-01' | 'JS-02' | 'JS-03') {
  const graph = code === 'JS-03';
  const receiver = code === 'JS-02';
  const js = receiver || graph || code === 'JS-01';
  const web = code === 'WEB-01';
  const recovery = code === 'VUE-05';
  const design = code === 'VUE-04';
  const editor = code === 'VUE-03';
  const vue = code.startsWith('VUE-');
  const profile = design ? 'DESIGN_CASE' : vue && !editor ? 'DEBUGGING' : 'CODING';
  const room = code === 'REACT-04';
  const version = receiver ? 'js02-receiver-v1' : graph ? 'js03-graph-v1' : js ? 'js01-binding-v1' : web ? 'web01-name-v1' : recovery ? 'vue05-recovery-v1' : design ? 'vue04-contract-v1' : editor ? 'vue03-editor-v1' : vue ? 'vue02-filter-v1' : room ? 'react04-room-v1' : 'react03-form-v1';
  const broken = receiver ? 'js02-direct' : graph ? 'js03-shallow-b' : js ? 'js01-parameter' : web ? 'web01-button' : recovery ? 'vue05-stale' : design ? 'vue04-nested' : editor ? 'vue03-index' : vue ? 'vue02-append' : room ? 'react04-room-broken-v1' : 'react03-form-broken-v1';
  const variant = receiver ? 'js02-retest' : graph ? 'js03-retest' : js ? 'js01-retest' : web ? 'web01-retest' : recovery ? 'vue05-retest' : design ? 'vue04-retest' : editor ? 'vue03-retest' : vue ? 'vue02-retest' : room ? 'react04-room-failure-v1' : 'react03-form-empty-v1';
  const sharedBlocks = receiver ? ['js02-prototype', 'js02-shadow', 'js02-shared-array', 'js02-this', 'js02-bind', 'js02-arrow', 'js02-getter', 'js02-new', 'js02-new-return', 'js02-class', 'js02-bound-new', 'js02-receiver-v1', 'js02-button'] : graph ? ['js03-primitives', 'js03-alias', 'js03-parameter', 'js03-predict', 'js03-equality', 'js03-samevalue', 'js03-typeof', 'js03-default', 'js03-conversion', 'js03-shallow', 'js03-getter-copy', 'js03-clone', 'js03-clone-error', 'js03-json', 'js03-update', 'js03-freeze', 'js03-graph-v1', 'js03-array'] : js ? ['call','stack','scope','shadow','initialization','tdz-shadow','counter','live-binding','independent','loop','cleanup','binding-v1'].map(id => 'js01-' + id) : web ? ['web01-landmarks', 'web01-native-form', 'web01-form-data', 'web01-custom-validation', 'web01-dialog', version] : recovery ? ['vue05-resize', 'vue05-watch-sources', 'vue05-flush', 'vue05-keepalive-timer', 'vue05-keepalive-app', 'vue05-async-report', 'vue05-async-app', 'vue05-lab', 'vue05-reader', 'vue05-draft', 'vue05-recovery-v1'] : design ? ['vue04-html','vue04-filter','vue04-confirm',version,'vue04-date'] : editor ? ['vue03-bindings', 'vue03-visibility', 'vue03-list-key', 'vue03-events', 'vue03-model-controls', 'vue03-editing-number', 'vue03-ime-search', version] : vue ? ['ref', 'proxy', 'raw-write', 'ref-replace', 'reactive-replace', 'destructure', 'unwrapping',
    'filter', 'writable-computed', 'shallow-ref', 'mark-raw', 'next-tick'].map(id => 'vue02-' + id) : room ? [version, 'react04-total-v1', variant] : [version];
  const firstBlocks = receiver ? [...sharedBlocks.slice(0, -1), broken, 'js02-arrow-fault', 'js02-return-fault', 'js02-button'] : graph ? [...sharedBlocks, broken, 'js03-json-cycle', 'js03-json-control'] : js ? [...sharedBlocks, broken, 'js01-shared', 'js01-wrong'] : web ? [...sharedBlocks, broken, 'web01-focus', 'web01-description'] : recovery ? [...sharedBlocks, broken, 'vue05-leak', 'vue05-fatal'] : design ? [...sharedBlocks,broken,'vue04-payload','vue04-slot','vue04-copy','vue04-duplicate','vue04-modal'] : editor ? [...sharedBlocks, broken, 'vue03-scope', 'vue03-zero', 'vue03-sequence', 'vue03-ime', 'vue03-focus-directive'] : [...sharedBlocks, broken, ...(vue ? ['vue02-sort', 'vue02-engine', 'vue02-copy'] : [])];
  const retestBlocks = web || js ? [...sharedBlocks, variant] : editor ? [...sharedBlocks, variant, 'vue03-focus-directive'] : vue ? [...sharedBlocks, variant] : room ? sharedBlocks : [version, variant];
  const experiment = receiver ? '追踪五次调用和一次派发' : graph ? '从共享对象到独立快照' : js ? '等三个回调到齐再核对' : web ? '在同一页填写姓名和调整设置' : recovery ? '手动推进资料工作区' : design ? '谁决定筛选结果' : editor ? '三份同名资料的编辑页' : vue ? '筛选实验' : room ? '手动推进房间连接' : '同步价格与数量表单';
  const anchor = code.toLowerCase();
  const guide = receiver ? 'js-02-prototype-object-model-this.md' : graph ? 'js-03-types-equality-copy-immutability.md' : js ? 'js-01-execution-context-scope-closure.md' : web ? 'web-01-html-semantics-forms-accessibility.md' : recovery ? 'vue-05-lifecycle-effects-async-recovery.md' : design ? 'vue-04-typed-components-slots-model-teleport.md' : editor ? 'vue-03-template-directives-events-forms.md' : vue ? 'vue-02-ref-reactive-computed-boundaries.md' : room ? 'react-04-effects-external-sync-cleanup.md' : 'react-03-state-model-derived-controlled.md';
  const guidePath = resolve(projectRoot, 'docs/knowledge/chinese-guides', guide);
  const officialSections = receiver ? [['MDN this', '函数上下文'], ['MDN 对象模型', '继承属性']] : graph ? [['MDN 数据类型', '访问器属性'], ['MDN 相等比较', '注意：Object.is() 和 NaN'], ['MDN 结构化克隆', '描述'], ['MDN 数组映射', '返回值'], ['MDN JSON 序列化', '关于序列化循环引用的问题'], ['MDN Worker 克隆', '异常'], ['MDN 带键集合', 'Map 和 Set 的键值相等']] : js ? [['MDN 闭包', '在循环中创建闭包：一个常见错误'], ['MDN 移除监听', '匹配要删除的事件监听器']] : web ? [['MDN ARIA', '支持'], ['MDN dialog 元素', '无障碍考虑'], ['MDN label', '属性'], ['MDN 表单数据校验', 'required 属性'], ['MDN FormData', '参数']] : recovery ? [['生命周期', '注册周期钩子'], ['侦听器', '副作用清理'], ['缓存', '最大缓存实例数'], ['异步组件', '加载与错误状态'], ['错误捕获', 'onErrorCaptured()'], ['Suspense', '错误处理']] : design ? [['Props', '单向数据流'], ['组件事件', '触发与监听事件'], ['组件模型', '底层机制'], ['插槽', '作用域插槽'], ['透传属性', '禁用 Attributes 继承'], ['类型化宏', 'defineSlots()'], ['Teleport', '搭配组件使用']] : editor ? [['模板语法', '调用函数'], ['列表渲染', '通过 key 管理状态'], ['事件处理', '事件修饰符'], ['表单输入绑定', '文本']] : vue ? [['响应式基础', 'DOM 更新时机'], ['计算属性', '最佳实践'], ['响应式 API 进阶', 'shallowRef()']] : room ? [['useEffect', '参数'], ['使用 Effect 进行同步', '什么是 Effect，它与事件（event）有何不同？']] : [
    ['选择 State 结构', '避免冗余的 state'],
    ['在组件间共享状态', '举例说明一下状态提升'],
    ['对 state 进行保留和重置', '使用 key 重置表单'],
  ] as const;

  function expectOfficialLocators(references: Array<{ title: string; locator: string }>) {
    for (const [title, heading] of officialSections) {
      expect(references.find(ref => ref.title === title)?.locator).toContain(heading);
    }
  }

  const evidenceDir = receiver ? process.env.JS02_EVIDENCE_DIR : graph ? process.env.JS03_EVIDENCE_DIR : js ? process.env.JS01_EVIDENCE_DIR : web ? process.env.WEB01_EVIDENCE_DIR : recovery ? process.env.VUE05_EVIDENCE_DIR : design ? process.env.VUE04_EVIDENCE_DIR : editor ? process.env.VUE03_EVIDENCE_DIR : vue ? process.env.VUE02_EVIDENCE_DIR : room ? process.env.REACT04_EVIDENCE_DIR : process.env.REACT03_EVIDENCE_DIR;
  const createRequest = { knowledgePointCode: code, type: 'FIRST', durationMinutes: 30, masteryStage: 1, challengeMode: 'MIXED', challengeProfile: 'AUTO' } as const;
  const html = web ? readFileSync(guidePath, 'utf8').split('```html example=web01-name-v1\n')[1]!.split('\n```')[0]! : '';
  const lab = js ? readFileSync(guidePath, 'utf8').split('```js example=' + version + ' runtime=project\n')[1]!.split('\n```')[0]! : '';
  const solution = receiver ? lab : graph ? '// 原始预测：FTTFFTTFTTTTTFF\n' + lab : lab.replace('setTimeout(() => out(i), 0);', 'schedule(i);').replace('for (var i', 'function schedule(n) { setTimeout(() => out(n), 0); }\n    for (var i');
  async function workerOutput(script: string) {
    const lines: string[] = [];
    const console = {
      log: (line: string) => lines.push(line),
      assert: (ok: boolean, label: string) => {
        expect(ok, label).toBe(true);
        lines.push('[ASSERT PASS] ' + label);
      },
    };
    await runInNewContext('(async () => { "use strict";\n' + script + '\n})()', { console, Event, EventTarget, setTimeout, Date, Map, Set, structuredClone });
    if (receiver) {
      const { actual } = JSON.parse(lines[0]!);
      expect(actual.events).toEqual(script.includes('const listener = bound;') ? [['user',true,'Ada']] : [['target',true,'Bell']]);
      expect(actual.rows).toEqual([['user','Ada'],['undefined','TypeError'],['other','Lin'],['user','Ada'],['user','Ada']]);
    } else if (graph) expect(JSON.parse(lines[0]!).actual).toMatchObject({ isolated: true, array: true, graph: { map: true, self: true } });
    else expect(JSON.parse(lines[0]!).actual.loop).toEqual([0, 1, 2]);
    return lines.join('\n');
  }
  const practiceSubmission = {
    ...(js ? { executionStatus: 'SUCCESS' as const, executionOutput: '' } : {}),
    submissionMd: PRACTICE_SECTION_HEADINGS[profile].map(heading => `# ${heading}\n模拟提交：实际核对请求边界，源码和操作证据由单独的浏览器验证交付。`).join('\n'),
    code: js ? solution : web ? html : editor ? '<template><form>仅模拟 Vue 提交请求</form></template>' : vue ? undefined : 'export function Editor() { /* 模拟答卷，仅用于验证请求边界 */ }',
  };
  function capture(name: string, value: unknown) {
    if (!evidenceDir) return;
    mkdirSync(evidenceDir, { recursive: true });
    writeFileSync(resolve(evidenceDir, name), JSON.stringify(value, null, 2) + '\n');
  }
  function completion(value: unknown) {
    return new Response('data: ' + JSON.stringify({ choices: [{ delta: { content: JSON.stringify(value) }, finish_reason: 'stop' }] }) + '\n\ndata: [DONE]\n\n');
  }

  describe(code + ' 发布合同', () => {
    beforeAll(async () => {
      vi.stubEnv('DEEPSEEK_API_KEY', 'test-key');
      vi.stubEnv('DEEPSEEK_BASE_URL', 'http://react03-test.invalid');
      if (js) practiceSubmission.executionOutput = await workerOutput(solution);
      await executeImport();
      rawDb.prepare("UPDATE knowledge_points SET learning_state='LEARNED' WHERE code=?").run(code);
    });
    afterAll(() => {
      vi.unstubAllEnvs();
      closeDatabase();
      rmSync(config.DATA_DIR, { recursive: true, force: true });
    });

    if (graph || receiver) {
      it.each(['另存未执行草稿', '新版先返回', '相同内容重提'] as const)('延迟验证不能覆盖新版本：%s', async scenario => {
        const id = practiceActivityId(code);
        const replies: Array<(response: Response) => void> = [];
        const network = vi.spyOn(globalThis, 'fetch').mockImplementation(() =>
          new Promise<Response>(resolve => replies.push(resolve)));
        const review = (summary: string, passed: boolean) => completion({ summary, passed, checks: [], nextAction: '模拟复核' });
        const current = () => listPracticeAttempts(code).find(item => item.activityId === id);
        try {
          const first = validatePracticeAttempt(code, id, practiceSubmission);
          await vi.waitFor(() => expect(replies).toHaveLength(1));
          const originalId = current()!.id;
          if (scenario === '另存未执行草稿') {
            savePracticeAttempt(code, id, { submissionMd: '新版说明', code: '未执行的 B' });
            expect(current()).toMatchObject({ id: originalId, status: 'DRAFT', code: '未执行的 B',
              executionStatus: 'NOT_RUN', executionOutput: '', validation: null, validationJson: null });
          } else {
            const second = validatePracticeAttempt(code, id, scenario === '相同内容重提' ? practiceSubmission
              : { ...practiceSubmission, submissionMd: practiceSubmission.submissionMd + '\n新版说明' });
            await vi.waitFor(() => expect(replies).toHaveLength(2));
            replies[1]!(review('新结论', true));
            expect(await second).toMatchObject({ id: originalId, status: 'COMPLETED',
              validation: { passed: true, validationLevel: 'SEMANTIC', summary: '新结论' } });
          }
          const latest = current();
          replies[0]!(review('迟到的旧结论', scenario === '另存未执行草稿'));
          await expect(first).rejects.toThrow('本次验证结果已丢弃');
          expect(current()).toEqual(latest);
        } finally { network.mockRestore(); }
      });
    }

    it('单点就绪，完整选节和已校验的夹具在 24000 字符内', async () => {
      expect([...ASSESSMENT_READY_CODES].sort()).toEqual(['JS-01', 'JS-02', 'JS-03', 'JS-04', 'JS-05', 'JS-06', 'REACT-01', 'REACT-02', 'REACT-03', 'REACT-04', 'VUE-01', 'VUE-02', 'VUE-03', 'VUE-04', 'VUE-05', 'WEB-01']);
      expect(AUDITED_PREREQUISITES[code]).toEqual(web || js ? [] : recovery ? ['VUE-04', 'JS-05'] : design ? ['VUE-03'] : editor ? ['VUE-02'] : vue ? ['VUE-01'] : room ? ['REACT-03', 'JS-05'] : ['REACT-02']);
      expect(Object.keys(ASSESSMENT_PENDING).sort()).toEqual([]);
      const point = (await getKnowledgePointByCode(code))!;
      expect(point.challengeProfile).toBe(profile);
      const context = buildAsyncPilotContext(code, point.studyMaterialMd)!;
      expect(context).toMatchObject({ complete: true, contractVersion: version, budget: 24_000 });
      expect(context.used).toBeLessThanOrEqual(context.budget);
      expect(Object.keys(context.fixtureManifest!.blocks)).toEqual(web || js ? [...firstBlocks, variant] : editor ? [...firstBlocks.slice(0, -1), variant, 'vue03-focus-directive'] : vue ? [...firstBlocks, variant] : room ? firstBlocks : [version, broken, variant]);
      const source = readFileSync(guidePath, 'utf8');
      for (const section of context.sections) {
        expect(source).toContain(section.content);
        expect(section.truncated).toBe(false);
        expect((section.content.match(/^```/gm) ?? []).length % 2).toBe(0);
      }
      capture('complete-context.json', context);
    });

    it('缺必读小节、错误摘要、真正超预算均只保存结构草稿，挑战不入库且模型零调用', async () => {
      const original = readFileSync(guidePath, 'utf8');
      const variants = [
        { name: '缺节', body: original.replace('### ' + experiment, '### 已移除'), reason: '必需机制小节缺失' },
        { name: '夹具摘要不匹配', body: original.replace(receiver ? 'function miniNew' : graph ? 'const beforeB = old()' : js ? 'function collect(register)' : web ? 'function showError()' : recovery ? 'function advance()' : design ? 'function decide(' : editor ? 'function snapshot()' : vue ? 'class ReaderEngine' : room ? "log('预排')" : '<Editor key={selected.id}', 'altered'), reason: '摘要不匹配' },
        { name: '24000 字符超预算', body: original.replace('### ' + experiment, '### ' + experiment + '\n' + '超'.repeat(24_000)), reason: '超过剩余预算' },
      ];
      const reports = [];
      const fetch = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('禁止联网'));
      try {
        for (const variant of variants) {
          vi.mocked(readFileSync).mockImplementation(((path, ...args) =>
            path === guidePath ? variant.body : originalRead(path, ...args)) as typeof readFileSync);
          try {
            const point = (await getKnowledgePointByCode(code))!;
            const coverage = buildAsyncPilotContext(code, point.studyMaterialMd)!;
            expect(coverage.complete, variant.name).toBe(false);
            expect(coverage.budget).toBe(24_000);
            expect(coverage.omitted.some(item => item.reason.includes(variant.reason))).toBe(true);
            const result = await validatePracticeAttempt(code, practiceActivityId(code), practiceSubmission);
            expect(result).toMatchObject({ status: 'DRAFT', validation: { validationLevel: 'STRUCTURE_ONLY' } });
            expect(result.validation.checks.every((item: { passed: boolean }) => item.passed)).toBe(true);
            await expect(createAssessmentSession(createRequest)).rejects.toThrow('正文不足');
            reports.push({ name: variant.name, omitted: coverage.omitted, status: result.status, validation: result.validation });
          } finally { vi.mocked(readFileSync).mockImplementation(originalRead); }
        }
        expect(fetch).not.toHaveBeenCalled();
        expect(rawDb.prepare('SELECT id FROM assessment_sessions WHERE knowledge_point_code=?').all(code)).toEqual([]);
        capture('context-guards.json', { reports, providerCalls: 0, sessionCount: 0 });
      } finally { fetch.mockRestore(); }
    });

    it('待修订名单为空，REACT-02、框架入口与异步节点保留不同选择及阶段', async () => {
      const guarded = Object.keys(ASSESSMENT_PENDING);
      expect(guarded).toEqual([]);
      expect(ASSESSMENT_READY_CODES).not.toContain('VUE-06');
      expect(practiceRecordVersion(code, 'foundation-structure-draft')).toBe('framework-foundation-draft');
      const comparisons = [];
      for (const [pointCode, inputProfile, expectedProfile, type] of [
        ['REACT-02', 'AUTO', 'DESIGN_CASE', 'ESSAY'], ['REACT-02', 'DESIGN_CASE', 'DESIGN_CASE', 'ESSAY'],
        ['REACT-02', 'THEORY_ONLY', 'THEORY_ONLY', 'ESSAY'], ['REACT-01', 'AUTO', 'TOOL_OPERATION', 'OUTPUT'],
        ['VUE-01', 'THEORY_ONLY', 'THEORY_ONLY', 'ESSAY'], ['JS-04', 'EXAMPLE_DRIVEN', 'EXAMPLE_DRIVEN', 'ESSAY'],
        ['JS-05', 'DEBUGGING', 'DEBUGGING', 'ESSAY'],
      ] as const) {
        const point = (await getKnowledgePointByCode(pointCode))!;
        for (const stage of [1, 4]) {
          const questions = buildAssessmentQuestions('isolated', { ...createRequest, challengeProfile: inputProfile, masteryStage: stage }, point, 'test');
          expect(questions[2]!.questionType).toBe(type);
          const content = JSON.parse(questions[2]!.questionContent);
          expect(content.profile).toBe(expectedProfile);
          expect(content.contractSource).toBe(stage === 1 ? 'FIRST_ASSESSMENT' : 'RETEST_VARIANT');
          comparisons.push({ code: pointCode, stage, inputProfile, profile: content.profile, type });
        }
      }
      await expect(createAssessmentSession({ ...createRequest, challengeProfile: design ? 'CODING' : 'DESIGN_CASE' })).rejects.toThrow('仅发布 ' + profile);
      await expect(createAssessmentSession({ ...createRequest, type: 'RETEST' })).rejects.toThrow('M1–M3');
      const retestRequest = { ...createRequest, masteryStage: 4, type: 'RETEST' } as const;
      await expect(createAssessmentSession(retestRequest)).rejects.toThrow('先独立通过 M3');
      rawDb.prepare("UPDATE knowledge_points SET mastery_level=3, mastered_at=? WHERE code=?").run(new Date().toISOString(), code);
      await expect(createAssessmentSession(retestRequest)).rejects.toThrow('至少 7 天');
      capture('other-node-guards.json', { guarded, comparisons, retestRequiresM3AndSevenDays: true });
    });

    it('真实练习和 M1–M4 评分与重评请求使用正确阶段及创建时快照', async () => {
      const point = (await getKnowledgePointByCode(code))!;
      const source = readFileSync(resolve(projectRoot, web || js ? 'docs/knowledge/knowledge-base/01-javascript-browser.md' : vue ? 'docs/knowledge/knowledge-base/11-vue-development.md' : 'docs/knowledge/knowledge-base/03-react.md'), 'utf8')
        .split('\n## ' + code + ' ')[1]!.split('\n## ')[0]!;
      const authoredSpec = source.match(/^- 严格考核：(.*)$/m)![1]!;
      const retest = authoredSpec.split('复测变式：')[1]!.split('。命题边界：')[0]!;
      expect(point.assessmentSpecMd).toBe(authoredSpec);
      const firstQuestions = extractFirstAssessmentQuestions(authoredSpec);
      const retestHeading = receiver ? '只替换登记的监听函数' : graph ? '只改已有键的值' : js ? '从原版只改循环声明' : web ? '只把首次提示提前到失焦' : recovery ? '只改变首次交付的结果' : design ? '只延迟查询确认' : editor ? '只启用反转排序' : vue ? '只替换筛选容器' : room ? '独立交付立即失败时间线' : '空数量复测';
      const debugHeading = receiver ? '分别修复三处调用故障' : graph ? '分开排查串改和克隆异常' : js ? '分开修复三处故障' : web ? '分别破坏名称归焦和描述' : recovery ? '逐项复现工作区故障' : design ? '六个独立反例' : editor ? '四份独立的表单故障' : vue ? '逐个复现四种筛选故障' : room ? '从同一轮日志排除故障' : '独立排错与空数量复测';
      const reading = point.learningActivities.find(item => item.id === 'reading')!;
      expect(reading.materialReferences.map(ref => ref.title)).toEqual(expect.arrayContaining([debugHeading, retestHeading]));
      const firstContext = buildAsyncPilotContext(code, point.studyMaterialMd, undefined, 'FIRST')!;
      const activity = point.learningActivities.find(item => item.id === practiceActivityId(code))!;
      const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => completion({
        passed: false, summary: '模拟练习评分，核对请求边界', checks: [], nextAction: '实际运行证据另附',
      }));
      try {
        if (web || js) {
          const empty = await validatePracticeAttempt(code, activity.id, { ...practiceSubmission, code: activity.starterCode! });
          expect(empty).toMatchObject({ status: 'DRAFT', validation: { passed: false, validationLevel: 'STRUCTURE_ONLY' } });
          expect(fetch).not.toHaveBeenCalled();
        }
        if (js) {
          const early = await validatePracticeAttempt(code, activity.id, {
            ...practiceSubmission, executionOutput: 'fixedInput A/B expected [0,1,2] actual []',
          });
          expect(early).toMatchObject({ status: 'DRAFT', validation: { passed: false } });
          expect(fetch).not.toHaveBeenCalled();
        }
        if (graph) {
          for (const prediction of ['', 'TFFFFTTFTTTTTFF']) {
            const failed = await validatePracticeAttempt(code, activity.id, {
              ...practiceSubmission, code: solution.replace('FTTFFTTFTTTTTFF', prediction),
            });
            expect(failed).toMatchObject({ status: 'DRAFT', validation: { passed: false } });
            expect(fetch).not.toHaveBeenCalled();
          }
        }
        await validatePracticeAttempt(code, activity.id, practiceSubmission);
        expect(fetch).toHaveBeenCalledOnce();
        const body = JSON.parse(String(fetch.mock.calls[0]![1]?.body));
        const payload = JSON.parse(body.messages[1].content);
        expect(payload).toMatchObject({ challengeProfile: profile, task: expect.stringContaining(firstQuestions[2]!.body.replace(/；$/, '')),
          materialContext: firstContext.sections, contextCoverage: { complete: true, contractVersion: version } });
        expect(payload.input).toContain(firstQuestions[3]!.body.replace(/；$/, ''));
        expect(payload.input).toContain(`《${debugHeading}》`);
        expect(payload.input).not.toContain(`《${retestHeading}》`);
        expect(payload.materialReferences).toEqual(activity.materialReferences);
        expectOfficialLocators(payload.materialReferences);
        expect(activity.materialReferences.map(ref => ref.title)).not.toContain(retestHeading);
        expect(payload.outputRequirements).toEqual(receiver ? ['站内 JavaScript、原型图和五次调用记录', '绑定监听和移除、简化实现与原生构造断言', '三项反证、最小修复和组合回归'] : graph ? ['原始预测至少 13/15、实测与错项解释', '站内 JavaScript、克隆与 A/B 和数组值及身份断言', '串改和循环异常的反证、无环对照与组合回归'] : js ? ['站内 JavaScript、作用域图与三次交付记录', '逐步读数、撤销、通知与清理断言', '三项反证、最小修复和组合回归'] : web ? ['可运行的原生 HTML、键盘步骤或录像及文字记录', '实际 DOM、树快照与摘录、焦点序列和 guest 键值', '三项反证、最小修复和组合回归'] : recovery ? ['Vue 源码、六步交付与写入、DOM、协作取消和卸载日志', '实例与监听计数、草稿、报表重试焦点及两组性能原始记录', '三个故障、四个候选的反证、最小修复与组合回归'] : design ? ['设计取舍、Vue 工程源码和类型检查', '父子事件、日期实际提交、DOM 与键盘焦点序列', '六个反例、四个候选的证据及组合故障分步修复与回归'] : editor ? ['Vue 组件源码、交互录像时间码和键盘路径', '过滤与删除的节点、焦点、草稿断言和四字段逐次载荷', '四种故障各三项假设、两项反证、修复与回归'] : vue ? ['十项预测、原因与实测日志，至少 9/10', '组件源码、四步状态表、DOM 与实例 ID 和身份断言', '四个故障各三项假设、两项反证、根因、最小修复与回归'] : room ? ['时序图、同步 Hook 与实验源码', '四个候选的源码与日志，至少两项证伪，最小修复及三组回归', '挂载与卸载两种交付点的 DOM 和写入断言，八项分类及纯计算移除前后的展示'] : [
          '状态图与可运行的 React 表单源码', '按操作顺序记录三组 DOM 与提交载荷断言及更新记录', '题 4 的两项独立失败、三个候选的证伪和最小修复回归',
        ]);
        expect(Object.keys(payload.contextCoverage.fixtureManifest.blocks)).toEqual(firstBlocks);
        expect(payload.executionEnvironment).toContain(js ? '站内 JavaScript' : '实际 DOM');
        if (js) {
          expect(activity).toMatchObject({ workspaceMode: 'CODE', language: 'javascript' });
          expect(payload).toMatchObject({ code: solution, executionStatus: 'SUCCESS', executionOutput: practiceSubmission.executionOutput });
          expect(JSON.stringify(payload)).not.toMatch(/js02-retest|js03-retest|js01-retest|React 工程|Vue 工程|原生 HTML/);
        }
        if (web) {
          expect(activity).toMatchObject({ workspaceMode: 'CODE', language: null, starterCode: expect.stringContaining('原生 HTML') });
          expect(payload.code).toBe(practiceSubmission.code);
          expect(payload.executionEnvironment).toContain('原生 HTML');
          expect(payload.passCriteria).toContain('不得声称看过未传入');
          expect(JSON.stringify(payload)).not.toMatch(/web01-retest|React 工程|Vue 工程|运行 TSX/);
        }
        if (recovery) {
          expect(activity).toMatchObject({ workspaceMode: 'TEXT', starterCode: null });
          expect(payload.executionEnvironment).toContain('Vue 工程');
          expect(payload.code).toBe('');
          expect(payload.passCriteria).toContain('允许收到旧响应和故障版错写');
          expect(JSON.stringify(payload)).not.toMatch(/vue05-retest|React 工程/);
        }
        if (design) {
          expect(activity).toMatchObject({ workspaceMode: 'TEXT', starterCode: null });
          expect(payload.executionEnvironment).toContain('Vue 工程');
          expect(payload.passCriteria).not.toMatch(/题 5|200 ms/);
          expect(payload.code).toBe('');
        }
        if (editor) {
          expect(payload.executionEnvironment).toContain('Vue 工程');
          expect(payload.passCriteria).not.toMatch(/题 5|反转/);
          expect(payload.passCriteria).toContain('录像由人工回放');
        }
        if (!js) expect(payload).not.toHaveProperty('executionStatus');
        if (room) {
          expect(payload.completionCriteria).toEqual(activity.completionCriteria);
          for (const criterion of [
            '资料机制映射', '逐轮日志和 DOM 快照', '卸载后 A 旧消息送达但未调用 setter', 'B 仍挂载时交付 A 后 B 保持就绪',
            '八项按渲染、事件、外部同步归类', '移除至少一个纯计算 Effect', '验证移除前后的展示',
            '固定错误版在卸载后写入、挂载时覆盖 B 均为排错证据', '四个候选中证伪至少两项', '根因与最小修复',
            'A→B、卸载、B 立即失败三组回归', '关闭依赖检查、仅交最终截图、缺少挂载期间交付或候选证伪',
            '卸载后写入的否决仅适用于题 3 正确实现和题 4 修复结果',
          ]) expect(payload.passCriteria).toContain(criterion);
          expect([payload.task, payload.input, ...payload.outputRequirements, ...payload.completionCriteria, payload.passCriteria].join(' '))
            .not.toMatch(/题 5|复述|Strict Mode|首考否决项/);
        } else if (vue || web || js) {
          expect(payload.stage).toBe('PRACTICE');
          expect(payload.vetoItems).toEqual(activity.vetoItems);
          expect(payload.passCriteria).toContain('练习否决项');
          expect(payload.passCriteria).not.toMatch(/草稿所有权|复测|首考否决项/);
          expect(payload.completionCriteria).toEqual(activity.completionCriteria);
        } else expect(payload.passCriteria).toContain('首考否决项');
        expect(payload.passCriteria).not.toMatch(/两次提交|复测否决项/);
        expect(payload.materialContext.some((section: { title: string }) => section.title === retestHeading)).toBe(false);
        if (['JS-01', 'JS-02', 'JS-03', 'VUE-02'].includes(code)) {
          // 选节可以含跨课链接，目标实验不能进入练习正文或交付要求。
          expect(body.messages[1].content).not.toMatch(/js07-[a-z-]+/);
          expect(JSON.stringify([payload.task, payload.outputRequirements, payload.completionCriteria, payload.passCriteria]))
            .not.toMatch(/JS-07/i);
        }
        capture('practice-request.json', body);
      } finally { fetch.mockRestore(); }

      for (const stage of [1, 2, 3, 4] as const) {
        const type = stage === 4 ? 'RETEST' : 'FIRST';
        rawDb.prepare("UPDATE knowledge_points SET mastery_level=3, mastered_at='2026-01-01' WHERE code=?").run(code);
        const request = { ...createRequest, type, masteryStage: stage, challengeProfile: stage === 1 ? 'AUTO' : profile } as const;
        const created = await createAssessmentSession(request);
        expect(created.session).toMatchObject({ masteryStage: stage, assessmentType: type, challengeProfile: profile });
        const detail = await getAssessmentSession(created.session.id);
        expect(detail.questions.map(q => q.questionType)).toEqual(['ESSAY', 'ESSAY', vue && !editor ? 'ESSAY' : 'CODE_WRITE', 'ESSAY', 'ESSAY']);
        const parsed = detail.questions.map(q => JSON.parse(q.questionContent));
        if (receiver) {
          for (const question of parsed) {
            expect(question.prompt).toBe(question.question);
            expect(question.stageContract).toContain('M' + stage);
            expect(question.prompt).not.toContain(stage === 4 ? debugHeading : retestHeading);
          }
          const task = parsed[2]!.prompt;
          const requirements = stage === 4
            ? ['js02-retest', 'target 读 Bell', '恢复 user 读 Ada', '移除后不再触发']
            : ['user.say()', 'f()', 'f.call(other)', 'f.bind(user).call(other)', 'user.make()', 'TypeError',
              'EventTarget', 'currentTarget', "{kind:'override'}", '函数返回', '原生绑定构造'];
          for (const requirement of requirements) expect(task).toContain(requirement);
        }
        expectOfficialLocators(parsed[0]!.materialReferences);
        expect(parsed.filter(q => q.contractSnapshot)).toHaveLength(1);
        expect(parsed.every(q => q.contractVersion === version && q.profile === profile)).toBe(true);
        expect(parsed.map(q => q.artifactType)).toEqual(['explanation', 'explanation', design ? 'design-case' : vue && !editor ? 'debug-report' : 'code', 'debug-report', 'explanation']);
        expect(parsed[2]!.selfCheckEvidenceRequired).toBe(js);
        const sources = asyncGradingSources(code, detail.questions)!;
        expect(parsed[0]!.contractSnapshot.materialContext).toEqual(buildAsyncPilotContext(code, point.studyMaterialMd, undefined, type));
        const [allowedHeading, excludedHeading] = stage === 4 ? [retestHeading, debugHeading] : [debugHeading, retestHeading];
        for (const question of parsed) {
          expect(question.materialReferences.map((item: { title: string }) => item.title)).toContain(allowedHeading);
          expect(question.materialReferences.map((item: { title: string }) => item.title)).not.toContain(excludedHeading);
        }
        expect(Object.keys(parsed[0]!.contextCoverage.fixtureManifest.blocks)).toEqual(stage === 4 ? retestBlocks : firstBlocks);
        if (stage === 4) {
          expect(parsed.every(q => q.question.includes(retest) && q.retestVariant === retest)).toBe(true);
          expect(parsed.every(q => q.contractSource === 'RETEST_VARIANT')).toBe(true);
          expect(parsed[2]!.givenInput).toContain(receiver ? 'js02-retest' : graph ? 'js03-retest' : js ? 'js01-retest' : web ? 'blur' : recovery ? 't=120' : design ? '200 ms' : editor ? '反转' : vue ? 'shallowRef' : room ? 't=50' : '再次实际提交');
          expect(parsed[3]!.failureFixture).toContain(variant);
          expect(sources.passCriteria).toContain('复测否决项');
          expect(sources.passCriteria).not.toMatch(/首考状态图|首考否决项/);
          expect(sources.studyMaterial).toContain('diff example=' + variant);
          expect(sources.studyMaterial).not.toContain('diff example=' + broken);
          expect(sources.rubric).not.toContain(broken);
          expect(sources.rubric).not.toContain('首考题 3（最小产出）');
        } else {
          expect(parsed.every(q => q.contractSource === 'FIRST_ASSESSMENT')).toBe(true);
          for (const [index, content] of parsed.entries()) expect(content.question).toContain(firstQuestions[index]!.body);
          expect(sources.passCriteria).not.toMatch(/复测否决项|实际触发两次/);
          expect(sources.rubric).not.toMatch(/react03-form-empty-v1|日志仍为 `\[\]`/);
          if (room) expect(sources.studyMaterial).toContain('diff example=' + variant);
          else expect(sources.studyMaterial).not.toContain('diff example=' + variant);
        }

        const htmlAnswer = web ? (stage === 4 ? html.replace('const onLeave = false;', 'const onLeave = true;') : html)
          + '\n模拟摘录：textbox 姓名，空提交后 invalid=true，焦点 person。' : '';
        const pendingAnswer = '请求图和 ! 的两轮实验中，推进前都点击提交筛选，载荷均为书、第 2 页，结果仍为 b。';
        // 自检仍然通过，分别提交 13、12 项正确的预测，验证服务端独立计分。
        const script = graph && stage === 2 ? solution.replace('FTTFFTTFTTTTTFF', 'TFTFFTTFTTTTTFF')
          : graph && stage === 3 ? solution.replace('FTTFFTTFTTTTTFF', 'TFFFFTTFTTTTTFF')
          : stage !== 4 ? solution : receiver ? solution.replace('const listener = bound;', 'const listener = user.say;') : graph
          ? solution.replace('fixture.self = fixture;', "fixture.self = fixture;\n  fixture.map.set('x', fixture);")
          : lab.replace('for (var i', 'for (let i');
        const scriptOutput = js ? await workerOutput(script) : '';
        await startAssessmentSession(created.session.id);
        for (const question of detail.questions) {
          const observation = js && question.orderIndex === 2 ? script : web && question.orderIndex === 2 ? htmlAnswer : design && stage === 4 && question.orderIndex === 2 ? pendingAnswer : '';
          const answer = `隔离模拟第 ${question.orderIndex + 1} 题作答，验证持久化与请求边界。`;
          if (js && question.orderIndex === 2) {
            const output = scriptOutput;
            await saveAnswer(created.session.id, question.id, '// ' + answer + '\n' + observation,
              JSON.stringify({ status: 'SUCCESS', passed: true, output }));
          } else {
            await saveAnswer(created.session.id, question.id, answer + observation);
          }
        }
        await submitAssessmentSession(created.session.id);
        rawDb.prepare("UPDATE knowledge_points SET assessment_spec_md='不得进入快照',pass_criteria_md='不得进入快照',study_material_md='不得进入快照' WHERE code=?").run(code);
        vi.mocked(readFileSync).mockImplementation(((path, ...args) =>
          path === guidePath ? '# 不得进入快照' : originalRead(path, ...args)) as typeof readFileSync);
        const network = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => completion({
          schemaVersion: '1.0', knowledgePointId: code, assessmentType: type,
          dimensionScores: { principlesAndBoundaries: 0, practice: 0, troubleshootingAndDesign: 0, projectCommunication: 0 },
          findings: [], criticalFailures: [], weaknesses: [],
          feedback: { summary: '模拟评分输出', whatWasStrong: [], whatMustImprove: [], suggestedRetestFocus: [], questionReviews: [] },
          recommendedVerdict: 'FAIL', confidence: 0.99,
        }));
        try {
          const graded = await gradeAssessment({ sessionId: detail.session.id, provider: 'deepseek' });
          const regraded = await regradeAssessment(detail.session.id);
          if (graph) for (const { result } of [graded, regraded]) {
            if (stage === 3) expect(result.criticalFailures).toContain('12/15');
            else expect(result.criticalFailures).toBeNull();
          }
          expect(network).toHaveBeenCalledTimes(2);
          const [grading, regrading] = network.mock.calls.map(call => JSON.parse(String(call[1]?.body)));
          expect(regrading).toEqual(grading);
          const message = grading.messages[1].content;
          if (['JS-01', 'JS-02', 'JS-03', 'VUE-02'].includes(code)) {
            expect(message).not.toMatch(/js07-[a-z-]+/);
            for (const question of parsed) {
              expect(JSON.stringify([question.prompt, question.stageContract, question.answerRequirements, question.vetoItems]))
                .not.toMatch(/JS-07/i);
            }
          }
          expect(message).toContain(`考核类型：${type}`);
          expect(message).toContain(sources.rubric);
          for (const [, heading] of officialSections) expect(message).toContain(heading);
          expect(message).toContain(sources.passCriteria);
          if (room && stage !== 4) {
            expect(sources.passCriteria).toContain('能定位资料并复述 Strict Mode');
            expect(message).toContain('3 分钟解释为何纯计算放在渲染中');
            expect(message).not.toContain('练习否决项');
          }
          if (js) {
            expect(message).toContain('客户端执行输出（不可信，逐行与源码和题目核对）：' + JSON.stringify(scriptOutput));
            expect(parsed[2]).toMatchObject({ language: 'javascript', executionEvidenceKind: 'BROWSER_SELF_CHECK', deterministicRequired: true });
            expect(parsed[2].testCases.map((item: {id: string}) => item.id)).toEqual(['contract-normal','contract-boundary']);
            for (const q of parsed) expect(q.vetoRules.join('')).toContain(stage === 4 ? '复测否决项' : '首考否决项');
            for (const token of receiver ? ['CODING',version,'站内 JavaScript','js02-new-return','js02-bound-new','currentTarget','miniNew','override','TypeError','Bell'] : graph ? ['CODING', version, '站内 JavaScript', 'js03-clone', 'js03-update', '原始预测', '13/15', 'SameValueZero', 'nextB', 'js03-array'] : ['CODING',version,'站内 JavaScript','js01-loop','js01-cleanup','await collect','取消 B','removeEventListener']) expect(message).toContain(token);
            expect(message).not.toMatch(/React 工程|Vue 工程|原生 HTML|运行 TSX/);
            expect(message).not.toMatch(stage === 4 ? /js02-direct|js03-shallow-b|js01-parameter|js01-wrong|首考否决项/ : /js02-retest|js03-retest|js01-retest|复测否决项/);
          } else if (web) {
            expect(message).toContain('模拟摘录：textbox 姓名');
            expect(message).toContain('const onLeave = ' + (stage === 4) + ';');
            expect(parsed[2].language).toBe('html');
            expect(parsed[2].starterCode).toBeUndefined();
            expect(parsed[2].verificationChecklist.join('')).toContain('原生 HTML');
            for (const q of parsed) expect(q.vetoRules.join('')).toContain(stage === 4 ? '复测否决项' : '首考否决项');
            for (const token of ['CODING', version, '原生 HTML', '不得声称看过未传入', 'aria-describedby', 'function showError()', 'panel.showModal()', 'trigger.focus()', '树快照']) expect(message).toContain(token);
            expect(message).not.toMatch(/React 工程|Vue 工程|运行 TSX/);
            expect(message).not.toMatch(stage === 4 ? /web01-button|web01-focus|web01-description|首考否决项/ : /web01-retest|复测否决项/);
          } else if (recovery) {
            expect(parsed[2]!.starterCode).toBeUndefined();
            for (const q of parsed) {
              expect(q.vetoRules).toEqual(q.vetoItems);
              expect(q.vetoItems.join('')).toContain(stage === 4 ? '复测否决项' : '首考否决项');
            }
            for (const token of ['DEBUGGING', version, 'Vue 工程', '允许收到旧响应', '结果写入', 'listeners.delete', 'function loadReport', 'performance.now()']) expect(message).toContain(token);
            expect(message).not.toMatch(/React 工程|运行 TSX|闭卷/);
            const rule = stage === 1 ? '最多可请求“提纲”' : stage === 2 ? '最多可请求“提示”' : '不提供题目帮助';
            for (const q of parsed) expect(q.stageContract).toContain(rule);
            expect(message).toContain(rule);
            if (stage !== 4) {
              expect(parsed[1].question).toMatch(/先独立解释.*再核对本题资料，标注支持判断的具体小节/);
              expect(parsed[1].derivationGuide).toBeUndefined();
              expect(parsed[1].sourceHint).toBe('先独立解释，再查阅本题资料并标注依据。');
              expect(message).toContain('先独立解释同步注册');
              expect(message).toContain('再核对本题资料，标注支持判断的具体小节');
            }
            if (stage === 4) {
              const title = '清理属于每一轮工作必须尽早登记';
              const url = '/knowledge/materials/vue-05-lifecycle-effects-async-recovery.md/' + encodeURIComponent(title);
              expect(parsed[0].question).toContain('《' + title + '》');
              expect(parsed[0].materialReferences).toContainEqual(expect.objectContaining({ title, url }));
              expect(message).toContain(url);
              expect(message).not.toMatch(/vue05-stale|vue05-leak|vue05-fatal|首考否决项/);
              for (const q of parsed) expect(q.question).toContain(retest + '。\n原题能力追溯');
            } else expect(message).not.toMatch(/vue05-retest|复测否决项/);
          } else if (design) {
            expect(parsed[2]!.starterCode).toBeUndefined();
            for (const q of parsed) expect(q.vetoItems.join('')).toContain(stage === 4 ? '复测否决项' : '首考否决项');
            for (const token of ['DESIGN_CASE',version,'Vue 工程','function receive','function decide','showModal()', 'update:modelValue', '#overlays']) expect(message).toContain(token);
            expect(message).not.toMatch(/React 工程|运行 TSX/);
            if (stage === 4) {
              const allowed = '待定期间允许提交上一次已确认值（书、第 2 页），结果仍为 b';
              const veto = '复测否决项：将未确认的 query 写入提交载荷、在确认前改变父层权威值或筛选结果';
              expect(sources.passCriteria).toContain(allowed);
              expect(sources.passCriteria).toContain(veto);
              for (const q of parsed) {
                expect(q.vetoItems).toEqual([veto + '、拒绝后冲突、改动无关条件或缺失本题证据。']);
                expect(q.vetoRules).toEqual(q.vetoItems);
              }
              for (const body of [grading, regrading]) {
                const prompt = body.messages[1].content;
                expect(prompt).toContain(pendingAnswer);
                expect(prompt).toContain('每次推进前后都点一次提交筛选');
                expect(prompt).toContain(allowed);
                expect(prompt).toContain(parsed[2]!.vetoItems[0]);
                expect(JSON.stringify(body.messages)).not.toMatch(/vue04-nested|首考否决项|提前提交|待定不改变提交/);
              }
            } else expect(message).not.toMatch(/vue04-retest|复测否决项|待定期间允许提交|接受和拒绝分别有五项观察/);
          } else if (editor) {
            expect(parsed[2]!.starterCode).toContain('Vue 工程');
            for (const q of parsed) expect(q.vetoItems.join('')).toContain(stage === 4 ? '复测否决项' : '首考否决项');
            for (const token of ['CODING', version, 'Vue 工程', '录像', '载荷', 'https://cn.vuejs.org/guide/essentials/list#maintaining-state-with-key']) expect(message).toContain(token);
            expect(message).not.toMatch(/React 工程|运行 TSX/);
            if (stage === 4) expect(message).not.toMatch(/vue03-index|首考否决项/);
            else expect(message).not.toMatch(/vue03-retest|复测否决项/);
          } else if (vue) {
            for (const q of parsed) {
              expect(q.vetoItems.join('')).toContain(stage === 4 ? '整体替换协议' : '首考否决项');
              expect(q.vetoItems.join('')).not.toContain(stage === 4 ? '首考否决项' : '复测否决项');
            }
            for (const token of ['DEBUGGING', version, 'https://cn.vuejs.org/api/reactivity-advanced#shallowref',
              'vue02-filter', 'ReaderEngine', '3/90', 'isReactive']) expect(message).toContain(token);
            if (stage === 4) expect(message).not.toMatch(/十项预测表|9\/10|vue02-copy|首考否决项/);
            else expect(message).not.toMatch(/vue02-retest|复测否决项/);
          }
          expect(message).toContain(sources.studyMaterial);
          expect(message).toContain(`《${allowedHeading}》`);
          expect(message).not.toContain(`《${excludedHeading}》`);
          if (stage === 4) expect(message).toContain(retest);
          else for (const question of firstQuestions) expect(message).toContain(question.body);
          expect(message).toContain('隔离模拟第 3 题作答');
          expect(message).not.toContain('不得进入快照');
          expect(message).not.toContain('"contractSnapshot"');
          const savedResults = rawDb.prepare('SELECT id, verdict FROM assessment_results WHERE session_id=?').all(detail.session.id);
          expect(savedResults).toHaveLength(1);
          expect(savedResults[0]).toMatchObject({ verdict: graph && stage === 3 ? 'MANUAL_REVIEW' : 'FAIL' });
          capture(`M${stage}-assessments.json`, { request, session: created.session, questions: parsed,
            assessmentRequest: grading, ...(graph ? { predictionFailure: graded.result.criticalFailures } : {}), regradingMatchesCapturedRequest: true, simulatedModel: true });
        } finally {
          network.mockRestore();
          vi.mocked(readFileSync).mockImplementation(originalRead);
          rawDb.prepare('UPDATE knowledge_points SET assessment_spec_md=?,pass_criteria_md=?,study_material_md=? WHERE code=?')
            .run(point.assessmentSpecMd, point.passCriteriaMd, point.studyMaterialMd, code);
        }
      }
      expect(() => asyncGradingSources(code, [{ questionContent: JSON.stringify({ contractVersion: version }) }])).toThrow('快照');
    });

    it('旧题、原进度和两类历史练习在重复导入后保持原样，验证导入及题目写入回滚', async () => {
      const currentPoint = (await getKnowledgePointByCode(code))!;
      const legacy = legacyAsyncContract(code)!;
      const field = (name: string) => legacy.split(`- ${name}：`)[1]!.split('\n')[0]!;
      expect(legacy).toContain(receiver ? '未绑定事件回调' : graph ? '15 题至少 13 题正确' : js ? '取消后的 B 仍无通知' : web ? '读屏只读 button' : recovery ? 'loader rejection' : design ? '浮层移到 body' : editor ? '自定义日期组件' : vue ? '第三方地图实例' : room ? '300ms' : '给定失败现象“价格刷新为 12，界面总额仍为 20，切换记录带出旧草稿”');
      rawDb.prepare('DELETE FROM learning_practice_attempts WHERE knowledge_point_code=?').run(code);
      rawDb.prepare('UPDATE knowledge_points SET assessment_spec_md=?,pass_criteria_md=?,study_material_md=?,source_hash=? WHERE code=?')
        .run(field('严格考核'), field('通过标准'), field('学习资料'), 'pre-release', code);
      for (const activity of ['strict-practice', 'foundation-structure-draft']) {
        rawDb.prepare(`INSERT INTO learning_practice_attempts
          (id,knowledge_point_code,activity_id,submission_md,code,execution_output,validation_json,status,created_at,updated_at)
          VALUES (?, ?, ?, '历史答卷','原代码','原输出','{"passed":true,"summary":"历史评分"}','DRAFT','old','old')`)
          .run('old-' + activity, code, activity);
      }
      if (recovery || web || js) rawDb.prepare(`INSERT INTO learning_route_choices
        (id,source_code,target_code,state,scope,reason,created_at,updated_at)
        VALUES ('legacy-choice','${js ? code : web ? 'WEB-01' : 'VUE-04'}','${graph ? 'WEB-01' : js ? 'JS-04' : web ? 'VUE-01' : 'VUE-05'}','SELECTED','POINT','旧选择','old','old')`).run();
      savePointNote(code, '发布前笔记');
      savePointNote(code, '发布前笔记第二版');
      saveCheckin({ date: '2026-11-02', pointCodes: [code], summaryMd: '发布前打卡' });
      updateMaterialReadingProgress(guide, anchor, 42);
      if (graph || receiver) updateMaterialReadingProgress('javascript-objects-properties-methods.md', 'prejs-03', 37);
      else if (js) {
        updateMaterialReadingProgress('javascript-functions-and-callbacks.md', 'prejs-02', 100);
        updateMaterialReadingProgress('javascript-scheduled-callbacks.md', 'prejs-04', 37);
      }
      const iterationSource = code === 'JS-01' || code === 'JS-03';
      if (iterationSource) {
        syncKnowledgeRelations();
        expect(rawDb.prepare('SELECT count(*) FROM knowledge_edges').pluck().get()).toBeGreaterThan(0);
        updateMaterialReadingProgress('js-07-iteration-metaprogramming-resources.md', 'js-07', 95);
      }
      rawDb.exec('UPDATE knowledge_points SET current_focus=0');
      rawDb.prepare('UPDATE learning_preferences SET framework_choice=?,revision=7').run(vue ? 'VUE' : 'REACT');
      rawDb.prepare("UPDATE knowledge_points SET current_focus=1,learning_state='LEARNED',mastery_level=3 WHERE code=?").run(code);
      rawDb.prepare("UPDATE knowledge_points SET learning_state='DEFERRED',defer_reason='发布前暂缓' WHERE code=?").run(recovery ? 'VUE-06' : design ? 'VUE-05' : editor ? 'VUE-04' : vue ? 'VUE-03' : room ? 'REACT-05' : 'REACT-04');
      rawDb.prepare(`INSERT INTO assessment_sessions (id,knowledge_point_code,assessment_type,status,duration_minutes,created_at,updated_at)
        VALUES ('old-react03',?,'FIRST','GRADED',30,'old','old')`).run(code);
      rawDb.prepare(`INSERT INTO assessment_questions (id,session_id,question_type,dimension,question_content,max_score,order_index,created_at)
        VALUES ('old-react03-q','old-react03','ESSAY','practice',?,35,0,'old')`)
        .run(JSON.stringify({ question: extractFirstAssessmentQuestions(field('严格考核'))[2]!.body, sourceBasis: [field('通过标准')] }));
      rawDb.exec(`
        INSERT INTO assessment_answers (id,session_id,question_id,answer_content,answered_at,created_at,updated_at)
        VALUES ('old-react03-a','old-react03','old-react03-q','旧答案','old','old','old');
        INSERT INTO assessment_results (id,session_id,verdict,confidence,feedback,created_at)
        VALUES ('old-react03-r','old-react03','PASS','0.9','旧反馈','old');
        UPDATE assessment_sessions SET result_id='old-react03-r' WHERE id='old-react03';
        INSERT INTO mastery_events (id,knowledge_point_code,action,from_status,to_status,assessment_session_id,evidence_summary,created_at)
        VALUES ('old-react03-m','${code}','firstPass','SELF_MASTERED','FIRST_PASS_PENDING_RETEST','old-react03','旧掌握证据','old');
      `);
      const historyTables = ['knowledge_notes', 'knowledge_note_versions', 'material_reading_progress', 'learning_practice_attempts',
        'learning_route_choices', 'learning_checkins', 'learning_checkin_points', 'assessment_sessions', 'assessment_questions',
        'assessment_answers', 'assessment_results', 'assessment_hint_events', 'mastery_events', 'checkins', 'learning_preferences',
        ...(iterationSource ? ['knowledge_edges'] : [])];
      const history = (database: Database.Database) => Object.fromEntries(historyTables.map(table =>
        [table, database.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all()]));
      const states = (database: Database.Database) => database.prepare(`SELECT id,code,secondary_topic,topic_order,source_path,status,learning_state,current_focus,mastery_level,learned_at,mastered_at,deferred_at,defer_reason
        FROM knowledge_points ORDER BY code`).all();
      const backupDir = mkdtempSync(resolve(projectRoot, 'tmp', 'react-component-backup-'));
      try {
        const beforeFile = resolve(backupDir, 'before.sqlite');
        const afterFile = resolve(backupDir, 'after.sqlite');
        await rawDb.backup(beforeFile);
        // 故障发生前必须已经执行另一条知识点写入。
        const probe = js || web ? 'JS-01' : 'REACT-02';
        // JS-01 是第一条导入记录，故障放在下一条以检查 JS-01 已经写入后仍能回滚。
        const secondHash = rawDb.prepare("SELECT source_hash FROM knowledge_points WHERE code='JS-02'").pluck().get();
        if (code === 'JS-01') rawDb.prepare("UPDATE knowledge_points SET source_hash='second-probe' WHERE code='JS-02'").run();
        const previousHash = rawDb.prepare('SELECT source_hash FROM knowledge_points WHERE code=?').pluck().get(probe);
        rawDb.prepare("UPDATE knowledge_points SET source_hash='rollback-probe' WHERE code=?").run(probe);
        rawDb.exec(`
          CREATE TEMP TRIGGER observe_react02_import AFTER UPDATE ON knowledge_points WHEN OLD.code='${probe}'
          BEGIN SELECT track_react02_import(); END;
          CREATE TEMP TRIGGER reject_react03_import AFTER UPDATE ON knowledge_points WHEN OLD.code='${code === 'JS-01' ? 'JS-02' : code}'
          BEGIN SELECT RAISE(ABORT,'注入导入失败'); END;
        `);
        let updatedBeforeFailure = false;
        rawDb.function('track_react02_import', () => { updatedBeforeFailure = true; });
        try {
          const tablesBefore = rawDb.prepare('SELECT * FROM knowledge_points ORDER BY code').all();
          await expect(executeImport()).rejects.toThrow('注入导入失败');
          expect(updatedBeforeFailure).toBe(true);
          expect(rawDb.prepare('SELECT * FROM knowledge_points ORDER BY code').all()).toEqual(tablesBefore);
          expect((await getKnowledgePointByCode(code))!.assessmentSpecMd).toBe(field('严格考核'));
        } finally {
          rawDb.exec('DROP TRIGGER reject_react03_import; DROP TRIGGER observe_react02_import');
          rawDb.prepare('UPDATE knowledge_points SET source_hash=? WHERE code=?').run(previousHash, probe);
          if (code === 'JS-01') rawDb.prepare("UPDATE knowledge_points SET source_hash=? WHERE code='JS-02'").run(secondHash);
        }
        const firstImport = await executeImport();
        const repeatedImport = await executeImport();
        await rawDb.backup(afterFile);
        const beforeDb = new Database(beforeFile, { readonly: true });
        const afterDb = new Database(afterFile, { readonly: true });
        try {
          const before = history(beforeDb);
          expect(history(afterDb)).toEqual(before);
          expect(states(afterDb)).toEqual(states(beforeDb));
          expect(before.learning_preferences).toEqual(expect.arrayContaining([expect.objectContaining({ framework_choice: vue ? 'VUE' : 'REACT', revision: 7 })]));
          expect(before.material_reading_progress).toEqual([expect.objectContaining({
            guide, anchor, progress_percent: 42, completed: 0,
          }), ...(graph || receiver ? [expect.objectContaining({ anchor: 'prejs-03', progress_percent: 37 })] : js ? [expect.objectContaining({ anchor: 'prejs-02', completed: 1 }), expect.objectContaining({ anchor: 'prejs-04', progress_percent: 37 })] : []),
          ...(iterationSource ? [expect.objectContaining({
            anchor: 'js-07', progress_percent: 95, completed: 1, completed_at: expect.any(String),
          })] : [])]);
          expect(beforeDb.pragma('quick_check', { simple: true })).toBe('ok');
          expect(afterDb.pragma('quick_check', { simple: true })).toBe('ok');
          const pointState = states(afterDb).filter(row => [code, recovery ? 'VUE-06' : design ? 'VUE-05' : editor ? 'VUE-04' : vue ? 'VUE-03' : room ? 'REACT-05' : 'REACT-04'].includes((row as { code: string }).code));
          const preservedRows = Object.fromEntries(Object.entries(before).map(([table, rows]) => [table, rows.length]));
          capture('compatibility.json', { firstImport, repeatedImport, preservedRows,
            pointsCompared: states(afterDb).length, pointState, readingProgress: before.material_reading_progress,
            preference: before.learning_preferences, quickCheck: 'ok', importFailureRolledBack: true, updatedBeforeFailure });
        } finally { beforeDb.close(); afterDb.close(); }
      } finally { rmSync(backupDir, { recursive: true, force: true }); }

      const records = listPracticeAttempts(code);
      expect(records.find(r => r.activityId === 'strict-practice')).toMatchObject({
        contractVersion: 'framework-foundation-legacy', readOnly: true, contractSnapshot: legacy, submissionMd: '历史答卷',
      });
      expect(records.find(r => r.activityId === 'foundation-structure-draft')).toMatchObject({ contractVersion: 'framework-foundation-draft', readOnly: true });
      expect(practiceRecordVersion(code, 'strict-practice@retired-version')).toBe('retired-version');
      for (const id of ['strict-practice', 'foundation-structure-draft']) {
        expect(() => savePracticeAttempt(code, id, practiceSubmission)).toThrow('历史合同');
      }
      const old = await getAssessmentSession('old-react03');
      expect(old.answers[0]!.answerContent).toBe('旧答案');
      const sources = asyncGradingSources(code, old.questions)!;
      expect(sources.rubric).toBe(field('严格考核'));
      expect(sources.studyMaterial).toContain('历史合同');
      expect(sources.studyMaterial).not.toContain(version);
      const controller = new AbortController();
      const network = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => {
        controller.abort();
        throw new Error('模拟历史重评失败');
      });
      try {
        const cached = await gradeAssessment({ sessionId: old.session.id, provider: 'deepseek' });
        expect(network).not.toHaveBeenCalled();
        expect(cached.result).toMatchObject({ id: 'old-react03-r', feedback: '旧反馈' });
        await expect(regradeAssessment(old.session.id, () => {}, controller.signal)).rejects.toThrow('模拟历史重评失败');
        expect(network).toHaveBeenCalledOnce();
        const request = JSON.parse(String(network.mock.calls[0]![1]?.body));
        expect(request.messages[1].content).toContain(sources.rubric);
        expect(request.messages[1].content).toContain('历史合同');
        expect(request.messages[1].content).not.toContain(version);
        expect((await getAssessmentSession(old.session.id)).session).toMatchObject({ resultId: 'old-react03-r', status: 'GRADED' });
        capture('legacy-regrade-request.json', { request, simulatedFailure: true, originalResultPreserved: true });
      } finally { network.mockRestore(); }
      expect(savePracticeAttempt(code, practiceActivityId(code), practiceSubmission)).toMatchObject({
        activityId: `strict-practice@${version}`, contractVersion: version, status: 'DRAFT',
      });
      const savedRows = history(rawDb);
      rawDb.exec("CREATE TEMP TRIGGER reject_react03_practice BEFORE UPDATE ON learning_practice_attempts BEGIN SELECT RAISE(ABORT,'注入练习保存失败'); END;");
      try {
        expect(() => savePracticeAttempt(code, practiceActivityId(code), { submissionMd: '不得改写' })).toThrow('注入练习保存失败');
        expect(history(rawDb)).toEqual(savedRows);
      } finally { rawDb.exec('DROP TRIGGER reject_react03_practice'); }
      rawDb.exec("CREATE TEMP TRIGGER reject_react03_question BEFORE INSERT ON assessment_questions WHEN NEW.order_index=2 BEGIN SELECT RAISE(ABORT,'注入题目失败'); END;");
      try {
        await expect(createAssessmentSession(createRequest)).rejects.toThrow('注入题目失败');
        expect(history(rawDb)).toEqual(savedRows);
      } finally { rawDb.exec('DROP TRIGGER reject_react03_question'); }
      expect((await getKnowledgePointByCode(code))!.assessmentSpecMd).toBe(currentPoint.assessmentSpecMd);
      capture('legacy-and-rollbacks.json', { records, legacyChallenge: old, legacySources: sources,
        draftSaveFailurePreservedHistory: true, thirdQuestionFailurePreservedSessionsAndQuestions: true });
    });
  });
}

const originalRead = vi.mocked(readFileSync).getMockImplementation()!;
