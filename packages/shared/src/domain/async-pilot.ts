import { unreadJS04Readings } from './async-pilot-nodes.js';
export * from './async-pilot-nodes.js';
import { ASSESSMENT_PENDING, AUDITED_PREREQUISITES, type RouteState } from './learning-route.js';
import { assessmentContractVersion } from './framework-entry.js';
/** 异步链试点的唯一导航与前置定义。短文没有知识点身份。 */
export const ASYNC_PILOT_VERSION = 'async-v2';
export function practiceActivityId(code: string) { return ASSESSMENT_PENDING[code] ? 'foundation-structure-draft' : assessmentContractVersion(code) ? `strict-practice@${assessmentContractVersion(code)}` : 'strict-practice'; }
export type PilotState = RouteState;

/** 只解释当前课程。既不选择个人下一步，也不从阅读顺序推断学习状态。 */
export function planAsyncPilot(states: ReadonlyMap<string, PilotState>, read: ReadonlySet<string>, current?: string) {
  const target = current === 'JS-05' ? current : 'JS-04';
  const foundations: string[] = [];
  const unknown: string[] = [];
  let needsJS04 = false;
  function visit(code: string) {
    const state = states.get(code);
    if (!state) unknown.push(code);
    else if (state !== 'LEARNED') {
      if (code === 'JS-04') needsJS04 = true;
      AUDITED_PREREQUISITES[code]?.forEach(visit);
      if (code !== target) foundations.push(code);
    }
  }
  visit(target);
  return {
    target, foundations, unknown,
    readings: needsJS04 ? unreadJS04Readings(read) : [],
  };
}
