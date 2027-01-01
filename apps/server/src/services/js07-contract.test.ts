import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import { executionSourceKey, practiceActivityId } from '@career-atlas/shared';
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

const code = 'JS-07';
const version = 'js07-iteration-v1';
const guide = 'js-07-iteration-metaprogramming-resources.md';
const guidePath = resolve(projectRoot, 'docs/knowledge/chinese-guides', guide);
const source = readFileSync(guidePath, 'utf8').split('```js example=js07-audit runtime=project\n')[1]!.split('\n```')[0]!;
const injected = source.replace(/for \(const page of iterator\) \{[^}]+\}/,
  "consume(iterator.next().value); const stop = new Error('stop'); let caught; try { iterator.throw(stop); } catch (error) { caught = error; } if (caught !== stop) throw stop;")
  .replace("'1,2', 1, 1,", "'1,2', 1, 0,");
const shell = `const fixedInput = [], actual = 1, expected = 1;
function* unused() { try { yield 1; } finally {} }
console.assert(1 === 1, 'contract-normal');
console.assert(1 === 1, 'contract-boundary');`;

// 仅测试固定的仓库夹具。产品服务不运行答卷。
function runFixture(script: string) {
  const lines: string[] = [];
  runInNewContext(script, { console: {
    log: (...args: string[]) => lines.push(args.join(' ')),
    assert: (condition: boolean, id: string) => {
      if (!condition) throw new Error(id);
      lines.push('[ASSERT PASS] ' + id);
    },
  } }, { timeout: 1000 });
  return { sourceKey: executionSourceKey(script), passed: true, status: 'SUCCESS', output: lines.join('\n') };
}
const firstRun = runFixture(source);
const retestRun = runFixture(injected);
const draft = 'console.log("fixedInput expected actual yield finally"); console.assert(true);';
const attempt = {
  code: source,
  submissionMd: PRACTICE_SECTION_HEADINGS.CODING.map(heading => `# ${heading}\n仅用于验证模型请求边界的模拟提交。\n`).join('\n'),
  executionOutput: firstRun.output,
  executionStatus: 'SUCCESS',
} as const;
const request = { knowledgePointCode: code, type: 'FIRST', durationMinutes: 30, masteryStage: 1, challengeMode: 'MIXED', challengeProfile: 'AUTO' } as const;
const activityId = practiceActivityId(code);
const originalRead = vi.mocked(readFileSync).getMockImplementation() as typeof readFileSync;
const readPoint = async () => (await getKnowledgePointByCode(code))!;
const checksum = (data: string) => createHash('sha256').update(data).digest('hex');

