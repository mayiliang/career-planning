import { getEventListeners } from 'node:events';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { readB01Examples } from '../apps/web/scripts/learning-material-examples.mjs';

const examples = (await readB01Examples()).filter(({ id }) => id.startsWith('js07-'));
function run(id, extra = '', error) {
  const { code, expected } = examples.find(item => item.id === 'js07-' + id);
  const lines = [];
  const context = { console: { log: (...args) => lines.push(args.join(' ')) } };
  const execute = () => runInNewContext('"use strict";\n' + code + '\n' + extra, context, { timeout: 1000 });
  if (error) assert.throws(execute, error);
  else execute();
  assert.deepEqual(lines.splice(0, expected.length), expected);
  return lines;
}

assert.deepEqual(run('iterator', 'console.log(alternate(true), alternate(false))'), ['2,3,4,完 2,2,3,3']);
assert.deepEqual(run('next-error', `
  for (const mode of ['失败', '重复']) {
    for (const repair of [true, false, true]) inspect(mode, repair);
  }
`), [
  '打开 取1 用1 用2 取2 读错 释放 读取失败 0 1 1',
  '打开 取1 用1 用2 取2 读错 读取失败 0 0 0',
  '打开 取1 用1 用2 取2 读错 释放 读取失败 0 1 1',
  '打开 取1 用1 用2 return 释放 return 2 1 1',
  '打开 取1 用1 用2 return 释放 return 释放 2 2 2',
  '打开 取1 用1 用2 return 释放 return 2 1 1',
]);
assert.deepEqual(run('pages', "run('停止', true)", /多读或漏读/),
  ['打开 取1 取2 交1 用1 用2 return 释放 1,2 1 1']);
assert.deepEqual(run('pages', "for (const mode of ['读完','停止','处理','手动','注入']) run(mode)"), [
  '打开 取1 交1 用1 用2 取2 交2 用3 用4 释放 1,2 0 1',
  '打开 取1 交1 用1 用2 return 释放 1 1 1',
  '打开 取1 交1 用1 用2 return 释放 处理失败 1 1 1',
  '打开 取1 交1 用1 用2 return 释放 return 1 2 1',
  '打开 取1 交1 用1 用2 throw 释放 stop 1 0 1',
]);
assert.deepEqual(run('reuse', 'console.log(cursor.next().done, open().next().value.join())'), ['取1', 'true 1,2']);
assert.deepEqual(run('throw', 'events.length = 0; console.log(read().return().done, events.length)'), ['true 0']);
console.log('JS-07 独立游标、分页、六条结束路径与三种故障恢复通过');

// 从讲义本身运行，额外读取真实监听器和等待期间的状态，不靠成功日志推断。
const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
async function replay(id, change = source => source) {
  const example = examples.find(item => item.id === 'js07-' + id);
  const lines = [];
  await new AsyncFunction('console', change(example.code))({ log: (...args) => lines.push(args.join(' ')) });
  return { lines, expected: example.expected };
}
for (const id of ['async', 'one-page', 'page-close', 'cancellation', 'pending']) {
  const { lines, expected } = await replay(id);
  assert.deepEqual(lines, expected);
  if (id !== 'page-close') continue;
  const paths = [
    ['12', '1234', 0, '循环后'], ['1', '12', 1, '循环后'], ['1', '12', 1, '处理失败'],
    ['12', '12', 0, '读取失败'], ['1', '12', 1, '结束true'],
  ];
  assert.deepEqual(lines.map(line => {
    const events = line.split(' ');
    assert.deepEqual(events.slice(-4, -2), ['清理开始', '清理结束']);
    assert.equal(events.at(-1), '1');
    return ['取', '交'].map(op => events.filter(e => e.startsWith(op)).map(e => e.slice(1).replace(',', '')).join(''))
      .concat([events.filter(e => e === '请关').length, events.at(-2)]);
  }), paths);
}
const pending = examples.find(item => item.id === 'js07-pending').code.split('for (const mode of')[0];
async function probe(mode, source = pending) {
  const controller = new AbortController();
  const states = [];
  const observe = (point, active, pool) => states.push([point, active, pool.length, getEventListeners(controller.signal, 'abort').length]);
  const instrumented = source.replace('new AbortController()', 'control')
    .replace('await started;', "await started; observe('开始', active, pool);")
    .replaceAll("log.push('在读' + active);", "observe('停止', active, pool);")
    .replace('pool.push(slot);', "observe('归还前', active, pool); pool.push(slot);");
  const result = await new AsyncFunction('control', 'observe', 'console', 'mode', instrumented + '\nreturn inspect(mode);')(
    controller, observe, { log() {} }, mode);
  assert.equal(getEventListeners(controller.signal, 'abort').length, 0, '残留取消监听');
  return { ...result, states };
}
for (const mode of ['预取消', '正常', '读错', '漏传', '响应', '排队']) {
  const { states, pool, closes, screen, log } = await probe(mode);
  assert.deepEqual(pool, ['名额']);
  assert.equal(closes, Number(mode !== '预取消'));
  assert.deepEqual(screen, mode === '预取消' ? [] : mode === '正常' ? [1, 2, 3, 4] : [1, 2]);
  assert.equal(log.includes('交3,4/false'), ['正常', '漏传', '排队'].includes(mode));
  assert.deepEqual(log.slice(-2), ['关/true', '再关/true']);
  const expected = [['开始', 1, 0, Number(mode !== '漏传')]];
  if (['响应', '排队', '漏传'].includes(mode)) expected.push(['停止', Number(mode !== '响应'), 0, Number(mode === '排队')]);
  expected.push(['归还前', 0, 0, 0]);
  assert.deepEqual(states, mode === '预取消' ? [] : expected);
}
const missed = await probe('响应', pending.replace("mode === '漏传' ? undefined : signal", 'undefined'));
assert.deepEqual(missed.states[1], ['停止', 1, 0, 0]);
assert(missed.log.includes('交3,4/false'));
// 信号已传入且监听已安装，但处理器没有停止工作。和漏传区别在于停止时仍有监听。
const ignored = await probe('响应', pending.replace('const stop = () => finish(token.reason);', 'const stop = () => {};'));
assert.deepEqual(ignored.states[1], ['停止', 1, 0, 1]);
assert(ignored.log.includes('交3,4/false'));
assert.deepEqual(ignored.screen, [1, 2]);
await assert.rejects(probe('漏传', pending.replace('if (current) ', '')), /迟到写入/);
await assert.rejects(probe('正常', pending.replace('closes++;', 'closes++; pool.push(slot);')), /资源不符/);
await assert.rejects(probe('读错', pending.replace("token.removeEventListener('abort', stop);", '')), /残留取消监听/);
assert.deepEqual((await probe('响应')).states[1], ['停止', 0, 0, 0]);
console.log('JS-07 异步分页、关闭顺序、实际监听与在途工作、四种故障及恢复通过');

