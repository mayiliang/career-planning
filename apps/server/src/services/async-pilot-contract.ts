import { publishedAssessmentProfile, assessmentContractVersion, FOUNDATION_HISTORY_CODES, frameworkEntry } from '@career-atlas/shared';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { projectRoot } from '../config/index.js';
import type { buildAsyncPilotContext } from './async-pilot-context.js';

/** M1–M3 使用首考标准，保留复测句之后的否决项和评估边界。 */
export function firstAssessmentPassCriteria(code: string, passCriteria: string): string {
  if (publishedAssessmentProfile(code)) {
    return passCriteria.replace(/复测[：:][^。]*。/, '').replace(/复测否决项[：:][^。]*。/, '');
  }
  return code === 'REACT-02' ? passCriteria.replace(/；复测[^。]*。/, '。') : passCriteria;
}

export function practicePassCriteria(code: string, passCriteria: string): string {
  if (code === 'JS-07') return '只评题 3、4。逐步对照源码与客户端输出，核对请求与交付顺序、游标身份、原错误、关闭通知、同一借用的归还记录和池状态、取消时工作与提交、监听清理及代理描述符。故障版保留原始失败。练习否决项：修复后仍预取、重复归还、吞错、迟到写入或误判固定属性，缺反证、组合回归或只有预写日志。';
  if (code === 'JS-06') return '只评题 3、4。核对按相对路径标记的浏览器与 Node 源码、依赖图、循环初始化失败和修复、实时绑定与快照、顶层等待、动态导入拒绝和 DOM 降级、资源清理及包公开表面。三项候选逐项留支持或排除证据，单项修复后再做组合回归。练习否决项：延时或全局变量掩盖循环、吞拒绝、绕过包导出、只交草稿或缺实际记录。故障版的报错是复现证据。不得声称看过未提供的截图、录像或运行记录。';
  if (code === 'JS-02') return '只评题 3、4。核对五次调用的身份与结果、原型图和 getter、绑定监听读 Ada 与移除、普通简化 bind、简化 new 四类返回及原生绑定构造。练习否决项：遗漏脱离异常、三项反证或组合回归，混淆监听与独立调用。客户端结果不可信，须与源码逐行核对。';
  if (code === 'JS-03') return '只评题 3、4。原始预测至少 13/15，核对错项解释。另查 Date 时间、Map 的 x 为数字 1、Set 成员、循环与共享、函数拒绝、A 更新与 B 独立排错、数组值与身份。练习否决项：用运行结果代替预测、JSON 通用深拷贝、缺 A/B 隔离、无环对照或组合修复回归。客户端输出不可信，逐项与源码核对。';
  if (code === 'JS-01') return '只评题 3、4。核对站内 JavaScript 三次交付、原版 [3,3,3] 与保留 var 的参数修复 [0,1,2]、作用域图、逐步读数与通知、撤销和取消后的派发。三项反证及组合回归可复核。练习否决项：只改声明、未解释捕获、全局泄漏、缺原始观察或修复与清理证据。客户端输出只供核对。';
  if (code === 'WEB-01') return '只评题 3、4。核对原生 HTML、键盘步骤或录像的文字记录、实际 DOM、树快照摘录、提交键值、焦点与草稿。三项故障分别证伪，组合版逐步回归。练习否决项：只有鼠标操作、缺树证据、正确版或修复后名称、描述或归焦错误。不得声称看过未传入的录像或树快照。';
  if (code === 'VUE-05') return '只评题 3、4。核对六步写入和 DOM、协作与卸载、停用及淘汰、报表局部恢复和键盘焦点、两组采样及业务结果。三个故障与四候选须有原始证据、最小修改和组合回归。允许收到旧响应和故障版错写，耗时不设阈值。练习否决项：正确版或修复后旧结果写入、资源泄漏、丢稿、无法局部重试或缺实测。';
  if (code === 'VUE-04') return '只评题 3、4。对照设计与 Vue 源码、类型诊断、同步更新和拒绝、插槽替换、监听次数、备注保存与取消、日期三路提交及模态焦点。六例分别修复，四候选有证据，组合故障分步复验。练习否决项：正确版改写 prop、用 any 绕过检查、事件含混、把传送当安全隔离、仅凭截图或缺实际载荷与焦点。';
  if (code === 'VUE-03') return '只评题 3、4。原序过滤、恢复和删除回退有键盘路径与节点断言，选词零提交，四字段逐次核对值、类型与次数。四种故障各三项假设、两项反证、最小修复与回归。练习否决项：正确版使用索引 key、模板求值有副作用、缺少键盘、录像时间码或实际载荷。录像由人工回放，模型不得声称看过录像或凭文件名、源码关键词确认行为。';
  if (code === 'VUE-02') return '只评题 3、4。十项预测的输出与原因至少 9/10，组件源码、四步触发日志、状态表和 DOM 断言（3/90、2/65、1/35、0/0）、实例 ID 与身份均可核对。每种故障各交三项假设、两项反证、根因、最小修复和回归，分别检查长度、源顺序、代理和副本。练习否决项：只交截图、仅靠试错、用 watch 同步副本或缺少故障证据。';
  if (code !== 'REACT-04') return firstAssessmentPassCriteria(code, passCriteria);
  return [
    '仅评估本地测试服务的题 3、4。资料机制映射应将所用小节与操作和断言对应。',
    '题 3 的同步 Hook、实验源码、时序图、逐轮日志和 DOM 快照可复核。卸载后 A 旧消息送达但未调用 setter，B 仍挂载时交付 A 后 B 保持就绪。',
    '八项按渲染、事件、外部同步归类，移除至少一个纯计算 Effect 并验证移除前后的展示。',
    '题 4 固定错误版在卸载后写入、挂载时覆盖 B 均为排错证据。用源码与逐轮日志在四个候选中证伪至少两项，说明根因与最小修复，A→B、卸载、B 立即失败三组回归通过。',
    '练习否决项包括关闭依赖检查、仅交最终截图、缺少挂载期间交付或候选证伪。卸载后写入的否决仅适用于题 3 正确实现和题 4 修复结果。',
  ].join('');
}

export function componentRetestPassCriteria(passCriteria: string): string {
  return passCriteria.replace(/^.*?[；。]\s*(?=复测[：:])/s, '').replace(/首考否决项[：:][^。]*。/, '');
}

export function legacyAsyncContract(code: string): string | null {
  if (!assessmentContractVersion(code)) return null;
  const archive = code === 'JS-07' ? 'js07-legacy' : FOUNDATION_HISTORY_CODES.includes(code) ? 'framework-foundation-legacy'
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
