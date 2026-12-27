import { expect, it } from 'vitest';
import { planLearningRoute, type RouteState } from './learning-route.js';

it.each([
  { read: [], hints: ['PREJS-04', 'PREJS-07'] },
  { read: ['PREJS-04'], hints: ['PREJS-07'] },
  { read: ['PREJS-07'], hints: ['PREJS-04'] },
  { read: ['PREJS-04', 'PREJS-07'], hints: [] },
])('阅读完成 $read 只过滤可选短文，保留焦点和硬前置', ({ read, hints }) => {
  for (const state of ['NOT_STARTED', 'DEFERRED', undefined] as const) {
    const states = new Map<string, RouteState>([['JS-04', 'LEARNING']]);
    if (state) states.set('JS-01', state);
    const route = planLearningRoute({ states, currentFocusCode: 'JS-04', frameworkChoice: 'UNDECIDED',
      preferenceRevision: 3, readingStates: new Set(read) });
    expect(route.next).toEqual({ code: 'JS-04', kind: 'CONTINUE' });
    expect(route.current?.blockers).toEqual(route.blockers);
    expect(route.blockers[0]).toMatchObject({ code: 'JS-01', kind: 'POINT', state: state ?? 'MISSING' });
    expect(route.blockers.slice(1).map(item => [item.kind, item.code])).toEqual(hints.map(code => ['READING', code]));
  }
});
