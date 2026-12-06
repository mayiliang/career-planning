# REACT-02 考核合同

本合同仅发布 REACT-02 的 framework-foundation-v1，其他六点保护保留。实际验证与限制见[验证记录](react-02-validation.md)；最终发布验收由独立产品经理会话决定。

| 概念 | 正文章节 | 题目与行为断言 |
| --- | --- | --- |
| 两种筛选规则 | 先为工作台里的数据找主人；订单筛选采用另一项业务约定 | Q1/Q5；资料详情保留，订单 A 筛掉即关闭且不选 B |
| 所有权与意图 | 运行单选订单的完整工程 | Q2/Q3；父层管理选择和按 ID 草稿，B 保存载荷准确 |
| children | children 让容器不必了解所有业务字段 | Q2/Q3/Q5；Panel 仅组合内容 |
| 旧回调 | 旧提交入口也必须经过当前状态 | Q3；保留旧 A submit，筛选完成后调用，日志不变 |
| 证伪与身份 | 固定错误版本与三项候选证伪；列表重排时让草稿跟着资料走 | Q4；全集错误保存 A；稳定 key 与索引 key 独立对照 |
| 双面板 | 双面板复测只改变打开数量 | M4；A 关闭，B 草稿保留且可保存 |

旧题组件树、props、children、筛选/切换/保存与候选证伪均承接；“关闭或切换”收敛为关闭且不自动选择。清空筛选不恢复选择，显式重选后恢复按 ID 保存的草稿。异步保存和 render prop 仅为延伸。

历史 strict-practice 映射 framework-foundation-legacy，foundation-structure-draft 固定映射 framework-foundation-draft，新活动 strict-practice@framework-foundation-v1 独立保存；不依赖当前待修订名单解释历史。新挑战保存创建时题目、机制、夹具摘要；评分和重评使用快照。旧挑战不加载新版讲义，页面提示历史依据限制。

14 个完整小节合计 17,453 字符，预算 24,000。缺节、缺夹具、摘要不符和超预算触发练习结构降级与新挑战拒绝。实际服务边界请求与 SQLite 样本归档在 evidence/react-02/final/server；请求只记录正文，不含请求头或凭据。夹具清单必须含指定版本与六个有效摘要，空清单不能绕过保护。

