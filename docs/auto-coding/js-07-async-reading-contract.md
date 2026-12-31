# JS-07 异步分页选读合同 · #39

2026-12-31（Asia/Shanghai），基线 `3e60415`。[验收与运行证据](js-07-async-reading-validation.md)

## 从哪里进入，什么时候返回

- [JS-05 可取消的等待](../knowledge/chinese-guides/js-05-promise-errors-async-control-flow.md#可取消的等待需要处理开始前和结束后的情况)的计时器示例之后，单列一节选读。会等待一次操作、传递信号即可进[异步迭代](../knowledge/chinese-guides/js-07-iteration-metaprogramming-resources.md#异步迭代把等待也纳入协议)。读完[取消对照](../knowledge/chinese-guides/js-07-iteration-metaprogramming-resources.md#取消请求和停止消费需要合作)，能分别指出工作结束、提交许可和归还证据，就返回任务组。需要复习时可直达原等待或旧清理的版本判断。
- 从 JS-01 闭包清理到[同步资源](../knowledge/chinese-guides/js-07-iteration-metaprogramming-resources.md#让资源的打开和关闭待在一起)，沿原链接看异步分页。知道第一页后退出时谁请求关闭、等到哪一步就可以返回。保留游标和生成器路径。局部缺口可就地补同步游标、生成器暂停或 PREJS-07 的 await，不需要提前通读代理、属性描述符或整篇 JS-07。
- JS-07 保留 PREJS-06 直接前置和 B01 现有概念 ID。两条选读都不形成路线边。JS-05 的直接后继仍为 JS-06，沿用 [#38](async-pilot-guidance-contract.md) 的短文判断与课程顺序。整篇进度只按原阅读器规则写入。无存储结构、标识、旧分组或来源迁移。

## 两个暂停位置

`js07-async` 保留第一页退出，`js07-cancellation` 保留交甲后、取乙前取消。`js07-one-page` 单独等待旧题的 `Promise.resolve([5])`，一次交数组，再拆成数字。另两段都使用两页 1、2 和 3、4，未启用预取。下表前五行对应 `js07-page-close`，余下对应 `js07-pending`。

|动作|请求页 / 交付页|资源与结果|
|---|---|---|
|读完|12 / 12|最后推进完成清理，循环后继续|
|用完 1、2 后 break|1 / 1|循环通知关闭，清理后继续|
|处理失败|1 / 1|同样通知，清理后外层捕获原处理错误|
|第二页读错|12 / 1|生产者清理，推进以原读取错误拒绝，无额外通知|
|在 yield 手动结束|1 / 1|推进 done 为 false，关闭后得到结束值和 true|
|开始前取消|无 / 无|未借、未取，第一次推进以原原因拒绝|
|正常或普通读错|12 / 12 或 1|正常收到第二页再关，出错由生产者先归还|
|漏传信号|12 / 12|停止时在读 1，放行后交付，屏幕保留 1、2，手动关|
|响应信号|12 / 1|停止时在读 0，清理后推进以原取消原因拒绝|
|等待中调用 return|12 / 12|停止时在读 1，放行后推进仍有值，结束请求等待清理|

开始通知在第二页登记完完成入口和可选监听后才发出。工作数、真实监听数和池中名额分开查。响应信号后到归还前存在工作数为 0、名额仍为 0 的阶段。所有取得名额的路径只归还一次，重复结束不增加名额。这是实验约定。手动放行确保错误版本也结束，不能据此推断真实请求必能撤销，或任何自定义迭代器都有同样的请求队列。

## 题源边界

[JS-07 旧题](../knowledge/knowledge-base/01-javascript-browser.md#js-07-迭代协议元编程与资源生命周期)的第 3 题和复测可以分别查到异步页、关闭计数、同步 return 与 throw、代理不变量。此处补齐等待中的取消路径，未组合发布完整工程或第 5 题复述。第 4 题原候选不足以定位所有故障。

- 若取 2 在交 1 前，先查生产者预取。检查 return 只能说明是否通知，重复消费需要另一条启动记录，代理不变量无法说明取页时机。
- 若取 2 后离开，检查是否把信号传到了工作、监听是否生效、结束请求是否排队。即使已停止更新画面，工作仍可能继续。三个旧候选都没有覆盖这些原因。
- 两次归还可能来自重复关闭或多个清理出口。需要同时记录借用标识、关闭次数、归还次数和池中名额。单次通知也可能多还，重复调用也可以只还一次。

建议独立审题时提供请求时序和资源身份，明确是否允许预取，单独考察在途停止及迟到提交。保留旧题、版本与历史判分。JS-05 的机制选节按三级标题取整节，入口紧随等待并单列同级标题，避免选读内容成为已审依据。

## 核验依据

2026-12-31（Asia/Shanghai）查阅以下正文。规范解释语言与信号行为，分页输入、单名额、错误对象、等待开关和页面提交策略为本站教学选择。

- ECMA-262 第 16 版（2025）[ForIn/OfBodyEvaluation](https://tc39.es/ecma262/2025/multipage/ecmascript-language-statements-and-declarations.html#sec-runtime-semantics-forin-div-ofbodyevaluation-lhs-stmt-iterator-lhskind-labelset) 与 [§7.4.13 AsyncIteratorClose](https://tc39.es/ecma262/2025/multipage/abstract-operations.html#sec-asynciteratorclose)。区分取值失败与循环体退出，查找可选 return、等待调用结果，核对循环体原抛错的优先级。
- 同版 [§27.6 异步生成器](https://tc39.es/ecma262/2025/multipage/control-abstraction-objects.html#sec-asyncgenerator-objects) 的 [next](https://tc39.es/ecma262/2025/multipage/control-abstraction-objects.html#sec-asyncgenerator-prototype-next)、[return](https://tc39.es/ecma262/2025/multipage/control-abstraction-objects.html#sec-asyncgenerator-prototype-return)、[入队](https://tc39.es/ecma262/2025/multipage/control-abstraction-objects.html#sec-asyncgeneratorenqueue)与[完成队首请求](https://tc39.es/ecma262/2025/multipage/control-abstraction-objects.html#sec-asyncgeneratorcompletestep)。在 yield 暂停时可以恢复，在执行中的 await 后面排队不会替读取调用 abort。
- WHATWG DOM Living Standard 当日在线版 [§3.2 AbortSignal](https://dom.spec.whatwg.org/#interface-abortsignal) 核对 reason、throwIfAborted 与取消通知。MDN 英文当日在线版 [实现可取消 API](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal#implementing_an_abortable_api) 和 [for await...of](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/for-await...of#description) 补充预取消、未完成等待、监听移除与提前退出的读者视角。
