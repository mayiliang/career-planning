# JS-07 同步迭代与资源清理选读约定

2026-12-29（Asia/Shanghai），Issue #35，基线 `10508b5`。产品边界见[决策记录](DECISIONS.md)，实测见[验证报告](js-07-iteration-reading-validation.md)。

## 两个可以独立返回的入口

- 从 [JS-01 回调清理](../knowledge/chinese-guides/js-01-execution-context-scope-closure.md#回调结束使用后要解除谁的引用)进入[打开和关闭](../knowledge/chinese-guides/js-07-iteration-metaprogramming-resources.md#让资源的打开和关闭待在一起)。借用位置的人安排归还。先看普通函数返回前执行清理，再看交出一行后暂时保留位置。能解释读一行退出后谁通知、谁归还，就可返回。需要时查 [PREJS-06](../knowledge/chinese-guides/javascript-exceptions-and-finally.md#prejs-06)、[生成器](../knowledge/chinese-guides/js-07-iteration-metaprogramming-resources.md#生成器把暂停位置保存在函数里)和结果对象。
- 从 [JS-03](../knowledge/chinese-guides/js-03-types-equality-copy-immutability.md#js-03) 进入[迭代器](../knowledge/chinese-guides/js-07-iteration-metaprogramming-resources.md#可迭代对象和迭代器分工不同)。先用集合、闭包和结果对象解释两个位置，必要时回查[两份独立状态](../knowledge/chinese-guides/js-01-execution-context-scope-closure.md#两次创建会得到两份独立状态)。在 2 到 4 的范围交替读四次，能解释共享时的 2、3、4、完和独立时的 2、2、3、3，就可返回。
- 继续排查时，先看[读取故障](../knowledge/chinese-guides/js-07-iteration-metaprogramming-resources.md#next-出错和消费者退出不是一回事)，再按需查[暂停处抛错](../knowledge/chinese-guides/js-07-iteration-metaprogramming-resources.md#向暂停位置传值和抛错)与[清理暂停](../knowledge/chinese-guides/js-07-iteration-metaprogramming-resources.md#return-请求结束但清理代码也可能暂停)。[B01](../knowledge/materials/b01.json) 只把 PREJS-06 列为同步清理的直接基础。PREJS-07 用于等待和取消，PREJS-08 用于代理的固定属性。不同小节不会自动添加路线前置。

## 如何判读分页日志

本站选用内存数组 `[[1,2],[3,4]]`。生成器一次交一页，消费者逐项处理，提前结束的位置固定在用完 2 之后。请求日志在取页函数内写入。关闭通知只算调用 `return` 的次数。释放次数在资源池实际归还名额时增加。对照先看事件顺序，再看剩余名额和错误对象。具体输出见[两轮 Worker 记录](evidence/js-07-iteration/worker.json)。

|结束位置|请求页|消费项|return 次数|清理与传播|
|---|---|---|---|---|
|自然耗尽|1、2|1 至 4|0|最后推进时归还一次|
|break|1|1、2|1|循环通知，归还一次|
|循环体失败|1|1、2|1|先归还一次，再传出原处理错误|
|手写 next 读取失败|1、2|1、2|0|取第二页失败，修复后生产者归还一次再抛原错误|
|调用者连续结束|1|1、2|2|生成器只进入一次清理|
|向首次 yield 注入 stop|1|1、2|0|调用 throw，归还一次后原错误传出|

漏清理使可用名额为 0，重复归还使其变成 2。修复分别放在读取错误出口和资源持有状态检查处。预取故障在交付第一页之前取了第二页，页码断言会失败。重复展开耗尽的游标时没有新请求，重新创建后才有两次取页。只归还一次是示例的业务约束。未启动的生成器在函数体内尚未取得资源，内部捕获异常可以继续，清理时再次产出值可能让结束请求返回未完成。

## 原题覆盖与发布边界

对照[JS-07 旧题](../knowledge/knowledge-base/01-javascript-browser.md#js-07-迭代协议元编程与资源生命周期)。第 1、2 题可查同步协议、暂停和关闭，代理仍由 [#33](js-07-proxy-reading-contract.md) 解释。第 3 题和复测补足同步分页、提前结束、注入异常和资源计数。第 4 题把多读、重复消费和重复归还分开证伪。旧题限定的排错候选未必包含预取，教学实验允许从真实请求位置排查，不据此扩大旧题评分。未交付异步页 `Promise.resolve([5])` 与代理合并的完整产物、异步取消回归或第 5 题的综合复述考核。未发布 JS-07 考核，也未改变旧题合同。

## 技术依据

2026-12-29（Asia/Shanghai）核对 MDN 英文在线版与 ECMA-262 第 16 版（2025），并检查规范片段标识。

- [MDN 迭代协议的错误处理](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Iteration_protocols#errors_during_iteration)区分读取失败、调用者退出和耗尽。[循环体求值](https://tc39.es/ecma262/2025/multipage/ecmascript-language-statements-and-declarations.html#sec-runtime-semantics-forin-div-ofbodyevaluation-lhs-stmt-iterator-lhskind-labelset)给出取下一项和离开循环体的分支。[IteratorClose](https://tc39.es/ecma262/2025/multipage/abstract-operations.html#sec-iteratorclose)规定如何查找并调用可选的 return。
- [MDN throw](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Generator/throw)与 [MDN return](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Generator/return)解释暂停处注入、内部捕获与清理暂停。规范的 [GeneratorYield](https://tc39.es/ecma262/2025/multipage/control-abstraction-objects.html#sec-generatoryield)、[GeneratorResumeAbrupt](https://tc39.es/ecma262/2025/multipage/control-abstraction-objects.html#sec-generatorresumeabrupt)、[return](https://tc39.es/ecma262/2025/multipage/control-abstraction-objects.html#sec-generator.prototype.return) 和 [throw](https://tc39.es/ecma262/2025/multipage/control-abstraction-objects.html#sec-generator.prototype.throw)用于核对暂停、初始与完成状态。
