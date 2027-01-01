import { usesPublishedWorker, publishedAssessmentProfile } from '@career-atlas/shared';
import { firstAssessmentPassCriteria, componentRetestPassCriteria } from '../async-pilot-contract.js';
import { buildAsyncPilotContext, excludedStageHeadings } from '../async-pilot-context.js';
import { moduleRetestHeading } from './module-project.js';
/** 按知识点合同构建题目；读取本地资料上下文，不写入数据库。 */
import { randomUUID } from 'node:crypto';
import type { CreateAssessmentRequest } from '@career-atlas/shared';
import type { KnowledgePointRecord, NewAssessmentQuestion } from '../../db/schema.js';
import {
  buildDerivationGuide, extractKnowledgeTags, extractLearningMaterialReferences,
  type DerivationGuide, type LearningMaterialReference,
} from '../learning-content.service.js';
import { extractLocalMaterialContext } from '../learning-material-context.service.js';

export type QuestionContent = {
  question?: string;
  prompt?: string;
  sourceHint?: string;
  sourceBasis?: string[];
  referenceAnswer?: string;
  code?: string;
  starterCode?: string;
  knowledgeTags?: string[];
  answerRequirements?: string[];
  answerFormat?: string;
  givenInput?: string;
  expectedOutput?: string;
  materialReferences?: LearningMaterialReference[];
  derivationGuide?: DerivationGuide;
  /** 严格考核 Markdown 中的原始题目合同；评分时不得被通用模板替换。 */
  contractSource?: 'FIRST_ASSESSMENT' | 'RETEST_VARIANT';
  contractQuestionNumber?: number;
  contractLabel?: string;
  profile?: string;
  artifactType?: 'explanation' | 'example' | 'code' | 'debug-report' | 'tool-evidence' | 'design-case';
  verificationEvidence?: string[];
  referenceDirection?: string;
  deductionRules?: string[];
  vetoRules?: string[];
  deterministicRequired?: boolean;
  /** 仅表示浏览器自检执行记录，不能单独证明代码语义正确。 */
  selfCheckEvidenceRequired?: boolean;
  executionEvidenceKind?: 'BROWSER_SELF_CHECK';
  testCases?: Array<{ id: string; input?: string; expectedOutput: string; isHidden: boolean }>;
  sourceQuestion?: string;
  stageContract?: string;
  retestVariant?: string;
  failureFixture?: string;
  verificationChecklist?: string[];
  vetoItems?: string[];
};

type FirstAssessmentQuestion = { number: 1 | 2 | 3 | 4 | 5; label: string; body: string };

const questionRules = {
  1: { maxScore: 10, dimension: 'principlesAndBoundaries' },
  2: { maxScore: 15, dimension: 'principlesAndBoundaries' },
  3: { maxScore: 35, dimension: 'practice' },
  4: { maxScore: 25, dimension: 'troubleshootingAndDesign' },
  5: { maxScore: 15, dimension: 'projectCommunication' },
} satisfies Record<FirstAssessmentQuestion['number'], Pick<NewAssessmentQuestion, 'maxScore' | 'dimension'>>;

