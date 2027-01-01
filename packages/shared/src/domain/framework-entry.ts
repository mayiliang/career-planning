/** 两个框架入口的已审读合同；不表示必须同时学习两个框架。 */
export const FRAMEWORK_ENTRY_VERSION = 'framework-entry-v2';
export const FRAMEWORK_ENTRY_NODES = [
  { code: 'REACT-01', guide: 'react-01-render-purity-state-snapshot.md', anchor: 'react-01', prerequisites: ["JS-01", "JS-03", "WEB-01"] },
  { code: 'VUE-01', guide: 'vue-01-vite-sfc-project-structure.md', anchor: 'vue-01', prerequisites: ["WEB-01"] },
 ] as const;
export function frameworkEntry(code: string) { return FRAMEWORK_ENTRY_NODES.find(node => node.code === code); }
export const REACT03_ASSESSMENT_VERSION = 'react03-form-v1';
export const REACT04_ASSESSMENT_VERSION = 'react04-room-v1';
export function usesReactComponentEvidence(code: string) {
  return code === 'REACT-03' || code === 'REACT-04';
}
export const VUE02_ASSESSMENT_VERSION = 'vue02-filter-v1';
export const VUE03_ASSESSMENT_VERSION = 'vue03-editor-v1';
export const VUE04_ASSESSMENT_VERSION = 'vue04-contract-v1';
export const VUE05_ASSESSMENT_VERSION = 'vue05-recovery-v1';
export const WEB01_ASSESSMENT_VERSION = 'web01-name-v1';
export function usesComponentCode(code: string) {
  return code === 'WEB-01' || code === 'VUE-03' || usesReactComponentEvidence(code);
}
export const JS07_ASSESSMENT_VERSION = 'js07-iteration-v1';
export const JS06_ASSESSMENT_VERSION = 'js06-modules-v1';
/** 在外部工程运行，提交分文件源码与文本证据。 */
export function usesProjectCode(code: string) {
  return code === 'JS-06' || usesComponentCode(code);
}
export function componentProfile(code: string) {
  if (code === 'VUE-04') return 'DESIGN_CASE';
  return code === 'VUE-02' || code === 'VUE-05' ? 'DEBUGGING' : usesComponentCode(code) ? 'CODING' : null;
}
export const JS03_ASSESSMENT_VERSION = 'js03-graph-v1';
export function usesPublishedWorker(code: string) {
  return code === 'JS-07' || code === 'JS-02' || code === 'JS-01' || code === 'JS-03';
}
export const JS02_ASSESSMENT_VERSION = 'js02-receiver-v1';
export const JS01_ASSESSMENT_VERSION = 'js01-binding-v1';
// 固定题型和分阶段评分也用于站内 JavaScript，不决定执行环境。
export function publishedAssessmentProfile(code: string) {
  return code === 'JS-06' || usesPublishedWorker(code) ? 'CODING' : componentProfile(code);
}
export function assessmentContractVersion(code: string) {
  if (code === 'JS-07') return JS07_ASSESSMENT_VERSION;
  if (code === 'JS-06') return JS06_ASSESSMENT_VERSION;
  if (code === 'JS-02') return JS02_ASSESSMENT_VERSION;
  if (code === 'JS-03') return JS03_ASSESSMENT_VERSION;
  if (code === 'JS-01') return JS01_ASSESSMENT_VERSION;
  if (code === 'WEB-01') return WEB01_ASSESSMENT_VERSION;
  if (code === 'VUE-05') return VUE05_ASSESSMENT_VERSION;
  if (code === 'VUE-04') return VUE04_ASSESSMENT_VERSION;
  if (code === 'VUE-03') return VUE03_ASSESSMENT_VERSION;
  if (code === 'VUE-02') return VUE02_ASSESSMENT_VERSION;
  if (code === 'REACT-04') return REACT04_ASSESSMENT_VERSION;
  if (code === 'REACT-03') return REACT03_ASSESSMENT_VERSION;
  return code === 'REACT-02' ? 'framework-foundation-v1' : frameworkEntry(code) ? FRAMEWORK_ENTRY_VERSION : ['JS-04', 'JS-05'].includes(code) ? 'async-v2' : null;
}

export const FRAMEWORK_PREREQUISITE_REASONS: Readonly<Record<string, string>> = {
  'JS-01': '闭包与局部绑定：解释回调为何保留创建时的状态。',
  'JS-03': '对象共享与不可变更新：识别渲染修改输入造成的污染。',
  'JS-06': '模块导入与求值：追踪入口、组件和共享模块的关系。',
  'WEB-01': 'HTML、按钮和挂载容器：读懂最终页面与用户事件。',
};

/** 曾使用未版本化练习的基础节点是历史事实，不随发布名单变化。 */
export const FOUNDATION_HISTORY_CODES = ['JS-01', 'JS-02', 'JS-03', 'JS-06', 'WEB-01', 'REACT-02', 'REACT-03', 'REACT-04', 'VUE-02', 'VUE-03', 'VUE-04', 'VUE-05'];
export function practiceRecordVersion(code: string, activityId: string): string | null {
  if (activityId === 'foundation-structure-draft') return 'framework-foundation-draft';
  if (activityId.startsWith('strict-practice@')) return activityId.slice('strict-practice@'.length);
  if (activityId !== 'strict-practice') return null;
  if (code === 'JS-07') return 'js07-legacy';
  if (FOUNDATION_HISTORY_CODES.includes(code)) return 'framework-foundation-legacy';
  return frameworkEntry(code) ? 'framework-entry-v1' : ['JS-04', 'JS-05'].includes(code) ? 'async-v1' : null;
}
