import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const { chromium, expect } = createRequire(resolve('apps/web/package.json'))('@playwright/test');
const guides = resolve('docs/knowledge/chinese-guides');
const entry = readFileSync(join(guides, 'react-01-render-purity-state-snapshot.md'), 'utf8');
const lesson = readFileSync(join(guides, 'react-04-effects-external-sync-cleanup.md'), 'utf8');
function block(markdown, name) {
  const blocks = [...markdown.matchAll(/^```\w+ example=(\S+)[^\n]*\n([\s\S]*?)\n```$/gm)];
  const matches = blocks.filter(match => match[1] === name);
  assert.equal(matches.length, 1, name);
  return matches[0][2] + '\n';
}
const evidence = resolve(process.argv[2] ?? 'tmp/react04/components');
mkdirSync(resolve('tmp'), { recursive: true });
const work = mkdtempSync(resolve('tmp/react04-fixture-'));
function write(path, body) { writeFileSync(join(work, path), body); }
function run(cmd, args, input) {
  const result = spawnSync(cmd, args, { cwd: work, input, encoding: 'utf8', env: { ...process.env, GIT_CEILING_DIRECTORIES: resolve('tmp') } });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  return result.stdout;
}
let server;
let browser;
try {
  mkdirSync(evidence, { recursive: true });
  mkdirSync(join(work, 'src'));
  for (const name of ['package', 'tsconfig']) write(name + '.json', block(entry, 'react01-' + name));
  if (process.argv[3]) symlinkSync(resolve(process.argv[3]), join(work, 'node_modules'));
  else run('npm', ['install', '--no-audit', '--no-fund', '--include=dev']);
  const fixtureRequire = createRequire(join(work, 'package.json'));
  const versions = Object.fromEntries(['react', 'react-dom', 'typescript', 'vite'].map(name => [name, fixtureRequire(name + '/package.json').version]));
  const source = block(lesson, 'react04-room-v1');
  write('src/App.tsx', source);
  function patched(id) {
    const patch = block(lesson, id);
    run('git', ['apply', '--check'], patch);
    run('git', ['apply'], patch);
    const changed = readFileSync(join(work, 'src/App.tsx'), 'utf8');
    run('git', ['apply', '--reverse'], patch);
    assert.equal(readFileSync(join(work, 'src/App.tsx'), 'utf8'), source);
    return changed;
  }
  const broken = patched('react04-room-broken-v1');
  assert.equal(broken, source.replace('      if (!active) return;\n', ''));
  const failure = patched('react04-room-failure-v1');
  assert.equal(failure, source.replace("const bResult: Message = '就绪'", "const bResult: Message = '失败'"));
  const repaired = readFileSync(join(work, 'src/App.tsx'), 'utf8');
  const total = block(lesson, 'react04-total-v1');
  const derived = total.replace('useEffect, ', '').replace(/  const \[total,[^\n]+\n  useEffect[^\n]+/, '  const total = price * quantity;');
  const variants = { correct: source, broken, repaired, failure, total, derived };
  for (const [name, code] of Object.entries(variants)) {
    mkdirSync(join(work, 'src', name));
    write('src/' + name + '/App.tsx', code);
    write('src/' + name + '/main.tsx', block(entry, 'react01-main'));
    write(name + '.html', block(entry, 'react01-index').replace('/src/main.tsx', '/src/' + name + '/main.tsx'));
  }
  write('vite.config.js', 'export default ' + JSON.stringify({build:{rollupOptions:{input:Object.keys(variants).map(name => name+'.html')}}}));
  const typecheck = run('npm', ['run', 'typecheck']);
  const build = run('npm', ['run', 'build']);
  const { createServer } = await import(pathToFileURL(join(work, 'node_modules/vite/dist/node/index.js')));
  server = await createServer({ root: work, server: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
  await server.listen();
  const url = 'http://127.0.0.1:' + server.httpServer.address().port;
  browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage();
  const logs = [], errors = [], tests = [];
  page.on('console', msg => { if (/^t=/.test(msg.text())) logs.push(msg.text()); });
  page.on('pageerror', error => errors.push(error.message));
  const click = name => page.getByRole('button', { name, exact: true }).click();
  for (const name of ['correct', 'broken', 'repaired', 'failure']) {
    await page.goto(url + '/' + name + '.html');
    for (const early of [false, true]) {
      if (early) { await click('重置'); }
      await expect(page.getByRole('status')).toHaveText('A 连接中');
      const start = logs.findLastIndex(line => line.includes('A#1 建立'));
      assert.ok(start >= 0);
      const snapshots = [];
      for (const time of [0, 50, 130, 150, 300]) {
        if (time) await click('下一步');
        const state = name === 'failure' ? 'B 失败' : time === 50 ? 'B 连接中' : 'B 就绪';
        if (time === 130 && early) await click('挂载期间交付 A');
        if (time < 150) await expect(page.getByRole('status')).toHaveText(time === 0 ? 'A 连接中' :
          time === 130 && early && name === 'broken' ? 'A 旧消息' : state);
        else await expect(page.getByText('面板已卸载')).toBeVisible();
        snapshots.push({ time, dom: await page.locator('main').innerText() });
      }
      const trace = logs.slice(start);
      const opened = trace.filter(line => / 建立 /.test(line)).map(line => line.split(' ')[1]);
      for (const round of opened) {
        for (const action of ['订阅', '退订', '关闭']) assert.equal(trace.filter(line => line.includes(' '+round+' '+action+' ')).length, 1);
      }
      const aClose = trace.findIndex(line => /^t=50 A#\d+ 关闭 连接=0 订阅=0/.test(line));
      assert.ok(aClose >= 0 && aClose < trace.findIndex(line => /^t=50 B#\d+ 建立/.test(line)));
      assert.ok(trace.some(line => /^t=50 B#\d+ 订阅 连接=1 订阅=1/.test(line)));
      assert.ok(trace.some(line => /^t=150 B#\d+ 关闭 连接=0 订阅=0/.test(line)));
      for (const round of opened.filter(id => id.startsWith('A'))) {
        const prefix = 't='+(early ? 130 : 300)+' '+round+' ';
        assert.ok(trace.some(line => line.startsWith(prefix + '交付旧消息')));
        assert.equal(trace.some(line => line.startsWith(prefix + '写入 A 旧消息')), name === 'broken');
      }
      tests.push({ name, early, snapshots, trace });
    }
  }
  for (const name of ['total', 'derived']) {
    await page.goto(url + '/' + name + '.html');
    await expect(page.locator('main p')).toHaveText('20');
    await click('加一件');
    await expect(page.locator('main p')).toHaveText('30');
    tests.push({ name, total: [20, 30] });
  }
  assert.deepEqual(errors, []);
  writeFileSync(join(evidence, 'components.json'), JSON.stringify({ versions, browser: browser.version(), url, typecheck, build, tests }, null, 2));
} finally {
  await browser?.close();
  await server?.close();
  rmSync(work, { recursive: true, force: true });
}
