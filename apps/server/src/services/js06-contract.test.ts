import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { JS06_ASSESSMENT_VERSION, practiceActivityId } from '@career-atlas/shared';
import { closeDatabase, rawDb } from '../db/index.js';
import { config, projectRoot } from '../config/index.js';
import { executeImport } from './import.service.js';
import { getKnowledgePointByCode } from './knowledge.service.js';
import { buildAsyncPilotContext, excludedStageHeadings } from './async-pilot-context.js';
import { asyncGradingSources, legacyAsyncContract } from './async-pilot-contract.js';
import { extractFirstAssessmentQuestions } from './assessment/questions.js';
import { createAssessmentSession, getAssessmentSession, revealAssessmentHint, saveAnswer, startAssessmentSession, submitAssessmentSession } from './assessment.service.js';
import { gradeAssessment, regradeAssessment } from './grading.service.js';
import { listPracticeAttempts, savePracticeAttempt, validatePracticeAttempt } from './practice.service.js';
import { PRACTICE_SECTION_HEADINGS } from './learning-content.service.js';
import { saveCheckin, savePointNote } from './learning.service.js';
import { updateMaterialReadingProgress } from './knowledge-material-progress.service.js';

vi.mock('node:fs', async importOriginal => {
  const original = await importOriginal<typeof import('node:fs')>();
  return { ...original, readFileSync: vi.fn(original.readFileSync) };
});

const code = 'JS-06';
const version = JS06_ASSESSMENT_VERSION;
const guide = 'js-06-es-modules-module-boundaries.md';
const guidePath = resolve(projectRoot, 'docs/knowledge/chinese-guides', guide);
const projectSource = 'main.mjs\nimport { ready } from "./progress.mjs";\nconsole.log(ready);\nprogress.mjs\nexport const ready = true;';
const draft = '<!-- 草稿 -->\n// 补充源码\n/* TODO */';
const attempt = {
  code: projectSource,
  submissionMd: PRACTICE_SECTION_HEADINGS.CODING.map(heading => `# ${heading}\n仅用于验证模型请求边界的模拟提交。\n`).join('\n'),
  executionOutput: 'FORGED-WORKER-EVIDENCE',
  executionStatus: 'SUCCESS',
} as const;
const request = { knowledgePointCode: code, type: 'FIRST', durationMinutes: 30, masteryStage: 1, challengeMode: 'MIXED', challengeProfile: 'AUTO' } as const;
const activityId = practiceActivityId(code);
const originalRead = vi.mocked(readFileSync).getMockImplementation() as typeof readFileSync;
const readPoint = async () => (await getKnowledgePointByCode(code))!;
const checksum = (data: string) => createHash('sha256').update(data).digest('hex');

function capture(name: string, value: unknown) {
  const dir = process.env.JS06_EVIDENCE_DIR;
  if (!dir) return;
  mkdirSync(dir, { recursive: true });
  writeFileSync(resolve(dir, name), JSON.stringify(value, null, 2) + '\n');
}

function completion(value: unknown) {
  return new Response('data: ' + JSON.stringify({ choices: [{ delta: { content: JSON.stringify(value) }, finish_reason: 'stop' }] }) + '\n\ndata: [DONE]\n\n');
}

function useFixtures(read: (path: string, body: string) => string) {
  vi.mocked(readFileSync).mockImplementation(((path, ...args) => {
    const body = originalRead(path, ...args);
    return typeof path === 'string' && typeof body === 'string' ? read(path, body) : body;
  }) as typeof readFileSync);
}

