import { usesReactComponentEvidence, assessmentContractVersion, FOUNDATION_HISTORY_CODES, frameworkEntry } from '@career-atlas/shared';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { projectRoot } from '../config/index.js';
import type { buildAsyncPilotContext } from './async-pilot-context.js';

/** 首考练习与 M1–M3 共用本点标准，保留复测句之后的否决项和评估边界。 */
export function firstAssessmentPassCriteria(code: string, passCriteria: string): string {
  if (usesReactComponentEvidence(code)) {
    return passCriteria.replace(/复测[：:][^。]*。/, '').replace(/复测否决项[：:][^。]*。/, '');
  }
  return code === 'REACT-02' ? passCriteria.replace(/；复测[^。]*。/, '。') : passCriteria;
}

export function componentRetestPassCriteria(passCriteria: string): string {
  return passCriteria.replace(/^.*?[；。]\s*(?=复测[：:])/s, '').replace(/首考否决项[：:][^。]*。/, '');
}

export function legacyAsyncContract(code: string): string | null {
  if (!assessmentContractVersion(code)) return null;
  const archive = FOUNDATION_HISTORY_CODES.includes(code) ? 'framework-foundation-legacy'
    : frameworkEntry(code) ? 'framework-entry-v1' : 'async-v1';
  const contracts = JSON.parse(readFileSync(resolve(projectRoot, `docs/knowledge/assessment-contracts/${archive}.json`), 'utf8')) as Record<string, string>;
  return contracts[code] ?? null;
}
export type AsyncContractSnapshot = {
  assessmentSpecMd: string; passCriteriaMd: string; studyMaterialMd: string;
  gradingSpecMd?: string; gradingPassCriteriaMd?: string; gradingStudyMaterialMd?: string;
  materialContext: NonNullable<ReturnType<typeof buildAsyncPilotContext>>;
};
/** 旧挑战只看旧题源；不拿新合同、当前讲义补写历史证据。 */
export function asyncGradingSources(code: string, questions: Array<{ questionContent: string }>) {
  if (!assessmentContractVersion(code)) return null;
  const parsed = questions.map(q => JSON.parse(q.questionContent) as { contractVersion?: string; contractSnapshot?: AsyncContractSnapshot });
  const snapshot = parsed.find(q => q.contractSnapshot)?.contractSnapshot;
  if (snapshot) {
    if (!snapshot.materialContext.complete) throw new Error('挑战保存的机制依据不足，不能进行语义评分。');
    return { rubric: snapshot.gradingSpecMd ?? snapshot.assessmentSpecMd, passCriteria: snapshot.gradingPassCriteriaMd ?? snapshot.passCriteriaMd,
      studyMaterial: `${snapshot.gradingStudyMaterialMd ?? snapshot.studyMaterialMd}\n\n创建挑战时保存的完整机制段落：\n${snapshot.materialContext.sections.map(s => `【${s.source}】\n${s.content}`).join('\n\n')}` };
  }
  if (parsed.some(q => q.contractVersion === assessmentContractVersion(code))) throw new Error('新版挑战缺少创建时的合同快照，不能用当前内容替代。');
  const legacy = legacyAsyncContract(code)!;
  const field = (name: string) => legacy.split(`- ${name}：`)[1]?.split('\n')[0] ?? '';
  return { rubric: field('严格考核'), passCriteria: field('通过标准'), studyMaterial: `${field('学习资料')}\n历史合同：仅使用已保存题目中的 sourceBasis；不加载更新后的讲义。旧题的已记录歧义应人工复核，不按新版重新解释。` };
}