export function buildAssessmentQuestions(
  sessionId: string,
  request: CreateAssessmentRequest,
  knowledgePoint: KnowledgePointRecord,
  now: string,
): NewAssessmentQuestion[] {
  const firstQuestions = extractFirstAssessmentQuestions(knowledgePoint.assessmentSpecMd);
  if (firstQuestions.length !== 5 || firstQuestions.some(question => !question.body)) {
    throw new Error(`${knowledgePoint.code} 的严格考核未提供完整的首考题 1–5，无法生成可审计的掌握挑战。`);
  }
  const retestVariant = extractRetestVariant(knowledgePoint.assessmentSpecMd);
  if (request.masteryStage === 4 && !retestVariant) {
    throw new Error(`${knowledgePoint.code} 尚未配置“复测变式”；M4 不会伪造通用变式，请先补充本点变式合同。`);
  }

  const context = `${knowledgePoint.code} ${knowledgePoint.title}`;
  const firstStage = request.masteryStage < 4;
  const moduleProject = knowledgePoint.code === 'JS-06';
  const publishedProfile = publishedAssessmentProfile(knowledgePoint.code);
  const fixedProfile = Boolean(publishedProfile);
  const hasStageRubric = knowledgePoint.code === 'REACT-02' || fixedProfile;
  let stagePassCriteria = knowledgePoint.passCriteriaMd;
  if (firstStage) {
    stagePassCriteria = firstAssessmentPassCriteria(knowledgePoint.code, stagePassCriteria);
  } else if (fixedProfile) {
    stagePassCriteria = componentRetestPassCriteria(stagePassCriteria);
  } else if (knowledgePoint.code === 'REACT-02') {
    stagePassCriteria = '组件树与 props 流向明确；A 关闭、B 草稿保留、旧 A 入口拒绝、B 载荷准确、清空不重开 A、显式重开保留草稿均有实际证据；第 4 题只诊断已教回归并反证两个判断，不要求制造新故障。';
  }
  const passCriteria = compactMarkdown(stagePassCriteria, 1200);
  const knowledgeTags = extractKnowledgeTags(knowledgePoint.title);
  const stage = firstStage ? 'FIRST' : 'RETEST';
  const excluded = excludedStageHeadings(knowledgePoint.code, stage);
  const materialReferences = extractLearningMaterialReferences(knowledgePoint.studyMaterialMd, knowledgePoint.title)
    .filter(item => !excluded.includes(item.title));
  const studySource = fixedProfile
    ? materialReferences.map(item => `《${item.title}》 ${item.locator}`).join('；')
    : compactMarkdown(knowledgePoint.studyMaterialMd, 1600);
  const pilotContext = buildAsyncPilotContext(knowledgePoint.code, knowledgePoint.studyMaterialMd, undefined, stage);
  if ((fixedProfile || pilotContext) && !pilotContext?.complete) throw new Error('当前合同必需机制正文不足，暂不能创建语义挑战；可继续阅读或保存练习草稿。');
  const snapshotSpec = knowledgePoint.code !== 'JS-07' ? knowledgePoint.assessmentSpecMd
    : firstStage ? knowledgePoint.assessmentSpecMd.split('复测变式：')[0]! : '复测变式：' + retestVariant;
  const localMaterialContext = (pilotContext?.sections ?? extractLocalMaterialContext(knowledgePoint.studyMaterialMd))
    .map((item) => `【${item.title}｜${item.source}】\n${item.content}`);
  const directGuide = buildDerivationGuide(knowledgePoint.title, materialReferences, false);
  if (publishedProfile && /挑战类型\s*[:：]\s*(\w+)/.exec(knowledgePoint.assessmentSpecMd)?.[1] !== publishedProfile) {
    throw new Error(`${knowledgePoint.code} 的发布合同缺少 ${publishedProfile} 类型。`);
  }
  const profile = publishedProfile ?? resolveChallengeProfile(request.challengeProfile, request.challengeMode, firstQuestions[2]!.body, knowledgePoint);
  const stageContract = buildStageContract(request.masteryStage, retestVariant);
  return firstQuestions.map((source, index) => {
    const sourceQuestion = `首考题 ${source.number}（${source.label}）`;
    // 第 2 题先解释再查证，不能沿用要求先摘录资料的通用推导步骤。
    const explainFirst = knowledgePoint.code === 'VUE-05' && firstStage && source.number === 2;
    const isPractice = source.number === 3;
    const artifact = artifactForQuestion(source.number, profile);
    const coding = isPractice && artifact === 'code';
    const browserWorker = coding && (!fixedProfile || usesPublishedWorker(knowledgePoint.code));
    const contract = buildQuestionContract({
      source, context, stageContract, materialReferences, passCriteria, coding: browserWorker,
    });
    if (fixedProfile && (moduleProject || usesPublishedWorker(knowledgePoint.code) || knowledgePoint.code === 'WEB-01' || knowledgePoint.code.startsWith('VUE-')) && firstStage) {
      const stageVeto = passCriteria.match(/首考否决项：[^。]+。/)?.[0];
      if (!stageVeto) throw new Error(knowledgePoint.code + ' 缺少首考否决项。');
      contract.vetoItems.push(stageVeto);
    }
    const effectiveContract = request.masteryStage === 4
      ? buildM4VariantContract(source, retestVariant!, contract, knowledgePoint.code)
      : fixedProfile && isPractice
        ? { ...contract, verificationChecklist: [...contract.verificationChecklist, componentEvidence(knowledgePoint.code)] }
        : contract;
    return {
      id: randomUUID(),
      sessionId,
      questionType: questionTypeForContract(artifact),
      ...questionRules[source.number],
      orderIndex: index,
      createdAt: now,
      questionContent: JSON.stringify({
        contractSnapshot: pilotContext && index === 0 ? { assessmentSpecMd: snapshotSpec,
          passCriteriaMd: knowledgePoint.code === 'JS-07' ? stagePassCriteria : knowledgePoint.passCriteriaMd,
          gradingSpecMd: hasStageRubric
            ? firstStage
              ? firstQuestions.map(q => `首考题 ${q.number}（${q.label}）：${q.body}`).join('\n')
                + (fixedProfile ? `\n${knowledgePoint.assessmentSpecMd.match(/命题边界[：:].*$/m)?.[0] ?? ''}` : '')
              : `M4 仅按保存的五题交付要求评分。复测变式：${retestVariant}`
            : undefined,
          gradingPassCriteriaMd: hasStageRubric ? stagePassCriteria : undefined,
          studyMaterialMd: knowledgePoint.code === 'JS-07' ? studySource : knowledgePoint.studyMaterialMd, gradingStudyMaterialMd: fixedProfile ? studySource : undefined, materialContext: pilotContext } : undefined,
        contractVersion: pilotContext?.contractVersion,
        contextCoverage: pilotContext ? { ...pilotContext, sections: undefined } : undefined,
        level: source.label,
        question: effectiveContract.question,
        prompt: effectiveContract.question,
        sourceQuestion,
        stageContract,
        retestVariant: request.masteryStage === 4 ? retestVariant : undefined,
        failureFixture: effectiveContract.failureFixture,
        verificationChecklist: effectiveContract.verificationChecklist,
        vetoItems: effectiveContract.vetoItems,
        contractSource: request.masteryStage === 4 ? 'RETEST_VARIANT' : 'FIRST_ASSESSMENT',
        contractQuestionNumber: source.number,
        contractLabel: source.label,
        profile,
        artifactType: artifact,
        knowledgeTags,
        givenInput: effectiveContract.givenInput,
        expectedOutput: effectiveContract.expectedOutput,
        answerRequirements: effectiveContract.answerRequirements,
        answerFormat: effectiveContract.answerFormat,
        materialReferences,
        derivationGuide: explainFirst ? undefined
          : source.number === 1 || request.masteryStage <= 2 ? directGuide : buildDerivationGuide(knowledgePoint.title, materialReferences, true),
        sourceHint: explainFirst ? '先独立解释，再查阅本题资料并标注依据。' : effectiveContract.sourceHint,
        sourceBasis: [hasStageRubric && !firstStage ? effectiveContract.question : source.body, passCriteria, studySource, ...(pilotContext ? [] : localMaterialContext)],
        referenceAnswer: effectiveContract.referenceDirection,
        referenceDirection: effectiveContract.referenceDirection,
        verificationEvidence: effectiveContract.verificationChecklist,
        deductionRules: effectiveContract.deductionRules,
        vetoRules: effectiveContract.vetoItems,
        deterministicRequired: browserWorker,
        selfCheckEvidenceRequired: browserWorker,
        sourceBoundRun: browserWorker && knowledgePoint.code === 'JS-07' || undefined,
        executionEvidenceKind: browserWorker ? 'BROWSER_SELF_CHECK' : undefined,
        language: coding ? usesPublishedWorker(knowledgePoint.code) || moduleProject ? 'javascript' : knowledgePoint.code === 'WEB-01' ? 'html' : 'typescript' : undefined,
        // 录入框会把 starterCode 当作答案。HTML 的操作指引留在题面，避免空答卷被计为已答。
        starterCode: usesPublishedWorker(knowledgePoint.code) || moduleProject ? undefined : browserWorker ? buildBrowserAssertionStarter(effectiveContract.testCases) : fixedProfile && coding && knowledgePoint.code !== 'WEB-01'
          ? knowledgePoint.code === 'VUE-03' ? '// 在 Vue 工程运行 App.vue，提交源码、DOM 断言和逐次载荷日志。' : '// 在实际 React 工程运行 TSX，提交组件源码，并在注释中附上题目要求的 DOM 和提交日志断言。'
          : undefined,
        testCases: browserWorker ? effectiveContract.testCases : undefined,
        wordLimit: source.number === 5 ? 520 : undefined,
      }),
    };
  });
}

