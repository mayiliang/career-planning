import { hasIterationSource, hasIterationRun, hasUnboundIterationSource } from './assessment/iteration.js';
import { scoreGraphPrediction } from './assessment/graph-prediction.js';
import { usesPublishedWorker, assessmentContractVersion, JS03_ASSESSMENT_VERSION, JS06_ASSESSMENT_VERSION } from '@career-atlas/shared';
import { hasModuleProjectSource } from './assessment/module-project.js';
import { asyncGradingSources } from './async-pilot-contract.js';
/** 评分流程编排：模型请求、逐题归一化、服务端重算和原子提交。 */
import { prepareGrading, commitGrading, failGrading } from './grading/persistence.js';
import { eq } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { db } from '../db/index.js';
import {
  assessmentQuestions,
  assessmentAnswers,
  knowledgePoints,
} from '../db/schema.js';
import type { NewAssessmentResult } from '../db/schema.js';
import { createProvider } from '../ai/index.js';
import {
  calculateVerdict,
  type DimensionScores,
} from '@career-atlas/shared';
import { extractLocalMaterialContext } from './learning-material-context.service.js';
import { parseUntrustedLocalSelfCheck } from './assessment/self-check.js';
import { normalizeFeedbackAndDimensionScores, referenceAnswerFromQuestion, sourceBasisFromQuestion, type GradingFeedback } from './grading/feedback.js';
export { collectDeterministicContractFailures } from './assessment/self-check.js';
export { normalizeFeedbackAndDimensionScores } from './grading/feedback.js';

import type { GradeRequest, GradeResult } from './grading/types.js';
export type { GradeRequest, GradeResult } from './grading/types.js';
export { GradingStateError } from './grading/types.js';
export { recoverInterruptedGradings } from './grading/persistence.js';

// ===== 执行评分 =====

