import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const require = createRequire(resolve('apps/web/package.json'));
const { chromium, expect } = require('@playwright/test');
const markdown = readFileSync('docs/knowledge/chinese-guides/web-01-html-semantics-forms-accessibility.md', 'utf8');
const blocks = new Map();
for (const [, id, text] of markdown.matchAll(/^```\w+ example=web01-(\S+)[^\n]*\n([\s\S]*?)\n```$/gm)) {
  assert(!blocks.has(id));
  blocks.set(id, text);
}
const output = resolve(process.argv[2] ?? 'tmp/web01/examples');
const work = resolve('tmp/web01/html');
mkdirSync(work, { recursive: true });
mkdirSync(output, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
try {
  const page = await browser.newPage();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Accessibility.enable');
  const errors = [], logs = [], samples = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', msg => logs.push(msg.text()));
  const key = k => page.keyboard.press(k);
  const loc = id => page.locator('#' + id);
  async function load(id, body = blocks.get(id)) {
    const path = resolve(work, id + '.html');
    writeFileSync(path, body);
    logs.length = 0;
    await page.goto(pathToFileURL(path).href);
  }
  await load('landmarks');
  await expect(page.getByRole('navigation', { name: '主导航' })).toHaveCount(1);
  await expect(page.getByRole('main').getByRole('heading')).toHaveCount(3);
  await load('native-form');
  await page.getByText('关键词', { exact: true }).click();
  await expect(loc('query')).toBeFocused();
  await key('Enter');
  await expect(loc('search-result')).toBeEmpty();
  await page.keyboard.insertText('闭包');
  await key('Enter');
  await expect(loc('search-result')).toHaveText('你提交的关键词是：闭包');
  await loc('clear-query').click();
  await expect(loc('query')).toHaveValue('');
  await expect(loc('query')).toBeFocused();
  await load('form-data', '<script>' + blocks.get('form-data') + '</script>');
  const formData = [...logs];
  assert.deepEqual(formData, ['表单', 'false', 'html,css', 'title,topic,topic']);
  await load('custom-validation');
  for (const [value, error] of [['', '请填写提醒邮箱。'], ['reader', '请输入完整邮箱，例如 reader@example.com。'], ['reader@example.com', '']]) {
    await loc('email').fill(value);
    await key('Enter');
    await expect(loc('email-error')).toHaveText(error);
    await expect(loc('email')).toBeFocused();
  }
  await expect(loc('save-status')).toContainText('reader@example.com');
  await load('dialog');
  await key('Tab');
  for (const [action, saved] of [['cancel', false], ['save', true], ['escape', true]]) {
    await key('Enter');
    await expect(loc('dense')).toBeFocused();
    await key('Space');
    if (action === 'escape') await key('Escape');
    else await page.locator('button[value=' + action + ']').press('Enter');
    await expect(loc('open-settings')).toBeFocused();
    await expect(loc('settings-status')).toContainText(saved ? '紧凑' : '舒适');
  }
  await load('table');
  await expect(page.getByRole('table', { name: '本周学习安排' }).getByRole('columnheader')).toHaveCount(3);
  await expect(page.getByRole('rowheader')).toHaveCount(2);
  const original = blocks.get('name-v1');
  function patch(body, id, undo = false) {
    const lines = blocks.get(id).split('\n');
    assert.equal(lines.length, 2);
    assert(lines[0].startsWith('-') && lines[1].startsWith('+'));
    const [from, to] = (undo ? lines.reverse() : lines).map(s => s.slice(1));
    const source = body.split('\n');
    assert.equal(source.filter(line => line === from).length, 1);
    source[source.indexOf(from)] = to;
    return source.join('\n');
  }
  async function snapshot(step) {
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    const { root } = await cdp.send('DOM.getDocument');
    const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#settings' });
    const { node } = await cdp.send('DOM.describeNode', { nodeId });
    const tree = nodes.filter(n => !n.ignored && ['textbox', 'button', 'checkbox', 'dialog', 'status'].includes(n.role.value))
      .map(n => ({ role: n.role.value, id: n.backendDOMNodeId === node.backendNodeId ? 'settings' : undefined, name: n.name?.value, description: n.description?.value, value: n.value?.value,
        ...Object.fromEntries(n.properties.filter(p => ['required','invalid','focused','modal','checked'].includes(p.name)).map(p => [p.name, p.value.value])) }));
    const dom = await page.evaluate(() => {
      const byId = id => document.getElementById(id);
      return { focus: document.activeElement.id, message: byId('problem').innerText, hidden: byId('problem').hidden,
        invalid: byId('person').getAttribute('aria-invalid'), describedBy: byId('person').getAttribute('aria-describedby'),
        result: byId('notice').textContent, spacing: byId('spacing').innerText, writes: [...window.writes], payload: window.payload };
    });
    samples.push({ step, dom, tree, logs: [...logs] });
    return { ...dom, field: tree.find(n => n.role === 'textbox'), button: tree.find(n => n.id === 'settings'), panel: tree.find(n => n.role === 'dialog') };
  }
  async function start(name, ids) {
    let html = ids.reduce((body, id) => patch(body, id), original);
    assert.equal([...ids].reverse().reduce((body, id) => patch(body, id, true), html), original);
    if (name === 'untitled') html = html.replace(' aria-labelledby="title"', '');
    await load(name, html);
    await page.evaluate(() => {
      window.writes = [];
      window.payload = [];
      document.querySelector('#join').addEventListener('formdata', e => window.payload.push([...e.formData]));
      new MutationObserver(records => {
        for (const r of records) for (const n of r.addedNodes) window.writes.push(n.textContent);
      }).observe(document.querySelector('#notice'), { childList: true });
    });
    await key('Tab');
    await expect(loc('person')).toBeFocused();
  }
  const help = '必填，请用虚构姓名。', error = '请填写姓名。', notice = '登记未完成，请检查姓名。';
  async function modal(name, action, saved, wrongFocus = false) {
    await expect(loc('settings')).toBeFocused();
    await key('Enter');
    await expect(loc('dense')).toBeFocused();
    const open = await snapshot(name + '-open-' + action);
    assert.equal(open.panel.name, name === 'untitled' ? '' : '阅读设置');
    assert.equal(open.panel.modal, true);
    assert.equal(open.focus, 'dense');
    await page.evaluate(() => document.getElementById('person').focus());
    await expect(loc('dense')).toBeFocused();
    if (action !== 'reopen') await key('Space');
    else await expect(loc('dense')).toBeChecked();
    if (action === 'save' || action === 'cancel') {
      await key('Tab');
      await expect(loc('cancel')).toBeFocused();
      await key('Shift+Tab');
      await expect(loc('dense')).toBeFocused();
      await key('Tab');
      if (action === 'save') await key('Tab');
      await expect(loc(action)).toBeFocused();
      await key('Enter');
    } else await key('Escape');
    const count = samples.filter(s => s.step.startsWith(name + '-closed-')).length + 1;
    await expect.poll(() => logs.filter(l => l.startsWith('关闭后')).length).toBe(count);
    const closed = await snapshot(name + '-closed-' + action);
    assert.equal(closed.focus, wrongFocus ? 'person' : 'settings');
    assert.equal(closed.spacing, saved ? '紧凑间距' : '舒适间距');
    assert.equal(closed.panel, undefined);
    return closed;
  }
  for (const [name, ids] of Object.entries({ correct: [], button: ['button'], focus: ['focus'], description: ['description'],
    untitled: [], all: ['button','focus','description'], afterButton: ['focus','description'], afterFocus: ['description'], repaired: [], retest: ['retest'] })) {
    await start(name, ids);
    const initial = await snapshot(name + '-initial');
    assert.equal(initial.field.name, '姓名');
    assert.equal(initial.field.required, true);
    assert.equal(initial.field.description, help);
    assert.equal(initial.invalid, null);
    assert(initial.hidden);
    assert.equal(initial.button.name, ids.includes('button') ? '' : '调整间距');
    await key('Tab');
    const tab = await snapshot(name + '-tab');
    assert.equal(tab.focus, 'submitName');
    assert.deepEqual(tab.writes, name === 'retest' ? [notice] : []);
    assert.equal(tab.hidden, name !== 'retest');
    if (name === 'retest') {
      assert.equal(tab.field.description, help + ' ' + error);
      assert.equal(tab.field.invalid, 'true');
      await page.screenshot({ path: resolve(output, 'retest.png') });
    }
    await key('Enter');
    const empty = await snapshot(name + '-empty');
    assert.equal(empty.focus, 'person');
    assert.equal(empty.field.invalid, 'true');
    assert.equal(empty.field.name, '姓名');
    assert.equal(empty.field.description, ids.includes('description') ? help : help + ' ' + error);
    assert.equal(empty.message, error);
    assert(!empty.hidden);
    assert.equal(empty.invalid, 'true');
    assert.deepEqual(empty.writes, [notice]);
    assert.deepEqual(empty.payload, []);
    if (name === 'correct' || name === 'retest') {
      if (name === 'correct') await page.screenshot({ path: resolve(output, name + '.png') });
      await key('Tab'); await key('Enter');
      assert.deepEqual((await snapshot(name + '-again')).writes, [notice]);
      await page.keyboard.insertText('林小禾');
      const fixed = await snapshot(name + '-fixed');
      assert.equal(fixed.invalid, null);
      assert.notEqual(fixed.field.invalid, 'true');
      assert.equal(fixed.field.description, help);
      assert.equal(fixed.result, '');
      if (name === 'retest') {
        await loc('person').fill('');
        assert((await snapshot(name + '-cleared')).hidden);
        await key('Tab');
        assert.deepEqual((await snapshot(name + '-new-round')).writes, [notice, notice]);
        await key('Shift+Tab'); await page.keyboard.insertText('林小禾');
      }
      await key('Enter');
      const success = await snapshot(name + '-success');
      assert.deepEqual(success.payload, [[['guest', '林小禾']]]);
      assert.equal(success.result, '本地结果：guest=林小禾');
      if (name === 'retest') {
        await start('direct', ids);
        await key('Enter');
        const direct = await snapshot('direct-enter');
        assert.equal(direct.focus, 'person');
        assert.deepEqual(direct.writes, [notice]);
        assert.deepEqual(direct.payload, []);
      }
      await key('Tab'); await key('Tab');
      for (const action of ['cancel', 'save', 'escape', 'reopen']) {
        const closed = await modal(name, action, action !== 'cancel');
        if (name === 'retest') assert.deepEqual(closed.writes, [notice]);
      }
    } else {
      await key('Tab'); await key('Tab');
      const closed = await modal(name, 'escape', false, ids.includes('focus'));
      const failures = [initial.button.name !== '调整间距' && 'button', closed.focus !== 'settings' && 'focus',
        empty.field.description !== help + ' ' + error && 'description'].filter(Boolean);
      assert.deepEqual(failures, ids);
    }
  }
  assert.deepEqual(errors, []);
  writeFileSync(resolve(output, 'observations.json'), JSON.stringify({ browser: browser.version(), playwright: require('@playwright/test/package.json').version,
    viewport: page.viewportSize(), originalExamples: [...blocks.keys()].slice(0, 5).concat('table'), formData, errors, samples }, null, 2) + '\n');
  console.log(browser.version(), samples.length, '组 DOM、焦点与可访问性树记录通过');
} finally { await browser.close(); }
