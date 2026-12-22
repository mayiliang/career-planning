# JS-01 验证记录

2026-12-22（Asia/Shanghai），auto_coding，基线 e69e75d。见[题目、操作和来源分工](js-01-assessment-contract.md)。使用 Node 22.14.0、工作副本 tmp/framework-bin 下的 pnpm 12.10.1。命令设置工作副本 tmp/issue24/data 为 DATA_DIR，环境文件指向不存在的测试路径，AUTO_BACKUP=false。单测和 Playwright 分别在工作副本 tmp 下另建临时库。没有读取个人库、加载真实模型配置或请求付费模型。

## 讲义与示例

对照基线逐字核对原十一段示例、所有旧二三级标题及历史题源。执行 `node scripts/verify-js01-examples.mjs docs/auto-coding/evidence/js-01/examples`。见[脚本](../../scripts/verify-js01-examples.mjs)与[完整观察](evidence/js-01/examples/observations.json)。JS-01 组合实验依赖站内 console.assert 约定，标为 runtime=project，已将专用验证加入 materials:check。原通用示例检查保留。

- 前十一例逐段在新上下文中核对原始输出。同步循环得到两种读数，EventTarget 两次派发只输出一次。组合实验从 Markdown 提取原版，按每块 diff 唯一定位并可逆替换。替换只用于建立输入，验收直接观察回调次数、输出及每条断言。十组各在第三次交付后才打印，运行前后未增加全局属性。两次运行参数版深度相等。
- 原版 [3,3,3] 只有 loop 失败。参数版和 let 版均为 [0,1,2]。共享版只有 counts 和 history 失败，B 首次加一时 (2,2) 变 (3,3)，收到 B=3。错删版只有 delivery 失败，多出 B=2。组合版四项失败，修好循环后还剩三项，修好计数后只剩 delivery，最后全过。逐次核对 12 行输入和读数、消息及空撤销、成功撤销、新建读数。Node 探针收集两项断言布尔值，站内失败时则在第一条失败断言处抛错。

## 真实题源、模拟请求和历史库

将 JS01_EVIDENCE_DIR 设为 evidence/js-01/server 的绝对路径。运行 `pnpm --filter @career-atlas/server exec vitest run src/services/js01-contract.test.ts` 及全量单测。[共用套件](../../apps/server/test/react-component-contract-suite.ts)使用真实导入与 SQLite 持久化。模拟提供方只截取请求正文，未保存请求头。

- [完整选节](evidence/js-01/server/complete-context.json)为 12 节、16 个摘要、13,998/24,000 字符。[练习](evidence/js-01/server/practice-request.json)和首考为 11 节、15 个摘要、13,571 字符。复测为 11 节、13 个摘要、12,635 字符。练习只评题 3、4。起始注释和只有输入输出栏却没有断言记录的提交均留草稿且不请求模型。
- [M1](evidence/js-01/server/M1-assessments.json)由 AUTO 解析，[M2](evidence/js-01/server/M2-assessments.json)、[M3](evidence/js-01/server/M3-assessments.json)、[M4](evidence/js-01/server/M4-assessments.json)显式使用 CODING。每份保留创建输入、本地生成并持久化的五题和指引、资料、否决项、评分消息及重评相等检查。生成题目不调用模型。保存题 3 的代码、在 Node 模拟 Worker 控制台得到的实际读数与断言，核对新版评分消息包含有界的不可信输出。创建后替换题源和讲义，首评仍使用快照，重评请求逐字段相同。
- [缺节、摘要不符和超预算](evidence/js-01/server/context-guards.json)均为 STRUCTURE_ONLY、DRAFT，零模型调用、零新增挑战。[相邻合同](evidence/js-01/server/other-node-guards.json)及就绪集合断言保留 JS-03、框架入口和异步链现状。复测仍需 M3 和七天间隔。
- [隔离库对比](evidence/js-01/server/compatibility.json)首次只更新一点，重复导入跳过 223 点，两份库 quick_check 均为 ok。逐行比较所有点的稳定标识、分组、完成与暂缓、焦点和掌握状态，以及两版笔记、JS-01 42%、PREJS-02 100%、PREJS-04 37%、偏好修订号 7、路线选择、打卡、掌握事件、练习和挑战记录。[历史及回滚](evidence/js-01/server/legacy-and-rollbacks.json)覆盖新旧活动并存、写入 JS-01 后在 JS-02 注入导入失败、更新草稿失败和插入第三题失败。[历史重评](evidence/js-01/server/legacy-regrade-request.json)不含新合同，模拟失败后旧评分保留。
- 此处仅验证请求边界与保存行为。模拟答卷没有用于判定真实能力。未验证真实模型输出、评分准确率或学习效果。

