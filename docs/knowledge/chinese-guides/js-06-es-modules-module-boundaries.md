# B03 异步边界、模块与类型

## JS-06 ES Modules 与模块边界

同一段金额格式化逻辑被复制到三个页面，后来改规则时只改了两处；一个文件为了读取用户状态导入另一个文件，另一个文件又反过来导入它。代码分成多个文件后，重复与依赖问题并不会自动消失。

模块要解决的是：哪些名字只在内部使用，哪些能力允许外部调用，代码依赖谁，以及导入时到底会发生什么。本篇先用两个文件跑通，再逐步加入共享状态、循环、异步加载和资源清理。

### 学习前先确认

静态补读只需要能读函数、常量与路径。继续到异步部分前先完成下面的直接前置。

- 直接前置：[JS-05 Promise 错误处理与异步控制流](../chinese-guides/js-05-promise-errors-async-control-flow.md#js-05)。

进入异步小节前，确认能追踪四件事：Promise 最终兑现还是拒绝，调用层是否等待它，`try/catch` 能接住哪条拒绝，以及捕获后返回普通值为什么会让外层继续走成功路径。看到 `await import(...)` 时就用这套判断。清理部分还会用到 JS-05 的资源所有权：由开始工作的一层负责停止，旧工作结束时先确认自己是否仍是当前工作。

本篇的静态补读从 [用两个文件建立公开入口](#用两个文件建立公开入口) 开始，到 [返回框架入口](#返回框架入口) 为止，框架第一课读完这里即可返回。继续通读本篇，再做循环、动态导入、Node 包和组合实验。

### 用两个文件建立公开入口

这里是框架第一课的补读起点。只需要会读函数、常量和相对路径。先在同一目录放好下面两个文件，按本节末尾的步骤运行。接着读说明符和模块图，到「返回框架入口」即完成这一段。

**ES Module** 是 JavaScript 的标准模块形式。模块里的名字默认属于自己，写上 `export` 才允许其他模块导入。

文件：`money.mjs`

```js example=js06-exports runtime=browser file=money.mjs
const centsPerYuan = 100;
export const currency = 'CNY';
export default function formatMoney(cents) {
  return `${currency} ${(cents / centsPerYuan).toFixed(2)}`;
}
```

文件：`main.mjs`

```js example=js06-exports runtime=browser file=main.mjs
import format, { currency as unit } from './money.mjs';
import * as money from './money.mjs';
console.log(format(1250), unit); // => CNY 12.50 CNY
console.log(typeof money.default); // => function
console.log(Object.keys(money).sort().join(',')); // => currency,default
```

`currency` 是具名导出；导入时名称应当匹配，也可以用 `as` 改成本地名字 `unit`。`formatMoney` 是默认导出，一个模块最多有一个，导入方可以命名为 `format`。大括号是模块语法的一部分，不是在运行时对对象做解构。

`import * as money` 得到**模块命名空间对象（module namespace object）**。可以通过它读取公开导出，默认导出位于 `.default`。没有导出的 `centsPerYuan` 不在这个公开集合里；外部不需要知道内部换算常量怎样组织。

模块会自动采用 JavaScript 严格模式，顶层 `this` 为 `undefined`。顶层变量不会因为写在文件开头就自动成为 `window` 属性。这使模块内部实现有清晰边界，但并不阻止代码主动写全局对象；如果所有模块仍共同修改 `globalThis.app`，依赖就又藏回全局状态中了。

**复制运行和重置。** 建一个独立练习根目录 `js06-lab`，在里面建子目录 `js06-exports`，把两个代码块按标注文件名保存。再在该子目录保存下面的 `index.html`：

```html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<title>ES Modules 实验</title>
<script type="module" src="./main.mjs"></script>
</html>
```

这里的 `src` 指向入口文件，`type="module"` 让浏览器按模块解析其中的导入。浏览器从本机服务请求 HTML，再请求入口和它列出的依赖。服务只负责把文件送给浏览器，JavaScript 在浏览器里运行。

在装有 Python 3 的电脑上，打开终端进入 `js06-lab`，运行 `python3 -m http.server 8000 --bind 127.0.0.1`，浏览器打开 `http://127.0.0.1:8000/js06-exports/`，在开发者工具的 Console 核对代码注释中的输出。其余短例各建独立子目录，复制同一份 HTML 和本组的文件。按下面的目录名替换地址中的 `js06-exports`。组合实验有自己的 HTML。

```text
js06-lab/
  js06-exports/                公开入口
  js06-evaluation/             求值顺序
  js06-live-binding/           实时绑定
  js06-cycle/                  循环初始化
  js06-directed-dependencies/  单向依赖
  js06-dynamic-failure/        可选功能
  js06-top-level-await/        初始化等待
  js06-lifecycle/              监听清理
```

如果端口占用，把命令和地址中的 `8000` 一起换掉。结束用终端 `Ctrl+C` 停止服务。复测前恢复本组文件，打开开发者工具禁用缓存，刷新页面以创建新的文档和模块图。下列补丁只在练习副本中应用。

### 先找到模块再连接导入导出

`'./money.mjs'` 这样的字符串叫**模块说明符（module specifier）**。JavaScript 规定导入导出的语法与绑定关系，浏览器、Node.js 和构建工具决定说明符对应哪里。

| 写法 | 在表达什么 | 需要确认什么 |
| --- | --- | --- |
| `./money.mjs` | 相对于当前模块的位置 | 相对的是导入者，不是 HTML 所在目录 |
| `/shared/money.mjs` | 网站根路径下的资源 | 部署到子路径时地址是否仍然成立 |
| `https://example.com/money.mjs` | 完整资源 URL | 网络、内容类型与跨源策略 |
| `some-library` | 裸说明符 | 由 import map、包解析或构建工具解释 |

浏览器原生模块不会替所有裸说明符自动去某个 node_modules 找包。相对 URL 也没有通用的“自动补 `.js`、自动找 `index.js`”规则，应写能实际请求到的地址。文件扩展名可以由服务器约定，但响应必须具有可接受的 JavaScript MIME 类型。

这也解释了一种常见报错：请求的路径不存在，开发服务器返回了 HTML 首页，浏览器提示模块 MIME 不正确。问题不是 import 拼写形式错误，而是拿回来的资源根本不是 JavaScript。

跨源模块加载需要满足 CORS。直接双击 HTML 用 `file://` 打开，则可能受到本地文件安全限制。先确认加载方式和响应，再分析模块内部代码，能避免把网络问题误当成语言问题。

### 模块图不是把代码按文字顺序粘起来

如果 `main.mjs` 导入 `settings.mjs`，可以画一条 `main → settings` 的依赖边。多个文件组成**模块图（module graph）**。运行前，宿主需要找到静态依赖，模块系统才能连接它们的导入导出。

可以先分成三个阶段理解：读取与解析源码，确认静态依赖；链接或实例化，为模块建立环境并连接绑定；求值，实际执行顶层语句。加载资源的网络动作与语言层的链接、求值不是同一件事，工具也可能提前预加载资源。

文件：`settings.mjs`

```js example=js06-evaluation runtime=browser file=settings.mjs
console.log('配置模块开始执行'); // => 配置模块开始执行
export const language = 'zh-CN';
```

文件：`main.mjs`

```js example=js06-evaluation runtime=browser file=main.mjs
import * as first from './settings.mjs';
console.log(`入口读取：${first.language}`); // => 入口读取：zh-CN
const second = await import('./settings.mjs');
console.log(first === second); // => true
```

静态补读先看入口的第一条输出：入口正文读取配置前，依赖的初始化已经完成。后两行是通读时可复测的异步对照，`await import(...)` 等待同一个模块，拿到相同命名空间，只打印一次“配置模块开始执行”。

这里的“同一模块”与解析后的模块身份有关，浏览器主要以 URL 等信息识别；不同查询参数、不同执行环境或开发工具热更新，不能一概当作同一个实例。更不能把“顶层只执行一次”误解为“导出的函数调用多少次都只执行一次”。

由 HTML 解析器遇到、没有 async 属性的普通模块脚本默认延后执行；具体与 HTML 解析和其他脚本的顺序还受脚本属性影响。分析时先区分入口脚本的调度与模块依赖的求值关系，不必把所有情况挤进“从文件第一行开始”的模型。

### 返回框架入口

现在可以顺着页面入口识别静态依赖：看模块对外提供的名字，按说明符找到文件，再沿依赖图追踪顶层执行。回到 [React-01 学习前先确认](../chinese-guides/react-01-render-purity-state-snapshot.md#学习前先确认) 或 [Vue-01 学习前先确认](../chinese-guides/vue-01-vite-sfc-project-structure.md#学习前先确认) 继续各自工程。通读本篇从下一节继续。

### 实时绑定让读取跟着导出方变化

绑定是名字与存值位置的关联。静态导入连接的是导出绑定，不是导入瞬间的一份值快照。这叫 **live binding**，可以理解为“以后每次读取，仍然读这一个导出位置”。

文件：`counter.mjs`

```js example=js06-live-binding runtime=browser file=counter.mjs
export let count = 0;
export const detail = { label: '未开始' };
export function increment() { count++; }
```

文件：`main.mjs`

```js example=js06-live-binding runtime=browser file=main.mjs
import { count, detail, increment } from './counter.mjs';
import * as counter from './counter.mjs';
const snapshot = count;
const { count: destructured } = counter;
increment();
console.log(count, counter.count, snapshot, destructured); // => 1 1 0 0
detail.label = '已经开始';
console.log(counter.detail.label); // => 已经开始
```

`count` 与 `counter.count` 继续读取导出位置，因此变成 1；普通赋值的 `snapshot` 和从命名空间解构出的数字，只保留当时读到的 0。这与 [B01 的绑定和快照](../chinese-guides/js-01-execution-context-scope-closure.md#闭包保存的是变量还是快照) 可以放在一起理解。

导入方不能直接给导入的 `count` 重新赋值，应通过导出方提供的命令改变它。但 `detail` 指向可变对象，给 `detail.label` 赋值仍然可以成功。导入绑定只读，不等于对象被深冻结；对象共享见 [B01 的对象身份](../chinese-guides/js-03-types-equality-copy-immutability.md#赋值之后谁和谁共用对象)。

默认导出也要看语法：`export default count` 会求出该表达式的值；`export { count as default }` 则导出 count 的绑定。不能仅凭“default”一词就判断更新是否会被观察到。默认导出与具名导出的选择，应服务于模块含义和命名一致性。

### 循环依赖为什么会读到尚未初始化的变量

下面这组文件故意形成循环。`a` 初始化需要 `b`，`b` 初始化又需要 `a`；谁都不能凭空先有值。

文件：`a.mjs`

```js example=js06-cycle runtime=browser file=a.mjs
import { b } from './b.mjs';
export const a = b + 1;
```

文件：`b.mjs`

```js example=js06-cycle runtime=browser file=b.mjs
import { a } from './a.mjs';
export const b = a + 1;
```

文件：`main.mjs`

```js example=js06-cycle runtime=browser file=main.mjs
try {
  await import('./a.mjs');
} catch (error) {
  console.log(error.name); // => ReferenceError
}
```

| 所处阶段 | 发生什么 |
| --- | --- |
| 发现依赖 | a 导入 b，b 又导入 a，形成环 |
| 连接绑定 | 两边知道对方导出哪个名字 |
| 执行初始化 | 某一方读取另一方尚未初始化的 const |
| 观察结果 | 暂时性死区（TDZ，绑定已建立、初始化尚未执行）读取失败，入口收到拒绝 |

“知道变量在哪”与“变量已经有值”不同。ESM 循环不是一律返回 `undefined`；对于尚未初始化的 let/const 等绑定，这里会抛出 ReferenceError。函数声明、var 和读取时机又有各自规则，不能用一个例子推断所有循环必然同样失败。

循环也不一定立即报错。如果相互调用被放到初始化结束后才发生，可能运行正常，但双向依赖仍会增加理解和修改难度。依赖图中的环与实际读取时机，需要分别判断。

### 拆开循环先重新划分谁依赖谁

如果两个模块其实都需要同一份基础规则，就把规则放在它们下层，让双方依赖它。下面的例子没有用定时器拖延报错，而是消除了“互相等待初始值”的关系。

文件：`base.mjs`

```js example=js06-directed-dependencies runtime=browser file=base.mjs
export const baseScore = 10;
```

文件：`score.mjs`

```js example=js06-directed-dependencies runtime=browser file=score.mjs
import { baseScore } from './base.mjs';
export function calculateScore(completed) { return baseScore + completed; }
```

文件：`main.mjs`

```js example=js06-directed-dependencies runtime=browser file=main.mjs
import { baseScore } from './base.mjs';
import { calculateScore } from './score.mjs';
console.log(baseScore, calculateScore(3)); // => 10 13
```

现在的图是 `main → score → base`，以及 `main → base`，没有向上的返回边。若底层需要通知上层，不一定要反向 import 页面，可以由上层传入回调、接口或数据。依赖应该跟职责一致，而不是为了方便访问某个变量就随处导入。

如果两个值在业务上确实定义为互相加一，抽出公共文件也解决不了矛盾，应先修正业务定义。模块重构能整理依赖，不能替一个无解定义制造答案。

### 动态导入让可选功能有自己的失败入口

静态 import 在模块顶层声明依赖，不能直接放进 if 分支。按需加载可以使用 `import()`，它返回的 Promise 兑现为模块命名空间对象。

文件：`chart.mjs`

```js example=js06-dynamic-failure runtime=browser file=chart.mjs
throw new Error('图表初始化失败');
```

文件：`main.mjs`

```js example=js06-dynamic-failure runtime=browser file=main.mjs
const loaders = { chart: () => import('./chart.mjs') };
try {
  await loaders.chart();
} catch (error) {
  console.log(`图表暂不可用：${error.message}`); // => 图表暂不可用：图表初始化失败
}
console.log('资料正文仍可阅读'); // => 资料正文仍可阅读
```

这里文件能找到，但顶层执行抛错，动态导入仍然拒绝。实际还可能遇到路径、网络、MIME、CORS、语法或依赖初始化失败。因此“下载完成”不能代表“模块已经可以使用”。

把失败提示放在真正可以降级的功能入口，正文就不必因为一个可选图表失败而消失。捕获后是否允许再试，则要看原因；同一环境中，模块求值失败可能被缓存，反复 import 同一 URL 不等于重新初始化成功。

明确的 loader 映射也比任意拼接路径更容易阅读和构建。动态 import 是语言能力，输出多少文件、怎样拆 chunk、是否预加载，由构建工具决定。按需加载不能代替依赖重构，也不保证模块一定只在用户点击后才开始下载。

### 顶层 await 把初始化等待传给依赖者

模块顶层可以直接 await。如果入口静态依赖这个模块，就要等相关初始化完成才能继续自己的依赖求值。

文件：`config.mjs`

```js example=js06-top-level-await runtime=browser file=config.mjs
export const config = await Promise.resolve({ language: 'zh-CN' });
console.log('配置就绪'); // => 配置就绪
```

文件：`main.mjs`

```js example=js06-top-level-await runtime=browser file=main.mjs
import { config } from './config.mjs';
console.log(`入口读取：${config.language}`); // => 入口读取：zh-CN
```

本例用立即可得的配置展示先后关系。如果改成网络加载，等待和失败也会影响依赖者。它不会冻结整个浏览器，其他任务仍可运行；影响的是需要这份模块初始化结果的部分。

对于可选配置或需要展示加载进度的功能，导出显式 `initialize()` 或 `loadConfig()`，让入口决定何时等待，往往更清楚。若用一个变量缓存初始化 Promise，还要决定失败后是否保留拒绝结果、是否允许清掉后重试。不能只用 `??=` 缓存一次，就默认所有恢复问题都解决了。

若异步初始化互相等待，依赖可能一直不能完成。画出每个 await 等哪一个 Promise，以及谁能让它兑现。

### 导入时发生的副作用需要有人负责结束

模块顶层注册监听、启动 timer 或写 DOM，都会在求值时产生**副作用（side effect）**。调用方可能只想借用一个工具函数，却顺带启动了长期工作。

把资源启动写成显式函数，并返回停止函数，调用者就能掌握生命周期。

文件：`observer.mjs`

```js example=js06-lifecycle runtime=browser file=observer.mjs
export function observe(target, onUpdate) {
  target.addEventListener('update', onUpdate);
  return () => target.removeEventListener('update', onUpdate);
}
```

文件：`main.mjs`

```js example=js06-lifecycle runtime=browser file=main.mjs
import { observe } from './observer.mjs';
const target = new EventTarget();
let count = 0;
const stop = observe(target, () => count++);
target.dispatchEvent(new Event('update'));
console.log(count); // => 1
stop();
target.dispatchEvent(new Event('update'));
console.log(count); // => 1
```

导入 observer 本身没有开始监听，调用 observe 才开始。结束时调用 stop，之后的事件不再修改计数。页面卸载、功能关闭或启动失败时，都可以在自己的清理路径调用它。资源责任与 [B01 的打开和关闭](../chinese-guides/js-07-iteration-metaprogramming-resources.md#让资源的打开和关闭待在一起) 是同一个问题。

**Tree shaking** 是构建工具尝试移除未使用代码的优化，依赖静态结构、副作用判断和配置。具名导出便于分析，但不保证产物一定删掉某段代码。确实依靠导入完成注册的模块，更不能随便声明为无副作用，否则可能连必要行为一起被删除。

### 公共导出应该小于内部实现

一个学习进度模块可以公开“记录完成”“读取进度”，内部的 Map、缓存键和存储细节则留在内部。消费者依赖的是稳定能力，内部重构才不必让所有页面一起改路径。

可以用明确的再导出建立公共入口，例如 `export { recordCompleted } from './progress.mjs'`。再导出不会自动在当前模块内部建立同名局部变量；需要在本模块使用时，仍要导入。

`export *` 适合已经明确设计过的聚合，但不会再导出默认导出，多个来源的同名导出还可能产生歧义。把整个目录无差别暴露，容易扩大依赖、隐藏冲突，也可能让内部模块反过来导入公共入口，形成意外循环。

模块边界不取决于一个文件只能写几行，而取决于哪些能力一起变化、谁拥有状态、依赖能否沿一个清楚方向流动。纯规则尽量不依赖页面；具体的网络或存储实现，可以由上层组装后传入需要它的业务函数。

### 浏览器和 Node 共享语法但采用不同解析规则

在 Node 中，`.mjs` 明确表示 ESM，`.cjs` 表示 CommonJS，`.js` 的解释与最近的 package.json 等条件有关。明确填写 `"type": "module"` 比依赖不明确格式的自动判断更容易维护；原生相对 ESM 导入需要完整扩展名，不应直接套用某个打包工具的省略规则。

包的 `exports` 用来列出公开入口：

文件 `node_modules/@example/study/package.json`

```json example=js06-study-package runtime=node file=node_modules/@example/study/package.json
{
  "name": "@example/study",
  "type": "module",
  "exports": {
    ".": "./dist/index.js",
    "./format": "./dist/format.js"
  }
}
```

消费者可以使用 `@example/study` 和 `@example/study/format`。未列出的包子路径通常会被包解析规则拒绝。它为重构提供入口边界，但不是防止他人读取本机文件的安全沙箱。浏览器直接请求静态资源时，也不会自动按 Node 的 exports 检查 URL。

另建 `js06-study-package` 目录。把上面的包配置存为 `node_modules/@example/study/package.json`，在同一包目录建 `dist` 并复制下面三个模块。最后把 `consumer.mjs` 放在练习根目录，与 `node_modules` 平级。这里只用本地文件，不需要安装 npm 包。

文件 `node_modules/@example/study/dist/index.js`

```js example=js06-study-package runtime=node file=node_modules/@example/study/dist/index.js
export const title = '学习资料卡';
```

文件 `node_modules/@example/study/dist/format.js`

```js example=js06-study-package runtime=node file=node_modules/@example/study/dist/format.js
export const format = count => `进度：${count}`;
```

文件 `node_modules/@example/study/dist/private.js`

```js example=js06-study-package runtime=node file=node_modules/@example/study/dist/private.js
export const internal = '内部值';
```

文件 `consumer.mjs`

```js example=js06-study-package runtime=node file=consumer.mjs
import { title } from '@example/study';
import { format } from '@example/study/format';
console.log(title, format(1)); // => 学习资料卡 进度：1
try {
  await import('@example/study/private');
} catch (error) {
  console.log(error.code); // => ERR_PACKAGE_PATH_NOT_EXPORTED
}
```

在终端进入练习目录并运行 `node consumer.mjs`。前一行证实包名根入口和 `/format` 都能用，第二行证实 Node 拒绝未列出的 `/private`，即使包内确实有 `dist/private.js`。终端进程每次重跑都会建立新的模块图。

原生 ESM 不自动提供 CommonJS 的 `require`、`module.exports` 和 `__dirname`。`import.meta.url` 表示当前模块的 URL，可作为 `new URL('./asset.json', import.meta.url)` 的基准；浏览器中这是资源 URL，Node 中常是 file URL。宿主提供的其他 import.meta 字段，需要分别确认。

ESM 导入 CommonJS 时，Node 通常将 `module.exports` 作为 default 暴露，并可能通过静态分析提供部分具名导出；不能假设任意动态属性都能被具名导入，或这些推断属性总像 ESM 绑定一样实时更新。反方向也受版本影响：本实验所用的 Node 22.14.0 可以 require 满足同步加载条件的 ESM 图，但包含顶层 await 的图不能当作普通同步 require 处理。跨环境迁移应先明确支持的 Node 版本和导出格式，不把某次本地导入成功当作所有宿主的保证。

### 组合实验修好资料卡的模块边界

建一个独立的 `js06-study-card` 目录。下面八个文件是一份可运行的初版，几个故障同时存在。静态 HTML 先显示资料正文，入口再启动 JavaScript 部分，图表只有点击才加载。保留一份初版副本，每次只按步骤改指定文件，保存后在新文档里验证。`ready = true` 表示进度模块已可供入口读取，初始进度来自同步规则。初版目录如下。用前面启动的 HTTP 服务打开 `http://127.0.0.1:8000/js06-study-card/`。

```text
js06-study-card/
  index.html
  main.mjs
  boot.mjs
  progress.mjs
  rules.mjs
  config.mjs
  observer.mjs
  chart.mjs
```

文件 `index.html`

```html example=js06-study-card runtime=browser file=index.html
<!doctype html>
<html lang="zh-CN">
<meta charset="utf-8">
<title>学习资料卡</title>
<h1>学习资料卡</h1>
<p>资料正文仍可阅读</p>
<p id="boot" role="status">进度初始化中</p>
<p id="chart" role="status">图表尚未加载</p>
<button id="load">加载图表</button>
<button id="start" disabled>启动监听</button>
<button id="stop" disabled>停止监听</button>
<button id="emit" disabled>派发更新</button>
<output id="count">0</output>
<script type="module" src="./main.mjs"></script>
</html>
```

文件 `main.mjs`

```js example=js06-study-card runtime=browser file=main.mjs
const chart = document.querySelector('#chart');
const loadChart = () => import('./missing.mjs');
document.querySelector('#load').onclick = async () => {
  try {
    const { label } = await loadChart();
    chart.textContent = label;
  } catch {
    // 初版故障：捕获后没有更新状态。
  }
};
const boot = document.querySelector('#boot');
try {
  const { mount } = await import('./boot.mjs');
  mount();
  boot.textContent = '进度已就绪';
} catch (error) {
  console.log(error.name);
  console.log(error.stack);
  boot.textContent = `进度暂不可用：${error.name}`;
}
```

文件 `boot.mjs`

```js example=js06-study-card runtime=browser file=boot.mjs
import { ready, progress, markDone } from './progress.mjs';
import { config } from './config.mjs';
import { observe } from './observer.mjs';

export function mount() {
  console.log(`入口：${config.language}；ready：${ready}`);
  const snapshot = progress;
  console.log(`修改前：${progress}`);
  markDone();
  console.log(`实时：${progress}；快照：${snapshot}`);

  const subject = new EventTarget();
  const count = document.querySelector('#count');
  const start = document.querySelector('#start');
  const stop = document.querySelector('#stop');
  const emit = document.querySelector('#emit');
  const watcher = observe(subject, () => {
    count.textContent = String(Number(count.textContent) + 1);
    console.log(`回调次数：${count.textContent}`);
  });
  start.onclick = watcher.start;
  stop.onclick = watcher.stop;
  emit.onclick = () => subject.dispatchEvent(new Event('update'));
  start.disabled = stop.disabled = emit.disabled = false;
}
```

文件 `progress.mjs`

```js example=js06-study-card runtime=browser file=progress.mjs
import { initialProgress } from './rules.mjs';
export const ready = true;
export let progress = initialProgress;
export function markDone() { progress++; }
```

文件 `rules.mjs`

```js example=js06-study-card runtime=browser file=rules.mjs
import { ready } from './progress.mjs';
console.log('规则读取：', ready);
export const initialProgress = 0;
```

文件 `config.mjs`

```js example=js06-study-card runtime=browser file=config.mjs
console.log('配置等待');
export const config = await Promise.resolve({ language: 'zh-CN' });
console.log('配置就绪'); // => 配置就绪
```

文件 `observer.mjs`

```js example=js06-study-card runtime=browser file=observer.mjs
export function observe(target, callback) {
  return {
    start: () => target.addEventListener('update', () => callback()),
    stop: () => {},
  };
}
```

文件 `chart.mjs`

```js example=js06-study-card runtime=browser file=chart.mjs
export const label = '图表已显示';
```

页面第一次加载时，Console 显示 `ReferenceError` 和错误堆栈，第一处读取在 `rules.mjs` 的打印行，页面显示「进度暂不可用：ReferenceError」。即使没有点击图表，初始化也会失败。沿着箭头找第一次读取：

| 阶段 | 初版路径与读到的状态 |
| --- | --- |
| 加载、解析 | `main ⇢ boot → progress → rules → progress`。虚线箭头（⇢）表示动态导入，其余是静态依赖。 |
| 链接 | `rules` 已经连到 `progress.ready` 的绑定。 |
| 求值 | 从 `progress` 往下执行 `rules` 时，遇到已在本轮求值路径上的 `progress`。接着执行 `rules` 正文，读取仍在 TDZ 的 `ready`。 |
| 捕获 | `import('./boot.mjs')` 拒绝，由 `main` 报出错误。HTML 带来的正文还能阅读。 |

把图里的后缀 `.mjs` 省掉。箭头从导入者指向依赖，执行日志则从先完成初始化的依赖读起。点击分支不参与进度初始化。

```text
初版与 var 对照
main ⇢ boot
boot → progress ⇄ rules
boot → config
boot → observer
main ⇢ missing（点击，缺失）

延后读取还增加一条边
boot → rules
```

在两个独立初版副本中做对照，每次加载新文档。

1. 只把 `progress.mjs` 的 `export const ready = true;` 改成 `export var ready = true;`。链接时该 `var` 绑定已有初值 `undefined`。先看到「规则读取： undefined」，之后 `progress` 顶层赋值，入口读取 `ready：true`。环仍然存在，过早读取现在带来了未准备好的值。
2. 保持 `const`，把 `rules.mjs` 的打印行替换成 `export function readReady() { console.log('规则读取：', ready); }`。在 `boot.mjs` 的 progress 导入行之后增加 `import { readReady } from './rules.mjs';`，在 `mount()` 的第一行调用 `readReady();`。`rules` 求值时只声明函数，调用发生在两个模块初始化后，观察到「规则读取： true」。这两个对照解释了读取时机，正式修复会去掉成环的依赖。

### 逐项修复并复测组合故障

修好后的图如下。两条路径指向同一个 base。按入口的导入顺序，先求值 base 和 rules，接着 progress 初始化，config 开始等待。observer 可以先完成，等配置就绪后 boot 才能完成，随后 main 调用 mount。

```text
main ⇢ boot
boot → progress
progress → rules → base
progress → base
boot → config
boot → observer
main ⇢ chart（点击）
```

恢复完整初版，再按以下顺序累计改动。每步刷新后先看正文、进度和图表状态，再根据需要看 Console 与 Network。浏览器对加载拒绝的具体文案可能不同，故障证据以状态、请求与错误种类为准。

1. **提取单向规则。** 参照下节的完整修复版创建或替换 `base.mjs`、`rules.mjs`、`progress.mjs`。让 `rules.mjs` 从 base 计算初值，让 `progress.mjs` 从 base 取得步长，去除 rules 对 progress 的引用。现在路径是 `main ⇢ boot → progress → rules → base`，另有 `progress → base`。base 先提供共享规则，`rules` 再提供初始进度，`progress` 最后建立并持有进度状态。`boot` 还分别指向 `config`、`observer`。Console 必须先显示「配置等待」「配置就绪」，然后才显示「入口：zh-CN；ready：true」「修改前：0」「实时：1；快照：0」。`markDone()` 更新导出方持有的 `progress`，此前的赋值 `snapshot` 留着 0。进度变为「进度已就绪」。此时点击加载，Network 有 `missing.mjs` 的 404，图表状态仍停在「图表尚未加载」。
2. **恢复有意义的失败分支。** 按完整修复版替换 `main.mjs` 中图表分支的整个 `} catch { … }`，包括前面的右大括号，暂时保留 loader 指向 `missing.mjs`。继续点击加载，404 仍在，正文仍可阅读，图表状态更新为「图表暂不可用」。异步事件处理器由此在可降级的地方消费拒绝。

3. **修正说明符并区分求值故障。** 将 loader 改为 `const loadChart = () => import('./chart.mjs');`。先在新文档点击，确认请求成功，正文和「图表已显示」同时存在。再临时在 `chart.mjs` 第一行加 `throw new Error('图表初始化失败');`，在另一新文档点击。此时请求为 200，Console 有 `Error` 和「图表初始化失败」，DOM 仍报告「图表暂不可用」且正文可读。恢复原文件，刷新后点击恢复成功。在同一个文档里反复点击会重用同一模块求值结果，修文件后应重新加载文档。
4. **集中启动和停止。** 先用此时的初版监听，依次点击启动两次、派发一次、停止一次、再派发一次，计数为 2、4。每次启动创建了新的包装函数，空的停止函数未移除任何一个。把 `observer.mjs` 内容整体替换为完整修复版。稳定的函数引用让移除操作找到原监听，`active` 保证重复启动或停止仍只改变一次登记状态。

   再打开新文档，重复两次启动 → 派发 → 两次停止 → 派发，计数为 1、1，Console 只有一次「回调次数：1」。重新启动后再派发应变为 2，停止后继续派发仍为 2。触发启动和停止的是拥有这段监听的入口，模块求值本身只定义方法。

验证初版可逆时，移除新建的 `base.mjs`，用保存的初版恢复其余文件并重新加载，可再次观察到首次 `ReferenceError`。接着应用下节五个文件得到完整修复版。

### 核对完整修复后的结构

在初版目录中添加或替换下面五个文件。用下表对照你的 `js06-study-card`，然后重新加载，先看「进度已就绪」，点击「加载图表」后看「图表已显示」，测试启动两次、派发、停止、再派发得到 1、1。

| 文件 | 修复版保留的行为 |
| --- | --- |
| `base.mjs` | 导出 `startAt = 0` 与 `step = 1`。 |
| `rules.mjs` | 从 base 导入 `startAt`，计算并公开 `initialProgress`。 |
| `progress.mjs` | 从 rules 导入初值，从 base 导入步长，导出 `const ready`、`let progress` 和 `markDone()`。 |
| `main.mjs` | 按需导入 `./chart.mjs`。捕获可选图表的拒绝后记录错误，并把图表区设为「图表暂不可用」。 |
| `observer.mjs` | `start()` 与 `stop()` 使用同一个 `callback` 引用，各自通过 `active` 检查登记状态。 |
| `chart.mjs` | 只导出 `label` 为「图表已显示」。 |

文件 `base.mjs`

```js example=js06-study-card-repair runtime=browser file=base.mjs
export const startAt = 0;
export const step = 1;
```

文件 `rules.mjs`

```js example=js06-study-card-repair runtime=browser file=rules.mjs
import { startAt } from './base.mjs';
export const initialProgress = startAt;
```

文件 `progress.mjs`

```js example=js06-study-card-repair runtime=browser file=progress.mjs
import { initialProgress } from './rules.mjs';
import { step } from './base.mjs';
export const ready = true;
export let progress = initialProgress;
export function markDone() { progress += step; }
```

文件 `main.mjs`

```js example=js06-study-card-repair runtime=browser file=main.mjs
const chart = document.querySelector('#chart');
const loadChart = () => import('./chart.mjs');
document.querySelector('#load').onclick = async () => {
  try {
    const { label } = await loadChart();
    chart.textContent = label;
  } catch (error) {
    console.log(`图表失败：${error.name}：${error.message}`); // => 图表失败：Error：图表初始化失败
    chart.textContent = '图表暂不可用';
  }
};
const boot = document.querySelector('#boot');
try {
  const { mount } = await import('./boot.mjs');
  mount();
  boot.textContent = '进度已就绪';
} catch (error) {
  console.log(error.name);
  console.log(error.stack);
  boot.textContent = `进度暂不可用：${error.name}`;
}
```

文件 `observer.mjs`

```js example=js06-study-card-repair runtime=browser file=observer.mjs
export function observe(target, callback) {
  let active = false;
  return {
    start() {
      if (active) return;
      target.addEventListener('update', callback);
      active = true;
    },
    stop() {
      if (!active) return;
      target.removeEventListener('update', callback);
      active = false;
    },
  };
}
```

### 单独对照吞错与成功

在完整修复版只改一处：在 `chart.mjs` 最前面临时插入 `throw new Error('图表初始化失败');`，保留原导出。新文档点击后，图表状态显示失败。保留这个故障，只把图表分支的 `catch` 内容清空，另开新文档再点击。相同的 200 和求值失败，正文仍可读，状态却停在「图表尚未加载」。撤销空 `catch` 和临时抛错，新文档中点击确认成功。

### 只删除图表目标模块

完整修复后，只删除 `chart.mjs`（先把备份放在服务目录外），另开新文档。先预测，再点击“加载图表”实测。正文出现，进度就绪，对 chart.mjs 的请求返回 404，图表分支捕获拒绝并显示“图表暂不可用”，监听停止后计数不再增加。还原同一文件并再次新加载，进度和正文依旧出现，图表恢复为「图表已显示」。

### 顺着依赖和生命周期阅读模块

遇到模块问题，先确认请求的资源是否正确，再确认导入导出是否匹配，最后看顶层初始化是否读取了尚未准备好的数据。若只是借用能力却触发了额外工作，检查副作用是否应改为显式启动；若修改内部文件总牵动很多消费者，检查公共入口是否暴露过宽。

想继续了解类型时，可选读 [TS-01](../chinese-guides/ts-01-type-system-structural-strict-mode.md#ts-01)。类型可以帮助描述跨模块的数据与函数，却不会改变模块求值顺序，也不会替你清理导入后创建的资源。

### 参考与延伸阅读

- [MDN：JavaScript 模块](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules)——模块作用域、导入导出和依赖求值。
- [MDN：import 声明](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/import)——绑定与说明符规则。
- [MDN：动态 import](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/import)——异步加载、命名空间与失败缓存。
- [Node.js：ECMAScript modules](https://nodejs.org/download/release/v22.14.0/docs/api/esm.html)——Node 的解析、扩展名和互操作边界。
- [Node.js：Packages](https://nodejs.org/download/release/v22.14.0/docs/api/packages.html#package-entry-points)——type、exports 与包入口封装。
