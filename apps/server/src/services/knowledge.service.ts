import { publishedAssessmentProfile, componentProfile, usesProjectCode } from '@career-atlas/shared';
import { excludedStageHeadings } from './async-pilot-context.js';
import { getLearningRoute } from './learning/routes.js';
import { practiceActivityId, ROUTE_OUTCOME_TEXT, type LearningRoute } from '@career-atlas/shared';
/**
 * 知识点服务
 * 
 * Phase 2 实现：
 * - 知识点列表查询（支持筛选）
 * - 知识点详情查询
 * - 摘要更新
 * - 自评掌握命令（状态机）
 */
import { eq, and, like, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { randomUUID } from 'crypto';
import { db } from '../db/index.js';
import { knowledgePoints, knowledgeDomains, masteryEvents } from '../db/schema.js';
import type { KnowledgeStatus } from '@career-atlas/shared';
import { KNOWLEDGE_ROUTE_INDEX } from './knowledge-relations.service.js';
import { inferChallengeProfile, savePointNote } from './learning.service.js';
import {
  extractLearningMaterialReferences,
  extractStrictAssessmentTasks,
  practiceEvidenceRequirements,
  practiceSubmissionTemplate,
  type PracticeProfile,
  type LearningMaterialReference,
} from './learning-content.service.js';

// ===== 查询参数 Schema =====
export const KnowledgeListQuerySchema = z.object({
  domainId: z.string().optional(), // 领域 ID
  status: z.enum(['NOT_STARTED', 'LEARNING', 'SELF_MASTERED', 'FIRST_PASS_PENDING_RETEST', 'MASTERED', 'NEEDS_RELEARNING']).optional(),
  capabilityLayer: z.enum(['CORE', 'APPLICATION', 'SPECIALTY', 'LEADERSHIP']).optional(),
  requirementLevel: z.enum(['REQUIRED', 'TRACK_REQUIRED', 'ELECTIVE']).optional(),
  maturity: z.enum(['STABLE', 'EVOLVING', 'EXPERIMENTAL']).optional(),
  aiRelation: z.enum(['NONE', 'AI_ASSISTED', 'AI_NATIVE', 'AGENTIC']).optional(),
  portability: z.enum(['PORTABLE', 'FRAMEWORK_SPECIFIC', 'VENDOR_SPECIFIC', 'PLATFORM_SPECIFIC', 'JURISDICTION_SPECIFIC']).optional(),
  secondaryTopic: z.string().optional(),
  trackId: z.enum(['react', 'vue', 'umi-antd', 'agent-mcp']).optional(),
  topicTag: z.enum(['component-platform', 'api-engineering', 'tooling', 'platform-engineering', 'realtime-ai', 'ai-tooling', 'engineering-leadership', 'web-platform', 'accessibility', 'security-privacy', 'performance-mobile', 'media', 'runtime-cross-platform', 'node-bff', 'data-realtime', 'browser-ai', 'graphics-viz', 'growth-content-i18n', 'deployment', 'visual-testing']).optional(),
  search: z.string().optional(), // 搜索关键词（标题、code）
});

export type KnowledgeListQuery = z.infer<typeof KnowledgeListQuerySchema>;

// ===== 响应类型 =====
export interface KnowledgePointListItem {
  id: string;
  code: string;
  title: string;
  secondaryTopic: string;
  topicOrder: number;
  difficulty: string;
  capabilityLayer: 'CORE' | 'APPLICATION' | 'SPECIALTY' | 'LEADERSHIP';
  requirementLevel: 'REQUIRED' | 'TRACK_REQUIRED' | 'ELECTIVE';
  maturity: 'STABLE' | 'EVOLVING' | 'EXPERIMENTAL';
  aiRelation: 'NONE' | 'AI_ASSISTED' | 'AI_NATIVE' | 'AGENTIC';
  portability: 'PORTABLE' | 'FRAMEWORK_SPECIFIC' | 'VENDOR_SPECIFIC' | 'PLATFORM_SPECIFIC' | 'JURISDICTION_SPECIFIC';
  applicabilityTags: string[];
  topicTags: string[];
  trackIds: string[];
  verifiedAt: string;
  fallbackStrategy: string;
  planWeek: number | null;
  status: KnowledgeStatus;
  learningState: 'NOT_STARTED' | 'LEARNING' | 'LEARNED' | 'DEFERRED';
  masteryLevel: number;
  learnedAt: string | null;
  deferredAt: string | null;
  deferReason: string | null;
  currentFocus: boolean;
  domainId: string;
  domainCode: string;
  domainTitle: string;
  selfMasteredAt: string | null;
  firstPassedAt: string | null;
  masteredAt: string | null;
  routeOrder: number;
  studyMinutes: number;
  practiceMinutes: number;
  projectMinutes: number;
  assessmentMinutes: number;
  retestMinutes: number;
  estimatedTotalMinutes: number;
  challengeProfile: ReturnType<typeof inferChallengeProfile>;
}

export interface KnowledgeRecommendation {
  route: LearningRoute;
  action: 'LEARN' | 'CONTINUE' | 'ASSESS' | 'RETEST' | 'RELEARN' | 'COMPLETE';
  readiness: 'READY' | 'BLOCKED' | 'COMPLETE';
  reason: string;
  point: KnowledgePointListItem | null;
  blockers: Array<{ code: string; title: string; status: KnowledgeStatus }>;
  prerequisiteProgress: { mastered: number; total: number };
  routePosition: { week: number; index: number; total: number } | null;
}

export interface KnowledgePointDetail extends KnowledgePointListItem {
  summary: string | null;
  studyMaterialMd: string;
  assessmentSpecMd: string;
  passCriteriaMd: string;
  createdAt: string;
  updatedAt: string;
  estimatedCoreMinutes: number;
  learningActivities: LearningActivity[];
}

export interface LearningActivity {
  id: string;
  type: 'READING' | 'GUIDED_PRACTICE' | 'APPLICATION' | 'CASE_STUDY';
  label: string;
  minutes: number;
  optional: boolean;
  task: string;
  input: string;
  outputRequirements: string[];
  completionCriteria: string[];
  deliveryMode: 'READ_ONLY' | 'WORKSPACE';
  workspaceMode: 'TEXT' | 'CODE' | null;
  language: 'javascript' | 'typescript' | null;
  starterCode: string | null;
  submissionTemplate: string | null;
  materialReferences: LearningMaterialReference[];
  /** 首考题 4 原文：不能用泛化的异常模板替换。 */
  failureFixture: string | null;
  /** 本地可确定检查的项目；语义是否正确由 AI 或严格考核判断。 */
  verificationChecklist: string[];
  vetoItems: string[];
}

// ===== 服务函数 =====

/**
 * 获取知识点列表（支持筛选）
 */
export async function getKnowledgePoints(query: KnowledgeListQuery): Promise<{
  items: KnowledgePointListItem[];
  total: number;
}> {
  // 构建筛选条件
  const conditions = [];
  
  if (query.domainId) {
    conditions.push(eq(knowledgePoints.domainId, query.domainId));
  }
  
  if (query.status) {
    conditions.push(eq(knowledgePoints.status, query.status));
  }

  if (query.capabilityLayer) {
    conditions.push(eq(knowledgePoints.capabilityLayer, query.capabilityLayer));
  }

  if (query.requirementLevel) {
    conditions.push(eq(knowledgePoints.requirementLevel, query.requirementLevel));
  }

  if (query.maturity) {
    conditions.push(eq(knowledgePoints.maturity, query.maturity));
  }

  if (query.aiRelation) {
    conditions.push(eq(knowledgePoints.aiRelation, query.aiRelation));
  }

  if (query.portability) {
    conditions.push(eq(knowledgePoints.portability, query.portability));
  }

  if (query.secondaryTopic) {
    conditions.push(eq(knowledgePoints.secondaryTopic, query.secondaryTopic));
  }

  if (query.trackId) {
    conditions.push(like(knowledgePoints.trackIds, `%"${query.trackId}"%`));
  }

  if (query.topicTag) {
    conditions.push(like(knowledgePoints.topicTags, `%"${query.topicTag}"%`));
  }
  
  // 搜索条件（标题或 code）
  if (query.search) {
    const searchPattern = `%${query.search}%`;
    conditions.push(
      or(
        like(knowledgePoints.title, searchPattern),
        like(knowledgePoints.code, searchPattern),
        like(knowledgePoints.secondaryTopic, searchPattern)
      )
    );
  }
  
  // 查询知识点列表（关联领域）
  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
  
  const rows = await db
    .select({
      id: knowledgePoints.id,
      code: knowledgePoints.code,
      title: knowledgePoints.title,
      secondaryTopic: knowledgePoints.secondaryTopic,
      topicOrder: knowledgePoints.topicOrder,
      difficulty: knowledgePoints.difficulty,
      capabilityLayer: knowledgePoints.capabilityLayer,
      requirementLevel: knowledgePoints.requirementLevel,
      maturity: knowledgePoints.maturity,
      aiRelation: knowledgePoints.aiRelation,
      portability: knowledgePoints.portability,
      applicabilityTags: knowledgePoints.applicabilityTags,
      topicTags: knowledgePoints.topicTags,
      trackIds: knowledgePoints.trackIds,
      verifiedAt: knowledgePoints.verifiedAt,
      fallbackStrategy: knowledgePoints.fallbackStrategy,
      planWeek: knowledgePoints.planWeek,
      status: knowledgePoints.status,
      learningState: knowledgePoints.learningState,
      masteryLevel: knowledgePoints.masteryLevel,
      learnedAt: knowledgePoints.learnedAt,
      deferredAt: knowledgePoints.deferredAt,
      deferReason: knowledgePoints.deferReason,
      currentFocus: knowledgePoints.currentFocus,
      domainId: knowledgePoints.domainId,
      domainCode: knowledgeDomains.code,
      domainTitle: knowledgeDomains.title,
      selfMasteredAt: knowledgePoints.selfMasteredAt,
      firstPassedAt: knowledgePoints.firstPassedAt,
      masteredAt: knowledgePoints.masteredAt,
      studyMinutes: knowledgePoints.studyMinutes,
      practiceMinutes: knowledgePoints.practiceMinutes,
      projectMinutes: knowledgePoints.projectMinutes,
      assessmentMinutes: knowledgePoints.assessmentMinutes,
      retestMinutes: knowledgePoints.retestMinutes,
      assessmentSpecMd: knowledgePoints.assessmentSpecMd,
    })
    .from(knowledgePoints)
    .innerJoin(knowledgeDomains, eq(knowledgePoints.domainId, knowledgeDomains.id))
    .where(whereClause)
    .orderBy(knowledgeDomains.orderIndex, knowledgePoints.code);

  // 清单默认沿推荐学习路径排列，避免字母序把 Agent 等后置能力提前展示。
  const items = rows.map(({ assessmentSpecMd, ...item }) => {
    const route = KNOWLEDGE_ROUTE_INDEX.get(item.code);
    const challengeProfile = inferChallengeProfile(item.code, item.title, item.domainTitle, assessmentSpecMd);
    return {
      ...item,
      // 旧库可能保留历史周次；当前路线只认运行时索引，专项点必须保持为空。
      planWeek: route?.week ?? null,
      routeOrder: route?.order ?? Number.MAX_SAFE_INTEGER,
      // 掌握挑战完全可选，不计入路线的学习投入；纯理论知识也不再虚构项目时间。
      estimatedTotalMinutes: visibleLearningMinutes(item, challengeProfile),
      challengeProfile,
    };
  }).sort((left, right) => left.routeOrder - right.routeOrder || left.code.localeCompare(right.code));
  
  // 统计总数
  const countResult = await db
    .select({ count: sql<number>`count(*)` })
    .from(knowledgePoints)
    .where(whereClause);
  
  const total = countResult[0]?.count || 0;
  
  return { items, total };
}

/**
 * 获取知识点详情
 */
export async function getKnowledgePointByCode(code: string): Promise<KnowledgePointDetail | null> {
  const results = await db
    .select({
      id: knowledgePoints.id,
      code: knowledgePoints.code,
      title: knowledgePoints.title,
      secondaryTopic: knowledgePoints.secondaryTopic,
      topicOrder: knowledgePoints.topicOrder,
      summary: knowledgePoints.summary,
      studyMaterialMd: knowledgePoints.studyMaterialMd,
      assessmentSpecMd: knowledgePoints.assessmentSpecMd,
      passCriteriaMd: knowledgePoints.passCriteriaMd,
      difficulty: knowledgePoints.difficulty,
      capabilityLayer: knowledgePoints.capabilityLayer,
      requirementLevel: knowledgePoints.requirementLevel,
      maturity: knowledgePoints.maturity,
      aiRelation: knowledgePoints.aiRelation,
      portability: knowledgePoints.portability,
      applicabilityTags: knowledgePoints.applicabilityTags,
      topicTags: knowledgePoints.topicTags,
      trackIds: knowledgePoints.trackIds,
      verifiedAt: knowledgePoints.verifiedAt,
      fallbackStrategy: knowledgePoints.fallbackStrategy,
      planWeek: knowledgePoints.planWeek,
      status: knowledgePoints.status,
      learningState: knowledgePoints.learningState,
      masteryLevel: knowledgePoints.masteryLevel,
      learnedAt: knowledgePoints.learnedAt,
      deferredAt: knowledgePoints.deferredAt,
      deferReason: knowledgePoints.deferReason,
      currentFocus: knowledgePoints.currentFocus,
      domainId: knowledgePoints.domainId,
      domainCode: knowledgeDomains.code,
      domainTitle: knowledgeDomains.title,
      selfMasteredAt: knowledgePoints.selfMasteredAt,
      firstPassedAt: knowledgePoints.firstPassedAt,
      masteredAt: knowledgePoints.masteredAt,
      createdAt: knowledgePoints.createdAt,
      updatedAt: knowledgePoints.updatedAt,
      studyMinutes: knowledgePoints.studyMinutes,
      practiceMinutes: knowledgePoints.practiceMinutes,
      projectMinutes: knowledgePoints.projectMinutes,
      assessmentMinutes: knowledgePoints.assessmentMinutes,
      retestMinutes: knowledgePoints.retestMinutes,
    })
    .from(knowledgePoints)
    .innerJoin(knowledgeDomains, eq(knowledgePoints.domainId, knowledgeDomains.id))
    .where(eq(knowledgePoints.code, code))
    .limit(1);
  
  const result = results[0];
  if (!result) return null;
  const route = KNOWLEDGE_ROUTE_INDEX.get(result.code);
  const challengeProfile = inferChallengeProfile(result.code, result.title, result.domainTitle, result.assessmentSpecMd);
  const learningActivities = buildLearningActivities(result, challengeProfile);
  return {
    ...result,
    planWeek: route?.week ?? null,
    routeOrder: route?.order ?? Number.MAX_SAFE_INTEGER,
    estimatedTotalMinutes: learningActivities.reduce((sum, activity) => sum + activity.minutes, 0),
    estimatedCoreMinutes: result.studyMinutes,
    learningActivities,
    challengeProfile,
  };
}

function visibleLearningMinutes(
  point: Pick<KnowledgePointListItem, 'studyMinutes' | 'practiceMinutes' | 'projectMinutes'>,
  profile: ReturnType<typeof inferChallengeProfile>,
) {
  return point.studyMinutes + point.practiceMinutes + (profile === 'THEORY_ONLY' ? 0 : point.projectMinutes);
}

function buildLearningActivities(
  point: Pick<KnowledgePointDetail, 'code' | 'studyMinutes' | 'practiceMinutes' | 'projectMinutes' | 'studyMaterialMd' | 'assessmentSpecMd' | 'passCriteriaMd' | 'title'>,
  profile: ReturnType<typeof inferChallengeProfile>,
): LearningActivity[] {
  const strictTasks = extractStrictAssessmentTasks(point.assessmentSpecMd);
  if (!strictTasks) throw new Error(`${point.code} 缺少可解析的首考题 3 / 首考题 4 严格考核合同`);
  const references = extractLearningMaterialReferences(point.studyMaterialMd, point.title);
  const sourceNames = references.map((item) => `《${item.title}》`).join('、');
  const practiceProfile = profile as PracticeProfile;
  const activities: LearningActivity[] = [{
    id: 'reading', type: 'READING', label: '资料阅读与笔记', minutes: point.studyMinutes, optional: false,
    task: '读完列出的资料，记录核心概念、仍有疑问的地方，以及至少一个边界或反例。',
    input: `学习资料：${sourceNames}。`,
    outputRequirements: ['知识点原始笔记', '至少一个资料定位', '至少一个边界、反例或疑问'],
    completionCriteria: ['由你确认资料已经阅读', '原始笔记已保存；系统不会用 AI 稿覆盖原文'],
    deliveryMode: 'READ_ONLY', workspaceMode: null, language: null, starterCode: null, submissionTemplate: null,
    materialReferences: references,
    failureFixture: null, verificationChecklist: [], vetoItems: [],
  }];
  const isCode = profile === 'CODING';
  const runsReactForm = point.code === 'REACT-03';
  const runsComponent = componentProfile(point.code);
  const editorOutputs = ['Vue 组件源码、交互录像时间码和键盘路径', '过滤与删除的节点、焦点、草稿断言和四字段逐次载荷', '四种故障各三项假设、两项反证、修复与回归'];
  const vueOutputs = ['十项预测、原因与实测日志，至少 9/10', '组件源码、四步状态表、DOM 与实例 ID 和身份断言', '四个故障各三项假设、两项反证、根因、最小修复与回归'];
  const roomOutputs = ['时序图、同步 Hook 与实验源码', '四个候选的源码与日志，至少两项证伪，最小修复及三组回归', '挂载与卸载两种交付点的 DOM 和写入断言，八项分类及纯计算移除前后的展示'];
  const componentOutputs: Record<string, string[]> = {
    'JS-07': ['站内脚本与五组实验的预测、实测、原因和断言', '请求、通知、借还、取消和属性条件的独立证据', '四组反证、最小修复及组合回归'],
    'JS-06': ['按路径标注 HTML、模块源码和包配置，附重构前后的依赖图', '浏览器与 Node 版本、控制台摘录、实际页面和三个包路径的解析结果', '三个候选的反证、独立修复和组合回归'],
    'JS-02': ['站内 JavaScript、原型图和五次调用记录', '绑定监听和移除、简化实现与原生构造断言', '三项反证、最小修复和组合回归'],
    'JS-03': ['原始预测至少 13/15、实测与错项解释', '站内 JavaScript、克隆与 A/B 和数组值及身份断言', '串改和循环异常的反证、无环对照与组合回归'],
    'JS-01': ['站内 JavaScript、作用域图与三次交付记录', '逐步读数、撤销、通知与清理断言', '三项反证、最小修复和组合回归'],
    'WEB-01': ['可运行的原生 HTML、键盘步骤或录像及文字记录', '实际 DOM、树快照与摘录、焦点序列和 guest 键值', '三项反证、最小修复和组合回归'],
    'VUE-05': ['Vue 源码、六步交付与写入、DOM、协作取消和卸载日志', '实例与监听计数、草稿、报表重试焦点及两组性能原始记录', '三个故障、四个候选的反证、最小修复与组合回归'],
    'VUE-04': ['设计取舍、Vue 工程源码和类型检查', '父子事件、日期实际提交、DOM 与键盘焦点序列', '六个反例、四个候选的证据及组合故障分步修复与回归'],
    'VUE-02': vueOutputs, 'VUE-03': editorOutputs, 'REACT-04': roomOutputs,
  };
  const componentVeto: Record<string, string[]> = {
    'JS-07': ['修复后仍预取、重复归还、吞错、迟到写入或误判固定属性，缺源码、反证或回归'],
    'JS-06': ['用延时或全局变量掩盖循环，吞掉错误，图表失败后正文不可读，或只交截图'],
    'JS-02': ['缺脱离异常或移除记录、混淆监听与独立调用、忽略显式对象返回'],
    'JS-03': ['用输出代替预测、JSON 通用深拷贝、缺 A/B 隔离或数组回归'],
    'JS-01': ['漏等回调、只改声明、全局泄漏、缺实例或取消后派发证据'],
    'WEB-01': ['仅鼠标操作、缺树快照或修复后名称、描述、归焦错误'],
    'VUE-05': ['正确版或修复后写入旧结果、停用泄漏、失败丢稿、无法局部重试或缺少操作证据'],
    'VUE-04': ['正确版改写 prop、用 any 绕过检查、事件含混、把传送当安全隔离、缺少载荷或焦点实测'],
    'VUE-03': ['正确版使用索引 key、模板求值有副作用、缺少键盘、录像时间码或实际载荷'],
    'VUE-02': ['只交截图、仅靠试错、用 watch 同步副本或缺少故障证据'],
  };
  const practiceReferences = publishedAssessmentProfile(point.code)
    ? references.filter(item => !excludedStageHeadings(point.code, 'FIRST').includes(item.title))
    : references;
  const practiceSourceNames = practiceReferences.map(item => `《${item.title}》`).join('、');
  const label = point.code === 'JS-06' ? '模块工程验证' : ({
    THEORY_ONLY: '站内案例辨析', EXAMPLE_DRIVEN: '站内最小示例', CODING: '站内编码验证',
    DEBUGGING: '站内故障诊断', TOOL_OPERATION: '站内工具操作', DESIGN_CASE: '站内方案取舍',
  } as const)[profile];
  const outputByProfile: Record<PracticeProfile, string[]> = {
    THEORY_ONLY: ['题 3 结论与推导链', '固定条件下的预期和实际结论', '题 4 的异常假设、证伪和资料定位'],
    EXAMPLE_DRIVEN: ['题 3 的可复现最小示例', '固定输入、预期和实际结果', '题 4 的异常复现、根因或排除证据'],
    CODING: ['题 3 的可执行实现', '固定输入、预期、实际输出与断言', '题 4 的异常、根因、修复和回归证据'],
    DEBUGGING: ['题 3 复现基线', '题 4 的假设、证伪、根因、修复和回归', '固定输入、预期与实际现象'],
    TOOL_OPERATION: ['题 3 的命令、配置或操作产物', '环境、固定输入、预期与实际结果', '题 4 的异常处理和验证证据'],
    DESIGN_CASE: ['题 3 的方案产出', '固定场景、约束与候选方案取舍', '题 4 的异常假设、证伪与验证证据'],
  };
  const verificationChecklist = [
    '首考题 3 和首考题 4 原文均已绑定到本练习',
    '提交模板的每个固定栏目都已填写',
    '固定输入、预期、实际和验证证据均可定位',
    ...(runsReactForm
      ? ['在 React 工程实际运行组件，提交状态图、源码、逐步更新记录及三组 DOM/提交载荷断言',
        '题 4 的两项独立故障均有复现、三项候选的源代码证据、最小修复及回归']
      : componentOutputs[point.code] ?? practiceEvidenceRequirements(practiceProfile)),
    ...(isCode && !usesProjectCode(point.code) ? ['代码包含固定输入、expected、actual 与 console.assert，并已成功执行'] : []),
  ];
  activities.push({
    id: practiceActivityId(point.code), type: profile === 'THEORY_ONLY' ? 'CASE_STUDY' : 'GUIDED_PRACTICE', label,
    minutes: point.practiceMinutes + (profile === 'THEORY_ONLY' ? 0 : point.projectMinutes), optional: true,
    task: strictTasks.minimumOutput,
    input: `首考题 3（最小产出）原文：${strictTasks.minimumOutput}\n\n首考题 4（受限排错）原文：${strictTasks.constrainedDebugging}\n\n仅可依据 ${practiceSourceNames} 和本点通过标准完成；不得用通用 PASS/CONTROLLED 模板替换题目给定的输入、预期或异常。`,
    outputRequirements: runsReactForm
      ? ['状态图与可运行的 React 表单源码', '按操作顺序记录三组 DOM 与提交载荷断言及更新记录', '题 4 的两项独立失败、三个候选的证伪和最小修复回归']
      : componentOutputs[point.code] ?? outputByProfile[practiceProfile],
    completionCriteria: verificationChecklist,
    deliveryMode: 'WORKSPACE', workspaceMode: isCode ? 'CODE' : 'TEXT', language: point.code === 'WEB-01' ? null : isCode ? (runsComponent || point.code.startsWith('TS-') ? 'typescript' : 'javascript') : null,
    starterCode: point.code === 'JS-07' ? '// 从《在同一次运行中分开核对三个故障》开始，补齐异常、异步与属性对照，保留 fixedInput、expected、actual 和两条自检。' : point.code === 'JS-02' ? '// 粘贴《追踪五次调用和一次派发》的完整代码，保留 fixedInput、expected、actual 和 contract-normal、contract-boundary 两条断言。' : point.code === 'JS-06' ? null : point.code === 'JS-03' ? '// 先写原始预测，再粘贴《从共享对象到独立快照》的完整代码，保留 fixedInput、expected、actual 和两条断言。' : point.code === 'JS-01' ? '// 用《等三个回调到齐再核对》的完整 JavaScript 替换此行，保留 await experiment()、fixedInput、expected、actual 和 contract-normal、contract-boundary 两条断言。' : point.code === 'WEB-01' ? '<!-- 粘贴可独立运行的原生 HTML，另附键盘与树快照记录。 -->' : point.code === 'VUE-03' ? '// 在 Vue 工程运行 App.vue，粘贴源码并在验证记录附上键盘、焦点与提交日志。' : runsReactForm
      ? '// 在真实 React 工程运行 TSX；在这里粘贴组件源码，并在练习说明中记录题 3 的 DOM、载荷断言和题 4 的独立故障证据。'
      : point.code === 'REACT-04' ? '// 在 React 工程运行房间实验，将源码和逐轮日志附到答卷。' : isCode ? strictPracticeStarterCode(point, strictTasks.minimumOutput, strictTasks.constrainedDebugging) : null,
    submissionTemplate: practiceSubmissionTemplate(practiceProfile), materialReferences: practiceReferences,
    failureFixture: strictTasks.constrainedDebugging,
    verificationChecklist,
    vetoItems: [...(componentVeto[point.code] ?? []), '未保留首考题 3 的具体产出或首考题 4 的受限排错证据', '以资料外经验、空泛描述或预设 PASS/CONTROLLED 状态替代题目要求'],
  });
  return activities;
}

function strictPracticeStarterCode(
  point: Pick<KnowledgePointDetail, 'code' | 'title'>,
  minimumOutput: string,
  constrainedDebugging: string,
) {
  return `// ${point.code} ${point.title}\n// 首考题 3 原文：${minimumOutput}\n// 首考题 4 原文：${constrainedDebugging}\n// 把题目给定的具体 fixture 写入 fixedInput；不要把预期替换成通用 PASS/CONTROLLED。\nconst fixedInput = Object.freeze({ /* 填写首考题 3 的固定输入 */ });\nconst expected = Object.freeze({ /* 填写题目要求的具体预期 */ });\n\nfunction solve(input) {\n  // 根据学习资料实现首考题 3。\n  throw new Error('TODO');\n}\n\nlet actual;\ntry {\n  actual = solve(fixedInput);\n  console.log({ fixedInput, expected, actual });\n  console.assert(JSON.stringify(actual) === JSON.stringify(expected), '实际输出与首考题 3 的具体预期不一致');\n} catch (error) {\n  console.error({ fixedInput, expected, error: String(error) });\n  throw error;\n}\n`;
}

/** 兼容旧推荐 DTO；下一步与空态完全委托统一学习规划。 */
export async function getKnowledgeRecommendation(): Promise<KnowledgeRecommendation> {
  const route = getLearningRoute();
  const { items } = await getKnowledgePoints({});
  const point = items.find(item => item.code === route.next?.code) ?? null;
  return { route, action: route.next?.kind === 'CONTINUE' ? 'CONTINUE' : point ? 'LEARN' : 'COMPLETE',
    readiness: point ? 'READY' : ['AUDITED_CHAIN_COMPLETE', 'NO_RECOMMENDATION'].includes(route.outcome) ? 'COMPLETE' : 'BLOCKED',
    reason: ROUTE_OUTCOME_TEXT[route.outcome], point, blockers: [], prerequisiteProgress: { mastered: 0, total: 0 }, routePosition: null };

}

/**
 * 更新知识点摘要
 */
export async function updateKnowledgePointSummary(
  code: string,
  summary: string
): Promise<{ success: boolean; updatedAt: string }> {
  const now = new Date().toISOString();
  try {
    savePointNote(code, summary);
    return { success: true, updatedAt: now };
  } catch (error) {
    if (error instanceof Error && error.message.includes('不存在')) return { success: false, updatedAt: now };
    throw error;
  }
}

/**
 * 自评掌握命令（状态机）
 * 
 * 业务规则：
 * - 只有 NOT_STARTED 或 LEARNING 状态才能自评掌握
 * - 自评掌握后进入 SELF_MASTERED 状态
 * - 必须提供摘要或证据
 */
export async function selfMasterKnowledgePoint(
  code: string,
  summary: string
): Promise<{
  success: boolean;
  previousStatus: string;
  newStatus: string;
  selfMasteredAt: string;
}> {
  // 获取当前知识点
  const point = await getKnowledgePointByCode(code);
  
  if (!point) {
    throw new Error(`知识点不存在: ${code}`);
  }
  
  // 验证状态转换（状态机）
  const allowedStatuses = ['NOT_STARTED', 'LEARNING'];
  if (!allowedStatuses.includes(point.status)) {
    throw new Error(`当前状态不允许自评掌握: ${point.status}`);
  }
  
  // 验证摘要不为空
  if (!summary || summary.trim().length === 0) {
    throw new Error('自评掌握必须提供摘要');
  }
  
  // 更新状态和摘要
  const now = new Date().toISOString();
  const previousStatus = point.status;
  const newStatus = 'SELF_MASTERED' as const;
  
  db.transaction((tx) => {
    tx
      .update(knowledgePoints)
      .set({
        summary,
        status: newStatus,
        selfMasteredAt: now,
        updatedAt: now,
      })
      .where(eq(knowledgePoints.code, code))
      .run();

    tx.insert(masteryEvents).values({
      id: randomUUID(),
      knowledgePointCode: code,
      action: 'selfMastery',
      fromStatus: point.status,
      toStatus: newStatus,
      evidenceSummary: summary.trim().slice(0, 500),
      createdAt: now,
    }).run();
  });
  
  return {
    success: true,
    previousStatus,
    newStatus,
    selfMasteredAt: now,
  };
}
