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

test('轮询暂停跨过期限后重新探测已就绪服务，不沿用暂停前的连接拒绝', async (t) => {
  let elapsed = 0;
  t.mock.method(performance, 'now', () => elapsed);
  t.mock.method(Date, 'now', () => elapsed);
  t.mock.method(globalThis, 'setTimeout', (resume) => {
    elapsed = 938_772;
    resume();
  });
  const probe = t.mock.method(globalThis, 'fetch', async () => {
    if (!elapsed) throw new Error('ECONNREFUSED');
    return new Response('ok');
  });
  const server = service();
  await waitForUrl('http://127.0.0.1:42730', server);
  assert.equal(probe.mock.callCount(), 2);
  assert.match(server.output.join(''), /探测 2 次，计时 938772 ms，系统时间差 938772 ms/);
});

test('启动预算耗尽后只补一次限时请求，仍失败则保留最后状态与服务日志', async (t) => {
  let elapsed = 0;
  t.mock.method(performance, 'now', () => elapsed);
  const timeout = t.mock.method(AbortSignal, 'timeout');
  t.mock.method(globalThis, 'fetch', async () => {
    const status = elapsed ? 503 : 502;
    elapsed = 60_000;
    return new Response('', { status });
  });
  const server = service();
  server.output.push('preview');
  await assert.rejects(waitForUrl('http://127.0.0.1:42731', server), /启动超时.*42731.*60000 ms.*HTTP 503\npreview/);
  assert.deepEqual(timeout.mock.calls.map(call => call.arguments[0]), [60_000, 1000]);
});

test('子进程被信号终止时立即失败', async () => {
  const server = service();
  server.child.signalCode = 'SIGTERM';
  await assert.rejects(waitForUrl('http://127.0.0.1:42731', server), /提前退出.*42731.*SIGTERM/);
});