## 仓库检查

- `pnpm content:check` 通过，含 14 项题源检查、388 个通用示例和 JS-01 专项。初次暴露复测定位、不变量和审读记录缺漏，已补齐。执行 `pnpm content:links`，1,619 个本地地址无失效。947 个远程地址中 799 个可访问，148 个网络未确认，明确失效 0 个。两篇题源均已另行实读。
- `pnpm lint`、`pnpm test` 通过，四包分别为 18、10、309、51 项。日历原断言依赖旧题文字，改查固定版本、B 加一后 A 保持 2 和取消后无通知。M4 用例显式发送 RETEST。另跑 markdown.test.ts 11 项和 compact-learning-catalog.test.mjs 2 项通过。
- `pnpm build` 通过，保留大于 500 kB 的分块提示。首屏 JS 273.6 KiB、CSS 30.0 KiB，总 JS 8,383,669 字节，距原 8 MiB 上限仅 4,939 字节。后续评分消息变更单独复跑 `pnpm build:server`、lint 及全量单测通过。

## 页面与真实 Worker

Chrome 159.0.8154.108，Playwright 1.63.0。沙箱内 Chrome 启动收到 SIGABRT，获准后使用独立临时浏览器配置。用工作副本 tmp/issue24 中的临时 Playwright 配置复用已构建产物和仓库 globalSetup 的建库、端口探测、启动和清理步骤，跳过重复打包。页面脚本见[共用路径](../../apps/web/e2e/component-contract-journey.ts)。

- 首轮发现未登记的四节会以标题为独立地址，登记 B01 后均以原篇章地址加片段打开。两视口单跑均通过。检查截图后改短作用域图中的连线和实例名，最终断言图无需横滚。
- 127.0.0.1 的 42730/42731 联跑 experience、framework-entry、framework-route、js01-contract、web01-contract 中的 11 项。首页、通用执行、B01 前置、两个框架入口、两条路线及 WEB-01 两视口共 9 项通过。两项 JS-01 因通用执行用例先保存了不完整答卷，页面恢复草稿后，测试误将其当作完整模板。改用真实详情 API 返回的活动模板，不删除历史草稿，不放宽任何结构断言。用独立端口 42740/42741 复跑通用执行和 JS-01 两视口，3 项通过。
- [桌面 1440×1000](evidence/js-01/pages/desktop-pages.json)及[窄屏 390×844](evidence/js-01/pages/narrow-pages.json)保存地址、实际执行输出、视口、浏览器、前后状态和资料定位。方向 NONE，从 [REACT-01 补学](evidence/js-01/pages/desktop-supplement.png)按 Enter 返回，再从[共同基础](evidence/js-01/pages/narrow-previous-next.png)到[详情](evidence/js-01/pages/desktop-detail.png)。[实验小节](evidence/js-01/pages/narrow-material-form-section.png)标题获得焦点。检查[作用域图](evidence/js-01/pages/narrow-material-state-diagram.png)、目录跳转、外链属性、Enter 复制与代码逐字相同、窄屏代码块内横滚和整页无溢出。访问 [PREJS-02](evidence/js-01/pages/desktop-prejs-02.png) 与 [PREJS-04](evidence/js-01/pages/narrow-prejs-04.png)，返回原链接仍在视口，整篇进度保持 31%。
- 实际运行从阅读器复制的 JavaScript。[原版](evidence/js-01/pages/desktop-worker-baseline.png)收齐三个 3 后断言报错。[只登记两次](evidence/js-01/pages/narrow-worker-missing.png)触发 3 秒超时，没有成功结果。[参数修复](evidence/js-01/pages/desktop-worker-parameter.png)与 [let](evidence/js-01/pages/narrow-worker-retest.png)均收齐 0、1、2，逐行结果吻合，边界断言通过。修改代码后旧结果失效。查看[历史练习](evidence/js-01/pages/narrow-practice-history.png)，临时移除隔离库主链接，验证[结构草稿](evidence/js-01/pages/desktop-structure-draft.png)和数据库 DRAFT 后恢复。学习、焦点及掌握状态未变。
- 主动完成笔记后下一步为 JS-03。检查未配置预检，再只模拟浏览器端连通状态。实际创建[首考](evidence/js-01/pages/desktop-challenge.png)、运行第 3 题自检、保存、取消，准备隔离 M3 日期后创建[复测](evidence/js-01/pages/narrow-challenge-retest.png)，两次均从 0/5 开始。取消后还原等级，查看[旧题、答案、评分与依据限制](evidence/js-01/pages/desktop-challenge-history.png)。页面未触发模型评分。
- 窄屏为桌面 Chrome 缩小视口，未覆盖真机、软键盘及其他浏览器。长日志需滚动查看，浮动助手和底栏会临时遮挡局部正文。

