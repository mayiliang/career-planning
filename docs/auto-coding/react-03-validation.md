# REACT-03 状态建模验证记录

本轮核对同一张订单表单的讲义、练习、挑战和历史记录。产品基线为 `auto_coding` 上的 `1ce948b`。下文使用隔离数据库和模拟评分服务，真实模型的评分质量与学习者掌握程度尚未测量。[题目与讲义对照](react-03-assessment-contract.md)

## 表单在浏览器中的行为

从讲义 Markdown 提取组件和两个补丁，执行 TypeScript 类型检查与 Vite 构建，再用 Chrome 操作八个变式。环境为 React 与 React DOM 19.2.0、TypeScript 5.7.3、Vite 6.4.4、Chrome 158.0.8127.108。画面与真实提交日志分别核对。[提取与验证脚本](../../scripts/verify-react03-examples.mjs) · [每一步的输入、显示和提交记录](evidence/react-03/components/results.json)

| 操作 | 实际观察 |
| --- | --- |
| 编辑 A 的草稿，再把 A 的单价从 10 刷新到 12 | 数量仍为 2，草稿保留，总额从 20 更新为 24。[刷新后的 A](evidence/react-03/components/base-a-refreshed.png) |
| 从 A 切换到 B 并提交 | B 打开自己的数量与草稿，按单价 7、数量 3 得到总额 21。[B 的提交](evidence/react-03/components/base-b-submitted.png) |
| 分别启用保存过期总额和复用编辑器身份两个故障 | 前者让刷新后的 A 留下旧总额，后者让 B 带入 A 的编辑值。分别撤销对应补丁后，另一处故障仍可单独复现。两处都修复后，B 的提交恢复。[旧总额](evidence/react-03/components/stale-a-refreshed.png) · [错误身份](evidence/react-03/components/identity-b-submitted.png) · [修复后的 B](evidence/react-03/components/repairedBoth-b-submitted.png) |
| A 以空数量打开，在刷新前后两次触发表单提交，再填回 2 | 数量保留空串，总额显示“—”，两次提交均未新增日志。填回 2 后，A 可按新价格提交 24。[空值拒绝](evidence/react-03/components/empty-rejected.png) · [恢复有效输入](evidence/react-03/components/empty-recovered.png) |

## 练习、挑战和评分请求

开发测试通过服务入口导入真实题源、保存题目，并在模型服务边界捕获请求。练习与 M1–M3 使用首考要求，M4 单独考空字符串、拒绝无效提交与恢复有效输入。四个阶段都核对了创建时的题目快照和重评输入。请求中只保存评分内容，不包含认证头。[练习](evidence/react-03/server/practice-request.json) · [M1](evidence/react-03/server/M1-assessments.json) · [M2](evidence/react-03/server/M2-assessments.json) · [M3](evidence/react-03/server/M3-assessments.json) · [M4](evidence/react-03/server/M4-assessments.json)

完整机制材料按必读小节和夹具摘要验证，预算为 24,000 字符。测试分别移除必读节、改变夹具代码及构造超预算正文。各情形下练习仍可保存结构草稿，新语义挑战没有入库，模型调用总计为零。REACT-04 和 VUE-02 至 VUE-05 继续受保护，另有已发布入口的题型对照。[完整题源与摘要](evidence/react-03/server/complete-context.json) · [缺失和超预算](evidence/react-03/server/context-guards.json) · [相邻知识点](evidence/react-03/server/other-node-guards.json)

## 历史记录与写入失败

隔离 SQLite 同时保存旧练习、待修订期草稿、旧挑战、答卷以及学习记录。重复导入前后比较了 223 个知识点和已有记录。旧练习版本仍由保存的活动 ID 解析。注入写入失败后，原有草稿和会话记录得以保留，数据库完整性检查返回 `ok`。[导入前后及完整性检查](evidence/react-03/server/compatibility.json) · [历史题源与回滚](evidence/react-03/server/legacy-and-rollbacks.json)

## 学习者走过的页面

2026-12-07 在 Chrome 158.0.8127.108 分别使用 1440×1000 和 390×844 的视口，执行了从 REACT-02 推荐入口、REACT-03 详情、讲义小节，到练习、挑战和历史答卷的两条端到端用例。两条均通过。普通点击详情内的站内讲义链接现在交给 Vue Router 导航，回到详情时等待内容就绪，再恢复原入口的滚动位置。[桌面路径与状态](evidence/react-03/pages/desktop-browser-state.json) · [窄屏路径与状态](evidence/react-03/pages/narrow-browser-state.json)