function componentEvidence(code: string) {
  switch (code) {
    case 'JS-07': return '站内脚本逐项断言请求与交付顺序、通知与归还、原错误、取消归属和属性描述符，客户端输出须与源码核对';
    case 'JS-06': return '在浏览器和 Node 分别运行，粘贴按相对路径标记的源码、依赖图、实际 DOM 与日志、包入口断言';
    case 'JS-02': return '站内 JavaScript，提交五次调用、原型图、绑定监听与清理、简化实现及原生构造断言';
    case 'JS-03': return '站内 JavaScript，原始预测至少 13/15，独立提交克隆、A/B 与数组身份及旧值断言';
    case 'JS-01': return '站内 JavaScript 收齐三个回调，附原版与参数修复输出、作用域图、逐行计数和取消派发记录';
    case 'WEB-01': return '原生 HTML、键盘与焦点记录、树快照和文字摘录、实际 DOM 与 guest 提交值';
    case 'VUE-05': return '在 Vue 工程运行并附源码、请求写入、实例监听、DOM、焦点及性能记录';
    case 'VUE-04': return '在设计答卷附 Vue 工程源码、类型诊断、父子事件、日期实际提交和键盘焦点序列';
    case 'VUE-03': return '提交 Vue 源码、录像时间码、键盘路径、节点与焦点断言、草稿和四字段逐次载荷';
    case 'VUE-02': return '提交十项预测与原因、源码、四步状态和 DOM、实例 ID 与身份日志';
    case 'REACT-04': return '提交连接轮次日志、DOM 与状态写入断言';
    default: return '提交三组浏览器 DOM 与提交载荷断言及逐步更新记录';
  }
}

/** 解析知识库唯一权威的“五段式首考”文本，绝不以共享模板重写题干。 */
export function extractFirstAssessmentQuestions(spec: string): FirstAssessmentQuestion[] {
  const questions: FirstAssessmentQuestion[] = [];
  // 不假设各领域都用同一种分号、括号或换行写法；先按题号切段，再解析段首。
  const starts = [...spec.matchAll(/首考题\s*[1-5](?:\s*[（(]|\s*[:：])/g)];
  for (const [index, start] of starts.entries()) {
    const segment = spec.slice(start.index, starts[index + 1]?.index ?? spec.length);
    const match = /^首考题\s*([1-5])(?:\s*[（(]([^）)]+)[）)])?\s*[:：]\s*/.exec(segment);
    if (!match) continue;
    const number = Number(match[1]);
    if (number < 1 || number > 5 || questions.some((item) => item.number === number)) continue;
    questions.push({
      number: number as FirstAssessmentQuestion['number'],
      label: match[2]?.trim() || ['资料定位', '机制解释', '最小产出', '受限排错', '学习复述'][number - 1]!,
      body: segment.slice(match[0].length)
        .replace(/[；;。\n]?\s*(?:复测变式|M4\s*变式)\s*[:：][\s\S]*$/, '')
        .replace(/。?\s*命题边界\s*[:：][\s\S]*$/, '')
        .trim(),
    });
  }
  return questions.sort((a, b) => a.number - b.number);
}

