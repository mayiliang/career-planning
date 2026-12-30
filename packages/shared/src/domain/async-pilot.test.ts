import { describe, expect, it } from 'vitest';
import { ASYNC_PILOT_NODES, planAsyncPilot, type PilotState } from './async-pilot.js';
import { planLearningRoute } from './learning-route.js';

const state = (values: Record<string, PilotState>) => new Map(Object.entries(values));
describe('异步课程只解释当前页', () => {
  it('阅读辅助没有知识点完成状态', () => {
    expect(ASYNC_PILOT_NODES.filter(n => n.kind === 'POINT').map(n => n.code)).toEqual(['JS-01', 'JS-04', 'JS-05']);
  });
  it.each([
    [[], ['PREJS-04', 'PREJS-07']], [['PREJS-04'], ['PREJS-07']],
    [['PREJS-07'], ['PREJS-04']], [['PREJS-04', 'PREJS-07'], []],
  ])('逐篇核对已读 %j 与个人路线', (done, expected) => {
    const states = state({ 'JS-01': 'LEARNED', 'JS-04': 'LEARNING' });
    const readingStates = new Set(done);
    const local = planAsyncPilot(states, readingStates, 'JS-04');
    const personal = planLearningRoute({ states, readingStates, currentFocusCode: 'JS-04', frameworkChoice: 'NONE', preferenceRevision: 1 });
    expect(local.foundations).toEqual([]);
    expect(local.readings.map(n => n.code)).toEqual(expected);
    expect(personal.blockers.map(n => n.code)).toEqual(expected);
    expect(personal.next).toEqual({ code: 'JS-04', kind: 'CONTINUE' });
  });
  it.each(['DEFERRED', 'NOT_STARTED', 'LEARNING'] as const)('递归查阅保留 %s', status => {
    const states = state({ 'JS-01': status, 'JS-04': status, 'JS-05': 'LEARNING' });
    const before = [...states];
    const result = planAsyncPilot(states, new Set(['PREJS-07']), 'JS-05');
    expect(result).toMatchObject({ target: 'JS-05', foundations: ['JS-01', 'JS-04'], readings: [{ code: 'PREJS-04' }] });
    expect([...states]).toEqual(before);
  });
  it('缺失的知识点状态不能推断', () => {
    expect(planAsyncPilot(state({ 'JS-04': 'LEARNING' }), new Set()).unknown).toEqual(['JS-01']);
    expect(planAsyncPilot(state({}), new Set())).toMatchObject({ unknown: ['JS-04'], readings: [] });
  });
  it.each(['LEARNED', 'LEARNING'] as const)('JS-05 为 %s 时不追溯已学的 JS-04', status => {
    const states = state({ 'JS-04': 'LEARNED', 'JS-05': status });
    expect(planAsyncPilot(states, new Set(), 'JS-05')).toEqual({ target: 'JS-05', foundations: [], unknown: [], readings: [] });
    expect(planAsyncPilot(states, new Set(), 'JS-04').target).toBe('JS-04');
  });
});
