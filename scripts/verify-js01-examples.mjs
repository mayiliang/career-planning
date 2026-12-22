import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';

const guide = readFileSync(new URL('../docs/knowledge/chinese-guides/js-01-execution-context-scope-closure.md', import.meta.url), 'utf8');
const blocks = Object.fromEntries([...guide.matchAll(/^```\w+ example=js01-(\S+)[^\n]*\n([\s\S]*?)\n```/gm)].map(([, id, body]) => [id, body]));
const examples = {};
for (const [id, expected] of Object.entries({
  call: ['24','60'], stack: ['进入 showPrice','进入 formatPrice','¥24'], scope: ['杭州'], shadow: ['当前页面','全站设置'],
  initialization: ['undefined','ReferenceError','4'], 'tdz-shadow': ['ReferenceError','深色'], counter: ['1','2'],
  'live-binding': ['小林','未登录'], independent: ['2','0'], loop: ['3,3,3','0,1,2'], cleanup: ['草稿已保存'],
})) {
  const log = [];
  runInNewContext(blocks[id], { EventTarget, Event, console: { log: value => log.push(String(value)) } });
  assert.deepEqual(log, expected);
  examples[id] = log;
}

function patch(source, name, reverse = false) {
  const lines = blocks[name].split('\n');
  const [from, to] = (reverse ? ['+','-'] : ['-','+']).map(sign =>
    lines.filter(line => line.startsWith(sign)).map(line => line.slice(1)).join('\n'));
  assert.equal(source.split(from).length, 2);
  return source.replace(from, to);
}
const original = blocks['binding-v1'];
const repaired = patch(original, 'parameter');
const retest = patch(original, 'retest');
const combined = patch(patch(original, 'shared'), 'wrong');
const afterLoop = patch(combined, 'parameter');
const afterCount = patch(afterLoop, 'shared', true);
assert.equal(patch(afterCount, 'wrong', true), repaired);
assert.equal(patch(repaired, 'parameter', true), original);
assert.equal(patch(retest, 'retest', true), original);
const runs = {};
const rows = [[0,0,[]],[0,0,[]],[1,0,['A=1']],[2,0,['A=2']],[2,1,['B=1']],[1,1,['A=1']],
  [1,1,[]],[1,1,[]],[1,2,[]],[2,2,['A=2']],[2,2,[]],[3,2,[]]];
for (const [name, source, failures] of [
  ['baseline',original,['loop']], ['parameter',repaired,[]], ['repeat',repaired,[]], ['retest',retest,[]],
  ['shared',patch(repaired,'shared'),['counts','history']], ['wrong',patch(repaired,'wrong'),['delivery']],
  ['combined',combined,['loop','counts','delivery','history']], ['afterLoop',afterLoop,['counts','delivery','history']],
  ['afterCount',afterCount,['delivery']], ['restored',patch(afterCount,'wrong',true),[]],
]) {
  const assertions = [];
  let delivered = 0;
  const context = {
    console: { log: line => { assert.equal(delivered, 3); runs[name] = JSON.parse(line); },
      assert: (ok, id) => assertions.push({ id, ok }) },
    setTimeout: fn => setTimeout(() => { delivered++; fn(); }, 0),
  };
  await runInNewContext('(async () => { "use strict";\n' + source + '\n})()', context);
  assert.deepEqual(Object.keys(context), ['console','setTimeout']);
  const { actual, checks } = runs[name];
  assert.deepEqual(Object.keys(checks).filter(key => !checks[key]), failures);
  assert.deepEqual(runs[name].fixedInput, ['订阅','空撤销','A+','A+','B+','撤销 A','取消 B','再取消 B','B+','A+','取消 A','A+']);
  assert.deepEqual(actual.loop, failures.includes('loop') ? [3,3,3] : [0,1,2]);
  assert.deepEqual(assertions[0], { id: 'contract-normal', ok: !failures.length });
  if (!failures.length || name === 'baseline') {
    assert.deepEqual(actual, { loop: actual.loop, empty: false, undone: true, fresh: 0, rows });
    assert.deepEqual(assertions[1], { id: 'contract-boundary', ok: true });
  }
  if (failures.includes('counts')) assert.deepEqual(actual.rows.slice(3,5), [[2,2,['A=2']],[3,3,['B=3']]]);
  if (failures.includes('delivery')) assert.equal(actual.rows[8][2][0], 'B=' + actual.rows[8][1]);
  runs[name].assertions = assertions;
}
assert.deepEqual(runs.repeat, runs.parameter);
console.log('JS-01 原十一例及十组实验通过');
if (process.argv[2]) {
  const dir = process.argv[2];
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'observations.json'), JSON.stringify({ node: process.version, examples, runs }, null, 2) + '\n');
}
