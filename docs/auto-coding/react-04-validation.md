# REACT-04 房间同步验证记录

2026-12-14 在 `auto_coding` 的 `60b8e33` 上使用工作副本测试数据验证。2026-12-16 在 `40cd3a2` 上继续复验。两次基线之间仅调度器和自动迭代说明有变更。版本、题目与教学依据见[考核合同](react-04-assessment-contract.md)。

## 同一次交付分别看 DOM 与写入入口

运行 `node scripts/verify-react04-examples.mjs docs/auto-coding/evidence/react-04/components tmp/framework-entry-examples/react/node_modules`。脚本从讲义提取 TSX，从 REACT-01 讲义提取工程入口，原样应用和反向撤销两个 Git 补丁。六个组件变式均通过 TypeScript 类型检查和 Vite 构建。浏览器使用开发模式 Strict Mode，实际版本为 React 和 React DOM 19.2.0、TypeScript 5.7.3、Vite 6.4.4、Chrome 158.0.8127.108。[逐步 DOM、控制台日志和构建结果](evidence/react-04/components/components.json) · [复现脚本](../../scripts/verify-react04-examples.mjs)

| 操作 | 观察 |
| --- | --- |
| 按 0、50、130、150、300 推进正确版 | A 退订关闭后 B 建立。t=130 为 B 就绪，t=150 有效订阅归零。t=300 每条已排队的 A 回调都交付，没有相应写入。 |
| 在错误版重复主时间线 | A 退订、关闭以及 B 的建立、释放仍有日志。t=300 在每条旧消息交付后出现同轮“写入 A 旧消息”，DOM 仍为“面板已卸载”。 |
| 重置，在 t=130 提前交付 | 错误版显示 A 旧消息，正确版和撤销故障补丁后的版本仍显示 B 就绪。每次都按房间与轮次核对资源配对。 |
| 只改变 B 的结果 | t=50 与 t=130 均显示 B 失败。B 卸载后 A 的消息仍送达且没有写入。 |
| 删除冗余总额 Effect | 原组件与改为渲染计算的组件都从 20 开始，增加一件后显示 30。 |

## 模型输入与数据兼容

通过服务入口导入实际 Markdown，核对数据库中的题目与发往模拟提供方的请求。练习与 M1–M3 包含正确版、错误补丁、总额组件和立即失败回归，M4 包含立即失败的独立交付要求。创建挑战后更改当前题源与材料，首次评分和重评的请求仍逐字相同。模拟服务只用于核对请求，真实评分质量与学习者掌握情况未测量。[练习](evidence/react-04/server/practice-request.json) · [M1](evidence/react-04/server/M1-assessments.json) · [M2](evidence/react-04/server/M2-assessments.json) · [M3](evidence/react-04/server/M3-assessments.json) · [M4](evidence/react-04/server/M4-assessments.json)

完整依据占 13,260 字符，预算为 24,000 字符。练习和首考选入 12,975 字符，复测选入 12,580 字符。分别移除必读节、篡改源码和插入超预算正文，三种情况下都能保存结构草稿，新挑战创建被拒绝，模型调用为零。其余四个待修订点仍受保护，REACT-02、两个框架入口和异步节点的阶段、题型按已有测试核对。[完整小节和摘要](evidence/react-04/server/complete-context.json) · [三种失败](evidence/react-04/server/context-guards.json) · [相邻节点](evidence/react-04/server/other-node-guards.json)

SQLite 样本同时包含旧 strict-practice、修订期结构草稿、旧题与答案、笔记的两个版本、42% 阅读进度、暂缓、当前焦点、框架偏好、掌握事件和打卡。第一次导入更新一个知识点，第二次跳过全部 223 点。逐表对比及两份数据库的完整性检查通过。注入导入、草稿及挑战写入故障后检验了回滚。旧挑战重评失败时保留原结果。[导入前后比较](evidence/react-04/server/compatibility.json) · [历史依据与回滚](evidence/react-04/server/legacy-and-rollbacks.json) · [旧题重评请求](evidence/react-04/server/legacy-regrade-request.json)

## 页面与阅读进度

第一次定位房间实验时，浏览器打开了单独的小节路径，无法从目录继续阅读整篇。将六个新增小节登记到 B06 后，链接回到原讲义的 `react-04` 路径并携带标题锚点。键盘操作可聚焦目标标题，返回后原入口仍在视口内。[桌面路径与状态](evidence/react-04/pages/desktop-pages.json) · [窄屏路径与状态](evidence/react-04/pages/narrow-pages.json)

在 1440×1000 和 390×844 两种视口，从已完成 REACT-03 和异步基础的测试样本进入 REACT-04，查看两个前置，重读 JS-05 后返回。核对目录、实验、复制代码和小节跳转，查阅前后整篇进度都为 31%。[前置入口](evidence/react-04/pages/desktop-detail.png) · [补读 JS-05](evidence/react-04/pages/narrow-js05.png) · [桌面时序图](evidence/react-04/pages/desktop-material-state-diagram.png) · [窄屏代码](evidence/react-04/pages/narrow-material-code.png)

练习和挑战的官方链接、中文标题及阅读重点逐项一致。保存草稿后学习状态与原记录一致。显式完成后掌握等级仍为 0，路线返回 `AUDITED_CHAIN_COMPLETE`，下一项为空。先检查未配置 AI 的提示，再模拟连通性预检，使用隔离服务创建挑战、保存答案并中止。历史题保留原答案、反馈和依据限制。[练习资料](evidence/react-04/pages/desktop-practice-official-sources.png) · [旧练习](evidence/react-04/pages/narrow-practice-history.png) · [首考资料](evidence/react-04/pages/desktop-challenge-question-1-official-sources.png) · [复测](evidence/react-04/pages/narrow-challenge-retest.png) · [历史挑战](evidence/react-04/pages/narrow-challenge-history.png)

