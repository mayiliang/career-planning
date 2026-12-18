# VUE-02 验证记录

2026-12-18（Asia/Shanghai），工作副本 `auto_coding`，基线 `a4ad2bc`。[考核合同与官方小节](vue-02-assessment-contract.md)列出命题依据。下列验证分别使用独立工程、服务端测试库和产品页面。没有调用真实模型，也没有测量评分准确率或学习效果。

## 从 Markdown 运行代码

运行 `node scripts/verify-vue02-examples.mjs docs/auto-coding/evidence/vue-02/components tmp/framework-entry-examples/vue/node_modules`。[脚本](../../scripts/verify-vue02-examples.mjs)从 VUE-01 提取工程配置、HTML 和 main.ts，从 VUE-02 提取片段、表格、组件和补丁。末尾参数复用隔离示例工程依赖，省略时在临时目录按讲义版本安装。Node 22.14.0，Vue 3.5.43，TypeScript 5.7.3，Vite 6.4.4，vue-tsc 2.2.12，@vitejs/plugin-vue 5.2.4。Chrome 158.0.8127.109 使用 `http://127.0.0.1:42819` 的生产预览。[逐项输出、类型与构建日志、浏览器状态和 DOM](evidence/vue-02/components/components.json)

1. Node 分进程执行 13 个 ES 模块，逐行比较输出注释，再按固定顺序与预测表十行比对。可写计算先得到 1:30，写 2:05 后得到 125 和 2:05，拒绝 2:90 后仍为 125。分支、只读和集合三例也逐行通过。分支计数只用于验证本例输出。
2. 五份补丁均通过 `git apply --check`，应用后反向撤销，逐字比较恢复的 SFC。单独断言复测只替换 filters 声明。11 个入口一起通过 `vue-tsc --noEmit` 与 Vite 构建。Chrome 逐步核对列表行、段落文本、源 ID、派生数、分钟、实例接收值和身份。计数器单独点击，控制台依次为“赋值后 2 0”和“DOM 更新后 2 2”，页面输出 2。
3. 正确版和复测版均得到 3/90 → 2/65 → 1/35 → 0/0。发送结果依次为 html/react/vue、react/vue、vue、空数组。每次均为原始实例，isReactive 为假。

| 独立入口 | 会拒绝错误版的观察 | 修复对照 |
| --- | --- | --- |
| append | 源数组已追加 css，长度 4，派生计数仍为 3，段落仍为 90 分钟 | replaceArray 保留浅层数组并替换内容，得到 4/100 |
| sort | 求值前后 css 从末尾移到开头，显示仍为 4/100 | repaired 的源数组顺序保持不变，发送时 css 在首位 |
| engine | 输入 vue 后仍收到 vue，但 same 为假、reactive 为真 | correct 和 retest 都为真、假，未做速度推断 |
| copy | 完成日志为真，筛选仍为 vue 和 true，段落与实例仍留有一篇 | correct 去掉副本，得到 0/0 和空数组 |
| correctNested、retestNested | 单独刷新，只就地写 query，深层版 1/35，浅层版 3/90 | 此项用于对照，正式复测不混入该操作 |

## 请求、快照与历史记录

[服务测试](../../apps/server/test/react-component-contract-suite.ts)使用工作副本 tmp 下的独立 SQLite 库。设置 `VUE02_EVIDENCE_DIR` 为证据目录绝对路径，执行 `pnpm --filter @career-atlas/server exec vitest run src/services/vue02-contract.test.ts` 可重新捕获。导入真实题源后，通过服务入口创建会话、存答案、提交、评分、重评。仅模拟提供方响应，归档请求正文，不保存认证头。

