# VUE-04 验证记录

2026-12-19（Asia/Shanghai），auto_coding，基线 a95d7e5。参见[阶段合同与来源](vue-04-assessment-contract.md)。所有测试使用工作副本内的临时目录，服务测试将 DATA_DIR 设为工作副本 tmp/issue21/data 的绝对路径，CAREER_ATLAS_ENV_FILE 置空，AUTO_BACKUP=false。未使用真实模型，未测评分质量、实际学习效果或跨浏览器兼容性。

## 从实际讲义构建和操作

执行 `node scripts/verify-vue04-examples.mjs docs/auto-coding/evidence/vue-04/components tmp/framework-entry-examples/vue/node_modules`。[脚本](../../scripts/verify-vue04-examples.mjs)从 VUE-01 读取工程配置和入口，从 VUE-04 读取 HTML、组件和 diff。不同入口只改 main.ts 引用目录。旧讲义 14 份组件代码逐字对照基线，旧标题保留。七组旧页面分别检查选择 ID、父层重置、独立备注、插槽与后备、索引和分钟、标签与禁用、确认后 Escape。

[构建、诊断和交互记录](evidence/vue-04/components/components.json)使用 Node 22.14.0、Vue 3.5.43、TypeScript 5.7.3、vue-tsc 2.2.12、Vite 6.4.4、@vitejs/plugin-vue 5.2.4。Chrome 158.0.8127.109，生产预览 http://127.0.0.1:42821/correct.html 。沙箱内 Chrome 启动即退出，获准后改用临时浏览器配置。七份补丁逐一检查、应用、反向恢复并逐文件比较。另组合两份补丁，独立改变一次挂载目标。正确版与可运行的故障版本通过类型检查和构建。

- 初版筛选器继承大范围原生属性时 vue-tsc 报 TS2590。收窄到实际使用的三项 Pick 后通过。把日期调用换为数字 42 时得到 TS2345，只让 App 访问 item.duration 时得到 TS2339，诊断包含 id、title 和 minutes。两次诊断分别采集。
- 每轮先翻到 b，再请求第 3 页被拒。切换排版显示资料 b、2、30 分钟。标签聚焦 query，描述来自 hint，一次输入计数 1。捕获阶段记录原生输入刚变化的文本与旧 prop、旧结果、父层快照，随后检查父层事件和实际提交。同步接受图显示 c，! 保留 b，清空回 a。
- 复测 diff 只替换 delayed 布尔值。图和 ! 分开刷新运行。输入事件开始时框内分别为图和 !，其余仍为书、第 2 页、b。待定时框内恢复书且禁用，父子仍为书和 2，提交书和 2。手动释放后第一轮框、prop、父层和提交均为图，结果 c、第 1 页。第二轮四处仍为书，结果 b、第 2 页。另验空串请求可被释放。
- 日期选择、按钮注入、清空各一次 update:modelValue，实收字符串 2026-12-19、字符串 2026-02-30、null。提交数组依次保留 2026-12-19、2026-12-19、null。非法调用绕过原生控件，未模拟系统日期选择器外观。
- Enter 打开，初焦取消，Tab 到备注，再 Tab 和 Enter 确认。取消和 Escape 各一次 cancel，save 周五后保存中仍为原稿，失败显示错误，第二次成功才更新。关闭和 F8 卸载回到 open，无额外保存。实测归焦可能早于 close 回调，测试等待事件入账。测试背景先把提交按钮滚入视口，再按真实坐标点击并尝试聚焦 query，避免无效点击导致误判。

| 反例 | 实测偏差 | 恢复后 |
| --- | --- | --- |
| nested | 只有 cancel 但 saved.note 已为周五 | 取消保留原稿 |
| payload | 记录判定 false，却写入并提交 2 月 30 日 | 旧日期不变 |
| slot | any 使上面的错误字段通过检查，分钟数为空 | 正确类型拒绝错误访问，正确字段显示 30 |
| copy | 框里为 !，父层和提交为书 | 框也为书 |
| duplicate | 一次模型请求，计数 2 | 计数 1 |
| modal | 目标命中，背景多一条提交且 query 可聚焦 | 无新增提交，焦点未进入背景 |

both 入口同时出现两种故障。只修日期对应 modal 入口，背景仍可操作。只修浮层对应 payload 入口，非法日期仍提交。body 入口保留模态却无法匹配 #overlays > dialog，证明两个断言独立。复测同样运行日期、插槽、翻页、背景、键盘和卸载。

## 真实导入与模拟请求

把 VUE04_EVIDENCE_DIR 指向本报告 evidence/vue-04/server 的绝对路径，执行 `pnpm --filter @career-atlas/server exec vitest run src/services/vue04-contract.test.ts`，五项通过。[测试实现](../../apps/server/test/react-component-contract-suite.ts)只模拟提供方，保存请求正文，不归档认证头。

