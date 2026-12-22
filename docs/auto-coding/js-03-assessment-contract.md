# JS-03 相等判断与对象图考核

2026-12-22（Asia/Shanghai），基线 59f5dae。现行[题源](../knowledge/knowledge-base/01-javascript-browser.md#js-03)、[主讲义](../knowledge/chinese-guides/js-03-types-equality-copy-immutability.md#js-03)、[代码块摘要](../knowledge/assessment-contracts/js03-graph-v1.json)和[验证记录](js-03-validation.md)配套使用。

## 学习边界

原 B01 把 JS-02 当成必读，个人路线没有这条边。共同基础仍按 JS-01、JS-03、WEB-01 推荐，JS-03 没有站内知识点硬前置。讲义就地解释身份、读取、自有属性、展开与 getter。[PREJS-03](../knowledge/chinese-guides/javascript-objects-properties-methods.md#prejs-03)可按需往返，函数和变量短文沿它继续查阅。JS-02 作为相关知识提供原型和访问器，属性描述符另有短文。REACT-01 直接依赖 JS-03，VUE-02 仍只推荐回看。旧分组顺序不决定依赖。

## 从旧要求到可检查的证据

| 原要求 | 讲义与固定输入 | 判据 |
| --- | --- | --- |
| 未给题面的 15 次判断 | 《先预测十五次比较》《核对十五次比较》《相等比较先决定你想比较什么》。first、second 各自创建 id 为 7 的对象，alias 引用 first | 依次检查数字与字符串、两种空值、NaN、带符号零、includes、indexOf、Set、Map 和三个对象判断。按表序提交唯一一行 `// 原始预测：` 加 15 个连续大写 T/F。答案为 `FTTFFTTFTTTTTFF`，至少 13 项正确，另交实测及错因 |
| 克隆或说明拒绝理由 | 《structuredClone 能解决什么不能解决什么》《从共享对象到独立快照》。时间戳 0、Map 的 x 为 1、Set 含 1、child.n 为 1、self 指向 fixture | 固定图必须能克隆。新根、日期与时间、集合类型和成员、child 隔离、self 回指副本分别核对。两条地址路径共享同一个新地址。仅函数输入允许拒绝，须解释 DataCloneError |
| 更新 A 不改变 B | 《不可变更新沿修改路径创建新对象》。A、B 是与循环根分开的两张卡片，共用 fixture.child | nextA.child.n 为 2。旧 A、B、fixture 均为 1。根和 child 换身份，keep 复用 |
| 数组只有结论 | 同一实验中 7、8 号值为 1、4，仅改 7 号 | 新数组为 2、4，原数组仍为 1、4，7 号新建，8 号复用。js03-array 先改旧项再复制，必须失败 |
| 从 B 写入后 A 也变化 | 《分开排查串改和克隆异常》。每次重建初始数据，使用旧 B，单独应用 js03-shallow-b | 共享路径和浅拷贝层级共同解释 1、1、1 变成 2、2、2。克隆仍成功。沿 B.child 复制后，旧 A/B 都不变 |
| 循环复制异常 | 同节 js03-json-cycle 与 js03-json-control | 捕获 TypeError，旧 B 路径仍能隔离。无环时 Date 成字符串，Map、Set 成空记录。两块补丁可叠加，按任一顺序撤销都要能观察剩余错误 |
| 仅改既有键 | 《只改已有键的值》。js03-retest 在 self 赋值后执行 `fixture.map.set('x', fixture)` | x 与 self 均指向 clone 且都不指向 fixture。错把 x 指回原根时即使 self 正确也失败。重做同一预测、类型、状态、数组检查，删该行恢复 x 为 1 |

讲义用身份比较生成布尔值和标签后才序列化。JSON 往返不能作为通用克隆，缺 A/B 隔离不能通过。预测分数不能抵消任一必交实验。低于门槛或没有唯一答案行会记录否决项，按共享裁决进入人工复核，不能自动通过。服务端只对明确提交的答案行计分，无法证明填答时间。解释和实验语义须结合源码、观察、反证及回归核对。

## 发布与历史

- 独立版本 `js03-graph-v1`，活动 `strict-practice@js03-graph-v1`。AUTO 解析为 CODING。题 3 使用站内 JavaScript Worker。练习只核对第 3、4 题。两条可见断言只作结构证据，缺少语义复核的 JS-03 练习保留草稿。
- M1 至 M3 依次交资料定位、机制和引用图、预测与实验、三候选排错、三分钟复述。M4 依次定位变式、解释双回指、交变式证据、反证错误指向并恢复、三分钟复述快照与路径复制。仅 M4 发送复测小节，首考独立故障小节只用于练习和首考。各阶段保留克隆、浅拷贝、数组和身份机制。
- 先按 24,000 字符预算检查全部完整小节和代码摘要，再过滤阶段。缺失、超限或摘要不符时不请求模型，不新建挑战。创建时保存题目和机制快照，评分与重评只按当时依据。外部链接只作定位元数据。
- 沿用知识点标识、路径、锚点、分组与原有 15 个示例 ID。无数据表迁移。历史 `strict-practice` 按[发布前原文](../knowledge/assessment-contracts/framework-foundation-legacy.json)只读解析，结构草稿和带版本活动按稳定 ID 分开。无快照旧挑战展示依据限制，不追加新版预测计分。关系同步沿用来源识别和事务，保留人工关系。

## 一手核验

2026-12-22（Asia/Shanghai）核对下列在线正文。日期列为当日页面标注的更新版本。前七篇为中文题源，最后一篇为补丁设计的技术依据。题序、分数、输入和操作方向由本站确定。

| 正文 | 页面更新 | 核验范围 |
| --- | --- | --- |
| [MDN 数据类型](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Data_structures) | 2025-07-16 | 原始类型、数据属性与访问器读取 |
| [MDN 相等比较](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Equality_comparisons_and_sameness) | 2025-12-11 | 宽松和严格相等、同值比较、SameValueZero、对象身份 |
| [MDN Window.structuredClone](https://developer.mozilla.org/zh-CN/docs/Web/API/Window/structuredClone) | 2025-06-24 | 自引用、克隆和转移区别 |
| [MDN Array.prototype.map](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Array/map) | 2025-10-23 | 回调返回值决定新数组各元素 |
| [MDN JSON.stringify](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify) | 2026-11-02 | 循环异常、toJSON 与可枚举属性 |
| [MDN WorkerGlobalScope.structuredClone](https://developer.mozilla.org/zh-CN/docs/Web/API/WorkerGlobalScope/structuredClone) | 2025-06-24 | Worker 全局 API 与不可序列化输入 |
| [MDN 带键集合](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Keyed_collections) | 2025-12-05 | Map、Set 成员及键值相等规则 |
| [WHATWG HTML §2.7.4](https://html.spec.whatwg.org/multipage/structured-data.html#structuredserializeinternal) | Living Standard 2026-12-21 | 先登记原对象，再用同一 memory 序列化 Map 的键和值，保留重复引用和环 |
