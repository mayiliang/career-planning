# WEB-01 验证记录

2026-12-20，Asia/Shanghai，auto_coding，基线 d36b150。见[逐题合同、版本与来源](web-01-assessment-contract.md)。Node 22.14.0，使用工作副本 tmp/framework-bin 的 pnpm 12.10.1，关闭环境文件加载与自动备份。DATA_DIR 为工作副本 tmp/issue23/data 的绝对路径，合同测试与端到端服务另在工作副本 tmp 下建独立库。

## 从讲义运行示例

执行 `node scripts/verify-web01-examples.mjs docs/auto-coding/evidence/web-01/examples`。沙箱内 Chrome 启动以 SIGABRT 退出，经批准以临时配置运行。Chrome 159.0.8154.108、Playwright 1.63.0，1280×720。见[验证脚本](../../scripts/verify-web01-examples.mjs)、[71 组记录](evidence/web-01/examples/observations.json)、[提交定位](evidence/web-01/examples/correct.png)及[失焦后停在提交按钮](evidence/web-01/examples/retest.png)。

对照基线，六个原代码块、15 个二三级标题仍在，归档的旧题源与原文一致。从 Markdown 提取并用独立本地 HTML 打开，未联网提交。核对原主导航与标题层级、关键词的必填和清空、FormData 的只读值和同名多选、邮箱空值与格式及成功、间距草稿的取消保存与 Escape、表名和行列头。组合页每块补丁逐行精确替换，倒序撤销后与原文逐字相等。

- 记录包含 DOM、focusin 日志、关闭处理后的 activeElement、formdata 条目、状态区新写入文本和 Chrome 可访问性树中的相关节点。按浏览器节点标识对应 settings，树的返回顺序不能当作 Tab 顺序。
- 首次聚焦为 textbox 姓名，required 为真，invalid 为假。空提交后描述由“必填，请用虚构姓名。”变成“必填，请用虚构姓名。 请填写姓名。”，invalid 为真，返回 person。修正后只剩帮助，显式无效标记清除。有效提交一次，只收集 guest=林小禾。
- settings 打开 dialog 阅读设置，modal 为真，焦点到 dense。尝试聚焦背景无效，Tab、Shift+Tab 可在弹窗内操作。取消后舒适，保存后紧凑，再取消勾选按 Escape，重开仍勾选。四次关闭均回到 settings。
- button 对照只有设置按钮名称为空。untitled 对照只丢失 dialog 名称。focus 对照从 dense 经 settings 转向 person，关闭日志为 person。description 仍显示错误和 invalid，描述只有帮助。每组均比较正确版应满足的三条断言，将失败集合与注入项精确比对。all、afterButton、afterFocus、repaired 的剩余错误分别为三项、归焦和描述、描述、无。
- retest-tab 处焦点为 submitName，树含错误。Enter 回到 person，重复 Tab、Enter 共一次错误写入，没有 formdata。修正再删空，下一次 Tab 才有第二次写入。直接 Enter 独立记录一次，之后进入弹窗、取消、保存与 Escape 均不再写错误。成功结果和错误提醒分开统计。

### 辅助技术范围

本次使用无头 Chrome 和浏览器调试协议读取树，没有可听取、记录真实读屏输出的交互式辅助技术会话，未使用读屏软件，无法确认播报内容、次数或时序。人工复核时记录操作系统、浏览器、读屏软件及版本、模式和详细度。先单独跑空提交，再启用补丁，从空姓名依次 Tab、Enter、Tab、Enter，逐步听写帮助、错误、状态和焦点名称。修正再删空、直接 Enter、打开和关闭弹窗各跑一次。标出随焦点重读的描述和状态区输出，不从树或计数推断只播报一次。

## 题源、模型请求与兼容

通过 WEB01_EVIDENCE_DIR 指定 evidence/web-01/server 的绝对路径。运行 `pnpm --filter @career-atlas/server exec vitest run src/services/web01-contract.test.ts` 及全量单测中的[共用合同套件](../../apps/server/test/react-component-contract-suite.ts)，WEB-01 五项通过。使用真实 Markdown 导入与 SQLite 持久化，拦截提供方请求并返回模拟结果，未调用付费模型。