- [完整机制](evidence/vue-04/server/complete-context.json)九节、12 个摘要，20,017/24,000 字符。[练习](evidence/vue-04/server/practice-request.json)为 PRACTICE、DESIGN_CASE，文本答卷，含 Vue 工程、题 3 和 4、七个官方小节及专属否决项。
- [M1](evidence/vue-04/server/M1-assessments.json)用 AUTO，[M2](evidence/vue-04/server/M2-assessments.json)和 [M3](evidence/vue-04/server/M3-assessments.json)指定设计题。与练习均为 19,077 字符、11 个摘要。[M4](evidence/vue-04/server/M4-assessments.json)为 14,524 字符、6 个摘要。五题持久化为 ESSAY，题 3 为 design-case，题 4 为 debug-report。创建后更换题源和读取的正文，评分仍按快照。重评请求逐字段一致。创建本身由本地合同生成，无出题模型调用。
- [缺节、摘要不符和超预算](evidence/vue-04/server/context-guards.json)均只保存 DRAFT 和 STRUCTURE_ONLY，无模型调用和新会话。passed 仅表示栏目结构完整。[相邻节点](evidence/vue-04/server/other-node-guards.json)保留 VUE-05 保护和 REACT-02 设计题。VUE-02 排错和 VUE-03 编码另由各自合同套件回归。
- [SQLite 样本](evidence/vue-04/server/compatibility.json)首轮更新一点，重复导入跳过 223 点。逐表比较笔记和两版记录、42% 阅读、旧题与答案评分、完成与暂缓、焦点、掌握、打卡、Vue 偏好和修订号 7，同时核对 ID 与旧分组。[历史与回滚](evidence/vue-04/server/legacy-and-rollbacks.json)检查旧练习、结构草稿、新版活动及导入、练习和第三题写入失败后的恢复。[旧挑战重评](evidence/vue-04/server/legacy-regrade-request.json)不加载新版，模拟失败后保留旧评分。

## 仓库检查

使用 pnpm 12.10.1（工作副本 tmp/issue19/bin 中的同版本入口）。`pnpm content:check`、`pnpm lint`、`pnpm test` 通过，四包分别为 18、10、294、51 项。最后整理组件检查项和否决项选择逻辑后再次通过服务端构建、静态检查和全量单测。