- [发布检查](evidence/vue-02/server/complete-context.json)选入 16 个完整小节，17 个夹具摘要，20,264/24,000 字符。预算只约束所选正文及标题和来源。[练习请求](evidence/vue-02/server/practice-request.json)为 PRACTICE、DEBUGGING，含题 3、4、三处官方定位和否决项，没有要求交题 5。
- [M1](evidence/vue-02/server/M1-assessments.json)、[M2](evidence/vue-02/server/M2-assessments.json)、[M3](evidence/vue-02/server/M3-assessments.json)及练习选入 19,435 字符、16 个夹具。[M4](evidence/vue-02/server/M4-assessments.json)选入 15,788 字符、13 个夹具，排除预测表和故障节。检查了持久化五题、原文、题型、执行方式、资料地址、阶段标准与模型输入。创建后替换当前数据库题源并模拟讲义变化，评分仍使用创建时材料，四轮重评分别与对应首次评分请求深比较相同。
- [三次破坏实验](evidence/vue-02/server/context-guards.json)分别移除筛选实验、更改 ReaderEngine 源码和插入超预算正文。结构检查可通过，状态均为 DRAFT、STRUCTURE_ONLY，无新会话、无提供方调用。[相邻节点](evidence/vue-02/server/other-node-guards.json)验证 VUE-03 至 VUE-05 未发布，框架入口、异步与 REACT-02 保持原选择规则。
- [兼容比较](evidence/vue-02/server/compatibility.json)覆盖 223 条知识点状态、旧练习和结构草稿、旧题与作答评分、两版笔记、42% 阅读进度、暂缓和焦点、Vue 偏好及修订号 7、掌握事件和打卡。首次导入只更新 VUE-02，重复导入跳过全部。两份库完整性检查均通过。[旧活动和回滚](evidence/vue-02/server/legacy-and-rollbacks.json)记录了历史只读解析及注入导入、练习写入、第三题写入失败后的比较。[旧挑战重评](evidence/vue-02/server/legacy-regrade-request.json)没有新合同，模拟失败后旧评分仍在。

## 真实产品页面

[端到端用例](../../apps/web/e2e/component-contract-journey.ts)使用 Chrome 158.0.8127.109，前端 `http://127.0.0.1:42731`，服务端 `http://127.0.0.1:42730`。每轮由 globalSetup 在工作副本 tmp/e2e 下新建 DATA_DIR，禁用真实配置与自动备份。沙箱内 Chrome 启动收到 SIGABRT，获准后使用沙箱外的临时浏览器验证。完整地址、视口与状态分别见[桌面记录](evidence/vue-02/pages/desktop-pages.json)和[窄屏记录](evidence/vue-02/pages/narrow-pages.json)。

- 在 1440×1000 和 390×844 两个视口，从首页[选择 Vue](evidence/vue-02/pages/desktop-choice.png)，通过隔离 API 设置 WEB-01 和 VUE-01 已学完，从 [VUE-01 的下一步](evidence/vue-02/pages/desktop-previous-next.png)进入 [VUE-02 详情](evidence/vue-02/pages/desktop-detail.png)。检查合同版本、前置链接和学习资料入口。
- 定位[筛选实验](evidence/vue-02/pages/desktop-material-form-section.png)，用键盘复制[组件代码](evidence/vue-02/pages/narrow-material-code.png)并逐字比较剪贴板。目录按 Enter 定位[十项预测表](evidence/vue-02/pages/desktop-material-diagnosis-section.png)，核对标题焦点、十行表格、VUE-01 工程链接、外链安全属性与返回位置。小节查阅前后进度同为 31%，保存练习草稿后仍未学完，显式完成笔记后掌握等级仍为 0。
- 核对[练习资料](evidence/vue-02/pages/desktop-practice-official-sources.png)与[首考资料](evidence/vue-02/pages/desktop-challenge-question-1-official-sources.png)的中文标题、定位、阅读重点与精确 URL。从练习再次打开小节并检查焦点。查看[历史练习](evidence/vue-02/pages/narrow-practice-history.png)，检查[未配置预检](evidence/vue-02/pages/desktop-challenge-preflight.png)，随后仅模拟浏览器连通性响应，实际创建[首考](evidence/vue-02/pages/desktop-challenge.png)、保存答案并取消。窄屏用满足 M3 和时间条件的测试记录打开[复测](evidence/vue-02/pages/narrow-challenge-retest.png)。[旧挑战](evidence/vue-02/pages/narrow-challenge-history.png)显示原题、原答案、反馈和历史依据限制。页面流程没有触发付费评分。

