# JS-06 来源核验

2026-12-24（Asia/Shanghai）逐页核对。ECMAScript 和 HTML 采用当日在线规范，Node 使用与实验一致的归档版本 22.14.0。讲义按语言、宿主和构建工具分别解释行为。

| 范围 | 核验内容 | 来源 |
| --- | --- | --- |
| ECMAScript 模块记录与求值 | 先链接依赖图再执行模块，求值会沿依赖递归，正在求值的环内节点不会重复进入。异步依赖完成后，等待它的模块才能完成相应求值。模块记录保留求值错误。 | [ECMA-262 在线草案，页面标记 ECMAScript 2027，Cyclic Module Records](https://tc39.es/ecma262/multipage/ecmascript-language-scripts-and-modules.html#sec-cyclic-module-records) |
| ECMAScript 环境记录 | 导入绑定以间接引用读取导出模块环境的当前值。读取尚未初始化的词法绑定时抛出 ReferenceError。 | [ECMA-262，Module Environment Records](https://tc39.es/ecma262/multipage/executable-code-and-execution-contexts.html#sec-module-environment-records) |
| 浏览器模块图与缓存 | 浏览器的 module map 按请求 URL 与模块类型索引，每个文档或 worker 的图独立。模块图、HTTP 缓存和模块求值错误分别影响重试。 | [WHATWG HTML Living Standard，2026-12-21，module map](https://html.spec.whatwg.org/multipage/webappapis.html#module-map) |
| 浏览器入口调度 | `type="module"`、普通模块脚本的默认调度、`async` 属性和模块跨源请求属于 HTML 宿主行为。 | [WHATWG HTML Living Standard，2026-12-21，script 元素](https://html.spec.whatwg.org/multipage/scripting.html#attr-script-type) |
| 上手与循环例子 | HTTP 环境、正确的 JavaScript MIME 类型、模块作用域和循环读取的早晚，以 MDN 的示例交叉检查教学顺序。 | [MDN JavaScript modules，2026-11-09](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules) |
| 中文模块入门 | 用中文术语对照 HTML 模块入口、具名与默认导出、实时绑定和明确的循环读取时机。 | [MDN JavaScript 模块，中文版，2025-07-16](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Modules) |
| 导出与再导出 | 对照默认表达式取值和默认绑定别名，核实 `export from` 不建立局部变量，以及通配再导出的默认值规则和重名歧义。 | [MDN export，2026-11-17](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/export#re-exporting_aggregating) |
| 顶层等待 | 含顶层 await 的模块会让依赖者等待，有各自独立依赖的模块仍可继续求值。 | [MDN await，Top-level await，2026-11-23](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/await#top-level_await) |
| 静态导入 | 具名、默认、命名空间和别名写法。导入绑定跟着导出方更新，说明符解析由宿主决定。 | [MDN import，2026-11-17](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/import) |
| 动态导入 | Promise 兑现为模块命名空间，读取或求值失败时拒绝。讲义以新文档控制实验变量，未依赖加载错误缓存策略。 | [MDN import()，2026-11-23](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/import) |
| Node ESM | 归档文档说明相对导入扩展名、以 URL 解析和缓存、`import.meta.url` 与 CommonJS 命名空间边界。 | [Node 22.14.0 ECMAScript modules](https://nodejs.org/download/release/v22.14.0/docs/api/esm.html) |
| Node 包入口 | `type` 决定包范围内的文件解释，`exports` 定义根入口与允许的子路径。用包名解析的未公开子路径会被拒绝。 | [Node 22.14.0 Packages，Package entry points](https://nodejs.org/download/release/v22.14.0/docs/api/packages.html#package-entry-points) |
| Node 同步互操作 | 此版本 Node 的 `require(esm)` 仅适用于完全同步的 ESM，依赖图中出现顶层 await 会报 `ERR_REQUIRE_ASYNC_MODULE`。 | [Node 22.14.0 CommonJS，Loading ECMAScript modules using require()](https://nodejs.org/download/release/v22.14.0/docs/api/modules.html#loading-ecmascript-modules-using-require) |
| 监听生命周期 | 用同一个事件类型、监听函数引用与捕获标志解除监听。初版创建不同包装函数的做法专供故障对照。 | [MDN EventTarget.removeEventListener()](https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/removeEventListener) |
| 构建产物 | 以 webpack 的静态 ESM 分析、`sideEffects` 与未使用导出为具体构建器例子。按需导入和产物拆分分别由语言与工具解释。 | [webpack Tree Shaking](https://webpack.js.org/guides/tree-shaking/) |

本地验证执行 `node scripts/verify-js06-examples.mjs`。脚本从讲义抽取文件，使用临时 HTTP 服务验证真实 Chrome 请求、DOM 和 Console，在独立 Node 进程验证本地包。两份记录分别保存宿主版本和观察结果。[浏览器证据](./evidence/js-06/examples/browser-results.json) [Node 证据](./evidence/js-06/examples/node-results.json)