- [全量机制](evidence/web-01/server/complete-context.json)共 13 节、10 份摘要、17,050/24,000 字符。[练习请求](evidence/web-01/server/practice-request.json)与首考各 12 节、9 份摘要、16,059 字符。练习只评题 3、4，原生 HTML 无 Worker 验证。只有起始注释不会调用提供方。
- [M1](evidence/web-01/server/M1-assessments.json)以 AUTO 创建，[M2](evidence/web-01/server/M2-assessments.json)、[M3](evidence/web-01/server/M3-assessments.json)、[M4](evidence/web-01/server/M4-assessments.json)用 CODING。每份保留创建请求、本地生成的五道题、逐题指引、资料定位、阶段、否决项、评分请求及重评相等断言结果。M4 为 12 节、7 份摘要、15,808 字符，不含首考故障。创建后替换数据库题源与讲义读取结果，评分仍取创建时快照，四次重评与首评请求逐字段相等。
- [三类故障](evidence/web-01/server/context-guards.json)缺节、摘要不符和超预算均只保存 STRUCTURE_ONLY、DRAFT，零模型调用、零会话。passed 只指栏目结构。[相邻节点](evidence/web-01/server/other-node-guards.json)仍按原合同处理，复测保留 M3 和七天限制。
- [隔离库对比](evidence/web-01/server/compatibility.json)首次更新一点，重复导入跳过全部 223 点。两库 quick_check 为 ok。比较所有点的 ID、分组、学习与暂缓状态、焦点和掌握等级，个人表逐行比较笔记及两版历史、42% 阅读、活动、旧路线选择、打卡、掌握事件、挑战、答案、评分及 React 偏好修订号 7。[历史记录和回滚](evidence/web-01/server/legacy-and-rollbacks.json)覆盖新活动独立保存、旧练习只读、导入中途失败、草稿更新失败及第三题插入失败。[旧挑战重评](evidence/web-01/server/legacy-regrade-request.json)只用历史依据，模拟失败后原结果保留。
- 模拟答卷仅验证数据传递。没有真实模型输出、录像分析、真实语义准确率或学习效果数据。

## 仓库检查

- `pnpm content:check` 通过。首次检查指出定位题未逐个列明题源、题 3 缺少明确验证动作，已补齐并复跑。保留原资料门禁。用 `pnpm content:links` 检查 1,611 条本地链接，无失效。946 个远程地址无明确失效，网信办、GNU 和 TypeScript 共 7 个地址未确认，均不属于本次五篇题源。
- `pnpm lint` 通过。首次 `pnpm test` 暴露两项旧假设，编码起始提示默认要求 fixedInput，恢复会话用例以 EXAMPLE_DRIVEN 创建 WEB-01。改为检查原生 HTML 指引，用 AUTO 创建并断言 CODING，保留恢复原会话的检查。复跑四包 18、10、304、51 项通过。另将练习及第 3 题模拟答卷换成讲义 HTML 和模拟文字摘录，复跑本点五项通过。
- `pnpm build` 通过，保留 Vite 大于 500 kB 的分块提示。后续服务端构建、前端 vue-tsc、Playwright 生产预览构建与 `node apps/web/scripts/check-bundle-budget.mjs` 通过。首屏 JS 273.6 KiB、CSS 30.0 KiB，全部 JS 8,382,963 字节，低于原 8 MiB 上限。运行 `node --experimental-strip-types --test apps/web/scripts/compact-learning-catalog.test.mjs`，两项通过，覆盖全目录字段、命名导出、自定义路径、锚点和包含竖线的标题。

## 产品页面和返回路径

执行 `caffeinate -is pnpm test:e2e web01-contract.spec.ts framework-entry.spec.ts framework-route.spec.ts`，9 项通过。globalSetup 在 tmp/e2e 生成独立库，后端 127.0.0.1:42730，前端 127.0.0.1:42731。首次联跑暴露前序用例已把 WEB-01 读到 100%，进度接口按设计不会倒退。现在仅在端到端隔离库重建这条测试样本，仍要求进度为 31% 且未读完。参见[页面脚本](../../apps/web/e2e/component-contract-journey.ts)、[桌面 1440×1000](evidence/web-01/pages/desktop-pages.json)和[窄屏 390×844](evidence/web-01/pages/narrow-pages.json)。

