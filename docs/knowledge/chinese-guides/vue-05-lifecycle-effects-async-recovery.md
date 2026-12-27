# Vue 知识点讲义

## VUE-05 生命周期、副作用清理与异步恢复

离开一个页面后，轮询还在继续；切回缓存的面板，计数器突然变快；搜索 B 已经完成，却又出现 A 的结果。这些现象都与“旧工作没有正确结束”有关，但结束的原因不一样：来源变了、组件停用了、实例卸载了，都需要各自的处理。

本篇从能直接看到的 DOM 和请求顺序开始，再讨论 KeepAlive、异步组件与错误恢复。先分清它们负责哪一步，才能减少偶尔才出现的错乱。

### 学习前先确认

- 直接前置：[VUE-04 类型化组件、Slot、Model 与 Teleport](../chinese-guides/vue-04-typed-components-slots-model-teleport.md#vue-04)。先理解父子组件的输入、修改意图与 DOM 归属。
- 直接前置：[JS-05 异步错误与控制流](../chinese-guides/js-05-promise-errors-async-control-flow.md#js-05)。先能说明等待对象、错误出口、取消协作与旧结果资格；熟悉这些能力可按需回看，不要求先通过整篇考核。

使用 Vue 3.5 + TypeScript 的 Vite 项目。单文件例子分别替换 `src/App.vue`；多文件例子按小节给出的文件名放在一起，每组独立运行。网络和加载失败通过本地延迟模拟，避免依赖真实服务。

### 生命周期说明实例阶段不是所有变化的触发器

**lifecycle hook** 让你在组件的特定阶段执行工作：onMounted 适合连接已经存在的 DOM，onUpdated 表示组件 DOM 发生更新，onUnmounted 用来结束随实例存在的外部工作。

注册时要让 Vue 知道这些函数属于哪个实例，所以通常在 setup 同步执行期间注册。不是“只要以后会调用 onMounted 就行”。顶层 script setup 的 await 有编译器支持的上下文恢复，但不能把这个特例推广到任意定时器或 Promise 回调。

如果资料 ID 改变了，需要重取数据，使用明确的 watch 来源；不要让 onUpdated 检查页面上所有东西。onUpdated 内无条件改动触发渲染的状态，还可能造成循环。

### DOM 观察器必须与组件一起释放

这个页面让卡片在两种宽度之间切换。ResizeObserver 直接观察实际元素，而不是推断“组件更新了一次，所以尺寸大概也变了”。

```vue example=vue05-resize runtime=project file=src/App.vue
<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';

const box = ref<HTMLElement | null>(null);
const wide = ref(false);
const measured = ref<number | null>(null);
let observer: ResizeObserver | undefined;
onMounted(() => {
  if (!box.value) return;
  observer = new ResizeObserver(entries => {
    const entry = entries[0];
    if (entry) measured.value = Math.round(entry.contentRect.width);
  });
  observer.observe(box.value);
});
onUnmounted(() => observer?.disconnect());
</script>
<template>
  <main>
    <button @click="wide = !wide">切换卡片宽度</button>
    <div ref="box" :style="{ width: wide ? '320px' : '180px', border: '1px solid', padding: '12px' }">
      阅读卡片
    </div>
    <p>内容区宽度：{{ measured ?? '等待测量' }}</p>
  </main>
</template>
```

初次测得 180，切换后为 320；边框和 padding 没算进 contentRect.width。组件卸载后 observer 被断开。这里目标 div 在组件存续期间一直存在；若 div 自己受 v-if 控制，应观察模板 ref 的变化并重新绑定，不能指望只执行一次的 onMounted 自动处理目标替换。

手写事件监听、地图实例、编辑器、WebSocket 也需要各自真实的释放入口。Vue 自动停止 watcher，不等于浏览器替你关闭这些外部对象。

### watch 和 watchEffect 对依赖的认识不同

**watcher** 用来响应数据变化。watch 明确写出观察什么；watchEffect 在同步执行过程中收集读到了什么。下面只改提示模式，就能看出差别。

```vue example=vue05-watch-sources runtime=project file=src/App.vue
<script setup lang="ts">
import { ref, watch, watchEffect } from 'vue';

const topic = ref('基础');
const mode = ref('简要');
const explicit = ref('');
const automatic = ref('');
watch(topic, value => {
  explicit.value = `${value} / ${mode.value}`;
}, { immediate: true });
watchEffect(() => {
  automatic.value = `${topic.value} / ${mode.value}`;
});
</script>
<template>
  <main>
    <label>主题 <select v-model="topic"><option>基础</option><option>进阶</option></select></label>
    <label>模式 <select v-model="mode"><option>简要</option><option>详细</option></select></label>
    <p>显式来源：{{ explicit }}</p>
    <p>自动收集：{{ automatic }}</p>
  </main>
</template>
```

开始时两行都是“基础 / 简要”。只把模式改成详细，第一行不变，第二行变化；再切换主题，第一行才读取当时的详细模式。

这是为了观察依赖而故意保存两份结果。真实页面如果只是拼接两个字符串，应使用 computed，不需要任何 watcher。watch 的回调读取 mode，不会把它自动加入来源；watchEffect 的同步读取会。

watch 的来源可以是 ref、reactive 对象、getter 或这些来源组成的数组。观察 props.id 应使用 `() => props.id`；直接传入普通字符串，只交出了当前值。异步 watchEffect 在第一次 await 之后才读取的值，不属于本轮同步收集的依赖。需要用某个 ID 发请求，就在 await 之前明确读取或直接写成 watch 来源。

### 清理属于每一轮工作必须尽早登记

watch 的第三个回调参数 onCleanup，或者 watchEffect 的第一个参数，可以登记本轮失效时的处理。失效包括下一轮即将执行，也包括 watcher 停止。Vue 3.5 的 onWatcherCleanup 则必须在回调同步阶段调用，不能放到 await 后面。

参数形式的 onCleanup 绑定了具体 watcher，不受相同的同步调用限制；但“允许较晚登记”不等于“晚登记也来得及”。等待期间组件可能早已卸载。因此，创建控制器或计时器以后，尽快登记释放，再启动异步等待。

同步在 setup 中建立的 watcher 通常随组件作用域停止；异步回调里后来创建的 watcher 可能脱离原来的管理范围，需要自行保存停止句柄。更简单的做法是同步建立 watcher，在内部根据条件决定是否开始工作。

### 用快慢请求观察取消与失效的不同责任

选读对照：这个页面和 [React 请求例子](../chinese-guides/react-04-effects-external-sync-cleanup.md#请求能否取消和结果能否提交是两个问题)使用相同场景，便于比较清理入口。

```vue example=vue05-request runtime=project file=src/App.vue
<script setup lang="ts">
import { computed, ref, watch } from 'vue';

type LoadState =
  | { kind: 'pending'; id: string }
  | { kind: 'ready'; id: string; text: string }
  | { kind: 'error'; id: string; message: string };
const id = ref('A');
const attempt = ref(0);
const ignoreAbort = ref(false);
const state = ref<LoadState>({ kind: 'pending', id: 'A' });

function loadLesson(name: string, retry: number, signal: AbortSignal, ignore: boolean): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!ignore && signal.aborted) { reject(signal.reason); return; }
    const timer = window.setTimeout(() => {
      signal.removeEventListener('abort', abort);
      if (name === '故障示例' && retry === 0) reject(new Error('模拟第一次读取失败'));
      else resolve(`${name} 的正文`);
    }, name === 'A' ? 700 : 150);
    function abort() { window.clearTimeout(timer); reject(signal.reason); }
    if (!ignore) signal.addEventListener('abort', abort, { once: true });
  });
}
watch([id, attempt, ignoreAbort], ([name, retry, ignore], _, onCleanup) => {
  const controller = new AbortController();
  let active = true;
  onCleanup(() => {
    active = false;
    controller.abort(new DOMException('这一轮读取已结束', 'AbortError'));
  });
  state.value = { kind: 'pending', id: name };
  async function run() {
    try {
      const text = await loadLesson(name, retry, controller.signal, ignore);
      if (active) state.value = { kind: 'ready', id: name, text };
    } catch (error) {
      if (!active || controller.signal.aborted) return;
      state.value = { kind: 'error', id: name, message: error instanceof Error ? error.message : '读取失败' };
    }
  }
  void run();
}, { immediate: true });
const view = computed<LoadState>(() => state.value.id === id.value ? state.value : { kind: 'pending', id: id.value });
function choose(name: string) { id.value = name; attempt.value = 0; }
</script>
<template>
  <main>
    <nav aria-label="切换资料"><button v-for="name in ['A', 'B', '故障示例']" :key="name" @click="choose(name)">{{ name }}</button></nav>
    <label><input v-model="ignoreAbort" type="checkbox"> 模拟服务不支持取消</label>
    <h1>当前资料：{{ id }}</h1>
    <p v-if="view.kind === 'pending'" role="status">正在读取 {{ id }}</p>
    <p v-else-if="view.kind === 'ready'">{{ view.text }}</p>
    <p v-else role="alert">{{ view.message }}</p>
    <button @click="attempt++">重新读取</button>
  </main>
</template>
```

勾选“不支持取消”，选 A 后立即选 B。B 先完成，A 后完成，页面始终保留 B 的正文。active 不只是判断“有没有更新请求”，停止 watcher 和卸载组件也会把它改成 false；只在新请求开始时递增版本，却在卸载时不失效，仍然不完整。

选择故障示例会失败，重新读取后按模拟规则成功。取消分支不显示为用户错误，真正失败才进入 error。失败重试是否保留旧内容，是独立的产品决定；选读对照见 [刷新与旧数据](../chinese-guides/react-03-state-model-derived-controlled.md#互斥状态用一种明确的分支表示)。

异步回调使用捕获到的 name，避免等待后重新读取 id.value，把旧响应标成新资料。渲染又核对 state 的 id，防止数据更新与 watcher 调度之间的短暂错配。取消只能通知协作方，不能撤回已经完成的服务端写入。

### DOM 更新前后可以通过一个小例子分清

watch 默认会批量调度，通常在父组件更新后、所属组件 DOM 更新前执行。需要读取本组件更新后的 DOM 时，使用 flush: 'post'。下面一次点击同步加三次，却只观察最终值。

```vue example=vue05-flush runtime=project file=src/App.vue
<script setup lang="ts">
import { ref, watch } from 'vue';
const count = ref(0);
const output = ref<HTMLElement | null>(null);
const before = ref('尚未更新');
const after = ref('尚未更新');
watch(count, value => { before.value = `数据 ${value}，DOM ${output.value?.textContent}`; });
watch(count, value => { after.value = `数据 ${value}，DOM ${output.value?.textContent}`; }, { flush: 'post' });
function addThree() { count.value++; count.value++; count.value++; }
</script>
<template>
  <main>
    <button @click="addThree">连续增加三次</button>
    <p ref="output">{{ count }}</p>
    <p>更新前：{{ before }}</p><p>更新后：{{ after }}</p>
  </main>
</template>
```

第一次点击后，更新前记录“数据 3，DOM 0”，更新后记录“数据 3，DOM 3”。这是同一来源在两个阶段读取的结果，不是数据丢了两次。

flush: 'sync' 会同步触发，缺少这种批处理保护；对大量连续修改的数组可能很昂贵。不要因为读到旧 DOM 就把所有 watcher 改成 sync，它反而更早。nextTick 用于等待 Vue 的 DOM 更新，不会等待任意请求完成，也不承诺浏览器已经绘制。

### 深度观察不是自动保存旧快照

直接 watch 一个 reactive 对象会形成深层观察；观察返回对象的 getter，则默认关注返回值是否替换，除非再指定 deep。嵌套字段原地改变时，newValue 与 oldValue 可能指向同一个对象，所以不能拿 oldValue 还原修改前的内容。

例如表单对象的 address.city 从上海改为杭州，如果只是修改同一嵌套对象，两份参数都可能读到杭州。需要比较历史，就明确保存快照或记录“城市修改为杭州”这样的动作。

Vue 3.5 支持用数字限制 deep 的遍历深度，但遍历仍有成本。优先关注具体字段 getter、稳定 ID 或版本，不要把整个页面数据深度 watch 一遍当作通用变化日志。对象更新的基础见 [Vue 响应式边界](../chinese-guides/vue-02-ref-reactive-computed-boundaries.md#vue-02)。

### KeepAlive 保留实例时需要暂停仍在运行的工作

**KeepAlive** 缓存的是组件实例。离开缓存页面通常进入 deactivated，返回时进入 activated；草稿可以保留，但计时器不会因为 DOM 被移走就自动暂停。

先创建 `src/CachedTimer.vue`：

```vue example=vue05-keepalive-timer runtime=project file=src/CachedTimer.vue
<script setup lang="ts">
import { onActivated, onDeactivated, onUnmounted, ref } from 'vue';
const ticks = ref(0);
const draft = ref('');
let timer: number | undefined;
function stop() {
  if (timer !== undefined) window.clearInterval(timer);
  timer = undefined;
}
onActivated(() => {
  if (timer === undefined) timer = window.setInterval(() => ticks.value++, 300);
});
onDeactivated(stop);
onUnmounted(stop);
</script>
<template>
  <section>
    <p>活动期间触发次数：{{ ticks }}</p>
    <label>未保存的草稿 <input v-model="draft"></label>
  </section>
</template>
```

再放入 `src/App.vue`：

```vue example=vue05-keepalive-app runtime=project file=src/App.vue
<script setup lang="ts">
import { defineComponent, h, ref } from 'vue';
import CachedTimer from './CachedTimer.vue';
const AwayPanel = defineComponent({ setup: () => () => h('p', '已离开计时面板') });
const reading = ref(true);
const cacheVersion = ref(0);
</script>
<template>
  <main>
    <button @click="reading = !reading">{{ reading ? '离开面板' : '返回面板' }}</button>
    <button @click="cacheVersion++">清空缓存实例</button>
    <KeepAlive :key="cacheVersion" :max="2">
      <CachedTimer v-if="reading" />
      <AwayPanel v-else />
    </KeepAlive>
  </main>
</template>
```

写一段草稿，记下计数，离开约一秒再返回。草稿仍在，计数从接近离开时的读数继续增长，不应把离开的时间全部算进去。点击清空缓存实例，才会产生新的计数和空草稿。

onActivated 在首次激活时也会调用，所以这里不再额外用 onMounted 开一个 interval。stop 可以重复调用，既适用于停用，也适用于最终卸载。KeepAlive 只限制缓存数量时仍可能淘汰实例，不能把缓存当作持久化保存。

### 异步组件加载失败要重新建立可恢复入口

**async component** 处理组件代码的加载。它与组件内部读取业务数据是两件事。下面保留父层草稿，只重试失败的报告组件。

创建 `src/Report.vue`：

```vue example=vue05-async-report runtime=project file=src/Report.vue
<script setup lang="ts">
const title = '报告组件已就绪';
</script>
<template><section><h2>{{ title }}</h2><p>可以继续阅读。</p></section></template>
```

然后使用 `src/App.vue`：

```vue example=vue05-async-app runtime=project file=src/App.vue
<script setup lang="ts">
import { defineAsyncComponent, defineComponent, h, onErrorCaptured, ref, shallowRef } from 'vue';
const Loading = defineComponent({ setup: () => () => h('p', { role: 'status' }, '正在加载报告组件') });
const Failed = defineComponent({ setup: () => () => h('p', { role: 'alert' }, '报告组件加载失败，可以重新加载') });
const draft = ref('');
let attempt = 0;
function makeReport() {
  return defineAsyncComponent({
    loader: async () => {
      const mine = ++attempt;
      await new Promise<void>(resolve => window.setTimeout(resolve, 400));
      if (mine === 1) throw new Error('模拟分块失败');
      return import('./Report.vue');
    },
    loadingComponent: Loading,
    errorComponent: Failed,
    delay: 100,
  });
}
const Report = shallowRef(makeReport());
onErrorCaptured(error => {
  if (error instanceof Error && error.message === '模拟分块失败') return false;
});
</script>
<template>
  <main>
    <label>父层草稿 <input v-model="draft"></label>
    <button @click="Report = makeReport()">重新加载报告</button>
    <component :is="Report" />
  </main>
</template>
```

先写草稿，等待出现模拟失败，再点击重新加载。报告出现，父层草稿仍在。每次按钮操作创建新的异步包装组件，给用户一个真正重新执行 loader 的入口；反复点击会产生新的加载，不应在真实产品里无限重试。

delay 控制何时显示等待提示，timeout 控制加载超时的呈现，它们都不等于中止底层下载。Vite 的动态 import 可以形成代码分块，但部署后旧页面引用的分块被删除、网络断开、业务请求失败，各需要不同的恢复方式。不要一律用“刷新页面”抹掉草稿。

### Suspense 协调等待错误边界负责恢复

截至本版核对，Vue **Suspense** 仍被官方标记为实验性能力。它协调异步 setup 和其管理的异步组件的等待状态；普通 watch 中自行发起的请求，不会仅因外面包着 Suspense 就自动展示 fallback。

Suspense 也不等于错误边界。onErrorCaptured 可接到 Vue 管理的后代渲染、事件、生命周期、setup、watch 等执行路径中的错误；返回 false 会阻止继续向上传播。上例只接管特意制造的加载错误，让 Failed 展示恢复入口，不把未知错误全部吞掉。

手工在定时器里启动、又不返回给 Vue 的 Promise，仍需要自己的 catch。全局 errorHandler 适合记录未知故障，局部状态负责可恢复的用户反馈。fallback 应保持简单，不要再次依赖刚刚失败的组件；重试应重建失败资源，而不只是隐藏错误文字。

### 服务端执行和组件停用要写进使用约定

onMounted 不在服务端运行。需要 DOM 的库放到客户端挂载阶段；服务端 setup 中若建立无法被相应卸载阶段清理的计时器，可能一直留在进程中。模块级可变用户状态还可能在不同请求之间共享，所以服务端应按请求创建实例。

对于每段副作用，可以用一条完整的描述检查是否讲清楚了：观察当前资料 ID；每轮建立一个读取；ID 改变或作用域停止时让旧轮次失效；取消不显示失败；真实失败允许重新读取；若组件被缓存停用，另行决定暂停与恢复。

### 手动推进资料工作区

先把上面的单项例子跑通。组合时只换三处输入方式。用“下一步”代替网络时钟，用本地订阅表代替连接，用 F8 放行一次组件加载。页面外层保留日志，内层删掉后还能追查谁写过状态。

```mermaid
flowchart LR
  A[收到响应] --> B{本轮有效吗}
  B -->|是| C[写入结果] --> D[更新 DOM]
  B -->|否| E[只记交付]
```

沿用 [VUE-01 的练习工程](../chinese-guides/vue-01-vite-sfc-project-structure.md#建立可复现的练习工程) 的入口和配置。在 src 下保留上例 Report.vue，新增 lab.ts、Reader.vue、Draft.vue，替换 App.vue。运行 npm run typecheck、npm run build 和 npm run dev。每轮刷新页面重置模块、缓存、逻辑时钟和加载次数。协作组在地址末尾加 ?cancel=1 再刷新，其他组删除查询串。

`lab.ts` 保存独立于子组件的记录。done 指向本轮处理完结果的任务。放行时先等这个任务，再等 DOM。协作组收到通知会拒绝并撤掉排队项，默认组故意继续交付。每个请求只结算一次。

```ts example=vue05-lab runtime=project file=src/lab.ts
import { nextTick, reactive, ref, watch } from 'vue';

export const log = ref<string[]>([]);
export const source = ref('A');
export const rounds = new Map<string, { send: () => void; done: Promise<void> }>();
export const listeners = reactive(new Set<() => void>());
export let serial = 0;
export function instance() { return ++serial; }
export function record(line: string) { log.value.push(line); }
// 仅控制首次 C 的响应。
const failC = false;
const cooperate = location.search === '?cancel=1';
export function load(id: string, signal: AbortSignal, commit: (text: string) => void) {
  let send!: () => void;
  const result = new Promise<string>((resolve, reject) => {
    function cancel() {
      record('取消 ' + id);
      if (cooperate) {
        rounds.delete(id);
        reject(new Error('已取消'));
      }
    }
    signal.addEventListener('abort', cancel, { once: true });
    send = () => {
      signal.removeEventListener('abort', cancel);
      const failed = failC && id === 'C';
      record('交付 ' + id + (failed ? ' 失败' : ' 成功'));
      if (failed) reject(new Error('C 读取失败'));
      else resolve(id[0] + ' 正文');
    };
  });
  const done = result.then(commit, (error: Error) => {
    if (signal.aborted) record('协作停止 ' + id);
    else commit(error.message);
  });
  rounds.set(id, { send, done });
}

export async function deliver(id: string) {
  const job = rounds.get(id);
  if (!job) return;
  rounds.delete(id);
  job.send();
  await job.done;
}

export async function sample(deep: boolean) {
  const rows = reactive(Array.from({ length: 5000 }, (_, id) => ({ id, nested: { value: 0 } })));
  const target = () => rows[2499].nested.value;
  let calls = 0, saved = target(), same = false;
  function save(value: unknown, old: unknown) {
    calls++;
    saved = target();
    same = value === old;
  }
  const start = performance.now();
  const stop = deep ? watch(rows, save, { deep: true }) : watch(target, save);
  const samples = [{ step: '建立', ms: performance.now() - start, calls, saved, same }];
  async function measure(step: string, change: () => void) {
    calls = 0;
    same = false;
    const before = performance.now();
    change();
    await nextTick();
    samples.push({ step, ms: performance.now() - before, calls, saved, same });
  }
  await measure('目标', () => rows[2499].nested.value++);
  await measure('无关', () => rows[0].nested.value++);
  await measure('批量', () => { for (const row of rows) row.nested.value++; });
  stop();
  record(JSON.stringify({ deep, samples }));
}
```

`Reader.vue` 每次从 source 取一个唯一轮次，C2 专用于重试。清理先收回写权限，再通知服务。所有结果赋值都经过同一处，记录紧跟赋值。默认直接展示写入值，勾选遮罩后才按当前轮次过滤显示。

```vue example=vue05-reader runtime=project file=src/Reader.vue
<script setup lang="ts">
import { ref, watch } from 'vue';
import { load, record, source } from './lab';
const emit = defineEmits<{ failed: [] }>();
const mask = ref(false);
const state = ref({ id: '', text: '' });
watch(source, (id, _, cleanup) => {
  const controller = new AbortController();
  let active = true;
  cleanup(() => {
    active = false;
    record('清理 ' + id);
    controller.abort();
  });
  state.value = { id, text: '等待 ' + id[0] };
  record('等待写入 ' + id);
  load(id, controller.signal, text => {
    if (!active) return;
    state.value = { id, text };
    if (text === 'C 读取失败') emit('failed');
    record('结果写入 ' + id + ' ' + text);
  });
}, { immediate: true });
</script>
<template>
  <label><input type="checkbox" v-model="mask">遮罩</label>
  <p id="result">{{ mask && state.id !== source ? '等待当前资料' : state.text }}</p>
</template>
```

`Draft.vue` 用业务名做缓存键，用流水号区分重建的实例。每次激活都分配新回调，所以漏掉退订会真实累积。Set 中每一个函数都是一份可调用的资源，重复清理空集合不会误删别人的监听。

```vue example=vue05-draft runtime=project file=src/Draft.vue
<script setup lang="ts">
import { onActivated, onDeactivated, onUnmounted, ref } from 'vue';
import { instance, listeners, record } from './lab';
const props = defineProps<{ name: string }>();
const key = props.name + instance();
const text = ref(props.name + '初稿');
const mine = new Set<() => void>();
function stop() {
  for (const fn of mine) listeners.delete(fn);
  mine.clear();
  record(key + ' 释放后剩余 ' + mine.size);
}
onActivated(() => {
  const receive = () => record(key + ' 收到 ' + text.value);
  mine.add(receive);
  listeners.add(receive);
  record(key + ' 激活订阅 ' + mine.size);
});
onDeactivated(() => { record(key + ' 停用'); stop(); });
onUnmounted(() => { record(key + ' 卸载'); stop(); });
</script>
<template><label>{{ key }}<input id="draft" v-model="text"></label></template>
```

`App.vue` 负责推进和恢复。import 返回 Promise，成功后从模块的 default 取得组件。shallowRef 只跟踪组件定义的替换。这里直接等待加载函数，在最近的调用处捕获拒绝，避免让父层决定整页去留。若交给前例的异步包装器，才需要沿 Vue 的后代错误传播路径考虑 onErrorCaptured。等待文字只描述进度，不能捕获失败。

```vue example=vue05-recovery-v1 runtime=project file=src/App.vue
<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref, shallowRef, watchEffect, type Component } from 'vue';
import Reader from './Reader.vue';
import Draft from './Draft.vue';
import { deliver, listeners, log, record, sample, source } from './lab';

const failed = ref(false), reader = ref(true), cache = ref(true), tab = ref('甲'), parent = ref('周报');
const before = ref(0), after = ref(0);
const stop = watchEffect(async () => {
  const first = before.value;
  await Promise.resolve();
  record('依赖 ' + first + '/' + after.value);
});
const times = [0, 10, 20, 120, 210, 300];
const step = ref(0);
function observe() {
  record('DOM ' + times[step.value] + ' ' + (document.querySelector('#result')?.textContent ?? '已卸载'));
}
async function advance() {
  const i = ++step.value;
  if (i < 3) source.value = i === 1 ? 'B' : 'C';
  else await deliver(['C', 'B', 'A'][i - 3]);
  await nextTick();
  observe();
}
async function retryData() {
  source.value = 'C2';
  await nextTick();
  await deliver('C2');
  await nextTick();
  record('业务重试 DOM ' + document.querySelector('#result')?.textContent);
}
async function removeReader() {
  reader.value = false;
  await nextTick();
  await deliver('A');
  await nextTick();
  observe();
}
const report = shallowRef<Component>();
const status = ref('等待'), fatal = ref(false);
const retry = ref<HTMLButtonElement>(), heading = ref<HTMLElement>();
let release: (() => void) | undefined;
let attempts = 0;
async function loadReport() {
  if (release || report.value) return;
  status.value = '等待';
  const n = ++attempts;
  record('报表加载 ' + n);
  try {
    await new Promise<void>(resolve => { release = resolve; });
    if (n === 1) throw new Error('首次加载失败');
    report.value = (await import('./Report.vue')).default;
    status.value = '成功';
  } catch {
    status.value = '失败';
    fatal.value = false;
  } finally {
    release = undefined;
  }
  await nextTick();
  (report.value ? heading.value : retry.value)?.focus();
  record('报表' + status.value + ' 焦点 ' + document.activeElement?.id);
}
function unlock(e: KeyboardEvent) {
  if (e.key === 'F8') { e.preventDefault(); release?.(); }
}
onMounted(() => {
  observe();
  window.addEventListener('keydown', unlock);
  void loadReport();
});
onUnmounted(() => window.removeEventListener('keydown', unlock));
async function compare() { await sample(false); await sample(true); }
</script>
<template>
  <main>
    <section v-if="!fatal">
      <Reader v-if="reader" @failed="failed = true" />
      <button :disabled="!reader || step === 5" @click="advance">下一步</button>
      <button v-if="reader && step === 0" @click="removeReader">卸载并交付 A</button>
      <button v-if="step === 5 && source === 'C' && failed" @click="retryData">重试业务</button>
      <button @click="before++">改前项</button><button @click="after++">改后项</button>
      <button @click="stop()">停止观察</button>
      <button v-for="name in ['甲','乙','丙']" :key="name" @click="tab = name">{{ name }}</button>
      <KeepAlive v-if="cache" :max="2"><Draft :key="tab" :name="tab" /></KeepAlive>
      <button @click="listeners.forEach(fn => fn())">发消息</button>
      <output>监听 {{ listeners.size }}</output>
      <button @click="cache = false">卸载缓存</button>
      <button @click="compare">采样</button>
      <label>父稿<input id="parent" v-model="parent"></label>
      <p v-if="status === '等待'" role="status">报表加载中，按 F8 交付</p>
      <p v-if="status === '失败'" role="alert">报表加载失败</p>
      <button v-if="attempts > 1 || status === '失败'" v-show="!report" id="retry" ref="retry"
        :aria-disabled="status === '等待'" @click="loadReport">重试报表</button>
      <h2 v-if="report" ref="heading" id="ready" tabindex="-1">报表恢复</h2>
      <component :is="report" v-if="report" />
      <button @click="record('继续编辑')">继续编辑</button>
    </section>
    <pre>{{ log.join('\n') }}</pre>
  </main>
</template>
```

### 沿日志核对六个时刻

先不按 F8。刷新后看第一行等待写入和首次 DOM，再单击五次“下一步”，每次等新的 DOM 行出现。时刻单位为毫秒，A、B、C 从发起到交付分别相隔 300、200、100。source 连写两次可能合并，代码把两次切换分到不同点击。交付一步先等 done，避免只等 nextTick 就误读上一次结果。

| 时刻 | 发起或交付 | 必须按顺序出现的记录 | 实际节点 #result |
| --- | --- | --- | --- |
| 0 | 发起 A | 等待写入 A | 等待 A |
| 10 | 发起 B | 清理 A、取消 A、等待写入 B | 等待 B |
| 20 | 发起 C | 清理 B、取消 B、等待写入 C | 等待 C |
| 120 | C 成功 | 交付 C、结果写入 C | C 正文 |
| 210 | B 成功 | 交付 B，无结果写入 | C 正文 |
| 300 | A 成功 | 交付 A，无结果写入 | C 正文 |

再刷新，直接点“卸载并交付 A”。清理、取消后仍有交付，结果写入为零，节点消失。最后跑协作组，A/B 有协作停止，没有旧交付。取消能省下协作方的工作，失效检查才能保护不理会通知的回调。

初始依赖为 0/0。先点改后项，没有新行。再点改前项，输出 1/1，说明 await 后能读到新值，却没有订阅它。点停止观察再改前项，记录不再增加。回看单项的显式来源、宽度切换和一次加三，逐项记下数据与 DOM。

### 按实例查监听和草稿

刷新，甲1 从甲初稿改成甲定稿，切乙2，把乙初稿改成乙定稿。每次切换后点一次发消息，核对总数为 1，只有当前实例收到它自己的定稿。按甲、乙、甲返回，核对原编号和输入值，停用方的监听数归零。点卸载缓存，两者均卸载，总数为 0，再发消息无人收到。

另刷新，按甲→乙→甲→丙→乙访问，仍按前述方式编辑甲乙。进入丙3 时最久未用的乙2 卸载，最后乙4 从乙初稿开始，甲1 也被淘汰。检查每次卸载的释放和总数。只在甲乙间来回，没有第三个实例竞争位置，无法证明淘汰。

### 用键盘恢复报表

刷新，把周报改为周报定稿。加载中按 F8，报表局部报错，焦点在重试报表，父稿和草稿仍可编辑。若键盘将 F8 映射到媒体功能，可用 Fn 配合。按 Enter 后保持同一按钮和焦点，aria-disabled 告知等待，函数入口的检查阻止连续 Enter 再开一次加载。再按 F8，等“报告组件已就绪”，焦点转到可编程聚焦的报表恢复标题。按 Tab 到继续编辑，再按 Enter 看日志。两次报表加载都不能引发资料请求。真实页面若用户已转到别处工作，应避免异步完成时抢走焦点。

### 比较五千项的观察范围

业务只保存 ID 2499 的 nested.value，数组顺序固定，故可按下标直取。点采样，两组各建 5,000 项，ID 0 到 4999，初值均为 0。建立行只量注册到返回，操作行从修改前量到 nextTick，包含调度和更新开销。每轮等两行 JSON 出齐，先预热一轮，再保留至少三轮原始毫秒读数，按组和步骤分别比较中位数。

依次给目标加一、给 ID 0 加一、同步给全部各加一。两组 saved 都应为 1、1、2。字段 getter 的 calls 是 1、0、1，深度组是 1、1、1，最后一批合并触发。same 只在有回调时解读，深度组原地改动仍拿到同一数组。一次回调不能推算访问过多少属性。若要记录每行变化，单个 getter 会漏掉 ID 0，先调整业务观察范围再比较。机器负载、预热和运行顺序会影响耗时，不按一次快慢或固定阈值打分。

### 逐项复现工作区故障

把下面各段另存为对应名称的 .diff 文件。在工程根目录执行 git apply stale.diff，刷新后重放，执行 git apply -R stale.diff 撤销。其余同理。每次只应用一份，恢复后用相同输入复查。

stale 删除提交检查。默认展示先后变成 B 正文和 A 正文。另刷新勾遮罩，只看到等待当前资料，但两条旧结果写入仍在。清理和取消都发生了，反证仅加 abort 就够了。恢复提交前的 active 判断，也要复查卸载。

```diff example=vue05-stale runtime=project
--- a/src/Reader.vue
+++ b/src/Reader.vue
@@ -16,5 +16,5 @@
   record('等待写入 ' + id);
   load(id, controller.signal, text => {
-    if (!active) return;
+    // 故障：跳过本轮资格检查
     state.value = { id, text };
     if (text === 'C 读取失败') emit('failed');
```

leak 只在卸载时释放。甲切乙时甲未卸载，发一次消息，两份订阅各收到一次。返回甲后共有三份，甲收到两次。停用行存在，说明缺的是停用清理。只改 max 不能让仍在缓存的实例退订。

```diff example=vue05-leak runtime=project
--- a/src/Draft.vue
+++ b/src/Draft.vue
@@ -17,5 +17,5 @@
   record(key + ' 激活订阅 ' + mine.size);
 });
-onDeactivated(() => { record(key + ' 停用'); stop(); });
+onDeactivated(() => { record(key + ' 停用'); });
 onUnmounted(() => { record(key + ' 卸载'); stop(); });
 </script>
```

fatal 把已捕获的错误扩大到整个工作区。编辑父稿后保持输入焦点按 F8，section 被移除，父稿节点和重试都消失，焦点落到 body。外围日志仍在，父层变量没有被清空。恢复局部分支即可重新使用已有入口。

```diff example=vue05-fatal runtime=project
--- a/src/App.vue
+++ b/src/App.vue
@@ -55,5 +55,5 @@
   } catch {
     status.value = '失败';
-    fatal.value = false;
+    fatal.value = true;
   } finally {
     release = undefined;
```

四个候选逐一判断。watch cleanup/代次缺失要对照清理与实际赋值，KeepAlive 生命周期策略缺失要数停用后的活监听。若只写 Suspense fallback 而无 catch 或捕获钩子，才有把等待当错误边界的嫌疑。这里根本没有 Suspense，catch 已执行，问题在处理范围。异步组件 retry/timeout 合同缺失要检查局部错误下是否有入口、是否真的再调 loader。这里入口被整个分支带走，延长超时救不回来。若错误区仍在却没有按钮，才需要补入口和重复调用保护。

组合时依次应用 stale、leak、fatal。先跑六步，再切乙发消息，最后按 F8。按 stale、leak、fatal 顺序每次撤一份并刷新重放。第一轮只消除旧写入，两份监听和工作区消失仍在。第二轮只剩工作区消失，最后再验局部恢复。故障版的错误记录是定位证据，正确版和修复后才要求零旧写入。

### 只改变首次交付的结果

从正确版应用 retest.diff，反向恢复用 git apply -R retest.diff。只有 t=120 的 C 改为失败。t=210、300 仍要收到 B、A，唯一结果写入是 C 读取失败，DOM 保留错误。到 300 才出现业务重试入口，点一次开始 C2，等待后得到 C 正文。单独记录这轮，不能拿它替换前六行。报表仍须另按 F8、Enter、F8。重做两页、淘汰、父稿、焦点和采样对照，不改变其他输入。

```diff example=vue05-retest runtime=project
--- a/src/lab.ts
+++ b/src/lab.ts
@@ -9,5 +9,5 @@
 export function record(line: string) { log.value.push(line); }
 // 仅控制首次 C 的响应。
-const failC = false;
+const failC = true;
 const cooperate = location.search === '?cancel=1';
 export function load(id: string, signal: AbortSignal, commit: (text: string) => void) {
```

### 参考与延伸阅读

能说清每次查询何时开始、谁负责清理后，可以选读 [VUE-06 的异步组合式函数](../chinese-guides/vue-06-composables-injection-reuse.md#异步封装要保留每一轮的身份和错误责任)。把查询逻辑抽出来时，怎样让旧请求的失败不会覆盖新结果？对照本篇的请求示例，想想为什么 active 和 controller 要留在每一轮回调里。

- [Vue：生命周期钩子](https://cn.vuejs.org/guide/essentials/lifecycle.html)：查注册时机与组件阶段。
- [Vue：侦听器](https://cn.vuejs.org/guide/essentials/watchers.html)：查来源、清理、flush 和自动停止。
- [Vue：响应式核心 API](https://cn.vuejs.org/api/reactivity-core.html)：查 watch 的来源类型、deep 与停止句柄。
- [Vue：KeepAlive](https://cn.vuejs.org/guide/built-ins/keep-alive)：查激活、停用和缓存淘汰。
- [Vue：异步组件](https://cn.vuejs.org/guide/components/async)：查加载、提示、失败与重试。
- [Vue：Suspense](https://cn.vuejs.org/guide/built-ins/suspense)：查实验状态与异步依赖范围。
- [Vue：onErrorCaptured](https://cn.vuejs.org/api/composition-api-lifecycle.html#onerrorcaptured)：查捕获范围和错误传播。
- [Vue：服务端渲染](https://cn.vuejs.org/guide/scaling-up/ssr.html)：查副作用与每请求隔离。
- [MDN：ResizeObserver](https://developer.mozilla.org/en-US/docs/Web/API/ResizeObserver)：查尺寸观察与释放接口。
