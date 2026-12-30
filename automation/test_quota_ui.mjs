import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const source = readFileSync(new URL('./console/app.js', import.meta.url), 'utf8');
const section = source.slice(source.indexOf('let quotaData ='), source.indexOf('\nfunction renderRoles('));
const context = vm.createContext({Date, Number, Math, AbortController, setTimeout, clearTimeout, fetch: null});
const wording = source.slice(source.indexOf('function quotaWaitNext('), source.indexOf('function updateCountdown('));
vm.runInContext(section + '\nrenderQuota = () => {};\n' + wording + '\nfunction date(v){return `时间${v}`;} function countdown(){return "5 分钟";}', context);
const run = code => vm.runInContext(code, context);

run("acceptQuota({checked_at:100,last_attempt_at:200,checking:true,primary:{usedPercent:50}})");
run("acceptQuota({checked_at:100,last_attempt_at:200,checking:false,error:'查询失败',primary:{usedPercent:50}})");
assert.equal(run('quotaData.checking'), false);
assert.equal(run('quotaData.error'), '查询失败');
run("acceptQuota({checked_at:100,last_attempt_at:200,checking:true,primary:{usedPercent:50}})");
assert.equal(run('quotaData.checking'), false);
assert.equal(run('quotaData.error'), '查询失败');
// A force refresh can start before the server persists the new attempt time.
run("acceptQuota({checked_at:100,last_attempt_at:200,checking:true,primary:{usedPercent:50}}, true)");
assert.equal(run('quotaData.checking'), true);
run("acceptQuota({checked_at:100,last_attempt_at:250,checking:false,error:'新查询失败',primary:{usedPercent:50}})");
assert.equal(run('quotaData.checking'), false);
assert.equal(run('quotaData.last_attempt_at'), 250);
run("acceptQuota({checked_at:100,last_attempt_at:200,checking:true,primary:{usedPercent:50}})");
assert.equal(run('quotaData.checking'), false);
run("acceptQuota({checked_at:300,last_attempt_at:300,checking:false,primary:{usedPercent:4}})");
run("acceptQuota({checked_at:100,last_attempt_at:200,checking:false,primary:{usedPercent:100}})");
assert.equal(run('quotaData.primary.usedPercent'), 4);
run("acceptQuota({checked_at:100,last_attempt_at:400,checking:false,error:'失败',primary:{usedPercent:100}})");
assert.equal(run('quotaData.primary.usedPercent'), 4);
assert.equal(run('quotaData.error'), '失败');

context.fetch = (_url, {signal}) => new Promise((_resolve, reject) => {
  signal.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), {name:'AbortError'})));
});
run("quotaData = {checked_at:300,last_attempt_at:300,checking:false,primary:{usedPercent:4}}; refreshQuota(true); stopQuotaPolling();");
await new Promise(resolve => setImmediate(resolve));
assert.equal(run('quotaData.error'), undefined);
assert.equal(run('quotaRequesting'), false);
assert.match(run("quotaWaitNext({next_run_at:999}, {next_check_at:123,allowed:false})"), /时间123/);
assert.doesNotMatch(run("quotaWaitNext({next_run_at:999}, {next_check_at:123,allowed:false})"), /999/);
assert.match(run("quotaWaitNext({}, {checking:true})"), /正在同步/);
assert.match(run("quotaWaitNext({}, {allowed:true,stale:false})"), /等待调度器确认/);
assert.match(run("quotaWaitNext({}, {allowed:true,stale:true})"), /等待下次检查/);
assert.match(run("quotaWaitNext({quota_wait_scope:'github',next_run_at:999}, {})"), /时间999/);