2026-12-16 使用 Chrome 158.0.8127.109、前端端口 42731 和后端端口 42730 复验。Playwright 在工作副本的 `tmp/e2e` 下新建隔离库，禁用真实配置与自动备份。窄屏初稿把时序图缩至整图可见，文字难以辨认。现已为本篇时序图保留最小宽度，图内可以横向滚动，页面本身未溢出。代码区实测可横向移动 598 像素。[图左侧的 A](evidence/react-04/pages/narrow-material-state-diagram.png) · [滑到右侧的 B](evidence/react-04/pages/narrow-material-state-diagram-b.png) · [端到端用例](../../apps/web/e2e/component-contract-journey.ts)

## 自动检查

- `pnpm content:check`、`pnpm lint` 和 `pnpm test` 通过，共 361 个单元测试。REACT-03 与 REACT-04 共用[组件合同测试](../../apps/server/test/react-component-contract-suite.ts)，分别在独立数据库中运行。
- `pnpm content:links` 常规检查通过。1,551 个本地链接全部有效，918 个远程地址中 888 个可访问，30 个因网络错误或超时未确认，明确失效为零。两篇命题用的 React 中文文档均已核对。
- `pnpm test:e2e react03-contract.spec.ts react04-contract.spec.ts` 的四条用例通过。窄屏排版调整后，`pnpm test:e2e react04-contract.spec.ts framework-route.spec.ts` 四条用例通过。
- 首次补齐 B06 目录后生产包超出预算 250 字节。调整章节锚点的构建编码后，`node --experimental-strip-types --test apps/web/scripts/compact-learning-catalog.test.mjs` 逐份核对目录，解码结果与原始 JSON 一致。`pnpm build` 和 `pnpm lint` 复验通过，全部 JavaScript 为 8,388,147 字节，低于 8 MiB 上限 461 字节。

## 2026-12-16 调度器超时复核

调度器第一次执行 `pnpm test` 时，服务端阶段耗时 5,907.99 秒。断开 SSE 和逐条打开站内链接两项测试超过 5 秒，另有两次 Vitest 工作进程调用 `resolveId` 超时。当次只统计到 37 个服务端文件，单看两条失败用例无法确认原因。

在同一工作副本使用 Node 22.14.0 和 pnpm 12.10.1，保留原超时、并发设置和断言。先运行 `pnpm --filter @career-atlas/server exec vitest run src/http/sse.test.ts src/services/knowledge-material.service.test.ts`，22 项全部通过。随后执行 `pnpm test`，服务端 39 个文件共 282 项在 22.93 秒内通过，全仓 361 项全部通过，无工作进程报错。再连续运行三次相同的定向命令，每次 22 项均通过。两个文件各轮耗时分别为 257/882、197/689、231/754 毫秒。未复现调度器的超时，未据此改动 SSE 或放宽测试条件。

调度器本次的内容、链接与静态检查均通过。链接检查有 913 个远程地址可访问，5 个未确认，没有明确失效的地址。另逐节复核了[合同列出的两篇 React 中文资料](react-04-assessment-contract.md#官方资料与本地脚本的分工)，均标示 v19.2。

沙箱内 Chrome 启动时收到 SIGABRT。获准在沙箱外使用隔离工程后，Chrome 158.0.8127.109 再次运行从讲义提取的六个变式。逐项深比较新旧 `components.json` 的 `tests` 数组，八组房间日志和 DOM 快照、两组总额结果均一致。

使用相同的浏览器和隔离设置运行 `pnpm test:e2e react03-contract.spec.ts react04-contract.spec.ts framework-route.spec.ts`，六项全部通过，耗时 2.4 分钟。REACT-04 桌面与窄屏分别耗时 17.9 秒和 19.7 秒。该次构建通过体积检查，目录往返测试也通过。

## 2026-12-17 练习评分范围复核

从实际题源重新捕获[练习请求](evidence/react-04/server/practice-request.json)。解析用户消息后与基线 `7330486` 比较，只有 `passCriteria` 改变。练习只评题 3、4，保留资料机制映射、两个交付点、八项分类与移除前后展示、四个候选中至少两项证伪和三组回归。固定错误版的写入和覆盖用于复现，卸载后写入的否决只适用于正确实现和修复结果。评分要求不含第 5 题复述，讲义上下文保持完整。

逐份比较 [M1](evidence/react-04/server/M1-assessments.json)、[M2](evidence/react-04/server/M2-assessments.json)、[M3](evidence/react-04/server/M3-assessments.json) 与 [M4](evidence/react-04/server/M4-assessments.json)，除会话 ID 和创建、更新时间外完全一致，沿用原证据。M1–M3 的通过标准仍包含“能定位资料并复述 Strict Mode”，请求保留第 5 题原文。四阶段重评均与首次评分请求一致。

在工作副本隔离数据库中禁用真实配置和自动备份。默认 pnpm 启动器报错，改用 Node 22.14.0 直接执行 pnpm 12.10.1 的 `bin/pnpm.mjs`。服务端 `lint`、`build` 和 `vitest run src/services/{react02-contract,react03-contract,react04-contract,async-pilot,framework-entry}.test.ts` 全部通过，共 35 项测试。本轮未重跑组件实验、页面操作或真实模型评分。