## 仓库检查

使用 Node 22.14.0 与 pnpm 12.10.1。默认启动器无法执行该版本，使用工作副本 tmp 下的临时启动脚本调用已安装的同版本 bin/pnpm.mjs。服务端测试沿用独立 DATA_DIR，设置 `CAREER_ATLAS_ENV_FILE=''` 和 `AUTO_BACKUP=false`。

- `pnpm content:check`、`pnpm lint`、`pnpm test` 通过，四个包共 365 项单测。补充首考否决项展示后，服务端 lint、构建和创建会话及三个组件合同的 20 项定向测试再次通过。最终首考否决项以服务端捕获的持久化问题为准。
- `pnpm content:links` 常规模式通过。本地 1,560 个链接无失效，远程 921 个中 919 个可访问，两个与本题无关的网信办地址网络错误，未确认，明确失效为零。
- 首次构建 JS 合计 8,388,739 字节，超过 8 MiB 上限 131 字节。将目录中每条连接的概念和说明连续编码。`node --experimental-strip-types --test apps/web/scripts/compact-learning-catalog.test.mjs` 核对每份目录的默认导出和章节导出，逐字段往返一致。未更改预算。
- `pnpm test:e2e vue02-contract.spec.ts react03-contract.spec.ts react04-contract.spec.ts framework-route.spec.ts` 八项通过。首次窄屏查看时图中文字偏小，给本篇图示设置最小宽度后，复验[图左侧](evidence/vue-02/pages/narrow-material-state-diagram.png)、[图右侧](evidence/vue-02/pages/narrow-material-state-diagram-b.png)与[预测原因列](evidence/vue-02/pages/narrow-prediction-reasons.png)均可在各自区域内滑动查看。代码横向滚动桌面 153 像素、窄屏 660 像素，文档未横向溢出。学习者显式完成后两端都推荐 VUE-03，该点的语义考核仍受保护。
- `pnpm build` 复验通过。首屏 JS 273.4 KiB、CSS 30.0 KiB，全部 JS 8,387,747 字节，余量 861 字节。Vite 仍提示存在超过 500 kB 的分块。

## 12 月 18 日调度超时复验

首次调度的 `pnpm test` 在服务端有两项超过 5 秒，分别是备份导入确认与 SSE 断连。同期通过的备份服务、HTTP 协议和本地页面服务三个测试文件也分别耗时约 1,057 秒。VUE-02 合同五项均通过。日志无法确定这段延迟的原因。[原始计时摘录与复验结果](evidence/vue-02/server/timeout-recheck.txt)

保留原超时、断言和并发配置，在隔离库执行以下检查。

- `pnpm --filter @career-atlas/server exec vitest run src/http/sse.test.ts src/http/routes/backup.test.ts src/services/vue02-contract.test.ts --reporter=verbose` 八项通过。随后去掉合同文件和报告参数，连续三轮均为三项通过。
- `pnpm test` 四个包分别通过 18、10、286、51 项，服务端耗时 24.73 秒。SSE 断连单项在全量运行中耗时 4.23 秒，仍接近 5 秒限制。没有复现失败，未改动无关服务或延长等待时间。
- 调度器的内容、链接和静态检查通过。此次链接检查有三个网信办地址无法确认，较上次多出 `https://www.cac.gov.cn/2025-10/17/c_1762449728720008.htm`，无明确失效。
- 目录往返检查和 `pnpm build` 再次通过。全部 JS 共 8,387,747 字节，距离 8 MiB 上限还有 861 字节。
