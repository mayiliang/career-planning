# REACT-04 房间连接考核合同

活动版本为 `react04-room-v1`，练习标识为 `strict-practice@react04-room-v1`。直接前置是 REACT-03 的渲染派生值和 JS-05 的异步结果归属。学习者先读组件中的一轮同步，再在同一篇讲义中抽取 Hook。[发布前裁决](framework-foundation-route-contract.md#react-04) · [实际导入的五题与通过标准](../knowledge/knowledge-base/03-react.md#react-04-effect外部同步与清理)

| 原要求与阶段 | 教学位置 | 操作和可评分的证据 |
| --- | --- | --- |
| 首考 1，资料定位 | 文末两篇官方中文资料，另读[房间实验](../knowledge/chinese-guides/react-04-effects-external-sync-cleanup.md#手动推进房间连接) | 分别指出清理顺序与三类触发入口的依据，再定位本站实验的时钟、分类与排错操作。 |
| 首考 2，连接时序 | [从组件到 Hook](../knowledge/chinese-guides/react-04-effects-external-sync-cleanup.md#从组件的一轮连接抽出同步-hook)与房间实验 | 画出 t=0 A 建立且服务取得回调副本，t=50 A 退订关闭后 B 建立，t=130 B 就绪，t=150 卸载并清理 B，t=300 服务调用 A 的副本。区分连接、登记表与预排队列。 |
| 首考 3，同步 Hook、日志、DOM、两条旧消息断言 | 房间实验与[八个候选](../knowledge/chinese-guides/react-04-effects-external-sync-cleanup.md#八个候选各自由谁触发) | 提交可运行源码、图和五步快照。t=300 先找到同轮交付，再查 setter 调用入口。重置，在 t=130 提前交付，DOM 仍为 B 就绪。把筛选、总额、全名归为渲染计算，点击保存归为事件，其余四项按同步对象解释。删除总额的 Effect 后再测一次 20 → 30。 |
| 首考 4，有限候选、修复与三组回归 | [固定错误补丁](../knowledge/chinese-guides/react-04-effects-external-sync-cleanup.md#从同一轮日志排除故障)与[立即失败脚本](../knowledge/chinese-guides/react-04-effects-external-sync-cleanup.md#让-b-在切换时失败) | 错误版只删除回调入口的有效性判断。用同一轮的退订、关闭、新 B 建立与源码，至少推翻两个候选。补回判断，检查切换时 A 无法覆盖 B、卸载后 A 无写入、失败时 B 显示自己的错误。第三组直接应用 failure 补丁。 |
| 首考 5，三分钟复述 | [Strict Mode](../knowledge/chinese-guides/react-04-effects-external-sync-cleanup.md#strict-mode-帮你发现开始和结束不对称)与八个候选 | 解释纯计算何时可得。为每轮建立找到对应释放，B 挂载时有一份有效订阅，卸载后为零。用可见行为和写入日志举证。 |
| M4，只改变 B 结果 | [独立交付立即失败时间线](../knowledge/chinese-guides/react-04-effects-external-sync-cleanup.md#独立交付立即失败时间线) | 在正确源码上只应用 failure 补丁。五时刻依次得到 A 连接中、B 失败、B 失败、面板卸载、A 已交付且没有同轮写入。分别交付资料定位、时间线、完整源码和 DOM、错误归属、资源配对说明。 |

练习只评题 3、题 4。答卷中的资料机制映射要把所用小节与操作和断言对应。题 4 固定错误版在卸载后写入、挂载时覆盖 B 的记录是复现证据。卸载后写入的否决只针对题 3 正确实现和题 4 修复结果。练习与首考都要提供挂载期间交付和候选证伪，关闭依赖检查或仅交最终截图均触发否决。

M1–M3 使用五道首考题，保留题 5 的 Strict Mode 复述要求。M4 独立作答，需保留卸载前的 B 错误态及最后一次 A 交付。组件需要真实 React 工程运行，答卷接收 TSX 和观察结果。

首考排错和复测共用立即失败脚本。首考选入固定错误源码，复测选入独立时间线。服务核验完整小节及四个代码块的摘要，预算为 24,000 字符。练习可以保存结构草稿。新挑战创建时保存适用阶段的完整依据，评分和重评读取这份快照。[夹具清单](../knowledge/assessment-contracts/react04-room-v1.json) · [历史合同](../knowledge/assessment-contracts/framework-foundation-legacy.json)

## 官方资料与本地脚本的分工

2026-12-14 核对两篇官方中文正文，页面均标示 v19.2。旧依赖清理后以新依赖开始同步、卸载时执行最后一次清理，见 [useEffect 的“参数”](https://zh-hans.react.dev/reference/react/useEffect#parameters)。渲染中计算数据、事件处理器响应用户操作、Effect 随组件与外部系统同步，见[“什么是 Effect，它与事件（event）有何不同？”](https://zh-hans.react.dev/learn/synchronizing-with-effects#what-are-effects-and-how-are-they-different-from-events)。

五个逻辑时刻、退订后服务仍交付已排队的回调，以及 B 可立即失败，均由本站内存服务定义。示例实际运行版本与分阶段请求见[验证记录](react-04-validation.md)。
