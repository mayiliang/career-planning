import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const guide = readFileSync(new URL('../docs/knowledge/chinese-guides/js-02-prototype-object-model-this.md', import.meta.url), 'utf8');
const blocks = Object.fromEntries([...guide.matchAll(/^```\w+ example=js02-(\S+)[^\n]*\n([\s\S]*?)\n```/gm)].map(([, id, body]) => [id, body]));
const outputs = {};
function run(source) {
  const lines = [], assertions = {};
  const console = {
    log: (...args) => lines.push(args.map(String).join(' ')),
    assert: (ok, label) => { assertions[label] = ok; },
  };
  runInNewContext('"use strict";\n' + source, { console, EventTarget, Event });
  return { lines, assertions };
}
for (const id of ['prototype','shadow','shared-array','this','bind','arrow','getter','new','new-return','class','bound-new']) {
  const { lines } = run(blocks[id]);
  const expected = [...blocks[id].matchAll(/\/\/ => (.*)$/gm)].map(match => match[1]);
  assert.ok(expected.length);
  assert.deepEqual(lines, expected, id);
  outputs[id] = lines;
}
function patch(source, id, reverse = false) {
  const [before, after] = blocks[id].split('\n');
  assert.equal(before[0], '-');
  assert.equal(after[0], '+');
  const [from, to] = reverse ? [after, before] : [before, after];
  assert.equal(source.split(from.slice(1)).length, 2);
  return source.replace(from.slice(1), to.slice(1));
}
const base = blocks['receiver-v1'];
const retest = patch(base, 'retest');
assert.equal(retest, base.replace('const listener = bound;', 'const listener = user.say;'));
assert.equal(patch(retest, 'retest', true), base);
const faults = ['direct','arrow-fault','return-fault'];
for (let mask = 0; mask < 8; mask++) {
  const enabled = faults.filter((_, i) => mask & (1 << i));
  const source = enabled.reduce((script, id) => patch(script, id), base);
  for (const id of enabled) {
    const remaining = enabled.filter(other => other !== id);
    assert.equal(patch(source, id, true), remaining.reduce((script, key) => patch(script, key), base));
  }
  const { lines, assertions } = run(source);
  const { actual } = JSON.parse(lines[0]);
  assert.deepEqual(actual, {
    rows: [['user','Ada'],['undefined','TypeError'],['other','Lin'],['user','Ada'],mask & 2 ? ['other','Lin'] : ['user','Ada']],
    direct: mask & 1 ? ['undefined','TypeError'] : ['user','Ada'],
    chain: {
      links: [true,true,true], owners: [true,true,true], before: [false,'mid'],
      written: [true,'own','mid','base'], deleted: [false,'mid'],
      method: [true,true,'Ada',true], data: [true,'x',false], getter: [true,false,'Ada',true],
    },
    events: [['user',true,'Ada']], args: [[false,'Hi Lin!'],[true,'Hi Ada!']],
    construction: ['Ada',true,true,'instance','instance',!(mask & 4),!(mask & 4),'Ada','Lin',true,true,true],
  });
  assert.deepEqual(assertions, { 'contract-normal': !(mask & 3), 'contract-boundary': !(mask & 4) });
  outputs[enabled.join('+') || 'baseline'] = { actual, assertions };
}
for (const [name, source] of [['retest',retest],['restored',base]]) {
  const { lines, assertions } = run(source);
  const { actual } = JSON.parse(lines[0]);
  assert.deepEqual(actual, { ...outputs.baseline.actual, events: name === 'retest' ? [['target',true,'Bell']] : [['user',true,'Ada']] });
  assert.deepEqual(assertions, outputs.baseline.assertions);
  outputs[name] = { actual, assertions };
}
assert.equal(run(base.replace('removeEventListener(\'read\', listener)', "removeEventListener('read', f.bind(user))")).assertions['contract-boundary'], false);
assert.equal(run(base.replace('fn.apply(context,', 'fn.apply(other,')).assertions['contract-boundary'], false);
assert.equal(run(base.replace('delete child.tone;', '')).assertions['contract-normal'], false);
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify({ node: process.version, outputs }, null, 2) + '\n');
console.log('JS-02 原十一例、八组故障组合与复测恢复通过');
