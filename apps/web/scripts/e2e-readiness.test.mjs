import assert from 'node:assert/strict';
import test from 'node:test';
import { waitForUrl } from '../e2e/global-setup.ts';

const service = () => ({ child: { exitCode: null, signalCode: null }, output: [] });

test('系统时间前跳不会跳过第二次就绪探测', async (t) => {
  let wall = 0;
  t.mock.method(Date, 'now', () => wall);
  const probe = t.mock.method(globalThis, 'fetch', async () => {
    if (wall) return new Response('ok');
    wall += 90_000;
    return new Response('', { status: 503 });
  });
  const server = service();
  await waitForUrl('http://127.0.0.1:42731', server);
  assert.equal(probe.mock.callCount(), 2);
  assert.match(server.output.join(''), /探测 2 次.*系统时间差 90000 ms/);
});

test('单调计时满 60 秒仍超时，保留最后状态与服务日志', async (t) => {
  let elapsed = 0;
  t.mock.method(performance, 'now', () => elapsed);
  t.mock.method(globalThis, 'fetch', async () => {
    elapsed = 60_000;
    return new Response('', { status: 503 });
  });
  const server = service();
  server.output.push('preview');
  await assert.rejects(waitForUrl('http://127.0.0.1:42731', server), /启动超时.*42731.*60000 ms.*HTTP 503\npreview/);
});

test('子进程被信号终止时立即失败', async () => {
  const server = service();
  server.child.signalCode = 'SIGTERM';
  await assert.rejects(waitForUrl('http://127.0.0.1:42731', server), /提前退出.*42731.*SIGTERM/);
});