`pnpm content:links` 常规模式通过。最近一次 1,586 个本地链接零失效，937 个远程地址中 933 个可访问，零明确失效。[网信办](https://www.cac.gov.cn/2026-07/24/c_1786638883119336.htm)、[Vue 响应式核心](https://cn.vuejs.org/api/reactivity-core.html)、[Suspense](https://cn.vuejs.org/guide/built-ins/suspense)、[qiankun](https://qiankun.umijs.org/zh/guide/getting-started/) 当次网络失败，不在本次题源中。

`pnpm build` 通过，Vite 仍提示部分分块超过 500 kB。对 Playwright 重新构建的前端执行 `node apps/web/scripts/check-bundle-budget.mjs`，首屏 JS 273.4 KiB、CSS 30.0 KiB，全部 JS 8,387,279 字节，距 8 MiB 还有 1,329 字节。执行 `node --experimental-strip-types --test apps/web/scripts/compact-learning-catalog.test.mjs` 两项通过，逐字段比较全部目录的默认和章节导出，另测非标准文件名与自定义锚点。

## 产品页面

执行 `pnpm test:e2e vue04-contract.spec.ts vue03-contract.spec.ts vue02-contract.spec.ts react03-contract.spec.ts react04-contract.spec.ts framework-route.spec.ts`，12 项通过。[页面用例](../../apps/web/e2e/component-contract-journey.ts)使用 Chrome 158.0.8127.109，前端 http://127.0.0.1:42731 ，后端 http://127.0.0.1:42730 。globalSetup 使用工作副本 tmp/e2e 下新建的独立库，禁用真实配置和自动备份。记录见[桌面 1440×1000](evidence/vue-04/pages/desktop-pages.json)和[窄屏 390×844](evidence/vue-04/pages/narrow-pages.json)。

- 选择 Vue，测试 API 准备 WEB-01 到 VUE-03 的已完成记录。从 [VUE-03 推荐](evidence/vue-04/pages/desktop-previous-next.png)进入[详情](evidence/vue-04/pages/desktop-detail.png)，检查版本和唯一前置。点击[筛选器实验](evidence/vue-04/pages/desktop-material-form-section.png)后标题聚焦。检查工程内链、官方外链、[窄屏图示左侧](evidence/vue-04/pages/narrow-material-state-diagram.png)和[右侧](evidence/vue-04/pages/narrow-material-state-diagram-b.png)。Enter 复制 App，剪贴板与代码逐字相等。代码区可横滚 1,060 和 1,567 像素，整页无横向溢出。
- 用目录键盘定位[日期附件](evidence/vue-04/pages/narrow-material-date.png)和[反例](evidence/vue-04/pages/narrow-material-diagnosis-section.png)，检查标题焦点、日期表三行，返回后原链接仍在视口，阅读进度保留 31%。练习再次打开小节，保存[文本草稿](evidence/vue-04/pages/narrow-practice.png)并只读查看[两种旧活动](evidence/vue-04/pages/narrow-practice-history.png)。此时学习状态、焦点和掌握等级与进入前相同。
- 主动完成笔记后掌握仍为 0。该样本没有完成 JS 基础，下一步推荐 JS-01 以补齐后续依赖。先验证未配置预检，再仅模拟浏览器端配置连通状态，实际创建首考、暂存和取消。对照[练习](evidence/vue-04/pages/desktop-practice-official-sources.png)与[首考](evidence/vue-04/pages/desktop-challenge-question-1-official-sources.png)七条来源的标题、地址、定位和用途。两种视口均用满足时间及等级的测试记录进入[复测](evidence/vue-04/pages/narrow-challenge-retest.png)，再查[旧挑战](evidence/vue-04/pages/narrow-challenge-history.png)的原题、答案、反馈和历史依据提示。
- 人工查看截图时，窄屏底部固定提交栏会遮住长题面的一部分，需上下滚动阅读，右下助手按钮也占用部分边缘。未修改全站悬浮工具或导航布局。窄屏为桌面 Chrome 缩小视口，未验证真机软键盘。

## 调度复验中的两项超时

2026-12-19 13:16 起（Asia/Shanghai），调度记录 `c55e469dbf314ca78af9d53f4091d31b-1/check-4.log` 中，SSE 断连与站内链接遍历分别耗时 1,073,002 和 1,006,515 毫秒。同期多个通过的服务测试文件也超过 1,000 秒，无法仅凭该日志判定停顿原因。原样重跑 `pnpm test` 通过，两项分别耗时 4,224 和 1,739 毫秒。

保持 5 秒上限。SSE 用例先确认收到数据且信号未取消，客户端主动断开，等到服务端发出取消信号并断言后才关服清理连接。链接用例每批最多并行读取 8 项，保留全部文件、去重后的所有目标和逐项章节断言。仅调整测试，不改运行时服务。

在工作副本内使用临时目录，服务端测试由 setup 按进程和 worker 隔离 SQLite。修订前后各执行三轮 `pnpm --filter @career-atlas/server exec vitest run src/http/sse.test.ts src/services/knowledge-material.service.test.ts --reporter=json`，每轮 22 项通过，见[逐轮耗时](evidence/vue-04/server/timeout-recheck.json)。修订后全量 `pnpm test` 共 373 项通过，服务端 294 项用时 35.96 秒，断连 347 毫秒，链接遍历 1,055 毫秒。并行负载不同，单轮差值不能当作稳定提速幅度。

复验 `pnpm lint` 和两项目录往返测试通过。首次误将单测的 `NODE_ENV=test` 带入构建，全部 JS 为 8.08 MiB，预算检查拒绝。清除该变量后重新执行默认 `pnpm build`，生产体积预算和服务端编译均通过，未调整阈值。本次复验没有修改讲义、界面或合同，组件和页面沿用上方同一版本的浏览器记录。

## #21 复验待定期间的提交

2026-12-19（Asia/Shanghai），基线 b59e3f8。沿用上文的隔离设置，DATA_DIR 改为工作副本 tmp/issue21/rework-data。新增请求断言在旧题源上失败，旧标准把提交动作本身列为否决项。修订后重新运行上文的 VUE-04 合同测试，5 项通过。

- [M4 请求与逐题快照](evidence/vue-04/server/M4-assessments.json)的第三题模拟答卷记录了请求图和 ! 后、推进前各提交一次书、第 2 页，结果仍为 b。评分与重评均含讲义的操作要求、允许提交旧值的通过标准和这条答卷。五题的 vetoItems 与 vetoRules 一致，均限定为未确认的 query 进入载荷或确认前改变父层权威值或筛选结果，保留拒绝后冲突、改动无关条件和缺证否决。两次请求逐字段相同，归档一份正文和比较结果。
- 阶段过滤按句提取标准，复测的接受与拒绝要求须留在同一句内。重新生成 M1–M3 的完整题源快照，逐份对比 b59e3f8 的 assessmentRequest 均相同。新增断言防止复测要求混入首考。
- 本轮只验证评分输入。沿用上文的组件实测和页面记录，模拟提供方固定返回 FAIL，不能据此推断真实评分结果。已创建的挑战继续使用原快照。
