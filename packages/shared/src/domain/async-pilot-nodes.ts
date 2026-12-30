export type PilotNode = {
  code: string; title: string; kind: 'POINT' | 'READING'; guide: string; anchor: string;
  /** 讲义的直接概念链接，含可略读的资料。 */
  prerequisites: readonly string[]; reason: string;
};
export const ASYNC_PILOT_NODES: readonly PilotNode[] = [
  { code: 'PREJS-04', title: '定时器、事件与稍后执行的回调', kind: 'READING', guide: 'javascript-scheduled-callbacks.md', anchor: 'prejs-04', prerequisites: [], reason: '区分登记回调和实际执行回调的时机。' },
  { code: 'JS-01', title: '作用域与闭包', kind: 'POINT', guide: 'js-01-execution-context-scope-closure.md', anchor: 'js-01', prerequisites: [], reason: '异步回调仍按普通函数规则查找变量。' },
  { code: 'PREJS-07', title: 'Promise 与 await 入门', kind: 'READING', guide: 'javascript-promises-and-cancellation.md', anchor: 'prejs-07', prerequisites: ['PREJS-04'], reason: '看懂 Promise 表示什么，学会用 await 等待结果。' },
  { code: 'JS-04', title: 'Promise 与事件循环', kind: 'POINT', guide: 'js-04-async-promise-browser-event-loop.md', anchor: 'js-04', prerequisites: ['JS-01', 'PREJS-07'], reason: '理解结果链、执行顺序、启动与等待。' },
  { code: 'JS-05', title: '异步错误与控制流', kind: 'POINT', guide: 'js-05-promise-errors-async-control-flow.md', anchor: 'js-05', prerequisites: ['JS-04'], reason: '在启动与等待之上学习错误、取消、清理和旧结果。' },
];
export const ASYNC_PILOT_CHAIN = ['PREJS-04', 'PREJS-07', 'JS-04', 'JS-05'] as const;
export function pilotNode(code: string) { return ASYNC_PILOT_NODES.find(node => node.code === code); }
export function pilotMaterialHref(node: PilotNode) { return `/knowledge/materials/${node.guide}/${node.anchor}`; }
export const JS04_READINGS = ASYNC_PILOT_NODES.filter(node => node.kind === 'READING');
export function unreadJS04Readings(read?: ReadonlySet<string>) {
  return JS04_READINGS.filter(node => !read?.has(node.code));
}
