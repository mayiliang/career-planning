# 核心路线怎样展示能力与前置

2026-12-27，#32 更新。适用[共享路线合同 framework-foundation-v3](../../packages/shared/src/domain/learning-route.ts)。本次只编排站内已有教学内容。下面的小节取自实际讲义，练习与首考按同编号的[基础题源](../knowledge/knowledge-base/01-javascript-browser.md)、[React 题源](../knowledge/knowledge-base/03-react.md)、[Vue 题源](../knowledge/knowledge-base/11-vue-development.md)核对，重点对照最小产出、排错与复测。JS-02 采用[独立考核](js-02-assessment-contract.md)，未增加硬前置。

## 从学习目标找到证据

在 `/plan` 选择共同基础、React 或 Vue。每行编号和名称都通往 `/knowledge/{code}`，可从详情进入对应讲义、练习和考核。展开“直接前置与用途”即可按需补学。两个框架入口另保留[讲义直达与返回参数](../../packages/shared/src/domain/framework-entry.ts)。表中只列直接依赖，前一行不会自动成为下一行的门槛。

| 编号与讲义小节 | 可验证的能力 | 直接前置为什么有用 |
|---|---|---|
| [JS-01 等三个回调到齐再核对](../knowledge/chinese-guides/js-01-execution-context-scope-closure.md#等三个回调到齐再核对) | 画出绑定，解释三个 3，修复为 0、1、2，并验证两份私有计数互不影响。 | 无 |
| [JS-03 从共享对象到独立快照](../knowledge/chinese-guides/js-03-types-equality-copy-immutability.md#从共享对象到独立快照) | 对照 A、B 的引用和旧值，检验沿路径更新与整图克隆的差别。 | 无。建议在 JS-01 后读，先区分变量，再追踪共享对象。JS-02 的原型和访问器供对照。 |
| [JS-02 追踪五次调用和一次派发](../knowledge/chinese-guides/js-02-prototype-object-model-this.md#追踪五次调用和一次派发) | 沿原型定位方法，对照独立执行、事件派发和构造返回。 | 无。建议先用 JS-03 辨认共享对象，再到 WEB-01 观察表单事件。 |
| [WEB-01 在同一页填写姓名和调整设置](../knowledge/chinese-guides/web-01-html-semantics-forms-accessibility.md#在同一页填写姓名和调整设置) | 用键盘修正错误、提交姓名、关闭设置弹窗，验证名称、提示和归焦。 | 无。原生表单让两条框架路线都能回到实际用户操作。 |
| [JS-04 限制并发需要推迟启动](../knowledge/chinese-guides/js-04-async-promise-browser-event-loop.md#限制并发需要推迟启动) | 推演同步操作与回调，限制同时运行的任务数，分别核对启动、完成与结果顺序。 | JS-01 帮助确定稍后运行的函数读到哪个变量。PREJS-04 和 PREJS-07 是回调与等待的辅助短文。 |
| [JS-05 取消之后仍要判断结果是否过期](../knowledge/chinese-guides/js-05-promise-errors-async-control-flow.md#取消之后仍要判断结果是否过期) | 取消任务并检查结果槽位，阻止旧请求的成功、失败和清理破坏新状态。 | JS-04 帮助找到调用方实际等待的结果，以及能接住失败的那一层。 |
| [REACT-01 用手动释放回调固定观察顺序](../knowledge/chinese-guides/react-01-render-purity-state-snapshot.md#用手动释放回调固定观察顺序) | 对比两种更新写法，解释回调快照并复现渲染污染。 | JS-01 解释闭包绑定，JS-03 检查共享输入，WEB-01 连接点击和页面输出。 |
| [REACT-02 旧提交入口也必须经过当前状态](../knowledge/chinese-guides/react-02-component-boundaries-data-flow-composition.md#旧提交入口也必须经过当前状态) | 筛掉订单后调用保留的提交函数，检查保存日志和草稿。 | REACT-01 的快照帮助追查旧回调，划分父层选择和编辑器职责。 |
| [REACT-03 同步价格与数量表单](../knowledge/chinese-guides/react-03-state-model-derived-controlled.md#同步价格与数量表单) | 刷新价格保留编辑，切换记录重置草稿，空数量阻止提交。 | REACT-02 先找到共享数据的所有者，才能区分输入与派生值。 |
| [REACT-04 手动推进房间连接](../knowledge/chinese-guides/react-04-effects-external-sync-cleanup.md#手动推进房间连接) | 交付旧消息，核对切换和卸载后的连接、订阅与写入日志。 | REACT-03 排除渲染即可计算的值。JS-05 用于识别退订后仍可能到达的旧消息。 |
| [VUE-01 固定入口练习与单变量排错](../knowledge/chinese-guides/vue-01-vite-sfc-project-structure.md#固定入口练习与单变量排错) | 沿挂载入口定位组件，让两张卡片独立工作并修复导入错误。 | 仅 WEB-01，理解挂载容器和原生按钮。 |
| [VUE-02 逐个复现四种筛选故障](../knowledge/chinese-guides/vue-02-ref-reactive-computed-boundaries.md#逐个复现四种筛选故障) | 比较状态、派生列表与 DOM，定位替换对象后断开的联系。 | VUE-01 帮助找到实例、模板和数据入口。 |
| [VUE-03 先看草稿再看焦点](../knowledge/chinese-guides/vue-03-template-directives-events-forms.md#先看草稿再看焦点) | 隐藏、删除或反转列表，验证草稿、焦点与提交载荷。 | VUE-02 帮助分清源记录与筛选结果。 |
| [VUE-04 只延迟查询确认](../knowledge/chinese-guides/vue-04-typed-components-slots-model-teleport.md#只延迟查询确认) | 设计值和事件，区分输入请求与父层实际采纳的查询。 | VUE-03 的原生输入值和事件是拆分组件接口的依据。 |
| [VUE-05 手动推进资料工作区](../knowledge/chinese-guides/vue-05-lifecycle-effects-async-recovery.md#手动推进资料工作区) | 控制三轮查询交付，保留最新失败并在卸载时释放观察器。 | VUE-04 决定以哪个已确认值触发工作。JS-05 判断旧成功还有没有写入资格。React 的清理示例仅供对照。 |

## 推荐与浏览的边界

- 共同基础按共享数组建议阅读。JS-01 → JS-04 → JS-05 是直接依赖。只做同步页面时可以先用 WEB-01 验证交互。两条框架链都在最后的外部同步与异步恢复处需要 JS-05。
- [展示数据](../../apps/web/src/features/calendar/capabilities.ts)用共享数组生成分区，用直接边查用途，用考核就绪名单标记发布情况。未审内容仍可通过完整知识清单查阅。短文没有知识点完成状态，跨框架对照不参与规划。
- “我的下一步”读取服务端 LearningRoute。尚未选择时可以自由查阅，暂不进入框架时优先共同基础。明确保存只走原偏好修订协议。有当前学习点时保留它，暂缓不视为满足，缺失不猜测，链完成不跨方向补位。
- 旧分组按列表 API 的 planWeek 查找，仅标明显式焦点所在组。搜索后数量只针对匹配项。学完读取 learningState，等级读取 masteryLevel，讲义进度按 guide 和 anchor 读取。保留 ROUTE、原 B 编号和求职支线以兼容导航。组号不构成分类、讲义地址或个人分母。
