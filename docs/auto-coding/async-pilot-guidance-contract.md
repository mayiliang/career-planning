# JS-04 的基础、补读和复习

2026-12-31，#38。适用范围是异步链的四篇资料、JS-04 和 JS-05 详情，以及个人路线中已有的 JS-04 阅读提示。沿用 `framework-foundation-v3` 和考核版本 `async-v2`。

## 谁决定下一步

[个人路线](../../packages/shared/src/domain/learning-route.ts)依据已保存的方向、焦点和知识点状态选择下一步。当前学习点优先。React 和 Vue 需要递归回查 JS-05 时，下一步可能落在 JS-04。只有个人规划器原本会给 JS-04 提示的地方才读取短文完成记录，保留按需查询。

[异步链](../../packages/shared/src/domain/async-pilot.ts)解释所在课程。target 表示当前所查的课程，在短文页指这两篇短文辅助的 JS-04。它不寻找下一门未完成的课。即使个人路线继续 JS-06，也可以打开 JS-04 查基础。查阅不写焦点、方向、完成或掌握状态。短文页展示阅读顺序和用途，避免把当前正在看的短文再列入建议。

| 查阅情形 | 知识点基础 | 按需补读 |
| --- | --- | --- |
| JS-04 未学、学习中或暂缓 | JS-01，回调会用到作用域和闭包 | 逐篇判断 |
| JS-05 尚未学完，JS-04 也未学完 | 直接基础 JS-04，可回查尚未学完的 JS-01 | 为 JS-04 逐篇判断 |
| JS-05 的 JS-04 已学完 | 保留 JS-04 入口，停止回查 | 无 |
| 当前课程已学完 | 保留直接基础入口，停止回查 | 无 |
| 目录缺项 | 标明具体项状态未知，保留静态入口 | 无法确认是否要学 JS-04 时不推断 |

知识点的直接依赖来自 `AUDITED_PREREQUISITES`。暂缓项可以查看详情并主动恢复。完成一门课后回看其基础不触发补课。短文没有知识点学习状态。

## 两篇短文各解决一个问题

[课程资料](../../packages/shared/src/domain/async-pilot-nodes.ts)保留 PREJS-04 → PREJS-07 → JS-04 → JS-05 的连续阅读顺序。`prerequisites` 是讲义中的直接概念链接。B02 的 JS-04 链接 JS-01 和 PREJS-07，PREJS-07 再链接 PREJS-04。JS-04 同时提供回调自测直达链接，避免回查时必须先打开另一篇短文。检查脚本仍检查目录对应、链接、环和传递重复。[服务合同测试](../../apps/server/src/services/async-pilot.test.ts)另核对链接分类和数据库关系。

- 登记定时器时就执行回调了吗？可查 [PREJS-04](../knowledge/chinese-guides/javascript-scheduled-callbacks.md#prejs-04)。
- 拿到 Promise 就能读取姓名吗？可查 [PREJS-07](../knowledge/chinese-guides/javascript-promises-and-cancellation.md#prejs-07)，对照 result 与 await result。

两处提示共用 `unreadJS04Readings`。按文件和锚点匹配已保存的 completed，保留原有超过 80% 的写入规则。成功读到空记录表示没有看完记录，接口不可用则状态未知。

| 已看完 | 建议 | 始终可打开 |
| --- | --- | --- |
| 无 | PREJS-04、PREJS-07 | 两篇短文 |
| PREJS-04 | PREJS-07 | 两篇短文 |
| PREJS-07 | PREJS-04 | 两篇短文 |
| 两篇 | 无 | 两篇复习入口 |

[课程组件](../../apps/web/src/components/AsyncPilotRoute.vue)加载时保留链接，失败允许重试。详情和讲义复用组件返回的进度更新正文标记，进度请求不阻塞课程页面。保存成功后由 `asyncReadingRevision` 通知刷新，组件各自只接纳最新一轮响应。个人路线刷新期间撤下旧建议，保留尚未提交的方向选择。小节查阅、笔记、练习和掌握挑战沿用原协议。

无持久化迁移。原 code、文件、锚点、概念、示例、分组和考核题源继续使用。见[复现和核验](async-pilot-guidance-validation.md)。