实施期间查阅 React v19.2 官方中文页（2026-11-22，Asia/Shanghai）：[更新队列](https://zh-hans.react.dev/learn/queueing-a-series-of-state-updates)用于纯函数更新与旧回调解释；[共享状态](https://zh-hans.react.dev/learn/sharing-state-between-components)用于共同父层；[Props](https://zh-hans.react.dev/learn/passing-props-to-a-component)用于只读输入与组合；[状态保留和重置](https://zh-hans.react.dev/learn/preserving-and-resetting-state)用于稳定身份。筛选关闭规则是本站业务决定。


## 旧要求逐项承接

| 旧要求 | 新版承接与理由 |
| --- | --- |
| 资料定位、状态提升和单向数据流 | Q1/Q2 与工作台原例完整保留；必考依据统一为中文正文 |
| 组件树、全部 props/事件形状 | Q3 与完整订单工程后的逐层解释；复测需重画两个 Editor |
| children 组合与减少透传 | 原 Panel 例保留，订单 Panel 只组合 children，Q2/Q3/Q5 检查 |
| 筛选后关闭或切换 | 收敛为关闭、不自动选 B，清空不恢复选择；保留按 ID 草稿 |
| 筛选、切换 B、保存三条回归 | Q3/Q4 全部保留，另增加旧提交入口的精确日志断言 |
| 三候选、至少两项证伪和最小修复 | Q4 对应固定错误函数；局部 selectedId 和索引 key 均有源码与操作反证 |
| key 与身份 | 独立备注重排实验；稳定 key 正例与索引 key 反例均实测 |
| 双面板复测与 props 流向 | M4 应用四处补丁；A 关闭、B 草稿与同步保存保留，旧 A 入口拒绝 |
| 不机械拆分、不泄漏私有字段、不滥用全局状态 | 通过标准保留原否决项；正文“拆分的价值”解释公开边界 |
| render prop、异步保存 | 原节与锚点保留，明确延伸范围；不再混入首考或硬前置 |

## 本轮来源复核

2026-11-24（Asia/Shanghai）实际打开并阅读相关段落：

- [共享状态](https://zh-hans.react.dev/learn/sharing-state-between-components#step-3-add-state-to-the-common-parent)：共同父层、向下处理函数与单一所有者；中文页标示 v19.2。
- [Props 与 children](https://zh-hans.react.dev/learn/passing-props-to-a-component#passing-jsx-as-children)：内容组合与只读 props；中文页标示 v19.2。
- [更新队列](https://zh-hans.react.dev/learn/queueing-a-series-of-state-updates#updating-the-same-state-multiple-times-before-the-next-render)：更新函数接收队列前序结果；中文页标示 v19.2。
- [key 与状态身份](https://zh-hans.react.dev/learn/preserving-and-resetting-state#option-2-resetting-state-with-a-key)：父组件内的身份及表单状态；中文页标示 v19.2。
- [将函数存入 state](https://react.dev/reference/react/useState#im-trying-to-set-state-to-a-function-but-it-gets-called-instead)：held 的外层函数包装与纯更新函数边界；英文页本次标示 v19.3，不能当作工程依赖版本。
- [useId](https://react.dev/reference/react/useId#caveats)：可访问性关联与不能用作列表 key；英文页本次标示 v19.3。

已从开篇到参考列表全文审读讲义，并核对知识库五题、复测、通过标准。新增机制仅为已学更新队列的就地应用；Record 与对象复制、函数存储均在正文解释，无新增 Effect 或异步硬前置。外链只作研究参考元数据，实际评分发送的是十四个完整本地小节。筛选关闭与草稿保留是本站业务约定，不是官方默认行为。

## 2026-12-02：阶段题源修正

针对独立验收发现的三个问题，本轮只修订生成链路和复测诊断边界。首考第 5 题在句号、分号或换行后的复测标记处结束；M1–M3 不再追加 M4 合同。新建 REACT-02 快照同时保存完整原合同与本阶段评分规则，评分和重评读取创建时的阶段规则；缺少新增字段的历史 v1 快照继续读取原保存规则，不迁移、不重写。完整讲义仍是机制资料，包含复测章节不代表首考需要交付双面板。

显式“挑战类型：DESIGN_CASE”优先于 AUTO 关键词推断，保存的会话、题目 profile、题 3 的 design-case 产物和练习评分输入一致；题 3 对应 ESSAY，不再被“日志”识别为 OUTPUT 工具操作题。

M4 第 4 题限定为正确双面板补丁的回归诊断：记录 A 关闭、B 草稿保留、旧 A 提交拒绝、B 保存载荷及清空/重开结果，反证“关闭 A 必须清空 B 草稿”和“隐藏按钮即可拒绝旧入口”。不要求制造未定义故障。首考第 4 题的固定错误、三个候选及独立 key 对照全部保留。对应行为证据为本轮 components/results.json 的 multi、broken、unchecked 三项；题目、failureFixture、评分方向和否决项同步收敛。知识库复测正文已明确此边界，主讲义与夹具未改动。

新证据位于 [question-stage-fix](evidence/react-02/question-stage-fix/)。旧 final 目录保留原状，作为修复前证据，不能再用于证明新题目阶段隔离。本轮没有引入新 React 技术主张或依赖升级，沿用上文已核验来源与现有正文。

## 2026-12-04 单选练习评分与题型选择

REACT-02 的 AUTO 挑战采用本点正文声明的 DESIGN_CASE。首考与复测的第 3 题都交付设计案例，题型为 ESSAY。显式请求沿用既有的题型选择规则。REACT-01 的真实第 3 题提供两个对照：THEORY_ONLY/THEORY 生成解释示例（ESSAY），AUTO/PRACTICE 生成操作证据（OUTPUT）。

单选练习验证首考第 3、4 题，评分请求的 passCriteria 与 M1–M3 共用首考规则，保留独立 key 反例、完整否决项及同步订单的评估边界。B 面板在 A 关闭时保留草稿与保存能力属于 M4 的交付要求。历史会话继续使用创建时的快照。
