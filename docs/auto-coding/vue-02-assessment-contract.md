# VUE-02 响应式边界考核合同

2026-12-18 发布 `vue02-filter-v1`。沿用[早期路线裁决](framework-foundation-route-contract.md#vue-02)和[原讲义](../knowledge/chinese-guides/vue-02-ref-reactive-computed-boundaries.md#vue-02)。VUE-01 是唯一直接前置，JS-07 可补读。无需写侦听器、接地图 SDK 或先学 React。本次没有改路线顺序、分组和学习记录标识。

## 从旧题到可以复核的作答

[题源](../knowledge/knowledge-base/11-vue-development.md#vue-02)给出固定条件和评分边界。[旧题存档](../knowledge/assessment-contracts/framework-foundation-legacy.json)保留发布前的原文。下表中的示例省略 `vue02-` 前缀，代码摘要见[版本清单](../knowledge/assessment-contracts/vue02-filter-v1.json)。

| 旧题要检查什么 | 教学位置与示例 | 作答动作与判据 |
| --- | --- | --- |
| 题 1 定位依赖、解包与反例 | [十项预测表](../knowledge/chinese-guides/vue-02-ref-reactive-computed-boundaries.md#十项预测表)、[筛选实验](../knowledge/chinese-guides/vue-02-ref-reactive-computed-boundaries.md#筛选实验)、[四种故障](../knowledge/chinese-guides/vue-02-ref-reactive-computed-boundaries.md#逐个复现四种筛选故障) | 把具体小节与解包、纯度、身份检查分别对应，说明观察哪个值。 |
| 题 2 状态选择与触发链 | 整体替换时要保留被订阅的入口、解构基本类型会取走当时的值、筛选实验、数据立即变化与 DOM 稍后更新可以同时成立 | 闭卷画出输入 vue、替换 filters.value、读取 visibleItems 和总分钟数、提交 DOM 的过程。区分每次求值解构与只在外层取一次值。外部实例单独持有。 |
| 题 3 十项预测 | 容器与代理用 ref、proxy、raw-write。替换与绑定用 ref-replace、reactive-replace、destructure、unwrapping。转换与浅层边界用 writable-computed、shallow-ref、mark-raw | 先写预测和原因，再附运行日志与差异。输出、因果同时正确才计分，至少 9/10。合法 2:05 得 125，非法 2:90 报错后保留 125。分支、readonly、Map 另验，不计入分母。 |
| 题 3 页面与外部对象 | filter、next-tick | 交源码、触发日志、状态表与 DOM。初始、勾选、输入 vue、完成的篇数和分钟依次为 3/90、2/65、1/35、0/0。每步点击发送，依次收到 html/react/vue、react/vue、vue、空数组，引用相等且 isReactive 为假。计数器用于理解提交时机。 |
| 题 4 浅层追加 | append，浅层响应式要求配套的更新方式 | 空条件加 css，源长度 4 而派生仍为 3。保留浅层数组，改成替换后为 4/100。 |
| 题 4 求值副作用 | sort，computed 的 getter 只计算结果 | 追加后 css 在末尾，求值后错误地移到开头。复制后排序，源序不变，展示仍按分钟升序。 |
| 题 4 深代理 | engine，外部实例和对象身份需要明确保留 | 同一个 vue 输入仍然送达。恢复 shallowRef 后引用相等、代理检查为假。身份变化没有提供性能测量。 |
| 题 4 重复派生 | copy，逐个复现四种筛选故障 | 完成后条件与完成标记正确，副本仍为 1/35。移除副本与手动同步后为 0/0。 |
| 题 5 同步与草稿 | 四种故障末段、computed 的 getter 只计算结果 | 解释补抄结果时初值、监听和读取时机的责任。编辑者可取消草稿，应用后由列表拥有者替换生效条件。 |
| 复测混合了两个变化 | [只替换筛选容器](../knowledge/chinese-guides/vue-02-ref-reactive-computed-boundaries.md#只替换筛选容器)，retest | 仅将 filters 的 ref 改成 shallowRef。四步仍替换整个对象，实例、数据、派生与输入不变。嵌套写入是课外对照，不作为复测证据。 |

## 各阶段如何提交

- 练习 `strict-practice@vue02-filter-v1` 采用 DEBUGGING 的七栏文本答卷，在 Vue 工程运行后把源码和日志一起贴入。只评题 3、4。四个补丁每次独立应用、撤销，只改状态形态和派生层。每例给三项假设、两项反证、根因、最小修复和同操作回归。仅截图、靠试错、缺少证据或用 watch 维持副本均不通过。
- M1–M3 使用同一首考五题及各自帮助权限。在练习证据之外还要交资料定位、依赖图与草稿决策。忽略解构边界也不能通过。错误版日志用于证伪，正确版与修复版才要求满足全部正常断言。
- M4 沿用独立通过 M3 后至少七天的规则。五题分别交两处定位、替换因果、单行差异与四步状态及 DOM、四次 ID 与身份核对、维护说明。混入就地写入、替换实例或缺少检查不能通过。复测请求排除首考预测表、故障节与相应否决项。
- 完整性检查先覆盖全部 17 个代码块和 16 个机制小节，再按阶段选节。24,000 字符预算包含标题和来源。缺失、摘要不符或超预算时只可保留结构草稿。历史 strict-practice 与 foundation-structure-draft 按各自 ID 只读解析，旧挑战没有快照时保留历史限制。新挑战首次评分及重评只取创建时快照。

## 一手资料分工

2026-12-18（Asia/Shanghai）核对 Vue 3 中文在线文档，页面未指定补丁版本。题源的三个外链分别定位到[响应式基础的 DOM 更新时机](https://cn.vuejs.org/guide/essentials/reactivity-fundamentals#dom-update-timing)、[计算属性最佳实践](https://cn.vuejs.org/guide/essentials/computed#best-practices)和[浅层 ref](https://cn.vuejs.org/api/reactivity-advanced#shallowref)。分别支持等待提交、getter 保持纯粹、内部值保留原样与整体替换。外链只传名称、地址与定位，评分用本地中文完整小节。

补充核验了[依赖追踪](https://cn.vuejs.org/guide/extras/reactivity-in-depth#how-reactivity-works-in-vue)、[属性 ref](https://cn.vuejs.org/api/reactivity-utilities#toref)与 [Vue 3.5 起的 props 解构](https://cn.vuejs.org/api/sfc-script-setup#reactive-props-destructure)。这些用于解释讲义，未新增独立命题。十项选择、数据、排序、ReaderEngine 和评分阈值均为本站教学决定。工程版本与实测见[验证报告](vue-02-validation.md)。