- 通过键盘进入诊断小节后，标题获得焦点。核对状态图、代码复制及窄屏代码横向滚动，再回到出发链接。前后整篇阅读进度均为 31%，没有自动标记看完。[桌面状态图](evidence/react-03/pages/desktop-material-state-diagram.png) · [窄屏代码](evidence/react-03/pages/narrow-material-code.png)
- 在新活动保存草稿后，知识点学习状态与开始时一致。两版历史练习仍可只读查看。随后显式标记学完，掌握等级保持 0。[新练习](evidence/react-03/pages/desktop-practice.png) · [历史草稿](evidence/react-03/pages/narrow-practice-history.png)
- 先验证未配置 AI 时的提示，再模拟浏览器的连通性预检结果。真实隔离 API 负责创建挑战、保存答案和中止；数据库中的会话与页面展示一并核对。打开 M4 和旧挑战时，题目显示对应版本的要求与历史依据限制。[预检](evidence/react-03/pages/desktop-challenge-preflight.png) · [复测](evidence/react-03/pages/narrow-challenge-retest.png) · [旧挑战](evidence/react-03/pages/narrow-challenge-history.png)

组件验证覆盖教学示例本身，页面验证覆盖学习流程，服务端测试检查发给评分服务的内容。隔离库没有访问个人学习数据。真实模型对开放式答卷的判断和课程的实际学习效果，留待独立评估。

评分资料清单也按阶段选择。首考及单选练习列出排错机制，复测列出空数量机制，学习者仍可在完整讲义中自由查阅两节。旧挑战重评失败时保留原结果。[旧挑战模拟重评请求](evidence/react-03/server/legacy-regrade-request.json)

第一次调度器交付检查通过了包构建、内容与链接检查、lint、全仓单测和生产构建。82 条浏览器用例中 81 条通过，打卡对话框的一次点击超过时限。该记录保留在第 1 次交付的工作台日志。两种视口下的专题验证与本次正式复验分别记录。[专题验证用例](../../apps/web/e2e/react03-contract.spec.ts)

第 1 次完整检查的打卡用例停顿期间，Mac 的电源记录显示系统休眠了 1038 秒，浏览器跟踪中同一步骤停顿 1036.6 秒。用原断言、原 30 秒超时在真实 Chrome 中连续复跑三次，分别在 1.2、1.3、1.3 秒通过。[独立复跑日志](evidence/react-03/checkin-repeat.txt)

## 验收返工复验（基线 `87a5220`）

从 Markdown 原样提取正确组件和空数量补丁。在工程根目录运行 `git apply --numstat -` 得到 `1 1 src/App.tsx`。`git apply --check` 通过，应用结果逐字节等于仅把 A 的数量文本由 `'2'` 改为 `''` 的目标源码。反向检查与应用通过，恢复结果逐字节等于原组件。M4 新快照中的空数量夹具摘要为 `5f98081d389d526890bd431dac3109e8834670086837bbdd250703937362d278`。[组件结果](evidence/react-03/components/results.json) · [M4 题目与评分请求](evidence/react-03/server/M4-assessments.json)

2026-12-08 核对了三篇官方中文正文中的小节标题和用途。真实题源重新导入后，练习的模型请求、M1–M4 的新建题目和模拟评分请求均含对应定位，每次重评与该挑战的首次评分请求相同。[官方小节对照](react-03-assessment-contract.md#官方资料与示例版本) · [练习请求](evidence/react-03/server/practice-request.json) · [首考题目与评分请求](evidence/react-03/server/M1-assessments.json)

在修订前的工作副本中用服务入口创建首考、复测各一份。将新题源导入同一隔离库，第一次更新 REACT-03 一点，第二次跳过全部 223 点。对照两个会话的十道持久化题目和评分依据，前后 SHA-256 全部相同；历史题仍带创建时的查找词及夹具摘要。[导入统计、会话 ID 与前后摘要](evidence/react-03/server/rework-history.json)

在 Chrome 的桌面（1440 × 1000）和窄屏（390 × 844）各走了一次练习和首考。两个入口的三条链接、中文章节名和阅读重点逐项一致。小节访问前后的整篇进度均为 31%。[桌面练习资料](evidence/react-03/pages/rework-2/desktop-practice-official-sources.png) · [窄屏首考第 1 题](evidence/react-03/pages/rework-2/narrow-challenge-question-1-official-sources.png) · [桌面页面记录](evidence/react-03/pages/rework-2/desktop-pages.json) · [窄屏页面记录](evidence/react-03/pages/rework-2/narrow-pages.json)

另外在两种视口用讲义的“复制代码”按钮取得基线组件和空数量补丁，将剪贴板文本直接传给临时工程中的 Git。正向检查、应用、反向检查和撤销均通过，最终源码与复制的原文逐字节一致。三个外部锚点的目标标题与对应关系见[官方正文核对记录](evidence/react-03/pages/rework-2/official-sections.json)。