// 直接检查脚本的内部状态。改写 console.log 或吞掉异常不会改变池、取页顺序和 trap 记录。
const baseline = examples.find(item => item.id === 'js07-audit').code;
const controls = `for (const page of iterator) {
  consume(page);
  break;
}`;
const injection = `consume(iterator.next().value);
const stop = new Error('stop');
let caught;
try { iterator.throw(stop); } catch (error) { caught = error; }
if (caught !== stop) throw new Error('原错误丢失');`;
const retest = baseline.replace(controls, injection).replace("'1,2', 1, 1,", "'1,2', 1, 0,");
assert.notEqual(retest, baseline);
assert.equal(retest.replace(injection, controls).replace("'1,2', 1, 0,", "'1,2', 1, 1,"), baseline);
function observe(script) {
  const checks = {};
  const state = runInNewContext(script + `
    ;({events, used, starts, returns, paid, loans, closeCount, pool, result,
       readAgain: (() => { try { return proxy.id; } catch (e) { return e.name; } })(),
       descriptor: Object.getOwnPropertyDescriptor(target, 'id'), same: source[Symbol.iterator]() === source})`,
    { console: { log() {}, assert(ok, id) { checks[id] = ok; } } }, { timeout: 1000 });
  return JSON.parse(JSON.stringify({ ...state, checks }));
}
for (let mask = 0; mask < 8; mask++) {
  const flags = ['预取', '重复', '伪造'].filter((_, i) => mask & (1 << i));
  const script = baseline.replace('faults = []', 'faults = ' + JSON.stringify(flags));
  const slots = mask & 2 ? ['A', 'A'] : ['A'];
  assert.deepEqual(observe(script), {
    events: ['推进', '取1', ...(mask & 1 ? ['取2'] : []), '交1,2'], used: [1, 2], starts: 1,
    returns: 1, paid: slots, loans: ['A'], closeCount: slots.length, pool: slots, result: mask & 4 ? 'TypeError' : 7,
    readAgain: mask & 4 ? 'TypeError' : 7,
    descriptor: { value: 7, writable: false, configurable: false, enumerable: false }, same: true,
    checks: { 'contract-normal': !mask, 'contract-boundary': !(mask & 2) },
  });
}
const masked = baseline.replace('faults = []', "faults = ['重复', '伪造']")
  .replace('result = error.name;', 'result = 7;')
  .replace("console.log('actual', JSON.stringify(actual))", "console.log('actual', JSON.stringify(expected))");
assert.equal(observe(masked).result, 7);
assert.equal(observe(masked).readAgain, 'TypeError');
assert.deepEqual(observe(masked).pool, ['A', 'A']);
assert.equal(observe(masked).checks['contract-boundary'], false);
assert.throws(() => observe(retest.replace('caught = error;', 'caught = new Error(error.message);')), /原错误丢失/);
assert.deepEqual(observe(retest), { ...observe(baseline), returns: 0 });
console.log('JS-07 三项故障的八种组合、复测注入与撤销通过');