const roleCode = source.slice(source.indexOf('function classifyChildren('), source.indexOf('\nconst eventTitles'));
const statusCode = source.slice(source.indexOf('function describeStatus('), source.indexOf('\nfunction renderMarkdown('));
const nodes = new Map();
function node(id) {
  if (!nodes.has(id)) nodes.set(id, {textContent:'', children:[], classList:{toggle(){}}, fields:{},
    querySelector(key){return this.fields[key] ||= {textContent:''};},
    replaceChildren(...items){this.children = items;}, append(...items){this.children.push(...items);}});
  return nodes.get(id);
}
context.$ = node;
context.element = (tag, cls, value) => ({tag, cls, textContent:value || '', children:[], append(...items){this.children.push(...items);}});
context.text = (id, value) => {node(id).textContent = value;};
context.phaseName = () => '开发'; context.roleName = () => '开发者';
vm.runInContext(roleCode + '\n' + statusCode, context);
assert.equal(run("describeStatus({runner_online:true,status:'running:develop',active:{awaiting_response:true}}).title"), '等待模型响应');
assert.equal(run("describeStatus({runner_online:true,status:'running:plan',phase:'plan',active:{finalizing:true}}).title"), '正在生成规划结果');
vm.runInContext(source.slice(source.indexOf('function checkDescription('), source.indexOf('function renderProgress(')), context);
assert.match(run("describeStatus({runner_online:true,status:'running:validate',current_check:{position:7,total:7,command:'pnpm test:e2e',tests:{}}}).meta"), /7 \/ 7.*test:e2e/);
assert.match(run("checkDescription({tests:{total:149,reported:86,failed:4,skipped:32}})"), /86 \/ 149.*通过 50 项，失败 4 项，跳过 32 项/);
assert.match(run("describeStatus({runner_online:true,status:'waiting:retry',retrying_after_sleep:true}).title"), /等待完整复测/);
assert.equal(run("describeStatus({runner_online:true,status:'waiting:retry',phase:'plan',active:{finalizing:true}}).title"), '等待重试');
assert.equal(run("describeStatus({runner_online:true,status:'waiting:retry',wake_ready_at:123}).title"), '等待 Mac 稳定唤醒');
assert.equal(run("describeStatus({runner_online:true,status:'waiting:quota',wake_ready_at:123}).title"), '等待额度恢复');
assert.equal(run("describeStatus({runner_online:true,paused:true,status:'paused',wake_ready_at:123}).title"), '流程已暂停');
assert.match(run("describeStatus({runner_online:true,status:'waiting:quota_check',phase:'plan'}).title"), /正在查询额度/);
run("renderRoles({runner_online:true,status:'running:develop',phase:'develop',team:{workers:[{role:'sol',model:'gpt-6.2-sol'},{role:'terra',model:'gpt-6.2-sol'}]},active:{children:[{id:'same',role:'sol',status:'running',task:'共同任务'},{id:'same',role:'terra',status:'running',task:'共同任务'}]}})");
assert.equal(node('role-sol').fields['.role-task'].textContent, '');
assert.equal(node('role-terra').fields['.role-task'].textContent, '');
assert.equal(node('role-unassigned').children.length, 1);
run("renderRoles({runner_online:true,status:'running:develop',phase:'develop',team:{workers:[{role:'sol',model:'gpt-6.2-sol'},{role:'terra',model:'gpt-6.2-sol'}]},active:{children:[{id:'tech',role:'sol',status:'running',task:'技术任务'},{id:'content',role:'terra',status:'completed',task:'内容任务'}]}})");
assert.match(node('role-sol').fields['.role-task'].textContent, /技术任务/);
assert.match(node('role-terra').fields['.role-task'].textContent, /内容任务/);
assert.equal(node('role-unassigned').children.length, 0);
run("renderRoles({runner_online:true,status:'waiting:retry',team:{commander:{model:'gpt-6.3-astra'}},active:{model:'gpt-6.2-astra'}})");
assert.match(node('role-astra').fields['.role-model'].textContent, /配置 gpt-6.3-astra.*上次 gpt-6.2-astra/);
run("renderRoles({runner_online:true,status:'running:develop',team:{commander:{model:'gpt-6.3-astra'}},active:{model:'gpt-6.3-astra'}})");
assert.equal(node('role-astra').fields['.role-model'].textContent, '本轮 gpt-6.3-astra');

console.log('quota and team UI behavior: passed');
