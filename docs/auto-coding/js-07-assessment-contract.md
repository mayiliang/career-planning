# JS-07 专项选修考核 · #40

2026-12-31（Asia/Shanghai）。[题源](../knowledge/knowledge-base/01-javascript-browser.md#js-07-迭代协议元编程与资源生命周期)沿用五题和 10、15、35、25、15 分配。[讲义](../knowledge/chinese-guides/js-07-iteration-metaprogramming-resources.md#js-07)保留原锚点、原例和 PREJS-06。只查某一处机制，可以返回原文。准备检查给出同步、等待和代理的补读入口，没有阅读百分比门槛。挑战仍由学习者主动确认学完后发起，M4 仍需通过 M3 并间隔至少七天。

合同查询发布 `js07-iteration-v1`，AUTO 取 CODING，练习活动为 `strict-practice@js07-iteration-v1`。路线的 ASSESSMENT_READY_CODES 只统计推荐范围内的发布项。framework-foundation-v3 不增加节点或依赖。主动选择在学焦点可继续，完成或暂缓后不会让它成为任何方向的前置。JS-01、02、03、05 和 VUE-02 的原合同、资料与选节不变。

## 旧题如何判到新题

下表省略 [示例清单](../knowledge/assessment-contracts/js07-iteration-v1.json) 中的 js07- 前缀。操作、断言和下列故障约束均为本站教学决定。

| 原题 | 保留与修订 | 对照依据 |
| --- | --- | --- |
| 1 定位协议、不变量、清理 | 逐处指明要验证的行为。中文主讲义含全部必答内容，中文 MDN 可交叉查证 | iterator、generator、page-close、pending、receiver、invariant |
| 2 break、throw、代理 | 从第一次推进说到归还。消费者处理失败会触发关闭，生产者推进失败由生产者收尾。注入位置在暂停的 yield，内部可以捕获。对照 child 与目标的 getter | generator、once、next-value、throw、next-error、page-close、receiver |
| 3 惰性分页、单页、closeCount | 保留两页、退出点和单页 5。按五组分别交预测、操作、实际、原因、断言、重置及自己修改的行。允许复用帮助函数，等全部工作结束再判断 | audit、next-error、one-page、page-close、pending、invariant |
| 4 混合症状 | 限制到下表四组。允许说明记录不足并提出能区分候选的观察。故障触发时保留失败，按修复后的状态验收 | audit、逐项撤销分页故障、next-error、每次只改一处再恢复、pending、receiver、invariant |
| 5 三分钟复述 | 用一个逐页任务交接集合、游标、生成器、代理、所有权和等待成本，显式管理只讲责任边界 | iterator、generator、audit、page-close、receiver |
| 复测变式 | 第 1 题找暂停点和分页记录，第 2 题说出两种抛错的区别，第 3 题交同步脚本与可逆差异，第 4 题排除额外推进并撤销，第 5 题交接不变条件 | generator、once、next-value、throw、pages 和修复后的 audit |

## 什么记录能排除一个解释

| 只在指定范围检查 | 操作与证伪 |
| --- | --- |
| 启动、推进与取页 | 将 audit 的 faults 改为 ['预取']。一个游标、一次启动、一次推进，取 2 在交 1 前。换游标再消费可见新启动，原游标多推进可见第二次推进。仅有屏幕 1、2 不能区分。 |
| 结束和归还 | ['重复'] 只通知一次却两次还 A，查 finally 内多余调用。next-error 中改为重复结束，比较 held 保护前后，两次通知可只还一次。未借到时应还零次。 |
| 第二页等待与提交 | 固定 await started 再取消。检查 token 是否传入、是否登记和响应、放行前工作数。漏传和收到却忽略可有同一结果。再去掉 current，迟到页才写入。恢复判断和传参，检查监听、工作、屏幕与池。 |
| 固定属性和读取 | ['伪造'] 给锁定的自有 id 报 99。撤销恢复 7，再按 invariant 只改可写条件。不可配置本身不足以推断失败。getter 名字错时比较接收对象身份。 |

组合时同时加入预取、重复、伪造。依次删去一个再重跑，记录剩余错误。原来的“return、重复消费、不变量”无法解释 [pages 的提前请求反例](../../scripts/verify-js07-examples.mjs)。只有最终打印结果不能说明实现正确。

## 复测补丁

从 faults 为空的 audit 开始。只替换循环，通知计数的预期从 1 改为 0。下列差异在[行为检查](../../scripts/verify-js07-examples.mjs)中正反应用并核对源码。没有改动包装器、取页、页面消费、代理和异步实验。

```diff
-for (const page of iterator) {
-  consume(page);
-  break;
-}
+consume(iterator.next().value);
+const stop = new Error('stop');
+let caught;
+try { iterator.throw(stop); } catch (error) { caught = error; }
+if (caught !== stop) throw new Error('原错误丢失');
-const expected = ['推进 取1 交1,2', '1,2', 1, 1, 'A', 'A', 1, 'A', 7];
+const expected = ['推进 取1 交1,2', '1,2', 1, 0, 'A', 'A', 1, 'A', 7];
```

## 技术核验

2026-12-31 复核 ECMA-262 第 16 版（2025）、当天的 WHATWG DOM Living Standard 与 MDN 在线正文。

- [IteratorClose](https://tc39.es/ecma262/2025/multipage/abstract-operations.html#sec-iteratorclose) 和 [AsyncIteratorClose](https://tc39.es/ecma262/2025/multipage/abstract-operations.html#sec-asynciteratorclose) 的第 3–8 步支持查找关闭方法、保留原抛出完成和异步等待。何时调用还需看消费路径。
- [异步生成器对象](https://tc39.es/ecma262/2025/multipage/control-abstraction-objects.html#sec-asyncgenerator-objects) 中 AsyncGeneratorEnqueue 和 AsyncGeneratorCompleteStep 分别追加和取出队首请求。[Generator.prototype.throw 的描述](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Generator/throw#description)说明为什么注入可能被内部捕获。
- [AbortSignal](https://dom.spec.whatwg.org/#interface-abortsignal) 与 [采用信号的 API 指南](https://dom.spec.whatwg.org/#using-abortcontroller-and-abortsignal-objects-in-apis)区分已取消和运行中停止并按原因拒绝。提交前的归属检查属于应用逻辑。
- [中文迭代协议](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Iteration_protocols)的可迭代协议、迭代器协议和内置语法示例支持区分入口和推进。[中文 Proxy](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Proxy)的对象内部方法与陷阱表、[中文 Reflect](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Reflect)的静态方法表用于定位读取与描述符。三篇概述不足以独立推出本站的取消、池计数和组合修复要求。
- [handler.get 的不变量](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Proxy/Proxy/get#invariants)区分不可写且不可配置的自有数据属性，以及无 getter 的不可配置自有访问器。后者应读到 undefined，本题只固定前者。

[验证记录](js-07-assessment-validation.md)另列证据、预算和历史限制。

## 2027-01-01 返工核验

当天复读 MDN 中文在线版的 [Proxy 术语](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Proxy#术语)和 [Reflect 静态方法](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Reflect#静态方法)。前者查陷阱与不变量，后者查 Reflect.get 的 receiver 参数。迭代协议只在同名资料查找。复测不列两篇代理补充资料。

新建 JS-07 第三题保存 sourceBoundRun 标记。运行后修改代码会撤销自检，改回去也要重跑。提交前用当前脚本运行两条具名断言 contract-normal、contract-boundary。复测需对已推进的游标调用 throw，传入直接构造或用变量保存的 Error('stop')，捕获后对照对象身份。仅在包装器内部转发 throw(error) 不算注入。

练习与新挑战使用锁文件已有的 Acorn 8.19.0 做静态检查。它可以识别空 finally、未调用的具名生成器、缺少具名断言、字面量比较、直接写出的通过标记等明显问题。运行记录还须来自同一份源码，状态成功且两行标记齐全。源码标识仅用于发现错配，可碰撞、可伪造。复杂别名、动态构造、不可达分支和实际断言含义仍需复核。未设置标记的旧挑战继续按保存时的规则重评。