## 调度器首次验证超时后的复核

2026-12-22 复核交付批次 `38abc011fcee448cac8021ac23517064-1`。调度器的包构建、内容、链接和 lint 均通过。该次链接检查有 28 个远程地址未确认，明确失效 0 个。见[失败与两次复跑的原始统计摘录](evidence/js-01/test-reruns.txt)，各轮依次为解析器、共享包、服务端和前端，首次在服务端中止。

- `check-4.log` 中解析器用例执行 2.17 秒，整包耗时 916.21 秒。服务端耗时 7,300.95 秒，六个并行框架套件均耗时约 2,090 秒。除八项用例超时外，Vitest 的 resolveId 和 onTaskUpdate 也超时。JS-01 的五项当时均通过。记录表明多个无关阶段同时受影响，无法据此判定主机是否休眠或具体停顿原因。
- 沿用上述隔离环境，直接连续执行两次 `pnpm test`，均通过 388 项。服务端两次均收齐 45 个文件、309 项，分别耗时 25.80 秒和 25.27 秒。包括实际断连、历史库重导入与回滚、HTTP 路由以及 JS-01 合同。没有过滤用例、改变并发、增加重试、延长超时或改动调度器。
- 另用 `node scripts/verify-js01-examples.mjs tmp/issue24/recovery-examples` 重建观察记录，使用 `cmp` 与归档的 observations.json 逐字节比较一致。此次复核沿用已完成的页面验证，未改页面、讲义或运行逻辑。
- 第二轮单测后执行 `pnpm build`，前后端构建和体积预算均通过。首屏 JS 273.6 KiB、CSS 30.0 KiB，仍有大分块提示。

## 第二次调度验证与 B01 浏览器复查

2026-12-22，批次 `38abc011fcee448cac8021ac23517064-2` 的包构建、内容、链接、lint、单测和构建均通过。链接检查有 6 个远程地址未确认，明确失效 0 个。全量 Playwright 通过 95 项，唯一失败是 B01 正文示例核对。两种视口的 JS-01 站内执行均已通过。

B01 测试给正文注入的 console 只实现了 log，且从逐行输出注释提取预期。组合实验打印一条 JSON 并调用两次 assert，因此旧测试先记录了完整结果，再报 `TypeError: console.assert is not a function`，原预期却为空。修复后仍逐段执行全部示例，对原示例逐行比较，对组合实验独立列出 12 步预期并比较完整 JSON，要求只有 loop 为假，且两条断言依次为 contract-normal 失败和 contract-boundary 通过。缺失实验、额外输出、断言变化或执行异常均会失败。此处收集两次断言是为了诊断，站内 Worker 仍在首次断言失败时中止。

重新运行 `node scripts/verify-js01-examples.mjs`，十一例及十组实验通过。默认 Playwright 配置完成构建后，沙箱内 Chrome 启动收到 SIGABRT。获准后沿用工作副本隔离环境和刚构建的页面，用临时配置在 42740/42741 执行 `pnpm --filter @career-atlas/web exec playwright test --config ../../tmp/issue24/pw2.ts e2e/b01-materials.spec.ts e2e/js01-contract.spec.ts`。

[本次六项复跑](evidence/js-01/b01-chrome.txt)全部通过，包括 B01 四项和 JS-01 桌面、窄屏两项。修复后未重跑其余 90 项。
