# JS-02 原型、对象模型与 this 考核合同

2026-12-27（Asia/Shanghai），基线 108a48d。适用于 [JS-02 题源](../knowledge/knowledge-base/01-javascript-browser.md#js-02)、[主讲义](../knowledge/chinese-guides/js-02-prototype-object-model-this.md#js-02)和 [js02-receiver-v1 摘要清单](../knowledge/assessment-contracts/js02-receiver-v1.json)。新活动为 `strict-practice@js02-receiver-v1`，AUTO 解析到 CODING。

## 前置与衔接

[framework-foundation-v3](../../packages/shared/src/domain/learning-route.ts) 在 JS-01、JS-03 之后建议 JS-02，再到 WEB-01、JS-04、JS-05、JS-06。先分清变量和对象身份，才能更方便地用身份断言区分“谁有属性”和“谁在调用”。JS-02 用 [PREJS-03](../knowledge/chinese-guides/javascript-objects-properties-methods.md#prejs-03) 提供对象基础，可补读 [PREJS-05](../knowledge/chinese-guides/javascript-strict-mode.md#prejs-05)。讲义就地解释最小事件接口，无需先学页面事件。JS-02、JS-03 均无知识点硬前置，两者的相关记录独立保留。JS-03 可查阅 getter 并返回，JS-02 可回看共享引用。

已审和已发布各 16 项。无框架方向的 NONE 补齐缺项后停止，未选择方向仍提示选择，已有学习焦点优先。JS-02 不阻塞 WEB-01、JS-04、React 或 Vue。参见[能力展示](core-route-presentation-contract.md)、[关系来源](knowledge-graph-relation-contract.md)与[分组浏览](material-reading-navigation-contract.md)。

## 从旧题到可复核的提交

| [旧题](../knowledge/assessment-contracts/framework-foundation-legacy.json) | 本版判据 |
| --- | --- |
| 1 定位 | 逐项写出讲义、实验、故障与两篇中文 MDN 的小节和用途。英文核验资料不单独出题。 |
| 2 图示 | 变量沿声明环境找。child 自有 name，parent 自有 tone，grand 自有 tone、tags、say 和 label。标出内部原型和实际访问节点，解释遮蔽、删除、共享与 getter 的接收对象。 |
| 3 最小产出 | 站内脚本和原型图，逐项对照下表、绑定监听基线、移除记录、apply、简化实现和原生构造。须有预期、实测、身份和断言。 |
| 4 排错 | 原题未指定由谁调用。把 undefined 固定在严格普通方法脱离后由 invoke 直接调用，另测工厂误用 other、构造丢弃显式返回。候选限调用形式、箭头词法环境、绑定与构造返回规则。保留单项反证和组合故障逐个撤销后的回归。 |
| 5 三分钟复述 | 解释 class 实例字段与共享方法，举例比较稳定的继承关系和可替换的组合依赖。 |
| 复测 | 五题分别定位、解释、运行、撤销、交接同一变式。仅把 listener 从 bound 换成 user.say，再逆向恢复。方法、名称、目标、事件构造、原型和构造实验均不变。 |

| 首考调用 | this | 返回或异常 |
| --- | --- | --- |
| user.say() | user | Ada |
| f() | undefined | 读 name 抛 TypeError，捕获后继续 |
| f.call(other) | other | Lin |
| f.bind(user).call(other) | user | Ada |
| user.make() 的结果以 other 调用 | user | Ada |

[独立实验](../knowledge/chinese-guides/js-02-prototype-object-model-this.md#追踪五次调用和一次派发)的目标名为 Bell。监听期间记录实际接收对象、currentTarget 与目标是否相同、读出的名字。绑定、未绑定、恢复三轮分别为 user/true/Ada、target/true/Bell、user/true/Ada。每轮用原函数移除后再派发，记录仍只有一行。页面按钮是演示对照，站内 Worker 不依赖 document。

miniBind 只评普通调用、接收对象、参数顺序和返回。miniNew 只支持有对象原型且可普通调用的普通构造函数。默认返回、数字与 null 保留新实例，显式对象（含 `{kind:'override'}`）及函数按身份返回。原生绑定构造另查预置参数、实例原型和 other 未改写。简化版不考绑定构造、类、内置对象、特殊原型回退或反射等价性。

## 评分与兼容

练习只核第 3、4 题。M1–M3 不带复测补丁，M4 不带首考排错节。只交打印标记、全换箭头、缺脱离异常、漏组合回归或混淆派发返回值不能代替必交证据。复测额外否决改变其他输入、漏移除或恢复。两个客户端断言只提供自检记录，最终需按源码、解释与实测交叉核对。

[服务端](../../apps/server/src/services/async-pilot-context.ts)先检查所有必需小节和示例摘要，全量预算 24,000 字符，再过滤阶段正文、摘要与题面链接。缺节、错摘要或超预算只保留练习结构草稿，新挑战在模型调用前拒绝。新挑战创建时保存依据，评分和重评复用快照。旧 strict-practice 沿用原 ID，新练习另存。旧挑战无完整快照时只用保存题目和历史题源，页面显示限制，歧义留给人工复核。新版本缺快照拒绝语义评分。知识点编号、路径、旧锚点、原十一例、关系和分组不变，无数据库迁移或强制重考。

## 技术核验

2026-12-27（Asia/Shanghai）打开 MDN 当日在线版。以下资料用于机制核对，具体名字、故障补丁、顺序和分数边界为课程设计。[实测记录](js-02-validation.md)另列。

- [继承属性](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Inheritance_and_the_prototype_chain#继承属性)及[英文原型链](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Inheritance_and_the_prototype_chain#inheritance_with_the_prototype_chain)用于查找和遮蔽。[函数上下文](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Operators/this#函数上下文)及[严格调用与箭头](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/this#function_context)用于区分独立调用与外层捕获。
- [new 的构造步骤](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/new#description)核对原型与返回值。[绑定函数作为构造器](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Function/bind#bound_functions_used_as_constructors)核对预置实参与接收对象。
- [EventTarget](https://developer.mozilla.org/en-US/docs/Web/API/EventTarget)与[派发方法](https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/dispatchEvent)核对 Worker 可用性、同步调用及布尔返回。[监听器中的 this](https://developer.mozilla.org/en-US/docs/Web/API/EventTarget/addEventListener#the_value_of_this_within_the_handler)核对普通元素监听器与 currentTarget。
