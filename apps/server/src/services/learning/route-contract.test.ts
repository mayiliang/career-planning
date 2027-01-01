import { PRACTICE_SECTION_HEADINGS } from '../learning-content.service.js';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import Fastify from 'fastify';
import { AUDITED_PREREQUISITES, ASSESSMENT_PENDING, planLearningRoute, type FrameworkChoice, type RouteState } from '@career-atlas/shared';
import { config, projectRoot } from '../../config/index.js';
import { rawDb } from '../../db/index.js';
import { executeImport } from '../import.service.js';
import { getLearningRoute, getNextBranches } from './routes.js';
import { getLearningPreferences, saveLearningPreferences } from './preferences.js';
import { getLearningWorkspace } from '../learning.service.js';
import { getKnowledgeRecommendation, getKnowledgePointByCode } from '../knowledge.service.js';
import { syncKnowledgeRelations } from '../knowledge-relations.service.js';
import { createAssessmentSession } from '../assessment.service.js';
import { validatePracticeAttempt, listPracticeAttempts } from '../practice.service.js';
import { configureHttpContract } from '../../http/contract.js';
import { learningRoutes } from '../../http/routes/learning.js';
const cases = JSON.parse(readFileSync(resolve(projectRoot, 'docs/auto-coding/evidence/framework-foundation-route/route-cases.json'), 'utf8')) as { cases: Array<{name:string; input:{choice?:FrameworkChoice;learned?:string[];deferred?:string[];missing?:string[];focus?:string};expected:{outcome:string;code:string|null;blocker:string|null}}> };
describe('生产规划器与隔离记录兼容', () => {
  beforeAll(async () => { await executeImport(); });
  beforeEach(() => {
    rawDb.prepare("UPDATE knowledge_points SET learning_state='NOT_STARTED', current_focus=0").run();
    rawDb.prepare("UPDATE learning_preferences SET framework_choice='UNDECIDED', revision=0").run();
  });
  // 保留 v1 的全完成情形，补齐 v2 和 v3 新增的共同基础。
  it.each(cases.cases.map(sample => sample.expected.outcome === 'NO_RECOMMENDATION'
    ? { ...sample, input: { ...sample.input, learned: [...sample.input.learned!, 'JS-06', 'JS-02'] } }
    : sample))('$name', ({input, expected}) => {
    const states = new Map<string, RouteState>(Object.keys(AUDITED_PREREQUISITES).map(code => [code, 'NOT_STARTED']));
    input.learned?.forEach(code => states.set(code, 'LEARNED'));
    input.deferred?.forEach(code => states.set(code, 'DEFERRED'));
    input.missing?.forEach(code => states.delete(code));
    if (input.focus) states.set(input.focus, 'LEARNING');
    const before = [...states];
    const route = planLearningRoute({ frameworkChoice: input.choice ?? 'UNDECIDED', preferenceRevision: 7, currentFocusCode: input.focus, states });
    expect(route.outcome).toBe(expected.outcome); expect(route.next?.code ?? null).toBe(expected.code);
    if (!input.focus) expect(route.blockers.find(b => b.kind === 'POINT')?.code ?? null).toBe(expected.blocker);
    expect([...states]).toEqual(before); expect(route.preferenceRevision).toBe(7);
  });
  it('旧共同基础只补 JS-02，建议顺序不阻塞框架，重复导入保留学习状态', async () => {
    saveLearningPreferences('NONE', 0);
    rawDb.exec("UPDATE knowledge_points SET learning_state='LEARNED' WHERE code IN ('JS-01','JS-03')");
    expect(getLearningRoute().next?.code).toBe('JS-02');
    rawDb.exec("UPDATE knowledge_points SET learning_state='LEARNED' WHERE code='JS-02'");
    expect(getLearningRoute().next?.code).toBe('WEB-01');
    rawDb.exec("UPDATE knowledge_points SET learning_state='LEARNED' WHERE code IN ('WEB-01','JS-04','JS-05','JS-06')");
    const read = () => rawDb.prepare("SELECT * FROM knowledge_points WHERE code='JS-02'").get();
    for (const [state, outcome, next] of [
      ['NOT_STARTED','STEP','JS-02'], ['DEFERRED','PAUSED_POINT',null],
      ['LEARNING','STEP','JS-02'], ['LEARNED','NO_RECOMMENDATION',null],
    ] as const) {
      rawDb.prepare("UPDATE knowledge_points SET learning_state=?,current_focus=?,defer_reason=? WHERE code='JS-02'")
        .run(state, Number(state === 'LEARNING'), state === 'DEFERRED' ? '稍后补学' : null);
      const before = read();
      for (let i = 0; i < 2; i++) {
        await executeImport();
        expect(read()).toEqual(before);
        const route = getLearningRoute();
        expect(route.outcome).toBe(outcome);
        expect(route.next?.code ?? null).toBe(next);
        if (state === 'LEARNING') expect(route.next?.kind).toBe('CONTINUE');
      }
      for (const frameworkChoice of ['REACT','VUE'] as const) {
        const states = new Map<string, RouteState>([['JS-02',state],['JS-01','LEARNED'],['JS-03','LEARNED'],['WEB-01','LEARNED'],[frameworkChoice + '-01','NOT_STARTED']]);
        expect(planLearningRoute({ frameworkChoice, states, preferenceRevision: 1 }).next?.code).toBe(frameworkChoice + '-01');
      }
    }
    const states = new Map<string, RouteState>([['JS-01','LEARNED'],['JS-03','LEARNED']]);
    expect(planLearningRoute({ states, frameworkChoice: 'NONE', preferenceRevision: 1 })).toMatchObject({ outcome: 'DATA_GAP', blockers: [{code:'JS-02'}] });
  }, 20000);
  it('共同基础从异步进入模块，选读不阻塞框架，兼容旧进度和焦点', async () => {
    const old = ['JS-01', 'JS-03', 'JS-02', 'WEB-01', 'JS-04', 'JS-05'];
    const states = new Map<string, RouteState>(old.map(code => [code, 'LEARNED']));
    const plan = (frameworkChoice: FrameworkChoice = 'NONE', currentFocusCode?: string) =>
      planLearningRoute({ frameworkChoice, currentFocusCode, preferenceRevision: 7, states });
    expect(plan()).toMatchObject({ outcome: 'DATA_GAP', blockers: [{ code: 'JS-06' }] });
    states.set('JS-06', 'NOT_STARTED');
    expect(plan()).toMatchObject({ routeVersion: 'framework-foundation-v3', next: { code: 'JS-06' } });
    expect(plan('UNDECIDED').outcome).toBe('CHOOSE_FRAMEWORK');
    states.set('JS-06', 'DEFERRED');
    expect(plan()).toMatchObject({ outcome: 'PAUSED_POINT', next: null, blockers: [{ code: 'JS-06' }] });
    for (const choice of ['REACT', 'VUE'] as const) {
      states.set(choice + '-01', 'NOT_STARTED');
      expect(plan(choice).next?.code).toBe(choice + '-01');
    }
    states.set('JS-06', 'LEARNING');
    states.set('JS-05', 'DEFERRED');
    expect(plan('REACT', 'JS-06')).toMatchObject({ next: { code: 'JS-06', kind: 'CONTINUE' }, blockers: [{ code: 'JS-05' }] });
    states.set('JS-06', 'LEARNED');
    states.set('JS-05', 'LEARNED');
    expect(plan().outcome).toBe('NO_RECOMMENDATION');
    saveLearningPreferences('NONE', 0);
    const complete = rawDb.prepare("UPDATE knowledge_points SET learning_state='LEARNED' WHERE code=?");
    old.forEach(code => complete.run(code));
    expect((await getKnowledgeRecommendation()).point?.code).toBe('JS-06');
    expect(getLearningWorkspace().route.next?.code).toBe('JS-06');
    expect(getNextBranches('JS-05').map(point => point.code)).toEqual(['JS-06']);
    complete.run('JS-06');
    expect(getLearningRoute().outcome).toBe('NO_RECOMMENDATION');
  });
  it('已审图可解析、无环且无跨框架硬边，目录保持一致', () => {
    const visit = (code: string, ancestors: string[]) => {
      expect(ancestors).not.toContain(code);
      expect(rawDb.prepare('SELECT id FROM knowledge_points WHERE code=?').get(code)).toBeTruthy();
      const sources = AUDITED_PREREQUISITES[code]!;
      expect(new Set(sources).size).toBe(sources.length);
      for (const source of sources) {
        expect(Object.hasOwn(AUDITED_PREREQUISITES, source)).toBe(true);
        expect(code.startsWith('REACT-') && source.startsWith('VUE-') || code.startsWith('VUE-') && source.startsWith('REACT-')).toBe(false);
        visit(source, [...ancestors, code]);
      }
    };
    Object.keys(AUDITED_PREREQUISITES).forEach(code => visit(code, []));
    const b01 = JSON.parse(readFileSync(resolve(projectRoot, 'docs/knowledge/materials/b01.json'), 'utf8'));
    expect(b01.chapters.find((c: { id: string }) => c.id === 'JS-03').prerequisites)
      .toEqual(['javascript-objects-properties-methods.md#prejs-03']);
    expect(b01.chapters.find((c: { id: string }) => c.id === 'JS-07').prerequisites)
      .toEqual(['javascript-exceptions-and-finally.md#prejs-06']);
    syncKnowledgeRelations();
    const incoming = rawDb.prepare(`SELECT s.code, e.type FROM knowledge_edges e
      JOIN knowledge_points s ON s.id=e.source_point_id JOIN knowledge_points t ON t.id=e.target_point_id
      WHERE t.code='JS-03'`).all() as {code: string; type: string}[];
    expect(incoming).toContainEqual({ code: 'JS-02', type: 'RELATED' });
    expect(incoming.filter(e => e.type === 'PREREQUISITE')).toEqual([]);
    expect(AUDITED_PREREQUISITES['REACT-01']).toContain('JS-03');
    expect(AUDITED_PREREQUISITES['VUE-02']).not.toContain('JS-03');
    const { reviewScope } = getLearningRoute();
    expect([...reviewScope.assessmentReadyCodes].sort()).toEqual([...reviewScope.auditedCodes].sort());
    expect(reviewScope.unreviewedCodes).toEqual(expect.arrayContaining(['JS-07']));
    expect(reviewScope.unreviewedCodes).not.toContain('JS-02');
    expect(AUDITED_PREREQUISITES['JS-06']).toEqual(['JS-05']);
    const b03 = JSON.parse(readFileSync(resolve(projectRoot, 'docs/knowledge/materials/b03.json'), 'utf8'));
    expect(b03.chapters.find((c: { id: string }) => c.id === 'JS-06').prerequisites)
      .toEqual(['js-05-promise-errors-async-control-flow.md#js-05']);
    for (const batch of ['b04','b05','b06']) {
      const catalog = JSON.parse(readFileSync(resolve(projectRoot, `docs/knowledge/materials/${batch}.json`), 'utf8'));
      for (const chapter of catalog.chapters) if (AUDITED_PREREQUISITES[chapter.id]) {
        expect(chapter.prerequisites.map((href: string) => href.split('#')[1]!.toUpperCase())).toEqual(AUDITED_PREREQUISITES[chapter.id]);
      }
    }
  });
  it('重复导入保留全部已有个人表字段与偏好', async () => {
    saveLearningPreferences('VUE', 0);
    const tables = ['knowledge_points','knowledge_notes','knowledge_note_versions','material_reading_progress','learning_practice_attempts','learning_route_choices','learning_checkins','learning_checkin_points','assessment_sessions','assessment_questions','assessment_answers','assessment_results','assessment_hint_events','mastery_events','checkins','learning_preferences'];
    const snapshot = () => tables.map(table => rawDb.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all());
    const before = snapshot(); await executeImport(); syncKnowledgeRelations(); await executeImport();
    expect(snapshot()).toEqual(before);
  });
  it('缺失当前点、已完成节点不追溯前置、阅读辅助不是门禁', () => {
    expect(planLearningRoute({ frameworkChoice: 'VUE', preferenceRevision: 0, currentFocusCode: 'MISSING', states: new Map() }).outcome).toBe('DATA_GAP');
    const states = new Map<string, RouteState>(Object.keys(AUDITED_PREREQUISITES).map(code => [code, 'LEARNED']));
    states.set('JS-04', 'NOT_STARTED');
    const result = planLearningRoute({ frameworkChoice: 'NONE', preferenceRevision: 0, states });
    expect(result.next?.code).toBe('JS-04'); expect(result.blockers.map(b => b.kind)).toEqual(['READING','READING']);
    states.set('JS-01', 'DEFERRED');
    expect(planLearningRoute({ frameworkChoice: 'VUE', preferenceRevision: 0, states }).outcome).toBe('AUDITED_CHAIN_COMPLETE');
  });
  it('稳定继续上下文、异常多焦点提示且不写回', () => {
    rawDb.prepare("UPDATE knowledge_points SET learning_state='LEARNING', updated_at='2026-01-01' WHERE code IN ('VUE-01','REACT-01')").run();
    expect(getLearningRoute().next?.code).toBe('REACT-01');
    expect(rawDb.prepare('SELECT code FROM knowledge_points WHERE current_focus=1').all()).toEqual([]);
    rawDb.exec("DROP INDEX kp_single_current_focus_idx");
    rawDb.prepare("UPDATE knowledge_points SET current_focus=1 WHERE code IN ('VUE-01','REACT-01')").run();
    try { expect(getLearningRoute().diagnostics).toHaveLength(1); } finally {
      rawDb.prepare('UPDATE knowledge_points SET current_focus=0').run();
      rawDb.exec('CREATE UNIQUE INDEX kp_single_current_focus_idx ON knowledge_points(current_focus) WHERE current_focus=1');
    }
  });
  it('偏好保存只改独立表，重复同值幂等，过期请求409含当前值', async () => {
    const before = rawDb.prepare('SELECT * FROM knowledge_points ORDER BY id').all();
    const app = Fastify(); configureHttpContract(app); app.register(learningRoutes);
    try {
      const save = (expectedRevision:number) => app.inject({ method:'PUT', url:'/api/v1/learning/preferences', payload:{ frameworkChoice:'VUE', expectedRevision } });
      expect((await save(0)).json().data.revision).toBe(1);
      expect((await save(1)).json().data.revision).toBe(1);
      const conflict = await save(0); expect(conflict.statusCode).toBe(409); expect(conflict.json().current.frameworkChoice).toBe('VUE');
      expect((await app.inject('/api/v1/learning/preferences')).json().data).toEqual(getLearningPreferences());
      expect(rawDb.prepare('SELECT * FROM knowledge_points ORDER BY id').all()).toEqual(before);
    } finally { await app.close(); }
  });
  it('全部消费者一致，无下一步时不兜底', async () => {
    for (const choice of ['UNDECIDED', 'REACT', 'VUE', 'NONE'] as const) {
      saveLearningPreferences(choice, getLearningPreferences().revision);
      const route = getLearningRoute();
      expect(getLearningWorkspace().route).toEqual(route);
      expect((await getKnowledgeRecommendation()).route).toEqual(route);
      expect(getNextBranches('VUE-07').map(p => p.code)).toEqual(route.next ? [route.next.code] : []);
    }
  });
  it.each(['REACT', 'VUE'] as const)('JS-07 三种状态都不改变 %s 入口和个人推荐', async choice => {
    saveLearningPreferences(choice, 0);
    rawDb.prepare("UPDATE knowledge_points SET learning_state='LEARNED' WHERE code IN ('JS-01','JS-03','JS-02','WEB-01')").run();
    const baseline = getLearningRoute();
    expect(baseline.next?.code).toBe(choice + '-01');
    for (const state of ['NOT_STARTED', 'DEFERRED', 'LEARNED']) {
      rawDb.prepare("UPDATE knowledge_points SET learning_state=? WHERE code='JS-07'").run(state);
      expect(getLearningRoute()).toEqual(baseline);
      expect((await getKnowledgeRecommendation()).point?.code).toBe(choice + '-01');
    }
  });
  it('主动学习 JS-07 只延续焦点，发布独立考核不改变已审数量', async () => {
    saveLearningPreferences('VUE', 0);
    const before = getLearningRoute();
    expect(before.reviewScope.assessmentReadyCodes).not.toContain('JS-07');
    expect(before.reviewScope.assessmentReadyCodes.length).toBe(before.reviewScope.auditedCodes.length);
    expect((await getKnowledgePointByCode('JS-07'))?.learningActivities.map(item => item.id))
      .toContain('strict-practice@js07-iteration-v1');
    rawDb.exec("UPDATE knowledge_points SET learning_state='LEARNING', current_focus=1 WHERE code='JS-07'");
    expect(getLearningRoute()).toMatchObject({
      next: { code: 'JS-07', kind: 'CONTINUE' }, current: { code: 'JS-07', audited: false, outsideSelectedTrack: true },
      reviewScope: before.reviewScope,
    });
    rawDb.exec("UPDATE knowledge_points SET current_focus=0 WHERE code='JS-07'");
    // 没有显式焦点时，已有协议仍可继续唯一在学项。
    expect(getLearningRoute().next).toEqual({ code: 'JS-07', kind: 'CONTINUE' });
    rawDb.exec("UPDATE knowledge_points SET learning_state='LEARNED' WHERE code='JS-07'");
    expect(getLearningRoute()).toEqual(before);
  });
  it('JS-07 三种学习状态都不阻塞 VUE-02，图谱保留选读边', () => {
    saveLearningPreferences('VUE', 0);
    rawDb.exec("UPDATE knowledge_points SET learning_state='LEARNED' WHERE code IN ('WEB-01','VUE-01')");
    expect(AUDITED_PREREQUISITES['VUE-02']).toEqual(['VUE-01']);
    expect(AUDITED_PREREQUISITES).not.toHaveProperty('JS-07');
    const edges = rawDb.prepare(`
      SELECT e.type, e.description FROM knowledge_edges e
      JOIN knowledge_points a ON a.id=e.source_point_id
      JOIN knowledge_points b ON b.id=e.target_point_id
      WHERE a.code='JS-07' AND b.code='VUE-02'
    `).all();
    expect(edges).toContainEqual({ type: 'RELATED', description: expect.stringContaining('可选补读') });
    const baseline = getLearningRoute();
    expect(baseline.next?.code).toBe('VUE-02');
    for (const state of ['NOT_STARTED', 'DEFERRED', 'LEARNED']) {
      rawDb.prepare("UPDATE knowledge_points SET learning_state=? WHERE code='JS-07'").run(state);
      expect(getLearningRoute()).toEqual(baseline);
    }
  });
  it('关系同步保留未知人工边，删除后失败全部回滚，重复同步不改ID', () => {
    const source = (rawDb.prepare("SELECT id FROM knowledge_points WHERE code='JS-07'").get() as {id:string}).id;
    const target = (rawDb.prepare("SELECT id FROM knowledge_points WHERE code='VUE-02'").get() as {id:string}).id;
    rawDb.prepare("INSERT OR IGNORE INTO knowledge_edges (id,source_point_id,target_point_id,type,description,weight,created_at) VALUES ('manual-issue8',?,?,'PREREQUISITE','人工保留',1,'2026')").run(source,target);
    syncKnowledgeRelations();
    const before = rawDb.prepare('SELECT * FROM knowledge_edges ORDER BY id').all();
    expect(() => syncKnowledgeRelations(() => { throw new Error('故障注入'); })).toThrow('故障注入');
    expect(rawDb.prepare('SELECT * FROM knowledge_edges ORDER BY id').all()).toEqual(before);
    syncKnowledgeRelations();
    expect(rawDb.prepare('SELECT * FROM knowledge_edges ORDER BY id').all()).toEqual(before);
    expect(rawDb.prepare("SELECT id FROM knowledge_edges WHERE id='manual-issue8'").get()).toBeTruthy();
  });
  it('临时恢复待修订状态时拒绝挑战，结构草稿不调用模型且旧练习仍可读', async () => {
    const code = 'VUE-05';
    expect(ASSESSMENT_PENDING).toEqual({});
    rawDb.prepare("UPDATE knowledge_points SET learning_state='LEARNED' WHERE code=?").run(code);
    const previousKey = config.DEEPSEEK_API_KEY; config.DEEPSEEK_API_KEY = 'isolated-test-placeholder';
    const network = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('不应请求网络'));
    try {
      Object.assign(ASSESSMENT_PENDING, { [code]: '隔离回归样本' });
      await expect(createAssessmentSession({knowledgePointCode:code, type:'FIRST', masteryStage:1, challengeMode:'STANDARD', challengeProfile:'CODING', durationMinutes:30} as Parameters<typeof createAssessmentSession>[0])).rejects.toThrow('练习合同待修订');
      rawDb.prepare("INSERT INTO learning_practice_attempts (id,knowledge_point_code,activity_id,submission_md,code,execution_output,status,created_at,updated_at) VALUES (?,?,'strict-practice','原始答卷','旧代码','旧输出','COMPLETED','old','old')").run(`legacy-${code}`,code);
      const old = rawDb.prepare('SELECT * FROM learning_practice_attempts WHERE id=?').get(`legacy-${code}`);
      const point = (await getKnowledgePointByCode(code))!;
      const activity = point.learningActivities.find(a => a.deliveryMode === 'WORKSPACE')!;
      expect(activity.id).toBe('foundation-structure-draft');
      const result = await validatePracticeAttempt(code, activity.id, {submissionMd: PRACTICE_SECTION_HEADINGS[point.challengeProfile].map(h => `# ${h}\n固定输入、预期与实际结果和逐步运行证据见提交附件。`).join('\n'), code: 'const fixedInput=0; const expected=1; const actual=1; console.assert(actual===expected);', executionOutput:'fixedInput=0 expected=1 actual=1', executionStatus:'SUCCESS'});
      expect(result.validation.checks.every((c: {passed:boolean})=>c.passed)).toBe(true);
      expect(result).toMatchObject({ contractVersion: 'framework-foundation-draft', readOnly: false });
      expect(result.status).toBe('DRAFT'); expect(result.validation.validationLevel).toBe('STRUCTURE_ONLY');
      expect(listPracticeAttempts(code).find(a => a.activityId === 'strict-practice')).toMatchObject({readOnly:true,contractVersion:'framework-foundation-legacy',submissionMd:'原始答卷'});
      expect(rawDb.prepare('SELECT * FROM learning_practice_attempts WHERE id=?').get(`legacy-${code}`)).toEqual(old); expect(network).not.toHaveBeenCalled();
    } finally { Reflect.deleteProperty(ASSESSMENT_PENDING, code); network.mockRestore(); config.DEEPSEEK_API_KEY = previousKey; }
  });
});
