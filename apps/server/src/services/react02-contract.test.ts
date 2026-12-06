import { beforeAll, describe, expect, it, vi } from 'vitest';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import * as fs from 'node:fs';
import { resolve } from 'node:path';
import { ASSESSMENT_PENDING, ASSESSMENT_READY_CODES, practiceActivityId, practiceRecordVersion } from '@career-atlas/shared';
import { rawDb } from '../db/index.js';
import { config, projectRoot } from '../config/index.js';
import { executeImport } from './import.service.js';
import { getKnowledgePointByCode } from './knowledge.service.js';
import { buildAsyncPilotContext } from './async-pilot-context.js';
import * as contextModule from './async-pilot-context.js';
import { buildAssessmentQuestions, extractFirstAssessmentQuestions } from './assessment/questions.js';
import { asyncGradingSources } from './async-pilot-contract.js';
import { createAssessmentSession, getAssessmentSession } from './assessment.service.js';
import { savePracticeAttempt, listPracticeAttempts, validatePracticeAttempt } from './practice.service.js';
import { PRACTICE_SECTION_HEADINGS } from './learning-content.service.js';
import { savePointNote, saveCheckin } from './learning.service.js';
import { updateMaterialReadingProgress } from './knowledge-material-progress.service.js';
import { FakeProvider } from '../ai/fake.js';
import { gradeAssessment } from './grading.service.js';
import { buildGradingUserMessage, SYSTEM_PROMPT_TEMPLATE } from '../ai/provider.js';
vi.mock('node:fs', async () => { const actual = await vi.importActual<typeof import('node:fs')>('node:fs'); return { ...actual, readFileSync: vi.fn(actual.readFileSync) }; });
const code = 'REACT-02';
const file = 'react-02-component-boundaries-data-flow-composition.md';
const evidence = resolve(projectRoot, 'tmp/react02-evidence/server');
const request = { knowledgePointCode: code, type: 'FIRST' as const, durationMinutes: 30, masteryStage: 1 as const, challengeMode: 'PRACTICE' as const, challengeProfile: 'AUTO' as const };
const submission = { submissionMd: PRACTICE_SECTION_HEADINGS.DESIGN_CASE.map(h => `# ${h}\n固定订单输入、预期与实际结果及逐步交互记录见附件。`).join('\n') };
const capture = (name: string, value: unknown) => writeFileSync(resolve(evidence, name), JSON.stringify(value, null, 2));
describe('REACT-02 单点发布合同', () => {
  beforeAll(async () => { await executeImport(); mkdirSync(evidence, { recursive: true }); rawDb.prepare("UPDATE knowledge_points SET learning_state='LEARNED' WHERE code=?").run(code); });
  it('只发布REACT-02并以完整小节和已验证夹具组成预算内题源', async () => {
    expect(Object.keys(ASSESSMENT_PENDING).sort()).toEqual(['REACT-03','REACT-04','VUE-02','VUE-03','VUE-04','VUE-05']);
    expect(ASSESSMENT_READY_CODES).toContain(code);
    const point = (await getKnowledgePointByCode(code))!;
    const context = buildAsyncPilotContext(code, point.studyMaterialMd)!;
    expect(context.complete).toBe(true); expect(context.used).toBeLessThanOrEqual(24000);
    expect(context.sections).toHaveLength(14);
    expect(Object.keys(context.fixtureManifest!.blocks)).toHaveLength(6);
    const guide = readFileSync(resolve(projectRoot, 'docs/knowledge/chinese-guides', file), 'utf8');
    for (const section of context.sections) { expect(guide).toContain(section.content); expect(section.truncated).toBe(false); expect((section.content.match(/^```/gm) ?? []).length % 2).toBe(0); }
    expect(context.sections.some(s => s.title.includes('异步回调') || s.title.includes('render prop'))).toBe(false);
    capture('context.json', context);
  });
  it('实际正文首考在合法分隔处结束，M1–M3 不携带双面板交付', async () => {
    const point = (await getKnowledgePointByCode(code))!;
    for (const separator of ['。', '；', ';', '\n']) {
      const spec = point.assessmentSpecMd.replace('。复测变式：', separator + '复测变式：');
      expect(extractFirstAssessmentQuestions(spec)[4]!.body).not.toMatch(/复测|openIds|双面板/);
    }
    for (const stage of [1, 2, 3] as const) {
      const questions = buildAssessmentQuestions('stage-test', {...request, masteryStage: stage}, point, 'test');
      for (const question of questions) {
        const content = JSON.parse(question.questionContent);
        for (const field of ['question', 'givenInput', 'referenceDirection']) {
          expect(content[field]).not.toMatch(/本次 M4|复测|openIds|双面板|B 未保存/);
        }
        expect(content.profile).toBe('DESIGN_CASE');
      }
    }
  });
  it.each([
    ['REACT-01', 'THEORY_ONLY', 'THEORY', 'THEORY_ONLY', 'example', 'ESSAY'],
    ['REACT-01', 'AUTO', 'PRACTICE', 'TOOL_OPERATION', 'tool-evidence', 'OUTPUT'],
    ['REACT-02', 'THEORY_ONLY', 'THEORY', 'THEORY_ONLY', 'example', 'ESSAY'],
    ['REACT-02', 'DESIGN_CASE', 'PRACTICE', 'DESIGN_CASE', 'design-case', 'ESSAY'],
  ] as const)('%s 实际第 3 题保留 %s/%s 请求的产物与题型', async (
    knowledgePointCode, challengeProfile, challengeMode, profile, artifactType, questionType,
  ) => {
    const point = (await getKnowledgePointByCode(knowledgePointCode))!;
    const questions = buildAssessmentQuestions('profile-test', {
      ...request, knowledgePointCode, challengeProfile, challengeMode,
    }, point, 'test');
    expect(questions[2]!.questionType).toBe(questionType);
    expect(JSON.parse(questions[2]!.questionContent)).toMatchObject({ profile, artifactType });
  });
  it('实际缺小节、缺夹具、代码损坏和预算不足均禁止Provider并拒绝新挑战', async () => {
    const point = (await getKnowledgePointByCode(code))!;
    const original = fs.readFileSync;
    const guide = String(original(resolve(projectRoot, 'docs/knowledge/chinese-guides', file), 'utf8'));
    const failures = [
      guide.replace('### 旧提交入口也必须经过当前状态', '### 已删除的机制'),
      guide.replace(/```tsx example=react02-orders-single[^\n]*\n[\s\S]*?\n```/, ''),
      guide.replace('return visibleOrders(state.query);', 'return orders;'),
    ];
    const reports = [];
    for (const mutated of failures) {
      const read = vi.spyOn(fs, 'readFileSync').mockImplementation(((path: fs.PathOrFileDescriptor, options?: unknown) => String(path).endsWith(file) ? mutated : original(path, options as BufferEncoding)) as typeof fs.readFileSync);
      try { const result = buildAsyncPilotContext(code, point.studyMaterialMd)!; expect(result.complete).toBe(false); reports.push(result); } finally { read.mockRestore(); }
    }
    reports.push(buildAsyncPilotContext(code, point.studyMaterialMd, 100)!);
    for (const manifest of ['{"version":"react02-orders-v1","blocks":{}}', '{"version":"unknown"}']) {
      const read = vi.spyOn(fs, 'readFileSync').mockImplementation(((path: fs.PathOrFileDescriptor, options?: unknown) => String(path).endsWith('react02-orders-v1.json') ? manifest : original(path, options as BufferEncoding)) as typeof fs.readFileSync);
      try {
        const result = buildAsyncPilotContext(code, point.studyMaterialMd)!;
        expect(result.complete).toBe(false); reports.push(result);
      } finally { read.mockRestore(); }
    }
    const network = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('不应触达网络'));
    const key = config.DEEPSEEK_API_KEY; config.DEEPSEEK_API_KEY = 'isolated-test-placeholder';
    try {
      for (const report of reports) {
        const context = vi.spyOn(contextModule, 'buildAsyncPilotContext').mockReturnValue(report);
        try {
          const result = await validatePracticeAttempt(code, practiceActivityId(code), submission);
          expect(result.validation.checks.every((c: {passed:boolean}) => c.passed)).toBe(true);
          expect(result.validation.validationLevel).toBe('STRUCTURE_ONLY');
          expect(result.validation.summary).toContain('正文缺失或超出预算');
          await expect(createAssessmentSession(request)).rejects.toThrow('正文不足');
        } finally { context.mockRestore(); }
      }
      expect(network).not.toHaveBeenCalled();
      expect(rawDb.prepare('SELECT id FROM assessment_sessions WHERE knowledge_point_code=?').all(code)).toEqual([]);
      capture('guards.json', reports.map(r => ({ used:r.used, budget:r.budget, omitted:r.omitted })));
    } finally { network.mockRestore(); config.DEEPSEEK_API_KEY = key; }
  });
  it('其余六点仍拒绝语义挑战并允许保存结构草稿', async () => {
    const results = [];
    for (const pendingCode of Object.keys(ASSESSMENT_PENDING)) {
      rawDb.prepare("UPDATE knowledge_points SET learning_state='LEARNED' WHERE code=?").run(pendingCode);
      await expect(createAssessmentSession({ ...request, knowledgePointCode: pendingCode })).rejects.toThrow('练习合同待修订');
      const activityId = practiceActivityId(pendingCode);
      expect(activityId).toBe('foundation-structure-draft');
      const saved = savePracticeAttempt(pendingCode, activityId, { submissionMd: '隔离验证：结构草稿仍可保存' });
      expect(saved).toMatchObject({ contractVersion: 'framework-foundation-draft', readOnly: false });
      results.push({ code: pendingCode, activityId, contractVersion: saved.contractVersion, semanticCreationRejected: true });
    }
    capture('pending-six.json', results);
  });
  it('捕获练习请求、首考及复测创建快照与评分重评输入；当前正文不补写历史', async () => {
    const point = (await getKnowledgePointByCode(code))!;
    const coverage = buildAsyncPilotContext(code, point.studyMaterialMd)!;
    const mock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('data: '+JSON.stringify({choices:[{delta:{content:JSON.stringify({passed:false,summary:'模拟响应，仅核对请求边界',checks:[],nextAction:'补充交互证据'})}}]})+'\n\ndata: [DONE]\n\n'));
    const key = config.DEEPSEEK_API_KEY; config.DEEPSEEK_API_KEY='isolated-test-placeholder';
    try {
      await validatePracticeAttempt(code, practiceActivityId(code), submission);
      expect(mock).toHaveBeenCalledOnce();
      const body = JSON.parse(String(mock.mock.calls[0]![1]?.body));
      const payload = JSON.parse(body.messages[1].content);
      expect(payload.challengeProfile).toBe('DESIGN_CASE');
      const [firstAssessment, commonRules] = point.passCriteriaMd.split('；复测');
      const vetoAndScope = commonRules!.slice(commonRules!.indexOf('否决项：'));
      expect(vetoAndScope).toContain('评估边界：');
      expect(payload.passCriteria).toBe(firstAssessment + '。' + vetoAndScope);
      expect(payload.passCriteria).not.toMatch(/复测|双面板|openIds/);
      expect(payload.materialContext).toEqual(coverage.sections); expect(payload.contextCoverage.complete).toBe(true);
      capture('practice-request.json', { mode:'模拟Provider；只保存请求正文，无请求头', body });
    } finally { mock.mockRestore(); config.DEEPSEEK_API_KEY=key; }
    for (const stage of [1,4] as const) {
      rawDb.prepare("UPDATE assessment_sessions SET status='CANCELLED' WHERE knowledge_point_code=?").run(code);
      rawDb.prepare("UPDATE knowledge_points SET mastery_level=3, mastered_at='2026-01-01' WHERE code=?").run(code);
      const created = await createAssessmentSession({...request,masteryStage:stage,type:stage===4?'RETEST':'FIRST'});
      expect(created.session.challengeProfile).toBe('DESIGN_CASE');
      capture(`M${stage}-creation.json`, {request: {...request, masteryStage:stage,type:stage===4?'RETEST':'FIRST'}, session:created.session});
      const detail = await getAssessmentSession(created.session.id);
      const parsed = detail.questions.map(q => JSON.parse(q.questionContent));
      expect(parsed).toHaveLength(5); expect(parsed.filter(q => q.contractSnapshot)).toHaveLength(1);
      expect(parsed.every(q => q.contractVersion==='framework-foundation-v1')).toBe(true);
      expect(parsed[0].contractSnapshot.materialContext).toEqual(coverage);
      // 修复前 v1 已保存完整原合同但没有阶段评分字段；读取时不得追补或改写。
      const historical = structuredClone(parsed[0]);
      delete historical.contractSnapshot.gradingSpecMd;
      delete historical.contractSnapshot.gradingPassCriteriaMd;
      const historicalJson = JSON.stringify(historical);
      const historicalQuestions = [{questionContent: historicalJson}];
      expect(asyncGradingSources(code, historicalQuestions)!.rubric).toBe(point.assessmentSpecMd);
      expect(asyncGradingSources(code, historicalQuestions)!.passCriteria).toBe(point.passCriteriaMd);
      expect(historicalQuestions[0]!.questionContent).toBe(historicalJson);
      expect(parsed.every(q => q.profile === 'DESIGN_CASE')).toBe(true);
      expect(parsed[2].artifactType).toBe('design-case');
      expect(detail.questions[2]!.questionType).toBe('ESSAY');
      if (stage===4) {
        expect(parsed[2].retestVariant).toContain('openIds=[1,2]');
        expect(parsed[3].failureFixture).toContain('无新增故障夹具');
        expect(parsed[3].givenInput).toContain('B 未保存');
        expect(JSON.stringify(parsed.map(({contractSnapshot: _snapshot, ...q}) => q))).not.toMatch(/故意遗漏|故意移除|不得改用首考故障|没有异常复现/);
      }
      capture(`M${stage}-questions.json`, parsed);
      const sources = asyncGradingSources(code,detail.questions)!;
      // 修改当前数据库题源，评分仍只能读取创建时的快照。
      rawDb.prepare("UPDATE knowledge_points SET assessment_spec_md='不得进入历史评分',pass_criteria_md='不得进入历史评分',study_material_md='不得进入历史评分' WHERE code=?").run(code);
      rawDb.prepare("UPDATE assessment_sessions SET status='SUBMITTED' WHERE id=?").run(created.session.id);
      const grader = vi.spyOn(FakeProvider.prototype,'grade').mockImplementation(async input => {
        expect(input.studyMaterial).toBe(sources.studyMaterial); expect(input.rubric).toBe(sources.rubric);
        for (const question of input.questions) {
          const content = JSON.parse(question.content);
          expect(content.profile).toBe('DESIGN_CASE');
          if (stage === 1) for (const field of ['question', 'givenInput', 'referenceDirection']) {
            expect(content[field]).not.toMatch(/本次 M4|复测|openIds|双面板|B 未保存/);
          }
        }
        if (stage === 1) {
          expect(input.rubric).not.toMatch(/复测|openIds|双面板/);
          expect(input.passCriteria).not.toContain('复测');
        }
        expect(JSON.stringify(input)).not.toContain('不得进入历史评分');
        capture(`M${stage}-grading-request.json`,{mode:'实际评分请求在Provider边界截获，无真实模型',input,system:SYSTEM_PROMPT_TEMPLATE,user:buildGradingUserMessage(input)});
        throw new Error('捕获结束');
      });
      try {
        await expect(gradeAssessment({sessionId:created.session.id,provider:'fake'})).rejects.toThrow('捕获结束');
        await expect(gradeAssessment({sessionId:created.session.id,provider:'fake'},()=>{},undefined,true)).rejects.toThrow('捕获结束');
        expect(grader).toHaveBeenCalledTimes(2);
      } finally {
        grader.mockRestore();
        rawDb.prepare('UPDATE knowledge_points SET assessment_spec_md=?,pass_criteria_md=?,study_material_md=? WHERE code=?').run(point.assessmentSpecMd,point.passCriteriaMd,point.studyMaterialMd,code);
      }
    }
    expect(() => asyncGradingSources(code,[{questionContent:'{"contractVersion":"framework-foundation-v1"}'}])).toThrow('快照');
  });
  it('真实SQLite历史样本重导入不变，旧活动版本固定，新活动独立保存，写入失败回滚', async () => {
    rawDb.prepare("UPDATE assessment_sessions SET status='CANCELLED' WHERE knowledge_point_code=?").run(code);
    const point = (await getKnowledgePointByCode(code))!;
    const legacy = JSON.parse(readFileSync(resolve(projectRoot,'docs/knowledge/assessment-contracts/framework-foundation-legacy.json'),'utf8'))[code] as string;
    const field = (name:string) => legacy.split(`- ${name}：`)[1]!.split('\n')[0]!;
    rawDb.prepare('UPDATE knowledge_points SET assessment_spec_md=?,pass_criteria_md=?,study_material_md=?,source_hash=? WHERE code=?').run(field('严格考核'),field('通过标准'),field('学习资料'),'pre-release',code);
    for (const [activity,id] of [['strict-practice','legacy-react02'],['foundation-structure-draft','draft-react02']]) rawDb.prepare("INSERT INTO learning_practice_attempts (id,knowledge_point_code,activity_id,submission_md,code,execution_output,validation_json,status,created_at,updated_at) VALUES (?, ?, ?, '历史答卷','原代码','原输出','{\"passed\":true,\"summary\":\"历史评分\"}','DRAFT','old','old')").run(id,code,activity);
    savePointNote(code,'发布前笔记'); savePointNote(code,'发布前笔记第二版');
    saveCheckin({date:'2026-11-01',pointCodes:[code],summaryMd:'发布前打卡'});
    updateMaterialReadingProgress(file,'react-02',42);
    rawDb.prepare("UPDATE knowledge_points SET current_focus=0").run();
    rawDb.prepare("UPDATE knowledge_points SET current_focus=1,learning_state='LEARNED',mastery_level=3 WHERE code=?").run(code);
    rawDb.prepare("UPDATE knowledge_points SET learning_state='DEFERRED',defer_reason='保留暂缓' WHERE code='REACT-03'").run();
    rawDb.prepare("UPDATE learning_preferences SET framework_choice='REACT',revision=7").run();
    rawDb.prepare("INSERT INTO assessment_sessions (id,knowledge_point_code,assessment_type,status,duration_minutes,created_at,updated_at) VALUES ('old-react02',?,'FIRST','GRADED',30,'old','old')").run(code);
    rawDb.prepare("INSERT INTO assessment_questions (id,session_id,question_type,dimension,question_content,max_score,order_index,created_at) VALUES ('old-react02-q','old-react02','ESSAY','practice',?,20,0,'old')").run(JSON.stringify({question:'旧题原文',sourceBasis:['旧题依据']}));
    rawDb.prepare("INSERT INTO assessment_answers (id,session_id,question_id,answer_content,answered_at,created_at,updated_at) VALUES ('old-react02-a','old-react02','old-react02-q','旧答案','old','old','old')").run();
    rawDb.prepare("INSERT INTO assessment_results (id,session_id,verdict,confidence,feedback,created_at) VALUES ('old-react02-r','old-react02','PASS','0.9','旧反馈','old')").run();
    rawDb.prepare("INSERT INTO mastery_events (id,knowledge_point_code,action,from_status,to_status,assessment_session_id,evidence_summary,created_at) VALUES ('old-react02-m',?,'firstPass','SELF_MASTERED','FIRST_PASS_PENDING_RETEST','old-react02','旧掌握证据','old')").run(code);
    const tables=['knowledge_notes','knowledge_note_versions','material_reading_progress','learning_practice_attempts','learning_route_choices','learning_checkins','learning_checkin_points','assessment_sessions','assessment_questions','assessment_answers','assessment_results','assessment_hint_events','mastery_events','checkins','learning_preferences'];
    const snapshot=()=>Object.fromEntries(tables.map(table=>[table,rawDb.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all()]));
    const states=()=>rawDb.prepare('SELECT id,code,learning_state,current_focus,mastery_level,mastered_at,defer_reason FROM knowledge_points ORDER BY code').all();
    const before=snapshot(),beforeStates=states();
    await rawDb.backup(resolve(evidence, 'before-import.sqlite'));
    await executeImport(); await executeImport(); expect(snapshot()).toEqual(before); expect(states()).toEqual(beforeStates);
    const afterImport = snapshot(); await rawDb.backup(resolve(evidence, 'after-import.sqlite'));
    const records=listPracticeAttempts(code);
    expect(records.find(r=>r.activityId==='strict-practice')).toMatchObject({contractVersion:'framework-foundation-legacy',readOnly:true,submissionMd:'历史答卷',contractSnapshot:legacy});
    expect(records.find(r=>r.activityId==='foundation-structure-draft')).toMatchObject({contractVersion:'framework-foundation-draft',readOnly:true});
    expect(practiceRecordVersion(code,'strict-practice@framework-foundation-v0')).toBe('framework-foundation-v0');
    for (const id of ['strict-practice','foundation-structure-draft']) expect(()=>savePracticeAttempt(code,id,submission)).toThrow('历史合同');
    const old=await getAssessmentSession('old-react02'); expect(old.answers[0]!.answerContent).toBe('旧答案');
    const sources=asyncGradingSources(code,old.questions)!; expect(sources.rubric).toBe(field('严格考核')); expect(sources.studyMaterial).toContain('历史合同'); expect(sources.studyMaterial).not.toContain('react02-orders-v1');
    const saved=savePracticeAttempt(code,practiceActivityId(code),{submissionMd:'新合同独立答卷'}); expect(saved.contractVersion).toBe('framework-foundation-v1');
    const prior=rawDb.prepare('SELECT * FROM learning_practice_attempts ORDER BY id').all();
    rawDb.exec("CREATE TEMP TRIGGER reject_react02_update BEFORE UPDATE ON learning_practice_attempts BEGIN SELECT RAISE(ABORT,'注入写失败'); END;");
    try { expect(()=>savePracticeAttempt(code,practiceActivityId(code),{submissionMd:'不得写入'})).toThrow('注入写失败'); expect(rawDb.prepare('SELECT * FROM learning_practice_attempts ORDER BY id').all()).toEqual(prior); } finally {rawDb.exec('DROP TRIGGER reject_react02_update');}
    rawDb.exec("CREATE TEMP TRIGGER reject_react02_question BEFORE INSERT ON assessment_questions BEGIN SELECT RAISE(ABORT,'注入题目失败'); END;");
    const sessions=rawDb.prepare('SELECT * FROM assessment_sessions ORDER BY id').all();
    try {await expect(createAssessmentSession(request)).rejects.toThrow('注入题目失败');expect(rawDb.prepare('SELECT * FROM assessment_sessions ORDER BY id').all()).toEqual(sessions);} finally {rawDb.exec('DROP TRIGGER reject_react02_question');}
    expect((await getKnowledgePointByCode(code))!.assessmentSpecMd).toBe(point.assessmentSpecMd);
    capture('compatibility.json',{before,beforeStates,afterImport,afterStates:states(),database:config.DATA_DIR,checks:['两次导入保留个人表','旧活动只读且版本固定','新活动独立保存','保存失败不变','题目写入失败会话回滚']});
  });
});