function fakeReview(type: 'FIRST' | 'RETEST', questions: Array<{ id: string; maxScore: number }>) {
  return {
    schemaVersion: '1.0', knowledgePointId: code, assessmentType: type,
    dimensionScores: { principlesAndBoundaries: 25, practice: 35, troubleshootingAndDesign: 25, projectCommunication: 15 },
    findings: [], criticalFailures: [], weaknesses: [], confidence: 0.99, recommendedVerdict: 'PASS',
    feedback: { summary: '模拟评分输出', whatWasStrong: [], whatMustImprove: [], suggestedRetestFocus: [],
      questionReviews: questions.map(q => ({ questionId: q.id, score: q.maxScore, maxScore: q.maxScore,
        correctParts: [], incorrectParts: [], missingParts: [], referenceAnswer: '', sourceBasis: [], nextAction: '模拟重评' })) },
  };
}

describe('JS-06 原生模块考核', () => {
  beforeAll(async () => {
    expect(process.env.CAREER_ATLAS_ENV_FILE).toBeUndefined();
    expect(process.env.DEEPSEEK_API_KEY).toBe('');
    expect(process.env.AUTO_BACKUP).toBe('false');
    expect(config.DATA_DIR).toContain('/tmp/tests/server-');
    await executeImport();
    rawDb.prepare("UPDATE knowledge_points SET learning_state='LEARNED' WHERE code=?").run(code);
  });
  afterAll(() => {
    closeDatabase();
    rmSync(config.DATA_DIR, { recursive: true, force: true });
  });

  it('真实导入题源，完整小节与多文件夹具均在 24000 字符内', async () => {
    const point = await readPoint();
    const context = buildAsyncPilotContext(code, point.studyMaterialMd)!;
    expect(point).toMatchObject({ challengeProfile: 'CODING', assessmentSpecMd: expect.stringContaining(version) });
    expect(context).toMatchObject({ complete: true, budget: 24_000, contractVersion: version, omitted: [] });
    expect(context.used).toBeLessThanOrEqual(context.budget);
    const source = readFileSync(guidePath, 'utf8');
    const blocks = Object.keys(context.fixtureManifest!.blocks);
    const authored = [...source.matchAll(/^```\w+ example=(\S+)[^\n]* file=(\S+)/gm)].map(match => match[1] + ':' + match[2]);
    expect(blocks.sort()).toEqual(authored.sort());
    expect(blocks).toContain('js06-study-card:chart.mjs');
    expect(blocks).toContain('js06-study-package:consumer.mjs');
    for (const section of context.sections) {
      expect(source).toContain(section.content);
      expect(section.truncated).toBe(false);
      expect((section.content.match(/^```/gm) ?? []).length % 2).toBe(0);
    }
    capture('complete-context.json', context);
  });

  it('缺节、错误代码摘要、超过完整预算时模型零调用并保留草稿', async () => {
    const reports = [];
    const fetch = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('禁止联网'));
    const experiments = [
      { name: '缺节', change: (text: string) => text.replace('### 组合实验修好资料卡的模块边界', '### 缺失的实验'), reason: '必需机制小节缺失' },
      { name: '摘要错误', change: (text: string) => text.replace("export const label = '图表已显示';", "export const label = '改动后的代码';"), reason: '摘要不匹配' },
      { name: '超限', change: (text: string) => text.replace('### 组合实验修好资料卡的模块边界', '### 组合实验修好资料卡的模块边界\n' + '超'.repeat(24_000)), reason: '超过剩余预算' },
    ];
    const point = await readPoint();
    const previousKey = config.DEEPSEEK_API_KEY;
    config.DEEPSEEK_API_KEY = 'local-test-placeholder';
    try {
      for (const { name, change, reason } of experiments) {
        useFixtures((path, body) => path === guidePath ? change(body) : body);
        const context = buildAsyncPilotContext(code, point.studyMaterialMd)!;
        expect(context.complete).toBe(false);
        expect(context.omitted.some(item => item.reason.includes(reason))).toBe(true);
        expect(await validatePracticeAttempt(code, activityId, attempt)).toMatchObject({
          status: 'DRAFT', validation: { passed: false, validationLevel: 'STRUCTURE_ONLY' },
        });
        await expect(createAssessmentSession(request)).rejects.toThrow('正文不足');
        reports.push({ name, omissions: context.omitted, practiceStatus: 'DRAFT' });
      }
      expect(fetch).not.toHaveBeenCalled();
      expect(rawDb.prepare('SELECT id FROM assessment_sessions WHERE knowledge_point_code=?').all(code)).toHaveLength(0);
      capture('context-guards.json', { reports, providerCalls: 0, sessionCount: 0 });
    } finally {
      config.DEEPSEEK_API_KEY = previousKey;
      vi.mocked(readFileSync).mockImplementation(originalRead);
      fetch.mockRestore();
    }
  });

  it('练习严格引用题 3、4，源码空白和仅结构检查不能通过', async () => {
    const point = await readPoint();
    const questions = extractFirstAssessmentQuestions(point.assessmentSpecMd);
    const practice = point.learningActivities.find(item => item.id === activityId)!;
    expect(practice).toMatchObject({ workspaceMode: 'CODE', language: 'javascript', starterCode: null });
    expect(practice.task).toContain(questions[2]!.body.replace(/；$/, ''));
    expect(practice.failureFixture).toContain(questions[3]!.body.replace(/；$/, ''));
    const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => completion({
      passed: true, summary: '仅模拟请求返回', checks: [], nextAction: '保留证据',
    }));
    try {
      expect(await validatePracticeAttempt(code, activityId, attempt)).toMatchObject({ status: 'DRAFT', validation: { passed: false } });
      expect(fetch).not.toHaveBeenCalled();
      config.DEEPSEEK_API_KEY = 'local-test-placeholder';
      for (const source of ['', draft, '<!doctype html>', 'import is a JavaScript statement']) {
        const result = await validatePracticeAttempt(code, activityId, { ...attempt, code: source });
        expect(result).toMatchObject({ status: 'DRAFT', validation: { passed: false, validationLevel: 'STRUCTURE_ONLY' } });
      }
      expect(fetch).not.toHaveBeenCalled();
      expect(await validatePracticeAttempt(code, activityId, attempt)).toMatchObject({
        status: 'COMPLETED', validation: { passed: true, validationLevel: 'SEMANTIC' },
      });
      expect(fetch).toHaveBeenCalledTimes(1);
      const provider = JSON.parse(String(fetch.mock.calls[0]![1]?.body));
      const payload = JSON.parse(provider.messages[1].content);
      expect(payload).toMatchObject({ challengeProfile: 'CODING', stage: 'PRACTICE', vetoItems: practice.vetoItems,
        code: projectSource, contextCoverage: { complete: true, contractVersion: version, budget: 24_000 } });
      expect(payload.input).toContain(questions[3]!.body.replace(/；$/, ''));
      expect(payload.passCriteria).toContain('练习否决项');
      expect(provider.messages[1].content).not.toMatch(/只删除图表目标模块|FORGED-WORKER-EVIDENCE|executionStatus|React 工程|Vue 工程|TSX|三分钟向维护者/);
      capture('practice-request.json', { simulatedModel: true, activityId, payload });
    } finally {
      config.DEEPSEEK_API_KEY = '';
      fetch.mockRestore();
    }
  });

  it('AUTO 逐题建 M1–M4，评分和重评只使用保存时的阶段与机制', async () => {
    const point = await readPoint();
    const authored = extractFirstAssessmentQuestions(point.assessmentSpecMd);
    await expect(createAssessmentSession({ ...request, challengeProfile: 'DEBUGGING' })).rejects.toThrow('仅发布 CODING 原生 ES Modules 工程');
    await expect(createAssessmentSession({ ...request, type: 'RETEST', masteryStage: 4 })).rejects.toThrow('先独立通过 M3');
    rawDb.prepare('UPDATE knowledge_points SET mastery_level=3, mastered_at=? WHERE code=?').run(new Date().toISOString(), code);
    await expect(createAssessmentSession({ ...request, type: 'RETEST', masteryStage: 4 })).rejects.toThrow('至少 7 天');
    rawDb.prepare("UPDATE knowledge_points SET mastered_at='2026-01-01' WHERE code=?").run(code);
    vi.stubEnv('DEEPSEEK_API_KEY', 'local-test-placeholder');
    vi.stubEnv('DEEPSEEK_BASE_URL', 'http://js06.invalid');
    try {
      for (const masteryStage of [1, 2, 3, 4] as const) {
        const type = masteryStage === 4 ? 'RETEST' : 'FIRST';
        const createRequest = { ...request, type, masteryStage } as const;
        const generation = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => completion('模拟题目提示'));
        const previousKey = config.DEEPSEEK_API_KEY;
        config.DEEPSEEK_API_KEY = 'local-test-placeholder';
        const { session, questions } = await (async () => {
          try {
            const { session } = await createAssessmentSession(createRequest);
            expect(generation).not.toHaveBeenCalled();
            const { questions } = await getAssessmentSession(session.id);
            if (masteryStage === 1) {
              await revealAssessmentHint(session.id, questions[0]!.id, 'EXPLAIN');
              expect(generation).toHaveBeenCalledOnce();
              const body = JSON.parse(String(generation.mock.calls[0]![1]?.body));
              const instruction = body.messages[1].content;
              expect(instruction).toContain(authored[0]!.body);
              expect(instruction).toContain('逐项');
              expect(instruction).not.toMatch(/只删除图表目标模块|React|Vue|TSX|Worker/);
              capture('hint-request.json', { simulatedModel: true, instruction });
            } else if (masteryStage >= 3) {
              await expect(revealAssessmentHint(session.id, questions[0]!.id, 'EXPLAIN')).rejects.toThrow('独立挑战');
              expect(generation).not.toHaveBeenCalled();
            }
            return { session, questions };
          } finally {
            config.DEEPSEEK_API_KEY = previousKey;
            generation.mockRestore();
          }
        })();
        expect(session).toMatchObject({ challengeProfile: 'CODING', masteryStage, assessmentType: type });
        expect(questions.map(q => q.questionType)).toEqual(['ESSAY', 'ESSAY', 'CODE_WRITE', 'ESSAY', 'ESSAY']);
        const parsed = questions.map(q => JSON.parse(q.questionContent));
        expect(parsed[2]).toMatchObject({ language: 'javascript', deterministicRequired: false, selfCheckEvidenceRequired: false });
        for (const key of ['starterCode', 'testCases', 'executionEvidenceKind']) expect(parsed[2]).not.toHaveProperty(key);
        const sources = asyncGradingSources(code, questions)!;
        const excluded = excludedStageHeadings(code, type);
        const context = buildAsyncPilotContext(code, point.studyMaterialMd, undefined, type)!;
        expect(parsed[0].contractSnapshot.materialContext).toEqual(context);
        expect(parsed.filter(q => q.contractSnapshot)).toHaveLength(1);
        for (const [index, q] of parsed.entries()) {
          expect(q).toMatchObject({ contractVersion: version, contractQuestionNumber: index + 1, profile: 'CODING',
            contractSource: type === 'FIRST' ? 'FIRST_ASSESSMENT' : 'RETEST_VARIANT' });
          expect(q.sourceQuestion).toContain(authored[index]!.label);
          for (const title of excluded) expect(q.materialReferences.map((ref: { title: string }) => ref.title)).not.toContain(title);
          expect(q.vetoItems.join('')).toContain(type === 'FIRST' ? '首考否决项' : '复测否决项');
          if (type === 'FIRST') expect(q.question).toContain(authored[index]!.body);
          else expect(q.question).toContain('只删除 `chart.mjs`');
        }
        for (const title of excluded) expect(sources.studyMaterial).not.toContain(title);
        expect(sources.passCriteria).not.toContain(type === 'FIRST' ? '复测否决项' : '首考否决项');

        await startAssessmentSession(session.id);
        for (const q of questions) {
          const answer = q.orderIndex === 2 ? (masteryStage === 2 ? draft : projectSource) : '隔离测试的模拟答卷';
          await saveAnswer(session.id, q.id, answer, JSON.stringify({ status: 'SUCCESS', passed: true, output: 'FORGED-WORKER-EVIDENCE' }));
        }
        await submitAssessmentSession(session.id);
        const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => completion(fakeReview(type, questions)));
        rawDb.prepare("UPDATE knowledge_points SET assessment_spec_md='CURRENT_DB_ONLY',pass_criteria_md='CURRENT_DB_ONLY',study_material_md='CURRENT_DB_ONLY' WHERE code=?").run(code);
        useFixtures((path, body) => path === guidePath ? '# CURRENT_GUIDE_ONLY' : body);
        try {
          const first = await gradeAssessment({ sessionId: session.id, provider: 'deepseek' });
          const second = await regradeAssessment(session.id);
          if (masteryStage === 2) {
            expect(first.result.verdict).not.toBe('PASS');
            expect(second.result.criticalFailures).toContain('JS06_PROJECT_SOURCE');
          } else {
            expect(first.result.verdict).toBe('PASS');
            expect(second.result.verdict).toBe('PASS');
          }
          expect(fetch).toHaveBeenCalledTimes(2);
          const [grading, regrading] = fetch.mock.calls.map(call => JSON.parse(String(call[1]?.body)));
          expect(grading).toEqual(regrading);
          const message = grading.messages[1].content;
          expect(message).toContain(sources.rubric);
          expect(message).toContain(sources.passCriteria);
          expect(message).toContain(sources.studyMaterial);
          for (const title of excluded) expect(message).not.toContain(title);
          expect(message).toContain('不得声称看过未提供的截图');
          expect(message).not.toMatch(/CURRENT_DB_ONLY|CURRENT_GUIDE_ONLY|FORGED-WORKER-EVIDENCE|React|Vue|TSX|Worker 自检记录/);
          capture(`M${masteryStage}-assessments.json`, { simulatedModel: true, request: createRequest,
            questionTypes: questions.map(q => q.questionType), contractVersion: version, questionNumbers: parsed.map(q => q.contractQuestionNumber),
            stageContext: { digest: context.contentDigest, used: context.used, releaseUsed: context.releaseUsed, excluded },
            rating: first.result.verdict, regradingMatchesCapturedRequest: true, criticalFailures: second.result.criticalFailures,
            userMessage: message });
        } finally {
          fetch.mockRestore();
          vi.mocked(readFileSync).mockImplementation(originalRead);
          rawDb.prepare('UPDATE knowledge_points SET assessment_spec_md=?,pass_criteria_md=?,study_material_md=? WHERE code=?')
            .run(point.assessmentSpecMd, point.passCriteriaMd, point.studyMaterialMd, code);
        }
      }
    } finally { vi.unstubAllEnvs(); }
    expect(() => asyncGradingSources(code, [{ questionContent: JSON.stringify({ contractVersion: version }) }])).toThrow('快照');
  });

  it('SQLite 旧挑战、两类旧草稿、笔记和阅读进度在重复导入后保持原样', async () => {
    const archive = legacyAsyncContract(code)!;
    const beforeRelease = (name: string) => archive.split(`- ${name}：`)[1]!.split('\n')[0]!;
    const legacySpec = beforeRelease('严格考核');
    expect(legacySpec).toContain('模块初始化读到');
    rawDb.prepare('UPDATE knowledge_points SET assessment_spec_md=?, study_material_md=?, pass_criteria_md=?, source_hash=? WHERE code=?')
      .run(legacySpec, beforeRelease('学习资料'), beforeRelease('通过标准'), 'js06-pre-release', code);
    for (const id of ['strict-practice', 'foundation-structure-draft']) {
      rawDb.prepare(`INSERT INTO learning_practice_attempts
        (id, knowledge_point_code, activity_id, submission_md, code, execution_output, status, created_at, updated_at)
        VALUES (?, ?, ?, '历史答卷', '原始源码', '原始输出', 'DRAFT', 'old', 'old')`).run('js06-' + id, code, id);
    }
    rawDb.exec(`
      INSERT INTO assessment_sessions (id,knowledge_point_code,assessment_type,status,duration_minutes,created_at,updated_at)
        VALUES ('js06-legacy','JS-06','FIRST','GRADED',30,'old','old');
      INSERT INTO assessment_questions (id,session_id,question_type,dimension,question_content,max_score,order_index,created_at)
        VALUES ('js06-legacy-q','js06-legacy','ESSAY','practice','{"sourceBasis":["原始依据"]}',35,0,'old');
      INSERT INTO assessment_answers (id,session_id,question_id,answer_content,answered_at,created_at,updated_at)
        VALUES ('js06-legacy-a','js06-legacy','js06-legacy-q','旧答案','old','old','old');
      INSERT INTO assessment_results (id,session_id,verdict,confidence,feedback,created_at)
        VALUES ('js06-legacy-r','js06-legacy','PASS','0.9','旧反馈','old');
      UPDATE assessment_sessions SET result_id='js06-legacy-r' WHERE id='js06-legacy';
    `);
    savePointNote(code, '保留笔记原文');
    savePointNote(code, '保留笔记第二版');
    saveCheckin({ date: '2026-11-02', pointCodes: [code, 'JS-05'], summaryMd: '发布前打卡' });
    updateMaterialReadingProgress(guide, 'js-06', 42);
    rawDb.exec(`
      UPDATE knowledge_points SET current_focus=0;
      UPDATE knowledge_points SET learning_state='LEARNED', mastery_level=3, learned_at='2026-10-05', mastered_at='2026-10-08'
        WHERE code IN ('JS-01','JS-03','JS-02','WEB-01','JS-04','JS-05','JS-06');
      UPDATE knowledge_points SET current_focus=1 WHERE code='JS-06';
      UPDATE learning_preferences SET framework_choice='VUE', revision=7;
      INSERT INTO learning_route_choices (id,source_code,target_code,state,scope,reason,created_at,updated_at)
        VALUES ('js06-legacy-choice','JS-05','JS-06','SELECTED','POINT','保留发布前选择','old','old');
    `);
    const historyTables = ['learning_practice_attempts', 'assessment_sessions', 'assessment_questions', 'assessment_answers', 'assessment_results',
      'mastery_events', 'knowledge_notes', 'knowledge_note_versions', 'material_reading_progress', 'learning_route_choices', 'learning_preferences',
      'assessment_hint_events', 'learning_checkins', 'learning_checkin_points', 'checkins'];
    const snapshot = () => Object.fromEntries(historyTables.map(table => [table, rawDb.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all()]));
    const states = () => rawDb.prepare(`SELECT id, code, source_path, secondary_topic, topic_order, status, current_focus,
      learning_state, mastery_level, learned_at, mastered_at, deferred_at, defer_reason FROM knowledge_points ORDER BY code`).all();
    const before = snapshot();
    const pointState = states();
    const firstImport = await executeImport();
    const repeatedImport = await executeImport();
    expect(firstImport.updatedPoints).toBe(1);
    expect(repeatedImport).toMatchObject({ importedPoints: 0, updatedPoints: 0, deletedPoints: 0 });
    expect(snapshot()).toEqual(before);
    expect(states()).toEqual(pointState);
    expect(before.learning_route_choices).toHaveLength(1);
    expect(before.knowledge_note_versions).toHaveLength(2);
    expect(before.learning_checkins).toHaveLength(1);
    expect(before.learning_checkin_points).toHaveLength(2);
    expect(before.learning_preferences).toContainEqual(expect.objectContaining({ framework_choice: 'VUE', revision: 7 }));
    rawDb.exec("UPDATE knowledge_points SET learning_state='DEFERRED', deferred_at='2026-11-04', defer_reason='先继续旧路线' WHERE code='JS-06'");
    const deferredPointState = states();
    const deferredImport = await executeImport();
    expect(deferredImport).toMatchObject({ updatedPoints: 0, deletedPoints: 0 });
    expect(states()).toEqual(deferredPointState);
    expect(snapshot()).toEqual(before);
    expect(rawDb.pragma('quick_check', { simple: true })).toBe('ok');
    expect(rawDb.pragma('foreign_key_check')).toEqual([]);
    const records = listPracticeAttempts(code);
    expect(records.find(row => row.activityId === 'strict-practice')).toMatchObject({ readOnly: true, contractVersion: 'framework-foundation-legacy', contractSnapshot: archive });
    expect(records.find(row => row.activityId === 'foundation-structure-draft')).toMatchObject({ readOnly: true, contractVersion: 'framework-foundation-draft' });
    expect(records.find(row => row.activityId === activityId)).toMatchObject({ readOnly: false, contractVersion: version });
    for (const id of ['strict-practice', 'foundation-structure-draft']) {
      expect(() => savePracticeAttempt(code, id, attempt)).toThrow('历史合同');
    }
    const legacy = await getAssessmentSession('js06-legacy');
    const sources = asyncGradingSources(code, legacy.questions)!;
    expect(sources.rubric).toBe(legacySpec);
    expect(sources.studyMaterial).toContain('不加载更新后的讲义');
    expect(sources.rubric).not.toContain(version);
    capture('compatibility.json', { firstImport, repeatedImport, deferredImport, quickCheck: 'ok', foreignKeyCheck: 'ok',
      pointsCompared: pointState.length, historyDigest: checksum(JSON.stringify(before)),
      preservedRows: Object.fromEntries(Object.entries(before).map(([table, rows]) => [table, rows.length])),
      activityVersions: records.map(row => ({ id: row.activityId, version: row.contractVersion, readOnly: row.readOnly })),
      learned: pointState.filter(row => ['JS-01', 'JS-03', 'WEB-01', 'JS-04', 'JS-05', code].includes((row as { code: string }).code)),
      deferred: deferredPointState.find(row => (row as { code: string }).code === code),
      routes: before.learning_route_choices, preferences: before.learning_preferences,
      legacyRubricDigest: checksum(sources.rubric), legacySnapshotLimit: sources.studyMaterial.split('\n').at(-1) });
    const controller = new AbortController();
    const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => {
      controller.abort();
      throw new Error('模拟历史重评失败');
    });
    vi.stubEnv('DEEPSEEK_API_KEY', 'local-test-placeholder');
    vi.stubEnv('DEEPSEEK_BASE_URL', 'http://js06.invalid');
    try {
      expect((await gradeAssessment({ sessionId: legacy.session.id, provider: 'deepseek' })).result).toMatchObject({
        id: 'js06-legacy-r', feedback: '旧反馈',
      });
      expect(fetch).not.toHaveBeenCalled();
      await expect(regradeAssessment(legacy.session.id, undefined, controller.signal)).rejects.toThrow('模拟历史重评失败');
      expect(fetch).toHaveBeenCalledOnce();
      const modelRequest = JSON.parse(String(fetch.mock.calls[0]![1]?.body));
      const userMessage = modelRequest.messages[1].content;
      expect(userMessage).toContain(legacySpec);
      expect(userMessage).toContain('原始依据');
      expect(userMessage).toContain('不加载更新后的讲义');
      expect(userMessage).not.toMatch(/js06-modules-v1|组合实验修好资料卡|只删除图表目标模块/);
      expect((await getAssessmentSession(legacy.session.id)).session).toMatchObject({ status: 'GRADED', resultId: 'js06-legacy-r' });
      capture('legacy-regrade-request.json', { simulatedFailure: true, originalResultPreserved: true, userMessage });
    } finally {
      fetch.mockRestore();
      vi.unstubAllEnvs();
    }
  });
});
