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
