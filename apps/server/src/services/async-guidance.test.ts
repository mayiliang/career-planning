import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, expect, it, vi } from 'vitest';
import { rawDb } from '../db/index.js';
import { config } from '../config/index.js';
import { executeImport } from './import.service.js';
import { asyncGradingSources } from './async-pilot-contract.js';
import { createAssessmentSession, getAssessmentSession, revealAssessmentHint, saveAnswer, startAssessmentSession, submitAssessmentSession } from './assessment.service.js';
import { gradeAssessment, regradeAssessment } from './grading.service.js';

beforeAll(async () => { await executeImport(); });

const digest = (value: string) => createHash('sha256').update(value).digest('hex');
function completion(value: unknown) {
  return new Response('data: ' + JSON.stringify({ choices: [{ delta: { content: JSON.stringify(value) }, finish_reason: 'stop' }] }) + '\n\ndata: [DONE]\n\n');
}

for (const code of ['JS-04', 'JS-05']) {
  it.each([1, 4] as const)(code + ' M%i 使用原题和创建时的机制段落，短文不进入要求', async masteryStage => {
    const type = masteryStage === 4 ? 'RETEST' : 'FIRST';
    rawDb.exec('SAVEPOINT guidance');
    const key = config.DEEPSEEK_API_KEY;
    const mock = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('禁止联网'));
    try {
      vi.stubEnv('DEEPSEEK_API_KEY', 'isolated-placeholder');
      config.DEEPSEEK_API_KEY = 'isolated-placeholder';
      rawDb.prepare("UPDATE knowledge_points SET learning_state='LEARNED',mastery_level=3,mastered_at='2026-01-01' WHERE code=?").run(code);
      const { session } = await createAssessmentSession({ knowledgePointCode: code, type, durationMinutes: 30, masteryStage, challengeMode: 'PRACTICE', challengeProfile: 'AUTO' });
      const { questions } = await getAssessmentSession(session.id);
      expect(mock).not.toHaveBeenCalled();
      const parsed = questions.map(q => JSON.parse(q.questionContent));
      expect(parsed).toHaveLength(5);
      for (const item of parsed) {
        expect(item).toMatchObject({ contractVersion: 'async-v2', contractSource: type === 'FIRST' ? 'FIRST_ASSESSMENT' : 'RETEST_VARIANT' });
        expect(item.stageContract).toContain('M' + masteryStage);
        expect(item.prompt).not.toMatch(/PREJS-|按需补读|登记回调，哪一步/);
      }
      const context = parsed[0].contractSnapshot.materialContext;
      expect(context.complete).toBe(true);
      expect(context.sections).toHaveLength(code === 'JS-04' ? 10 : 14);
      const sources = asyncGradingSources(code, questions)!;
      const message = (index: number) => JSON.parse(String(mock.mock.calls[index]![1]?.body)).messages[1].content as string;
      let instruction = '';
      if (type === 'FIRST') {
        mock.mockResolvedValueOnce(completion('模拟题目说明'));
        await revealAssessmentHint(session.id, questions[0]!.id, 'EXPLAIN');
        instruction = message(0);
        expect(instruction).toContain('逐项');
        expect(instruction).not.toMatch(/PREJS-|按需补读/);
        mock.mockClear();
      }
      await startAssessmentSession(session.id);
      for (const q of questions) await saveAnswer(session.id, q.id, '模拟答卷');
      await submitAssessmentSession(session.id);
      rawDb.prepare("UPDATE knowledge_points SET study_material_md='CHANGED_GUIDE',assessment_spec_md='CHANGED_RULE' WHERE code=?").run(code);
      mock.mockImplementation(async () => completion({
        schemaVersion: '1.0', knowledgePointId: code, assessmentType: type,
        dimensionScores: { principlesAndBoundaries: 25, practice: 35, troubleshootingAndDesign: 25, projectCommunication: 15 },
        findings: [], criticalFailures: [], weaknesses: [], confidence: 0.99, recommendedVerdict: 'PASS',
        feedback: { summary: '模拟评分', whatWasStrong: [], whatMustImprove: [], suggestedRetestFocus: [],
          questionReviews: questions.map(q => ({ questionId: q.id, score: q.maxScore, maxScore: q.maxScore,
            correctParts: [], incorrectParts: [], missingParts: [], referenceAnswer: '', sourceBasis: [], nextAction: '模拟重评' })) },
      }));
      await gradeAssessment({ sessionId: session.id, provider: 'deepseek' });
      await regradeAssessment(session.id);
      expect(mock).toHaveBeenCalledTimes(2);
      expect(message(1)).toBe(message(0));
      expect(message(0)).toContain(sources.studyMaterial);
      expect(message(0)).toContain(sources.rubric);
      expect(message(0)).not.toMatch(/PREJS-|按需补读|CHANGED_GUIDE|CHANGED_RULE/);
      const output = process.env.ASYNC_GUIDANCE_EVIDENCE;
      if (output) writeFileSync(join(output, code + '-' + type + '.json'), JSON.stringify({
        simulated: true, type, version: context.contractVersion, digest: context.contentDigest, used: context.used,
        sections: context.sections.map((section: {title:string}) => section.title),
        prompts: parsed.map(q => digest(q.prompt)), stage: parsed[0].stageContract, hint: instruction.slice(0, 250),
        rubric: digest(sources.rubric), grading: digest(message(0)), regrading: digest(message(1)),
      }, null, 2));
    } finally {
      config.DEEPSEEK_API_KEY = key;
      vi.unstubAllEnvs();
      mock.mockRestore();
      rawDb.exec('ROLLBACK TO guidance; RELEASE guidance');
    }
  });
}
