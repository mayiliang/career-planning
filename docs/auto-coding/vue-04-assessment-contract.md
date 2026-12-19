# VUE-04 组件接口与设计考核

2026-12-19（Asia/Shanghai）。[题源](../knowledge/knowledge-base/11-vue-development.md#vue-04)沿用 DESIGN_CASE。直接前置只有 VUE-03。使用 VUE-01 工程，在答卷中粘贴设计、可运行文件和实测记录。工具按文本接收设计报告，不在站内脚本执行器运行 SFC。练习只取首考题 3、4，按设计题栏目说明场景、选择、预期、实际、排错、证据和出处。

## 从旧题到操作

| 要求 | 讲义定位 | 输入、动作和判断 |
| --- | --- | --- |
| 题 1 原五项机制与类型化宏 | [主讲义](../knowledge/chinese-guides/vue-04-typed-components-slots-model-teleport.md#vue-04)中的七组独立示例 | 为下表每项操作定位中文小节，另列官方资料及用途。补齐透传和类型宏的独立来源 |
| 题 2 受控模型、业务意图和逻辑树 | emit 不会沿组件树自动冒泡也不能用来等待保存、Teleport 移动 DOM 不改变组件的归属 | 展开两个具名模型，区分值、请求和采纳。解释 save 不能证明持久化成功，注入与事件按逻辑父子关系处理 |
| 题 3 唯一权威值、插槽和属性 | [谁决定筛选结果](../knowledge/chinese-guides/vue-04-typed-components-slots-model-teleport.md#谁决定筛选结果) | 书、第 1 页到第 2 页，再请求 3 仍为 b。切换排版读出 b、2、30。输入 ! 回写书，图回第 1 页显示 c。对照框值、prop、父层、结果和提交，核对标签、描述、禁用与一次 input |
| 题 3 确认浮层与 loading/error | 同节 ConfirmNote、App 和原有 body 例 | 单独检查 #overlays 直属关系、取消初焦、Tab、背景点击和聚焦。改周五后取消或 Escape，原稿保留。确认进入保存中，失败保留原稿，重试成功才替换，重开和 F8 卸载均核对焦点和事件 |
| [#20 后移的自定义日期](vue-03-assessment-contract.md) | [日期组件附件](../knowledge/chinese-guides/vue-04-typed-components-slots-model-teleport.md#日期组件附件) | 输入 modelValue 初始 null。选择 2026-12-19、直接注入 2026-02-30、清空，各一次 update:modelValue，类型依次为字符串、字符串、null。每步实际提交，第二次保留前值，第三次为 null |
| 题 3 六例和题 4 限定排错 | [六个独立反例](../knowledge/chinese-guides/vue-04-typed-components-slots-model-teleport.md#六个独立反例) | 依次检查共享写入、日期放行、插槽类型、私有副本、双监听和非模态。只在组件合同及浮层边界内排查组合故障。保留原四个候选，分别用取消、事件与提交、错误字段诊断、目标与背景操作检验。单修任一处时另一个故障仍在 |
| 题 5 评审 | 选通信方式之前先说明责任、六例末段 | 用兄弟组件的协调范围解释为何无需全局 store。关闭应表达业务结果，传送不隔离权限 |
| M4 单变量复测 | [只延迟查询确认](../knowledge/chinese-guides/vue-04-typed-components-slots-model-teleport.md#只延迟查询确认) | 仅开启 delayed，200 ms 是手动逻辑任务。两轮刷新，均翻到 b，再分别请求图、!。待定仍交书和 2，释放后分别交图和 1、书和 2。定位机制、解释、实现、反证和交接共五题，保留日期、分页、排版和模态检查 |

## 阶段与历史

[夹具清单](../knowledge/assessment-contracts/vue04-contract-v1.json)登记 HTML、四个组件和七份补丁。完整检查九节和 24,000 字符上限，再按阶段发送整节。练习和 M1–M3 去掉延迟节，M4 去掉故障节。首考正确版直接修改 prop、用 any、事件含混、误判安全或缺少实际证据均不能通过。复测两轮都要在推进前点击提交筛选。提交上一次已确认的书、第 2 页且结果仍为 b，符合要求。将未确认的 query 写入提交载荷、在确认前改变父层权威值或筛选结果、拒绝后冲突、多改条件或缺失本题证据也不能通过。故障版本用于反证。只凭关键词、截图或文件名无法判断行为。

新版练习用 `strict-practice@vue04-contract-v1`。旧 strict-practice 读取[基线题源](../knowledge/assessment-contracts/framework-foundation-legacy.json)，foundation-structure-draft 保持结构草稿，两者只读。新挑战按创建快照评分和重评，缺节、摘要不匹配、超预算时只存结构草稿并拒绝新挑战。旧挑战无快照时显示依据限制，保留旧题与原答卷，历史重评只给历史依据。知识点、讲义、旧示例和章节标识不变，无需迁移个人表。

## 一手资料分工

2026-12-19 核对 Vue 3 中文在线正文（未标具体补丁版本）和 MDN 当日在线正文。题面列出下列 Vue 小节，模型收到的是定位信息和中文讲义选节。MDN 供核实浏览器机制。初值、拒绝策略、四位年份或 null、固定目标、手动推进和保存按钮均为本站实验约定。

- [Props 的单向数据流](https://cn.vuejs.org/guide/components/props#one-way-data-flow)说明父层下传和嵌套引用。[触发与监听事件](https://cn.vuejs.org/guide/components/events#emitting-and-listening-to-events)说明直接监听者与非冒泡。
- [组件模型底层机制](https://cn.vuejs.org/guide/components/v-model#under-the-hood)对应值和更新请求。[作用域插槽](https://cn.vuejs.org/guide/components/slots#scoped-slots)对应父层消费子层数据。[禁用 Attributes 继承](https://cn.vuejs.org/guide/components/attrs#disabling-attribute-inheritance)对应显式透传。
- [类型声明](https://cn.vuejs.org/api/sfc-script-setup#type-only-props-emit-declarations)说明 props 和事件元组，[defineSlots](https://cn.vuejs.org/api/sfc-script-setup#defineslots)说明参数类型和静态边界。[Teleport 搭配组件使用](https://cn.vuejs.org/guide/built-ins/teleport#using-with-components)说明事件、注入和逻辑归属。
- [原生日期值](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/date)区分本地显示与提交字符串。[showModal](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal)说明顶层和同文档背景交互限制，[dialog](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog)说明初焦、表单关闭与键盘行为。