export function extractRetestVariant(spec: string): string | undefined {
  const match = spec.match(/(?:复测变式|M4\s*变式)\s*[:：]\s*([\s\S]*?)(?=。?\s*命题边界\s*[:：]|\n\s*-\s*(?:通过标准|预计耗时)|$)/);
  return match?.[1]?.trim() || undefined;
}

function buildStageContract(stage: number, variant?: string): string {
  if (stage === 1) return 'M1 理解：按首考合同完成；最多可请求“提纲”级帮助（等级 4），认证上限为 M1。';
  if (stage === 2) return 'M2 引导应用：按首考合同完成；最多可请求“提示”级帮助（等级 2），认证上限为 M2。';
  if (stage === 3) return 'M3 独立掌握：按首考合同独立完成，不提供题目帮助；缺少独立证据不得认证 M3。';
  return `M4 稳定掌握：独立完成该点已配置的延迟复测变式，不提供题目帮助。变式：${variant}`;
}

function resolveChallengeProfile(profile: CreateAssessmentRequest['challengeProfile'], mode: CreateAssessmentRequest['challengeMode'], practice: string, point: Pick<KnowledgePointRecord, 'code' | 'assessmentSpecMd'>) {
  if (profile === 'AUTO' && point.code === 'REACT-02' && /挑战类型\s*[:：]\s*DESIGN_CASE\b/.test(point.assessmentSpecMd)) {
    return 'DESIGN_CASE';
  }
  if (profile !== 'AUTO' && profile !== 'CODING') return profile;
  if (profile === 'CODING' && isCodingContract(practice)) return 'CODING';
  if (/调试|排错|故障|异常|根因/.test(practice)) return 'DEBUGGING';
  if (/配置|部署|DevTools|Lighthouse|Playwright|监控|日志|审计|测试矩阵|工具/.test(practice)) return 'TOOL_OPERATION';
  if (/设计|方案|架构|策略|矩阵|流程|报告|图|预注册/.test(practice)) return 'DESIGN_CASE';
  if (isCodingContract(practice) && mode !== 'THEORY') return 'CODING';
  return mode === 'THEORY' ? 'THEORY_ONLY' : 'EXAMPLE_DRIVEN';
}

function isCodingContract(value: string) {
  return /(?:实现|编写|重构|函数|组件|模块|脚本|代码|TypeScript|JavaScript|CSS|HTML|算法|接口)/i.test(value)
    && !/^(?:建立|设计|制定).{0,18}(?:方案|策略|矩阵|流程|报告|清单)/.test(value);
}

function artifactForQuestion(number: number, profile: string): NonNullable<QuestionContent['artifactType']> {
  if (number === 1 || number === 2 || number === 5) return 'explanation';
  if (number === 4 || profile === 'DEBUGGING') return 'debug-report';
  if (profile === 'CODING') return 'code';
  if (profile === 'TOOL_OPERATION') return 'tool-evidence';
  if (profile === 'DESIGN_CASE') return 'design-case';
  return 'example';
}

function questionTypeForContract(artifact: NonNullable<QuestionContent['artifactType']>): NewAssessmentQuestion['questionType'] {
  if (artifact === 'code') return 'CODE_WRITE';
  if (artifact === 'tool-evidence') return 'OUTPUT';
  return 'ESSAY';
}

function buildQuestionContract(input: {
  source: FirstAssessmentQuestion; context: string;
  stageContract: string; materialReferences: LearningMaterialReference[]; passCriteria: string;
  coding: boolean;
}) {
  const { source, context, materialReferences, stageContract, coding, passCriteria } = input;
  const materialText = materialReferences.map((item) => `《${item.title}》`).join('、') || '本知识点列出的学习资料';
  const failureFixture = source.number === 4
    ? `仅使用首考题 3 的产出；异常必须来自题干指定或该产出的一个可复现失败条件：${source.body}`
    : undefined;
  const verificationChecklist = source.number === 1
    ? ['逐项给出资料名称和章节/关键词定位', '每项资料定位均支撑题干中的定义、机制或边界']
    : source.number === 3
      ? ['固定输入已写明', '实际产出与题干要求可逐项对应', '预期与实际结果或操作证据可复核', '明确资料机制、边界与验证结论']
      : source.number === 4
        ? ['固定正常/异常条件以及预期和实际', '每条假设有可证伪验证动作与证据', '修复后有回归验证']
        : ['回答覆盖原题全部问题', '含适用边界或反例', '结论可回溯到本点资料定位'];
  const vetoItems = [
    '用资料外的框架、经验或泛化模板替代原题要求。',
    ...(coding ? ['以自行打印断言标记、无条件断言或空壳代码冒充实现。代码语义仍由逐题合同与 AI 复核。'] : []),
    ...(source.number === 4 ? ['没有异常复现、证伪证据或回归验证。'] : []),
  ];
  const testCases = coding ? [
    { id: 'contract-normal', input: `首考题 3 的固定场景：${source.body}`, expectedOutput: '[ASSERT PASS] contract-normal', isHidden: false },
    { id: 'contract-boundary', input: `首考题 3 或通过标准的边界场景：${passCriteria}`, expectedOutput: '[ASSERT PASS] contract-boundary', isHidden: false },
  ] : [];
  return {
    question: `${source.body}\n\n【本次挑战合同】知识点：${context}。${stageContract}\n只能使用：${materialText}。请保留给定输入、必须输出、资料定位、验证证据和边界说明；不得以泛化题替代本题。`,
    givenInput: `原题给定条件：${source.body}\n可用资料：${materialText}。`,
    expectedOutput: `完成原始${source.number}号首考题规定的交付物；同时提交可复核验证证据。`,
    answerRequirements: ['逐项完成原始首考题题干', '保留题干给定输入与限制', '提交题干要求的产出或结论', '给出资料名称与具体定位', '提交验证证据及边界说明'],
    answerFormat: '## 原题要求逐项回应\n## 给定输入与限制\n## 必须输出 / 实际产出\n## 验证证据\n## 资料依据与定位\n## 边界、扣分点与否决项',
    sourceHint: `本题直接来自${source.number}号首考题。先按题干中的资料范围定位：${materialText}。`,
    referenceDirection: `评分仅核对原题「${source.label}」的要求：${source.body}\n通过标准：${passCriteria}`,
    verificationChecklist,
    deductionRules: ['遗漏题干的给定输入、必须输出、资料定位或验证证据时逐项扣分。', '把本点题干改写成泛化题、扩展到资料外要求时不计相关得分。'],
    vetoItems,
    failureFixture,
    testCases,
  };
}

