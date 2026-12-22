import assert from 'node:assert/strict';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';

const guide = readFileSync(new URL('../docs/knowledge/chinese-guides/js-03-types-equality-copy-immutability.md', import.meta.url), 'utf8');
const blocks = Object.fromEntries([...guide.matchAll(/^```\w+ example=js03-(\S+)[^\n]*\n([\s\S]*?)\n```/gm)].map(([, id, body]) => [id, body]));
const outputs = {};
function run(source) {
  const lines = [], assertions = {};
  const console = {
    log: (...args) => lines.push(args.map(String).join(' ')),
    assert: (ok, label) => { assertions[label] = ok; },
  };
  runInNewContext('"use strict";\n' + source, { console, structuredClone, Map, Set, Date });
  return { lines, assertions };
}
for (const id of ['primitives','alias','parameter','equality','samevalue','typeof','default','conversion','shallow',
  'getter-copy','clone','clone-error','json','update','freeze','predict','json-control']) {
  const { lines } = run(blocks[id]);
  const expected = [...blocks[id].matchAll(/\/\/ => (.*)$/gm)].map(match => match[1]);
  assert.ok(expected.length);
  assert.deepEqual(lines, expected, id);
  outputs[id] = lines;
}
const expressions = [...guide.matchAll(/^\| \d+ \| `(.+?)` \| □/gm)].map(match => match[1]);
assert.equal(expressions.length, 15);
assert.deepEqual(blocks.predict.split('[\n').at(-1).split('\n];')[0].trim().split(/,\n\s*/).map(s => s.replace(/,$/, '')), expressions);
const answers = [...'FTTFFTTFTTTTTFF'].map(t => String(t === 'T'));
assert.deepEqual(outputs.predict[0].split(' '), answers);
assert.deepEqual([...guide.matchAll(/^\| \d+ \| (true|false) \|/gm)].map(m => m[1]), answers);

function patch(source, id, reverse = false) {
  const lines = blocks[id].split('\n');
  const [from, to] = (reverse ? ['+', '-'] : ['-', '+']).map(sign =>
    lines.filter(line => line.startsWith(sign) || line.startsWith(' ')).map(line => line.slice(1)).join('\n'));
  assert.equal(source.split(from).length, 2, id);
  return source.replace(from, to);
}
const original = blocks['graph-v1'];
const shallow = patch(original, 'shallow-b');
const json = patch(original, 'json-cycle');
const combined = patch(shallow, 'json-cycle');
const array = patch(original, 'array');
const retest = patch(original, 'retest');
assert.equal(retest, original.replace('fixture.self = fixture;', "fixture.self = fixture;\n  fixture.map.set('x', fixture);"));
assert.equal(patch(retest, 'retest', true), original);
assert.equal(patch(array, 'array', true), original);
assert.equal(patch(combined, 'json-cycle', true), shallow);
assert.equal(patch(combined, 'shallow-b', true), json);
assert.equal(patch(json, 'json-cycle', true), original);
assert.equal(patch(shallow, 'shallow-b', true), original);
const wrong = retest.replace('clone = structuredClone(fixture);', "clone = structuredClone(fixture); clone.map.set('x', fixture);");
const aLeak = original.replace('child: { ...A.child, n: 2 } };', '}; nextA.child.n = 2;');
const observations = {};
for (const [id, source] of Object.entries({ original, shallow, json, combined, array, retest, wrong, aLeak })) {
  const { lines, assertions } = run(source);
  assert.equal(lines.length, 1);
  const record = JSON.parse(lines[0]);
  const { actual } = record;
  const cycle = id === 'combined' || id === 'json';
  const leak = id === 'combined' || id === 'shallow';
  assert.deepEqual(actual.graph, { root: !cycle, date: !cycle, map: !cycle && id !== 'wrong', set: !cycle, child: !cycle, self: !cycle });
  assert.equal(actual.alias, true);
  assert.equal(actual.error, cycle ? 'TypeError' : '');
  assert.equal(actual.rejected, 'DataCloneError');
  assert.equal(actual.x, cycle ? 'missing' : id === 'wrong' ? 'fixture' : id === 'retest' ? 'clone' : 1);
  assert.equal(actual.time, cycle ? undefined : 0);
  assert.deepEqual(actual.afterA, id === 'aLeak' ? [2,2,2] : [1,1,1]);
  assert.deepEqual(actual.beforeB, actual.afterA);
  assert.deepEqual(actual.afterB, leak ? [2,2,2] : actual.afterA);
  assert.deepEqual([actual.shared, actual.same, actual.a, actual.b], [true, leak, 2, 2]);
  assert.deepEqual([actual.original, actual.rows], [id === 'array' ? [2,4] : [1,4], [2,4]]);
  assert.deepEqual([actual.path, actual.isolated, actual.array], [id !== 'aLeak', !leak && id !== 'aLeak', id !== 'array']);
  assert.deepEqual(assertions, { 'contract-normal': ['original','shallow','retest'].includes(id), 'contract-boundary': !leak && id !== 'aLeak' });
  observations[id] = { ...record, assertions };
}
if (process.argv[2]) {
  mkdirSync(process.argv[2], { recursive: true });
  writeFileSync(join(process.argv[2], 'observations.json'), JSON.stringify({ node: process.version, outputs, expressions, observations }, null, 2));
}
console.log('JS-03 原十五例、比较表、无环对照和八组实验通过');