async function executeGrading(
  request: GradeRequest,
  onProgress: (message: string, receivedChars?: number, thinkingDelta?: string) => void = () => {},
  signal?: AbortSignal,
  regrade = false,
): Promise<GradeResult> {
  signal?.throwIfAborted();
  onProgress('正在读取答卷、题目要求和对应学习资料');
  const preparation = prepareGrading(request.sessionId, regrade);
  if (preparation.kind === 'cached') return preparation.result;
  const { attempt } = preparation;
  const { session } = attempt;

  try {
    // 获取题目和答案
    const questions = await db.query.assessmentQuestions.findMany({
      where: eq(assessmentQuestions.sessionId, request.sessionId),
    });
    
    const answers = await db.query.assessmentAnswers.findMany({
      where: eq(assessmentAnswers.sessionId, request.sessionId),
    });
    
    // 获取知识点信息
    const knowledgePoint = await db.query.knowledgePoints.findFirst({
      where: eq(knowledgePoints.code, session.knowledgePointCode),
    });
    
    if (!knowledgePoint) {
      throw new Error(`Knowledge point not found: ${session.knowledgePointCode}`);
    }
    
    // 创建 AI Provider
    const provider = request.provider ?? (process.env.NODE_ENV === 'test' ? 'fake' : 'deepseek');
    const aiProvider = createProvider(provider);
    
    // 构建 AI 评分请求
    const pilotSources = asyncGradingSources(session.knowledgePointCode, questions);
    const moduleProjectQuestion = session.knowledgePointCode === 'JS-06'
      ? questions.find(q => q.questionType === 'CODE_WRITE' && JSON.parse(q.questionContent).contractVersion === JS06_ASSESSMENT_VERSION)
      : undefined;
    const localMaterialContext = pilotSources ? [] : extractLocalMaterialContext(knowledgePoint.studyMaterialMd);
    const gradingMaterialContext = localMaterialContext.length
      ? `${knowledgePoint.studyMaterialMd}\n\n以下是本知识点链接的本地中文讲义正文（仅这些章节可作为补充事实依据）：\n${localMaterialContext.map((item) => `【${item.title}｜${item.source}】\n${item.content}`).join('\n\n')}`
      : knowledgePoint.studyMaterialMd;
    const gradingRequest = {
      knowledgePointCode: session.knowledgePointCode,
      knowledgePointTitle: knowledgePoint.title,
      assessmentType: session.assessmentType,
      questions: questions.map(q => ({
        id: q.id,
        type: q.questionType,
        dimension: q.dimension,
        maxScore: q.maxScore,
        content: pilotSources ? JSON.stringify((({ contractSnapshot: _snapshot, ...rest }) => rest)(JSON.parse(q.questionContent))) : q.questionContent,
      })),
      answers: answers.map(a => ({
        questionId: a.questionId,
        content: a.answerContent,
      })),
      // 这些仅是浏览器 Worker 的本地自检记录，客户端可伪造；只给 AI 作为补充上下文，
      // JS-07 核对材料是否齐全，任何客户端记录都不能独立证明实现正确。
      deterministicResults: moduleProjectQuestion ? undefined : answers
        .filter(a => a.deterministicResult)
        .map(a => {
          const parsed = parseUntrustedLocalSelfCheck(a.deterministicResult!);
          const question = questions.find(q => q.id === a.questionId);
          const includeOutput = usesPublishedWorker(session.knowledgePointCode) && question?.questionType === 'CODE_WRITE'
            && JSON.parse(question.questionContent).contractVersion === assessmentContractVersion(session.knowledgePointCode);
          return {
            questionId: a.questionId,
            passed: parsed?.passed ?? false,
            includeOutput,
            output: parsed?.output ?? '无有效本地自检记录',
            error: parsed?.error,
          };
        }),
      rubric: pilotSources?.rubric ?? knowledgePoint.assessmentSpecMd,
      passCriteria: pilotSources?.passCriteria ?? knowledgePoint.passCriteriaMd,
      studyMaterial: pilotSources?.studyMaterial ?? gradingMaterialContext,
    };
    
    // 调用 AI 评分
    onProgress('答卷结构已确认，正在启动 AI 判题');
    const aiResponse = await aiProvider.grade(gradingRequest, onProgress, signal);
    
    // 解析或处理 AI 响应
    let dimensionScores: DimensionScores;
    let confidence: number;
    let criticalFailures: Array<{ code: string; evidence: string; reason: string }> = [];
    let weaknesses: Array<{ topic: string; severity: string; evidence: string; nextAction: string }> = [];
    let feedback: GradingFeedback;
    
    if (aiResponse.parseSuccess && aiResponse.parsedOutput) {
      const output = aiResponse.parsedOutput;
      dimensionScores = output.dimensionScores;
      confidence = output.confidence;
      criticalFailures = output.criticalFailures;
      weaknesses = output.weaknesses;
      const normalized = normalizeFeedbackAndDimensionScores(output.feedback, dimensionScores, questions);
      feedback = normalized.feedback;
      dimensionScores = normalized.dimensionScores;
    } else {
      // AI 响应无效，使用默认值并标记为人工复核
      dimensionScores = {
        principlesAndBoundaries: 0,
        practice: 0,
        troubleshootingAndDesign: 0,
        projectCommunication: 0,
      };
      confidence = 0;
      feedback = {
        summary: `DeepSeek 已响应，但评分结构校验失败，需要重新判题或人工复核。${aiResponse.parseError ? ` ${aiResponse.parseError}` : ''}`,
        whatWasStrong: [],
        whatMustImprove: [],
        suggestedRetestFocus: [],
        questionReviews: questions.map((question) => ({
          questionId: question.id,
          score: 0,
          maxScore: question.maxScore,
          correctParts: [],
          incorrectParts: ['DeepSeek 评分结构校验失败，无法可靠判断该题。'],
          missingParts: [],
          referenceAnswer: referenceAnswerFromQuestion(question.questionContent),
          sourceBasis: sourceBasisFromQuestion(question.questionContent),
          nextAction: '重新调用 DeepSeek 判题；若仍失败，按题目参考依据人工复核。',
      })),
      };
    }

    // 只计第 3 题显式提交的预测，不从执行日志或当前讲义推断旧答卷。
    const graphQuestion = questions.find(q => q.questionType === 'CODE_WRITE' &&
      session.knowledgePointCode === 'JS-03' && JSON.parse(q.questionContent).contractVersion === JS03_ASSESSMENT_VERSION);
    const iteration = questions.find(q => session.knowledgePointCode === 'JS-07' && q.questionType === 'CODE_WRITE'
      && JSON.parse(q.questionContent).contractVersion === assessmentContractVersion('JS-07'));
    if (iteration) {
      const answer = answers.find(a => a.questionId === iteration.id);
      const source = answer?.answerContent ?? '';
      const bound = JSON.parse(iteration.questionContent).sourceBoundRun === true;
      const validSource = bound ? hasIterationSource(source, session.assessmentType === 'RETEST') : hasUnboundIterationSource(source);
      if (!validSource) {
        criticalFailures.push({ code: 'JS07_SOURCE', evidence: bound ? '缺少生成器清理、两条有效自检或复测注入操作' : '缺少生成器、finally 清理或实际断言源码',
          reason: '第 3 题需交对应阶段的可运行脚本，不能只交日志或草稿。' });
      } else if (bound && !hasIterationRun(source, answer?.deterministicResult ?? null)) {
        criticalFailures.push({ code: 'JS07_RUN', evidence: '当前源码缺少两条通过的自检记录',
          reason: '请重新运行当前脚本，保存 contract-normal 与 contract-boundary 的结果。' });
      }
    }
    if (graphQuestion) {
      const score = scoreGraphPrediction(answers.find(a => a.questionId === graphQuestion.id)?.answerContent ?? '');
      if (score === null || score < 13) criticalFailures.push({
        code: 'JS03_PREDICTION', evidence: score === null ? '没有唯一的 15 项原始预测' : score + '/15',
        reason: '第 3 题需要单独写 // 原始预测：后接 15 个大写 T/F，至少答对 13 项。',
      });
    }
    if (moduleProjectQuestion && !hasModuleProjectSource(answers.find(a => a.questionId === moduleProjectQuestion.id)?.answerContent ?? '')) {
      criticalFailures.push({
        code: 'JS06_PROJECT_SOURCE', evidence: '第 3 题没有可识别的原生模块工程源码',
        reason: '第 3 题须提交按相对路径标记的工程源码及实际运行证据。',
      });
    }

    // 当前架构没有服务端执行回执。浏览器 Worker 不是安全沙箱，HTTP 也可被伪造，
    // 通用判定不采信客户端通过状态。JS-07 仅按创建时合同检查提交材料是否齐全。
    const deterministicTestsPassed = true;
    
    // 服务端重算判定结果
    const serverCalculatedVerdict = calculateVerdict(
      dimensionScores,
      confidence,
      criticalFailures.length > 0,
      deterministicTestsPassed
    );
    
    // 计算总分
    const totalScore =
      dimensionScores.principlesAndBoundaries +
      dimensionScores.practice +
      dimensionScores.troubleshootingAndDesign +
      dimensionScores.projectCommunication;
    
    // 保存评分结果
    const now = new Date().toISOString();
    const result: NewAssessmentResult = {
      id: randomUUID(),
      sessionId: request.sessionId,
      principlesScore: dimensionScores.principlesAndBoundaries,
      practiceScore: dimensionScores.practice,
      troubleshootingScore: dimensionScores.troubleshootingAndDesign,
      communicationScore: dimensionScores.projectCommunication,
      totalScore,
      verdict: serverCalculatedVerdict,
      confidence: confidence.toString(),
      criticalFailures: criticalFailures.length > 0 ? JSON.stringify(criticalFailures) : null,
      weaknesses: weaknesses.length > 0 ? JSON.stringify(weaknesses) : null,
      feedback: JSON.stringify(feedback),
      aiRawResponse: aiResponse.rawContent,
      aiUsagePromptTokens: aiResponse.usage.promptTokens,
      aiUsageCompletionTokens: aiResponse.usage.completionTokens,
      serverCalculatedTotal: totalScore,
      serverCalculatedVerdict,
      createdAt: now,
    };
    
    signal?.throwIfAborted();
    return commitGrading(attempt, result);
  } catch (error) {
    failGrading(attempt);
    throw error;
  }
}

export function gradeAssessment(
  request: GradeRequest,
  onProgress: (message: string, receivedChars?: number, thinkingDelta?: string) => void = () => {},
  signal?: AbortSignal,
): Promise<GradeResult> {
  return executeGrading(request, onProgress, signal);
}

/** 保留原始答卷和旧结果，只有新评分成功后才原子替换。 */
export function regradeAssessment(
  sessionId: string,
  onProgress: (message: string, receivedChars?: number, thinkingDelta?: string) => void = () => {},
  signal?: AbortSignal,
): Promise<GradeResult> {
  return executeGrading({ sessionId, provider: 'deepseek' }, onProgress, signal, true);
}