function capture(name: string, value: unknown) {
  const dir = process.env.JS07_EVIDENCE_DIR;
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

describe('JS-07 专项选修考核', () => {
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

  it('真实导入题源，完整小节与分页夹具均在 24000 字符内', async () => {
    const point = await readPoint();
    const context = buildAsyncPilotContext(code, point.studyMaterialMd)!;
    expect(point).toMatchObject({ challengeProfile: 'CODING', assessmentSpecMd: expect.stringContaining(version) });
    expect(context).toMatchObject({ complete: true, budget: 24_000, contractVersion: version, omitted: [] });
    expect(context.used).toBeLessThanOrEqual(context.budget);
    const source = readFileSync(guidePath, 'utf8');
    const blocks = Object.keys(context.fixtureManifest!.blocks);
    expect(blocks).toEqual(expect.arrayContaining(['js07-pages', 'js07-next-error', 'js07-one-page', 'js07-page-close',
      'js07-pending', 'js07-receiver', 'js07-invariant', 'js07-audit']));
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
      { name: '版本错误', change: (text: string) => text.replace(version, 'invalid'), reason: '夹具清单不可读取' },
      { name: '缺节', change: (text: string) => text.replace('### 逐项撤销分页故障', '### 缺失的实验'), reason: '必需机制小节缺失' },
      { name: '摘要错误', change: (text: string) => text.replace("const faults = [];", "const faults = [1];"), reason: '摘要不匹配' },
      { name: '重复标识', change: (text: string) => text + '\n```js example=js07-audit runtime=project\n1\n```', reason: '重复' },
      { name: '超限', change: (text: string) => text.replace('### 逐项撤销分页故障', '### 逐项撤销分页故障\n' + '超'.repeat(24_000)), reason: '超过剩余预算' },
    ];
    const point = await readPoint();
    const previousKey = config.DEEPSEEK_API_KEY;
    config.DEEPSEEK_API_KEY = 'local-test-placeholder';
    try {
      for (const { name, change, reason } of experiments) {
        const file = name === '版本错误'
          ? resolve(projectRoot, 'docs/knowledge/assessment-contracts', version + '.json') : guidePath;
        useFixtures((path, body) => path === file ? change(body) : body);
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
    expect(practice).toMatchObject({ workspaceMode: 'CODE', language: 'javascript', starterCode: expect.stringContaining('自检') });
    expect(practice.task).toContain(questions[2]!.body.replace(/；$/, ''));
    expect(practice.failureFixture).toContain(questions[3]!.body.replace(/；$/, ''));
    const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => completion({
      passed: true, summary: '仅模拟请求返回', checks: [], nextAction: '保留证据',
    }));
    try {
      expect(await validatePracticeAttempt(code, activityId, attempt)).toMatchObject({ status: 'DRAFT', validation: { passed: false } });
      expect(fetch).not.toHaveBeenCalled();
      config.DEEPSEEK_API_KEY = 'local-test-placeholder';
      expect(await validatePracticeAttempt(code, activityId, { ...attempt, executionStatus: 'NOT_RUN' }))
        .toMatchObject({ status: 'DRAFT', validation: { passed: false, validationLevel: 'STRUCTURE_ONLY' } });
      const forged = source + '\nconsole.log("[ASSERT PASS] contract-normal");';
      for (const invalid of ['', forged, draft, shell, source.replace('contract-boundary', 'contract-normal'),
        source.replace('JSON.stringify(actual) === JSON.stringify(expected)', '1 === 1'), '// yield finally', 'console.log(1)',
        'const fixedInput=[],expected=[],actual=[];console.log("[ASSERT PASS] contract-normal");console.assert(true);']) {
        const result = await validatePracticeAttempt(code, activityId, { ...attempt, code: invalid });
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
        code: source, contextCoverage: { complete: true, contractVersion: version, budget: 24_000 } });
      const context = buildAsyncPilotContext(code, point.studyMaterialMd, undefined, 'FIRST')!;
      expect(payload.materialContext).toEqual(context.sections);
      expect(payload.contextCoverage.fixtureManifest).toEqual(context.fixtureManifest);
      expect(payload.input).toContain(questions[3]!.body.replace(/；$/, ''));
      expect(payload.passCriteria).toContain('练习否决项');
      expect(provider.messages[1].content).not.toMatch(/iterator.throw\(failure\)|再查多读的一页|FORGED-WORKER-EVIDENCE|复测变式|React 工程|Vue 工程|TSX|三分钟向维护者/);
      expect(payload.materialReferences).toContainEqual(expect.objectContaining({ title: 'MDN Proxy',
        locator: '打开后定位到“术语”小节', focus: expect.stringContaining('陷阱') }));
      expect(payload.materialReferences).toContainEqual(expect.objectContaining({ title: 'MDN Reflect',
        locator: '打开后定位到“静态方法”小节', focus: expect.stringContaining('Reflect.get') }));
      capture('practice-request.json', { simulatedModel: true, activityId, payload });
    } finally {
      config.DEEPSEEK_API_KEY = '';
      fetch.mockRestore();
    }
  });

  it('AUTO 逐题建 M1–M4，评分和重评只使用保存时的阶段与机制', async () => {
    const point = await readPoint();
    const authored = extractFirstAssessmentQuestions(point.assessmentSpecMd);
    await expect(createAssessmentSession({ ...request, challengeProfile: 'DEBUGGING' })).rejects.toThrow('仅发布 CODING');
    await expect(createAssessmentSession({ ...request, type: 'RETEST', masteryStage: 4 })).rejects.toThrow('先独立通过 M3');
    rawDb.prepare('UPDATE knowledge_points SET mastery_level=3, mastered_at=? WHERE code=?').run(new Date().toISOString(), code);
    await expect(createAssessmentSession({ ...request, type: 'RETEST', masteryStage: 4 })).rejects.toThrow('至少 7 天');
    rawDb.prepare("UPDATE knowledge_points SET mastered_at='2026-01-01' WHERE code=?").run(code);
    vi.stubEnv('DEEPSEEK_API_KEY', 'local-test-placeholder');
    vi.stubEnv('DEEPSEEK_BASE_URL', 'http://js07.invalid');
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
              expect(instruction).toContain('代理读取约束');
              expect(instruction).toContain('js07-pending');
              expect(instruction).not.toMatch(/iterator.throw\(failure\)|再查多读的一页|React|Vue|TSX/);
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
        expect(parsed[2]).toMatchObject({ language: 'javascript', deterministicRequired: true, selfCheckEvidenceRequired: true });
        expect(parsed[2].testCases).toHaveLength(2);
        const sources = asyncGradingSources(code, questions)!;
        const excluded = excludedStageHeadings(code, type);
        const context = buildAsyncPilotContext(code, point.studyMaterialMd, undefined, type)!;
        expect(parsed[0].contractSnapshot.materialContext).toEqual(context);
        expect(context.used).toBeLessThanOrEqual(24000);
        expect(context.fixtureManifest!.blocks).toHaveProperty(type === 'FIRST' ? 'js07-pending' : 'js07-pages');
        expect(context.fixtureManifest!.blocks).not.toHaveProperty(type === 'FIRST' ? 'js07-pages' : 'js07-pending');
        expect(JSON.stringify(parsed)).not.toContain(type === 'FIRST' ? "new Error('stop')" : '逐项撤销分页故障');
        expect(parsed.filter(q => q.contractSnapshot)).toHaveLength(1);
        for (const [index, q] of parsed.entries()) {
          expect(q).toMatchObject({ contractVersion: version, contractQuestionNumber: index + 1, profile: 'CODING',
            contractSource: type === 'FIRST' ? 'FIRST_ASSESSMENT' : 'RETEST_VARIANT' });
          expect(q.sourceQuestion).toContain(authored[index]!.label);
          for (const title of excluded) expect(q.materialReferences.map((ref: { title: string }) => ref.title)).not.toContain(title);
          expect(q.vetoItems.join('')).toContain(type === 'FIRST' ? '首考否决项' : '复测否决项');
          if (type === 'FIRST') expect(q.question).toContain(authored[index]!.body);
          else expect(q.question).toContain('iterator.throw');
        }
        for (const title of excluded) expect(sources.studyMaterial).not.toContain(title);
        expect(sources.passCriteria).not.toContain(type === 'FIRST' ? '复测否决项' : '首考否决项');

        await startAssessmentSession(session.id);
        for (const q of questions) {
          if (q.orderIndex !== 2) {
            await saveAnswer(session.id, q.id, '隔离测试的模拟答卷');
            continue;
          }
          const answer = masteryStage === 2 ? shell : type === 'RETEST' ? injected : source;
          const run = type === 'RETEST' ? retestRun : firstRun;
          await saveAnswer(session.id, q.id, answer, JSON.stringify({ ...run, sourceKey: executionSourceKey(answer) }));
          expect((await saveAnswer(session.id, q.id, '')).deterministicResult).toBeNull();
          await expect(submitAssessmentSession(session.id)).rejects.toThrow('未作答');
          expect((await saveAnswer(session.id, q.id, answer + '// 编辑', JSON.stringify(run))).deterministicResult).toBeNull();
          await saveAnswer(session.id, q.id, answer, JSON.stringify({ ...run, sourceKey: executionSourceKey(answer) }));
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
            expect(second.result.criticalFailures).toContain('JS07_SOURCE');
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
          expect(message).toContain(type === 'FIRST' ? 'js07-pending' : 'js07-pages');
          expect(message).not.toContain(type === 'FIRST' ? "new Error('stop')" : 'js07-pending');
          expect(message).not.toMatch(/CURRENT_DB_ONLY|CURRENT_GUIDE_ONLY/);
          if (type === 'FIRST') {
            expect(message).toContain('《MDN Proxy》 打开后定位到“术语”小节');
            expect(message).toContain('《MDN Reflect》 打开后定位到“静态方法”小节');
          } else {
            expect(message).not.toMatch(/MDN Proxy|MDN Reflect/);
            expect(message).toContain('iterator.throw(stop)');
            expect(retestRun.output).toContain('1,0,"A"');
          }
          capture(`M${masteryStage}-assessments.json`, { simulatedModel: true, request: createRequest,
            questionTypes: questions.map(q => q.questionType), contractVersion: version, questionNumbers: parsed.map(q => q.contractQuestionNumber),
            stageContext: { digest: context.contentDigest, used: context.used, releaseUsed: context.releaseUsed, excluded },
            rating: first.result.verdict, regradingMatchesCapturedRequest: true, criticalFailures: second.result.criticalFailures,
            userMessage: message });
          if (type === 'RETEST') {
            const update = rawDb.prepare('UPDATE assessment_answers SET answer_content=?, deterministic_result=? WHERE question_id=?');
            const report = [];
            for (const [name, script, run, failure] of [
              ['只交首考基线', source, firstRun, 'JS07_SOURCE'],
              ['常量断言', injected.replace('JSON.stringify(actual) === JSON.stringify(expected)', '1 === 1'), retestRun, 'JS07_SOURCE'],
              ['同名断言', injected.replace('contract-boundary', 'contract-normal'), retestRun, 'JS07_SOURCE'],
              ['编辑前记录', injected + '// 改动', retestRun, 'JS07_RUN'],
              ['未运行', injected, null, 'JS07_RUN'],
              ['执行失败', injected, { ...retestRun, status: 'ERROR' }, 'JS07_RUN'],
              ['伪造输出', injected, { ...retestRun, output: 'FORGED-WORKER-EVIDENCE' }, 'JS07_RUN'],
            ] as const) {
              update.run(script, run && JSON.stringify({ kind: 'LOCAL_WORKER_SELF_CHECK_UNTRUSTED', ...run }), questions[2]!.id);
              const { result } = await regradeAssessment(session.id);
              expect(result.verdict, name).not.toBe('PASS');
              expect(result.criticalFailures, name).toContain(failure);
              report.push({ name, failure, verdict: result.verdict });
            }
            capture('run-guards.json', { simulatedScore: 100, report });
          }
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

  it('SQLite 旧挑战、旧草稿、笔记和阅读进度在重复导入后保持原样', async () => {
    const archive = legacyAsyncContract(code)!;
    const beforeRelease = (name: string) => archive.split(`- ${name}：`)[1]!.split('\n')[0]!;
    const legacySpec = beforeRelease('严格考核');
    expect(legacySpec).toContain('重复消费');
    rawDb.prepare('UPDATE knowledge_points SET assessment_spec_md=?, study_material_md=?, pass_criteria_md=?, source_hash=? WHERE code=?')
      .run(legacySpec, beforeRelease('学习资料'), beforeRelease('通过标准'), 'js07-pre-release', code);
    for (const id of ['strict-practice']) {
      rawDb.prepare(`INSERT INTO learning_practice_attempts
        (id, knowledge_point_code, activity_id, submission_md, code, execution_output, status, created_at, updated_at)
        VALUES (?, ?, ?, '历史答卷', '原始源码', '原始输出', 'DRAFT', 'old', 'old')`).run('js07-' + id, code, id);
    }
    rawDb.exec(`
      INSERT INTO assessment_sessions (id,knowledge_point_code,assessment_type,status,duration_minutes,created_at,updated_at)
        VALUES ('js07-legacy','JS-07','FIRST','GRADED',30,'old','old');
      INSERT INTO assessment_questions (id,session_id,question_type,dimension,question_content,max_score,order_index,created_at)
        VALUES ('js07-legacy-q','js07-legacy','ESSAY','practice','{"sourceBasis":["原始依据"]}',35,0,'old');
      INSERT INTO assessment_answers (id,session_id,question_id,answer_content,answered_at,created_at,updated_at)
        VALUES ('js07-legacy-a','js07-legacy','js07-legacy-q','旧答案','old','old','old');
      INSERT INTO assessment_results (id,session_id,verdict,confidence,feedback,created_at)
        VALUES ('js07-legacy-r','js07-legacy','PASS','0.9','旧反馈','old');
      UPDATE assessment_sessions SET result_id='js07-legacy-r' WHERE id='js07-legacy';
    `);
    savePointNote(code, '保留笔记原文');
    savePointNote(code, '保留笔记第二版');
    saveCheckin({ date: '2026-11-02', pointCodes: [code, 'JS-05'], summaryMd: '发布前打卡' });
    updateMaterialReadingProgress(guide, 'js-07', 42);
    rawDb.exec(`
      UPDATE knowledge_points SET current_focus=0;
      UPDATE knowledge_points SET learning_state='LEARNED', mastery_level=3, learned_at='2026-10-05', mastered_at='2026-10-08'
        WHERE code IN ('JS-01','JS-03','JS-02','WEB-01','JS-04','JS-05','JS-07');
      UPDATE knowledge_points SET current_focus=1 WHERE code='JS-07';
      UPDATE learning_preferences SET framework_choice='VUE', revision=7;
      INSERT INTO learning_route_choices (id,source_code,target_code,state,scope,reason,created_at,updated_at)
        VALUES ('js07-legacy-choice','JS-05','JS-07','SELECTED','POINT','保留发布前选择','old','old');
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
    rawDb.exec("UPDATE knowledge_points SET learning_state='DEFERRED', deferred_at='2026-11-04', defer_reason='先继续旧路线' WHERE code='JS-07'");
    const deferredPointState = states();
    const deferredImport = await executeImport();
    expect(deferredImport).toMatchObject({ updatedPoints: 0, deletedPoints: 0 });
    expect(states()).toEqual(deferredPointState);
    expect(snapshot()).toEqual(before);
    expect(rawDb.pragma('quick_check', { simple: true })).toBe('ok');
    expect(rawDb.pragma('foreign_key_check')).toEqual([]);
    const records = listPracticeAttempts(code);
    expect(records.find(row => row.activityId === 'strict-practice')).toMatchObject({ readOnly: true, contractVersion: 'js07-legacy', contractSnapshot: archive });
    expect(records.find(row => row.activityId === activityId)).toMatchObject({ readOnly: false, contractVersion: version });
    for (const id of ['strict-practice']) {
      expect(() => savePracticeAttempt(code, id, attempt)).toThrow('历史合同');
    }
    const legacy = await getAssessmentSession('js07-legacy');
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
    vi.stubEnv('DEEPSEEK_BASE_URL', 'http://js07.invalid');
    try {
      expect((await gradeAssessment({ sessionId: legacy.session.id, provider: 'deepseek' })).result).toMatchObject({
        id: 'js07-legacy-r', feedback: '旧反馈',
      });
      expect(fetch).not.toHaveBeenCalled();
      await expect(regradeAssessment(legacy.session.id, undefined, controller.signal)).rejects.toThrow('模拟历史重评失败');
      expect(fetch).toHaveBeenCalledOnce();
      const modelRequest = JSON.parse(String(fetch.mock.calls[0]![1]?.body));
      const userMessage = modelRequest.messages[1].content;
      expect(userMessage).toContain(legacySpec);
      expect(userMessage).toContain('原始依据');
      expect(userMessage).toContain('不加载更新后的讲义');
      expect(userMessage).not.toMatch(/js07-iteration-v1|逐项撤销分页故障/);
      expect((await getAssessmentSession(legacy.session.id)).session).toMatchObject({ status: 'GRADED', resultId: 'js07-legacy-r' });
      capture('legacy-regrade-request.json', { simulatedFailure: true, originalResultPreserved: true, userMessage });
    } finally {
      fetch.mockRestore();
      vi.unstubAllEnvs();
    }
  });
});