1. 从 [VUE-01 补学](evidence/web-01/pages/desktop-supplement.png)进入 WEB-01，再按 Enter [返回框架入口](evidence/web-01/pages/narrow-entry-return.png)。方向选 NONE，测试 API 准备 JS-01、JS-03 已完成记录。从[共同基础推荐](evidence/web-01/pages/desktop-previous-next.png)进入[详情](evidence/web-01/pages/narrow-detail.png)。这两条记录仅用于展示下一步，WEB-01 没有新增前置。
2. 从详情直达[组合页面小节](evidence/web-01/pages/narrow-material-form-section.png)，标题获得焦点。Enter 复制[代码](evidence/web-01/pages/narrow-material-code.png)，剪贴板与代码逐字相同。桌面无需横滚，窄屏代码内部可滚 460 像素，整页没有横向溢出。初次窄屏流程图字号较小，限定本讲图宽后检查[左侧](evidence/web-01/pages/narrow-material-state-diagram.png)和[右侧](evidence/web-01/pages/narrow-material-state-diagram-b.png)。从目录按 Enter 跳至[排错小节](evidence/web-01/pages/desktop-material-diagnosis-section.png)，检查内链和外链属性。返回时原链接在视口内，整篇进度未变。
3. [练习](evidence/web-01/pages/narrow-practice.png)可打开讲义并定位标题。保存草稿，查看[历史只读记录](evidence/web-01/pages/desktop-practice-history.png)。临时从隔离点移除主讲义链接，通过真实流式接口提交结构齐全的答卷，检查[缺资料提示](evidence/web-01/pages/narrow-structure-draft.png)与库中 DRAFT，随后恢复题源。查看与练习均不改变学习状态、当前焦点和掌握。只有主动完成笔记才转为已学完，下一步 JS-04。
4. 先核对未配置的预检，再仅模拟浏览器端连通状态。实际创建[首考](evidence/web-01/pages/narrow-challenge.png)，比对[练习资料](evidence/web-01/pages/desktop-practice-official-sources.png)与[首题资料](evidence/web-01/pages/desktop-challenge-question-1-official-sources.png)五个 MDN 链接和定位。暂存答案并取消。用隔离数据准备 M3 和时间条件，创建[复测](evidence/web-01/pages/narrow-challenge-retest.png)，取消后恢复测试等级。核对[旧题、答案、评分和历史限制](evidence/web-01/pages/desktop-challenge-history.png)，返回 WEB-01。最终掌握等级仍为 0，阅读记录与进入前相同。

窄屏是缩小的桌面 Chrome 视口。固定提交栏和浮动助手会暂时挡住长题面的部分内容，需滚动阅读。未覆盖真机、软键盘和其他浏览器。

复核截图发现 HTML 起始注释被界面算成一份答案，尚未作答即显示 1/5。保留题面和输入框提示，WEB-01 挑战不再预填注释。重新构建服务端，复跑合同五项、静态检查及全量 383 项单测，均通过。使用上次生产前端产物和重建后的服务端，以临时 Playwright 配置复用 globalSetup 的隔离服务步骤，仅跳过重复打包，重跑 web01-contract.spec.ts 两项通过。最终截图取自这次运行。两个视口均检查首考空输入和首考、复测的初始进度 0/5。

## 2026-12-21 调度器启动超时复验

调度器第一轮的包构建、内容、链接、静态检查、单测与构建均通过。check-6.log 显示后端已通过健康检查，前端 42731 在 globalSetup 超时，尚未运行页面用例。日志没有子进程输出，也没有最后一次 HTTP 结果，无法据此确定休眠或服务故障。

启动探测改用单调时钟计算原有 60 秒预算，单次请求也受剩余时间限制。系统时间仅用于诊断。子进程收到终止信号时立即报错。仍重新构建前端、拒绝占用端口、要求 HTTP 成功，保留单工作进程及原用例超时和断言。

运行 `node --experimental-strip-types --test apps/web/scripts/e2e-readiness.test.mjs apps/web/scripts/compact-learning-catalog.test.mjs`，[五项通过](evidence/web-01/recheck/scripts.txt)。模拟第一次返回 503 并使系统时间前跳 90 秒，第二次成功。另模拟单调计时满 60 秒仍返回 503 和子进程收到 SIGTERM，均按预期拒绝。这些模拟未改变机器时钟。对新构建再执行 `node apps/web/scripts/check-bundle-budget.mjs`，首屏 JS 273.6 KiB、CSS 30.0 KiB，全部 JS 7.99 MiB。

使用工作副本 tmp/framework-bin 的 pnpm 12.10.1 运行 `caffeinate -is pnpm test:e2e`，重新打包并启动隔离库。[启动记录](evidence/web-01/recheck/readiness.txt)显示后端 1,688 ms 就绪，前端 2,479 ms 就绪。两者系统时间差与单调计时一致。[全量 Chrome 结果](evidence/web-01/recheck/playwright.txt)为 94 项全部通过，耗时 14 分钟。第 93、94 项在此前所有用例之后完成 WEB-01 桌面和窄屏流程。启动后为单独测试导出了探测函数并提取公共日志格式，最终函数通过上述三项启动测试。
