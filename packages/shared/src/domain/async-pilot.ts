import { pilotNode } from './async-pilot-nodes.js';
export * from './async-pilot-nodes.js';
import { ASSESSMENT_PENDING } from './learning-route.js';
import { assessmentContractVersion } from './framework-entry.js';
/** 异步链试点的唯一导航与前置定义。短文没有知识点身份。 */
export const ASYNC_PILOT_VERSION = 'async-v2';
export function practiceActivityId(code: string) { return ASSESSMENT_PENDING[code] ? 'foundation-structure-draft' : assessmentContractVersion(code) ? `strict-practice@${assessmentContractVersion(code)}` : 'strict-practice'; }
export type PilotState = 'NOT_STARTED' | 'LEARNING' | 'LEARNED' | 'DEFERRED';

/** 只返回建议，不写状态；已学完的点不再递归要求补读其基础。 */
export function planAsyncPilot(states: ReadonlyMap<string, PilotState>, read: ReadonlySet<string>, current?: string) {
  const target = current && ['JS-04', 'JS-05'].includes(current) && states.get(current) !== 'LEARNED'
    ? current : ['JS-04', 'JS-05'].find(code => states.get(code) !== 'LEARNED');
  if (!target) return { target: null, prerequisites: [], reason: '异步链已学完，可按需要回看或验证掌握程度。' };
  const pending: string[] = [];
  function visit(code: string) {
    const node = pilotNode(code)!;
    if (node.kind === 'POINT' ? states.get(code) === 'LEARNED' : read.has(code)) return;
    node.prerequisites.forEach(visit);
    if (code !== target && !pending.includes(code)) pending.push(code);
  }
  visit(target);
  const deferred = [target, ...pending].filter(code => states.get(code) === 'DEFERRED');
  return {
    target, prerequisites: pending,
    reason: deferred.length ? `${deferred.join('、')} 已暂缓；依赖仍未满足，可查看基础或自行恢复，系统保留你的选择。`
      : pending.length ? `学习 ${target} 前建议补齐下列基础；阅读记录只表示查阅情况，不等于掌握。`
        : states.get(target) === 'LEARNING' ? `继续正在学习的 ${target}；当前学习点由你决定。`
          : `${target} 的已记录前置已满足，可进入本篇；熟悉的内容无需重学。`,
  };
}