/**
 * M4 的主体是延迟复测变式。五题分别验证定位、机制不变量、实施、排错和迁移；
 * sourceQuestion 仍保留在持久化内容中，便于审计，但不会要求用户重做旧题。
 */
function buildM4VariantContract(
  source: FirstAssessmentQuestion,
  variant: string,
  base: ReturnType<typeof buildQuestionContract>,
  code: string,
) {
  type VariantRole = { task: string; input: string; output: string; format: string; boundary?: string; failure?: string };
  const trace = `原题能力追溯：首考题 ${source.number}（${source.label}），仅用于追溯，不得重做原题。`;
  const shared = `复测变式依据：${variant}`;
  const roles: VariantRole[] = [
    {
      task: `定位两条直接支持复测变式差异的资料位置，并说明各自证明的条件差异。${shared} ${trace}`,
      input: `${shared}\n只定位本知识点资料中直接解释变式差异的两处内容。`,
      output: '两条精确资料定位、各自对应的变式条件，以及一条不可替代性说明。',
      format: '## 变式差异\n## 证据定位 1\n## 证据定位 2\n## 不可替代性与边界',
    },
    {
      task: `解释复测变式下仍成立的一项核心机制与变化后的边界，并给出一个不能沿用首考结论的反例。${shared} ${trace}`,
      input: `${shared}\n按“机制不变量 → 变式条件 → 新边界”组织答案。`,
      output: '机制不变量、变化条件、新边界与可观察反例的因果链。',
      format: '## 机制不变量\n## 变式条件\n## 新边界与反例\n## 因果链',
    },
    {
      task: `针对复测变式完成最小实现或操作产出，并在固定输入和边界输入下各验证一次。${shared} ${trace}`,
      input: `${shared}\n固定输入：只实现使变式成立所需的最小函数、配置、组件状态或操作步骤。`,
      boundary: `${shared}\n边界输入：故意移除、反转或延后变式中的一个关键条件。`,
      output: '变式最小产出、固定输入结果、边界输入结果及两者差异解释。',
      format: '## 变式最小产出\n## 固定输入与结果\n## 边界输入与结果\n## 结果解释',
    },
    {
      task: `在复测变式中复现受限失败；列出不超过三条假设并逐条证伪，最小修复后以同一变式回归。${shared} ${trace}`,
      input: `${shared}\n故障夹具：故意遗漏、反转或延后变式中的一个关键条件。`,
      output: '失败复现、最多三条假设和证伪证据、最小修复、同一变式回归结果。',
      format: '## 失败复现\n## 假设与证伪\n## 最小修复\n## 变式回归',
      failure: `M4 变式故障夹具：采用“${variant}”后，故意遗漏、反转或延后一个关键条件；不得改用首考故障。`,
    },
    {
      task: `把复测变式写成给下一位实现者的迁移说明：什么可迁移、什么不可迁移，以及如何用一个可观察信号验证。${shared} ${trace}`,
      input: `${shared}\n交接对象只知道首考结论，尚未看到本次变式。`,
      output: '变式摘要、迁移与不迁移清单、验证信号和反向检查。',
      format: '## 变式摘要\n## 可迁移 / 不可迁移\n## 验证信号\n## 反向检查',
    },
  ];
  // 本点只改变打开数量，诊断只使用已教的双面板回归，不要求制造新故障。
  const regression = '先将 B 改为“B 未保存”，保留 A 提交入口，筛选 B；确认 A 关闭、B 草稿保留；调用旧 A 入口日志仍为 []；保存 B 得到 [{id:2,title:"B 未保存"}]；清空筛选不重开 A，显式选择 A 后保留按 ID 草稿。';
  if (code === 'REACT-02') {
    roles[2]!.boundary = regression;
    roles[3] = {
      task: `对已教双面板回归作诊断说明，不注入新故障。逐项记录预期与实际，并解释 openIds、可见集合与按 ID 草稿各自保证哪条结果。用源码证据排除“关闭 A 必须清空 B 草稿”和“隐藏按钮即可拒绝旧入口”两个判断。${shared} ${trace}`,
      input: `${shared}\n固定回归操作：${regression}`,
      output: '逐步操作、预期与实际结果、两个判断的反证及对应源码位置；不要求自行制造失败。',
      format: '## 固定回归\n## 预期与实际\n## 判断与反证\n## 机制定位',
      failure: `无新增故障夹具；使用 react02-orders-multi-v1 正确补丁诊断回归：${regression}`,
    };
  }
  if (code === 'REACT-03') {
    roles[0] = {
      task: `定位主讲义和 React 正文中支持空输入保留、单独校验提交的相关机制。${shared} ${trace}`,
      input: `${shared}；定位受控输入与派生值各一处，说明它们如何协作。`,
      output: '两条具体资料定位及其各自支撑的断言。',
      format: '## 资料定位 1\n## 资料定位 2\n## 对应断言',
    };
    roles[1] = {
      task: `沿输入文本、解析结果、渲染占位和提交 guard 说明因果，解释价格刷新和换 ID 时的不变量。${shared} ${trace}`,
      input: shared,
      output: '说明空文本是合法编辑状态、何时产生可提交的有效数量，以及刷新和换 ID 分别改变什么。',
      format: '## 输入与解析\n## 展示与提交\n## 刷新与身份',
    };
    roles[2] = {
      task: `只将 A 初始数量文本改为空串，按给定顺序实际提交表单并记录结果。${shared} ${trace}`,
      input: shared,
      output: '实际 React 工程的源码、DOM 断言、拒绝提交前后日志对照、恢复后的 A/B 提交载荷及更新记录。',
      format: '## 组件源码\n## DOM 断言\n## 拒绝与恢复提交日志\n## 更新记录',
    };
    roles[3] = {
      task: `使用已教空数量变式的同一提交操作，解释按钮或表单状态与实际提交 guard 的关系，并用日志对照反证“空白应该当 0”和“只改占位即可阻止提交”。${shared} ${trace}`,
      input: shared,
      output: '空值和恢复后的实际日志、两个判断的反证、对应源码位置。',
      format: '## 提交操作与记录\n## 候选判断及证据\n## 源码位置',
      failure: '使用 react03-form-empty-v1 的既定边界，不增加额外故障。',
    };
    roles[4] = {
      task: `向维护者说明空数量、价格刷新、恢复数字及换 ID 的可观察结果，说明这些结果如何防止输入丢失或错误提交。${shared} ${trace}`,
      input: shared,
      output: '简短交接说明，区分编辑中的文本、可计算总额与有效提交，并给出一项日志回归检查。',
      format: '## 交接说明\n## 日志回归检查',
    };
  }
  if (code === 'REACT-04') {
    const outputs = ['定位“参数”和立即失败实验，说明各自支持的断言', '画出五时刻的清理、交付与写入时间线',
      '提交完整 Hook 和实验源码、逐步 DOM、按轮次记录的实际日志', '用卸载前的 DOM 和交付日志验证 B 错误归属及 A 无写入',
      '说明只替换 B 脚本后仍成立的资源配对与失效规则'];
    for (const [index, output] of outputs.entries()) {
      roles[index] = { task: `${output}。${shared} ${trace}`, input: shared, output, format: '## 操作与证据\n## 对应断言',
        failure: '使用 react04-room-failure-v1，B 在切换时立即失败。' };
    }
  }
  if (code === 'JS-07') {
    const outputs = ['定位暂停处抛错和分页两节，说明各自可核对的记录', '对比循环体抛错与向暂停位置注入异常的控制路径',
      '交可运行的同步脚本、可逆逐行差异、推进和异常对象身份记录，断言未取第二页、通知次数、同一借用只还一次与池状态，保留 contract-normal 和 contract-boundary 两条自检',
      '用新记录排除额外推进和消费者抛错，再撤销差异验证原来的 break', '用三分钟解释谁发起结束、谁归还、为何其他实验保持不变'];
    for (const [index, output] of outputs.entries()) {
      roles[index] = { task: output + '。' + shared + trace, input: shared, output, format: '## 控制差异\n## 实际记录与依据',
        boundary: '撤销差异，复核原来的 break。', failure: '只对照注入与原来的退出，不添加其他故障。' };
    }
  }
  if (code === 'JS-06') {
    const outputs = [
      '定位《动态导入让可选功能有自己的失败入口》和《' + moduleRetestHeading + '》，分别对应拒绝和文件差异的证据',
      '沿入口和单向依赖解释正文为何仍能运行，区分网络取不到模块与模块成功装入后的求值异常',
      '交已修复工程的文件差异和按相对路径标记的保留源码，并提交依赖图、网络拒绝、失败 UI、正文与实时绑定、清理、包导出的实际记录',
      '从新页面发起图表加载，以网络、Promise 拒绝和 DOM 定位失败边界，再恢复 chart.mjs 并验证原图表成功',
      '用三分钟交接删除、可见降级、恢复方法和不变量，并标注资料依据',
    ];
    for (const [index, output] of outputs.entries()) {
      roles[index] = { task: `${output}。${shared}。${trace}`, input: shared, output,
        format: '## 变式操作\n## 实际证据与解释',
        failure: '从已修复基线只删除 chart.mjs。恢复验证后保留原样，无需重演首考组合故障。' };
    }
  }
  if (code === 'JS-02') {
    const outputs = ['定位监听基线与单行补丁，说明如何确认接收对象', '解释 currentTarget 和 this 的来源，区分 f() 与派发',
      '提交站内 JavaScript、单行差异、三次监听记录及五次调用、原型与构造回归断言',
      '撤销 js02-retest，核对恢复 Ada 和移除后无新增记录', '用三分钟解释为何保存绑定函数，以及哪些输入保持不变'];
    for (const [index, output] of outputs.entries()) {
      roles[index] = { task: output + '。' + shared + '。\n' + trace, input: '固定输入：' + shared,
        boundary: '边界输入：移除同一监听函数后再次派发', output, format: '## 变式操作\n## 实际证据与解释',
        failure: '撤销 js02-retest 并检查 Bell 恢复为 Ada。' };
    }
  }
  if (code === 'JS-03') {
    const outputs = ['定位比较表和单行补丁，说明各自验证什么', '画出两条回指，解释为何副本内部保留共享',
      '提交站内 JavaScript、15 项原始预测及错项解释、克隆和状态与数组回归断言',
      '用身份反证 Map 指回原根，撤销补丁并核对 x 恢复为 1', '用三分钟解释快照与路径更新为何保留不同的引用'];
    for (const [index, output] of outputs.entries()) {
      roles[index] = { task: output + '。' + shared + '。\n' + trace, input: '固定输入：' + shared,
        boundary: '边界输入：函数属性被拒绝，Map 误指原根必须检出', output, format: '## 变式操作\n## 实际证据与解释',
        failure: '撤销 js03-retest，并与 Map 误指原根的反例区分。' };
    }
  }
  if (code === 'JS-01') {
    const outputs = ['定位原版与单行补丁，说明哪一步才读取 i', '画出三轮绑定，解释为何登记时间不决定读数',
      '提交站内 JavaScript、单行差异、固定输入和边界输入的实际读数、通知和断言',
      '反向恢复原声明，核对循环回到三个 3，计数与取消记录不变', '用三分钟解释逐轮绑定与清理后的引用边界'];
    for (const [index, output] of outputs.entries()) {
      roles[index] = { task: output + '。' + shared + '。\n' + trace, input: '固定输入：' + shared,
        boundary: '边界输入：空撤销、重复取消、取消后派发及新实例', output, format: '## 变式操作\n## 实际证据与解释',
        failure: 'M4 变式故障夹具：反向撤销 js01-retest 后重新收齐三次交付。' };
    }
  }
  if (code === 'WEB-01') {
    const outputs = ['定位《只把首次提示提前到失焦》和《留下别人能复核的记录》，说明如何分别验证焦点与描述',
      '解释 blur 不主动聚焦、无效提交仍定位姓名的原因，以及一轮错误的起止',
      '提交原生 HTML 与单行差异，附各路径的键盘步骤、DOM、树快照与摘录、计数、焦点及 guest 结果',
      '用重复提交和修正再失效的逐步记录，反证每次聚焦都会再次写入提醒，区分描述、通知与实际播报',
      '说明恢复原触发时机的方法和保持不变的弹窗、提交及键盘规则'];
    for (const [index, output] of outputs.entries()) {
      roles[index] = { task: output + '。' + shared + '。\n' + trace, input: shared, output, format: '## 操作与证据\n## 对应断言',
        failure: '只核对 web01-retest 的失焦与提交路径，不注入其他故障。' };
    }
  }
  if (code === 'VUE-05') {
    const outputs = ['定位《清理属于每一轮工作必须尽早登记》和《只改变首次交付的结果》，分别说明操作与断言', '解释 C 失败为何不会恢复 A/B 的提交资格',
      '提交 Vue 源码差异、六步写入和 DOM、业务重试、报表焦点、草稿、实例监听与两组采样回归',
      '用交付、实际赋值与显示记录证伪旧成功可兜底，分别定位两个重试入口及触发时刻',
      '向维护者说明失败后允许提交的轮次、恢复步骤和如何撤销变式'];
    for (const [index, output] of outputs.entries()) {
      roles[index] = { task: output + '。' + shared + '。\n' + trace, input: shared, output, format: '## 操作与证据\n## 对应断言',
        failure: '仅验证 vue05-retest 的 C 失败和独立重试，不注入其他故障。' };
    }
  }
  if (code === 'VUE-04') {
    const outputs = ['定位查询回写、日期和模态小节，逐项对应验证动作', '解释请求、待定与父层采用的区别',
      '提交 Vue 工程设计和源码差异、类型检查、两轮五项观察及分页、插槽、日期和键盘焦点回归',
      '用事件与提交反证已发送即已接受，定位拒绝后输入未恢复的风险',
      '说明延迟时哪些值可以暂存，哪些才能提交，以及如何撤销变式'];
    for (const [index, output] of outputs.entries()) {
      roles[index] = { task: output + '。' + shared + trace, input: shared, output, format: '## 操作与证据\n## 对应断言',
        failure: '仅验证 vue04-retest 的待定与释放，不改变其他业务规则。' };
    }
  }
  if (code === 'VUE-03') {
    const outputs = ['定位列表身份、焦点恢复与反转小节并对应断言', '解释反转后 c 的引用和浏览器焦点为何要分开验证',
      '提交 Vue 组件差异、录像时间码、键盘路径、c 的节点与焦点、草稿、逐次载荷和过滤删除回归',
      '用 c 的位置与引用反证只看 b 或只看文本的判断，核对焦点恢复前后的差异',
      '向维护者说明反转前后保持的提交与焦点规则及回归步骤'];
    for (const [index, output] of outputs.entries()) {
      roles[index] = { task: output + '。' + shared + trace, input: shared, output, format: '## 操作与证据\n## 对应断言',
        failure: '仅运行 vue03-retest 的反转步骤，保留其余协议。' };
    }
  }
  if (code === 'VUE-02') {
    const outputs = ['定位整体替换与浅层响应两节，分别对应一项断言', '沿 change 到 getter 解释为何替换仍能触发更新',
      '提交单行差异、四步触发日志、状态表、列表与 DOM 断言', '对照四次发送的资料 ID、原始引用和 isReactive，排除实例被替换或代理',
      '向维护者解释为何只改容器仍能保持结果，以及就地写入为何不在本次操作内'];
    for (const [index, output] of outputs.entries()) {
      roles[index] = { task: `${output}。${shared} ${trace}`, input: shared, output, format: '## 操作与证据\n## 对应断言',
        failure: '只验证 vue02-retest 的整体替换，不注入首考故障。' };
    }
  }
  const role = roles[source.number - 1]!;
  const testCases = source.number === 3
    ? base.testCases.map((test, index) => ({
      ...test,
      input: index === 0 ? role.input : (role.boundary ?? `${shared}\n边界输入：反转一个关键条件。`),
    }))
    : base.testCases;
  return {
    ...base,
    question: `${role.task}\n\n【M4 变式挑战合同】本题以变式为主任务，不要求重做首考题。`,
    givenInput: role.input,
    expectedOutput: role.output,
    answerRequirements: ['只完成本题的变式动作，不复写首考作答', '保留变式给定输入与限制', '提交可复核的实际产出或结论', '给出资料定位与验证证据', '说明变式的适用边界'],
    answerFormat: role.format,
    sourceHint: `${shared}；本题仅验证变式动作，不提供首考题答案。`,
    referenceDirection: `评分以本题 M4 变式交付为准。${trace}\n${shared}\n本题必须输出：${role.output}`,
    failureFixture: role.failure ?? base.failureFixture,
    vetoItems: code === 'REACT-02' && source.number === 4
      ? ['缺少固定回归实际证据或两个判断的反证。', '用未定义故障替代已教双面板回归。']
      : code === 'JS-07' ? ['复测否决项：改变其他输入、混同循环体抛错与注入、缺差异或实际记录。']
      : code === 'JS-06' ? ['复测否决项：删除 chart.mjs 之外还改变其他输入，或缺少本题要求的实测、源码或恢复证据。']
      : code === 'JS-02' ? ['复测否决项：改变其他输入、混淆监听与独立调用、遗漏移除或恢复记录。']
      : code === 'JS-03' ? ['复测否决项：改变其他输入、双回指错误或缺少恢复记录。', '原始预测不足 13/15、JSON 通用深拷贝、缺 A/B 或数组回归。']
      : code === 'JS-01' ? ['复测否决项：叠加参数修复、改变其他协议或缺单行差异。']
      : code === 'WEB-01' ? ['复测否决项：改变其他协议、抢焦点、重复通知、无效提交成功或缺少本题证据。']
      : code === 'VUE-05' ? ['复测否决项：改变无关条件、旧成功写入、提前重试、混淆两种重试或缺少本题证据。']
      : code === 'VUE-04' ? ['复测否决项：将未确认的 query 写入提交载荷、在确认前改变父层权威值或筛选结果、拒绝后冲突、改动无关条件或缺失本题证据。']
      : code === 'VUE-03' ? ['复测否决项：只看 b、改变其他条件或缺少本题要求的键盘、录像时间码与载荷证据。']
      : code === 'VUE-02' ? ['缺少本题产物，或改变整体替换协议、数据或外部实例。']
      : code === 'REACT-04' ? ['缺少立即失败的本题证据，或 A 的旧消息仍写状态。']
      : code === 'REACT-03'
        ? ['仅按复测指定的空数量操作评分；缺失本题指定产出或把空串静默当 0 时不得通过。']
        : base.vetoItems,
    verificationChecklist: [
      ...(code === 'REACT-02' && source.number === 4
        ? ['逐步记录固定回归的预期与实际', '两个判断均有源码与操作反证']
        : publishedAssessmentProfile(code) ? [role.output] : base.verificationChecklist),
      '实际输出必须针对本题变式，且能与首考题干区分',
    ],
    testCases,
  };
}

function buildBrowserAssertionStarter(testCases: Array<{ id: string; input?: string; expectedOutput: string; isHidden: boolean }>) {
  const assertions = testCases.map((test) => `// ${test.id}：把题干固定输入的实际结果与预期结果进行比较。\n// 浏览器执行器会在断言通过后记录 ${test.expectedOutput}；不要自行打印该标记。\nconsole.assert(/* TODO: 真实条件表达式，例如 observed === expected */ false, '${test.id}');`).join('\n\n');
  return `// 浏览器自检执行证据，不是安全沙箱，也不能单独证明实现正确。\n// 请完成题干要求的最小实现，再以真实条件断言固定场景和边界场景。\n// 不得删除、改名或用无条件 true 替代断言；不得自行打印 [ASSERT PASS] 标记。\n\n// TODO: 在这里实现题干要求的最小代码（函数、状态、配置或转换逻辑）\n\n${assertions}\n`;
}

function compactMarkdown(value: string, maxLength: number): string {
  return value
    .replace(/\s+/g, ' ')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1（$2）')
    .trim()
    .slice(0, maxLength);
}

