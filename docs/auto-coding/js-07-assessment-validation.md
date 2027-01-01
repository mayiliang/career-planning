# JS-07 选修考核验证 · #40

2026-12-31 至 2027-01-01，Asia/Shanghai。基线 246d781。[合同及技术核验](js-07-assessment-contract.md)记录来源、故障操作及复测差异。下列请求只含隔离样本，未调用付费模型。

## 请求与预算

升级前用服务端 Vitest 在工作副本 tmp/tests 分库导入真实题源。旧[练习请求](evidence/js-07-assessment/before-practice.json)使用 strict-practice，唯一的本地正文截到 6,000 字符，在 firstLine 调用中间结束。[五道保存题](evidence/js-07-assessment/before-questions.json)由本地生成，AUTO 已解析为 CODING，生成模型调用零次。每题重复带有同一份截断正文。[模拟评分](evidence/js-07-assessment/before-grading.json)也没有 pages、pending、receiver、invariant 的完整代码。

新版[集成测试](../../apps/server/src/services/js07-contract.test.ts)仍走真实导入、练习校验、会话创建、答题、提交、评分与重评，只模拟 fetch 的流式响应。24,000 字符按既有选节器的正文、标题与来源计，独立于题面、模型指令、答卷和 JSON 序列化。完整请求更长。模型调用前先核对全量发布范围，再按阶段过滤正文和摘要。

| 路径 | 机制预算 | 证据 |
| --- | ---: | --- |
| 发布校验 | 23,708 | [13 个完整小节和 13 个示例摘要](evidence/js-07-assessment/complete-context.json)，余 292 |
| 练习 | 20,489 | [实际请求](evidence/js-07-assessment/practice-request.json)逐字对照第 3、4 题，含待核对的客户端输出 |
| M1、M2、M3 创建及评分、重评 | 各 20,489 | [M1](evidence/js-07-assessment/M1-assessments.json)、[M2](evidence/js-07-assessment/M2-assessments.json)、[M3](evidence/js-07-assessment/M3-assessments.json)未发送再查多读的一页。[M1 提示](evidence/js-07-assessment/hint-request.json)也用保存时的机制正文 |
| M4 创建及评分、重评 | 各 7,886 | [复测](evidence/js-07-assessment/M4-assessments.json)只含生成器、暂停位置、分页与同步基线。未要求重做异步与代理排错 |

创建时只有第一题保存阶段快照。替换数据库题源并模拟当前讲义不可用后，评分和重评请求仍逐字一致。M2 提交未调用的生成器、空 finally 和两条常量断言，附带伪造的通过记录，模拟评分给满分，服务端仍标 JS07_SOURCE。其余模拟通过只验证数据通路，不能证明样本答卷正确。未在服务端运行用户代码。结构检查只排除明显的空壳、直接打印断言标记等情形，不能鉴别任意伪造。编辑撤销本地运行状态，语义仍需按源码与操作记录复核。

[失败用例](evidence/js-07-assessment/context-guards.json)实际替换文件读取结果，覆盖缺节、改代码、重复标识、超限与清单版本。练习留下 DRAFT，新挑战未创建，调用数为零。没有配置模型时结构检查也不会完成 JS-07 练习。

## 学习记录和路线

[隔离 SQLite 对照](evidence/js-07-assessment/compatibility.json)将当前点还原到[旧题源](../knowledge/assessment-contracts/js07-legacy.json)，保留旧活动和新活动，模拟旧挑战及笔记两版、42% 阅读、已掌握、焦点、方向修订号 7、旧路线与打卡。升级只更新一个知识点，二次导入零变化。逐行比较 223 点身份和学习字段、15 张历史表，再测试暂缓重导入。完整性和外键检查通过。旧 strict-practice 映射 js07-legacy，只读保留。无快照的[历史重评模拟请求](evidence/js-07-assessment/legacy-regrade-request.json)使用旧题及原有依据，故意让服务失败，保留原评分。新合同缺快照拒绝替换依据。

[路线测试](../../apps/server/src/services/learning/route-contract.test.ts)覆盖两方向、JS-05 后继、VUE-02 前置和 JS-07 未开始、暂缓、学完、在学。显式焦点取消后若仍是唯一在学项，既有协议会继续它。学完后回到原推荐。统计只含路线的 16 项。没有新增读完、重考或迁移要求。

## 源码与页面

[稳定性对照](evidence/js-07-assessment/stability.json)按 git show 246d781 逐字比较原 23 个二至四级标题和 20 个示例，五篇来源讲义无改动。Node v22.14.0 的[行为检查](../../scripts/verify-js07-examples.mjs)从 Markdown 提取脚本。预取反例依次是“打开 取1 取2 交1 用1 用2 return 释放”，请求 1,2，通知一次且归还一次。三个开关的八种组合都检查实际状态。把日志改成预期、把捕获异常改报 7，重新读代理仍抛错，池中仍有两个 A。用同消息的新异常替换注入的对象也会使检查失败。

在 pending 的 started 兑现后再取消。漏传、装了监听却忽略、响应三种情况下，放行前的工作数和真实监听数分别为 (1,0)、(1,1)、(0,0)。遗漏提交判断会报迟到写入，删掉移除监听的动作保留计数自减也能发现残留。[站内 Worker](evidence/js-07-assessment/worker.json)逐一跑完 21 段两轮，另测预取、漏传、迟到写入和重复入池。Node 探针能读实验内部状态，产品服务端不会执行用户代码。

Chrome 159.0.8154.113，桌面 1440×1000、模拟窄屏 390×844。Playwright 使用项目 globalSetup 的临时分库、关闭配置和备份，复用已构建的 Vite 预览，端口对 42730/42731 和 42930/42931。两组使用各自的预览目录。沙箱内 Chrome 启动退出，获准后在沙箱外运行。

| 记录 | 操作与截图 |
| --- | --- |
| [桌面地址及实际输出](evidence/js-07-assessment/1440.json) | [分页](evidence/js-07-assessment/1440-reading.png) → [练习](evidence/js-07-assessment/1440-practice.png) → [首考](evidence/js-07-assessment/1440-M1.png) → [复测](evidence/js-07-assessment/1440-M4.png) → [历史](evidence/js-07-assessment/1440-history.png) |
| [窄屏地址及实际输出](evidence/js-07-assessment/390.json) | [分页](evidence/js-07-assessment/390-reading.png) → [练习](evidence/js-07-assessment/390-practice.png) → [首考](evidence/js-07-assessment/390-M1.png) → [复测](evidence/js-07-assessment/390-M4.png) → [历史](evidence/js-07-assessment/390-history.png) |
| [JS-05 进入再返回](evidence/js-07-assessment/js-05-390.json)和[同步清理入口](evidence/js-07-assessment/after-js-01-1440.json) | 键盘激活、目标标题聚焦、刷新与逐层返回，核对原链接和滚动位置。[窄屏表格](evidence/js-07-assessment/table-390.png)无需横滚，[代码复制](evidence/js-07-assessment/copy-390.png)核对剪贴板，代码可独立横滚并复位。 |

[专项用例](../../apps/web/e2e/js07-contract.spec.ts)通过真实页面从 JS-05 到练习，单独和组合注入再撤销。编辑源码后状态回到 NOT_RUN。显式填笔记并标记学完前，未自动改变学习状态、阅读进度和偏好。浏览器只模拟模型连接预检，M4 资格来自隔离库样本，挑战实际建题、保存和运行脚本后取消，评分由集成测试覆盖。首次发现旧挑战缺少依据限制提示，补判专项旧记录后两个视口均通过。窄屏练习代码会换行，挑战底部固定操作条占用部分可视空间，需要滚动阅读长输出。截图中助手未挡住运行按钮。

## 命令与边界

- `pnpm content:check` 通过 14 项内容检查、1,672 个概念、396 个通用示例以及各专项行为和发音检查。audit 依赖站内断言格式，以项目示例登记，另在 Node 和 Chrome 执行。首次发现题源标签与审计行不完整，补齐后原检查通过。
- `pnpm content:links` 检查 1,700 个本地链接，失效 0。953 个远程地址中 949 个可访问，4 个网信办地址未确认，未见 404 或 410。
- `pnpm lint` 含模块边界通过。`pnpm test` 解析器 18、共享 21、服务端 354、前端 54，共 447 项通过。增加清单错版与旧输出样本后，另跑 `apps/server` 下的 `node node_modules/vitest/vitest.mjs run js07-contract`，5 项通过。设置 JS07_EVIDENCE_DIR 为工作副本下的绝对目录即可复存模拟请求。
- `pnpm build` 保留 Vite 大分块提示，体积预算通过，最后单独复跑 `pnpm build:server`。[生产清单](evidence/js-07-assessment/build.json)从 Vite manifest 的首屏静态 imports 递归统计，JS 281,586 字节、CSS 31,142 字节。86 个 JS 共 8,388,233 字节，距 8 MiB 还有 375 字节（2027-01-01 返工后重建）。讲义页和 TypeScript 编译器仍按需加载，JS 中没有 js07-audit 示例标识。
- 用项目配置复现时在 apps/web 执行 `node node_modules/@playwright/test/cli.js test assessment-save async-iteration async-navigation async-pilot b01-materials core-route framework-route iteration-reading js07-contract material-navigation proxy-reading reading-hints`。采集时分批复用生产预览。首批 B01 旧断言预期为空，调整为明确检查两条成功断言后复跑通过。中断前后按用例去重。

## 选读与进度

[VUE-02 桌面路径](evidence/js-07-assessment/proxy/after-1440.json)和[窄屏路径](evidence/js-07-assessment/proxy/after-390.json)从代理读写进入接收对象，再到 JS-02 的 getter，逐层返回并恢复焦点。见[桌面入口](evidence/js-07-assessment/proxy/after-1440.png)、[窄屏入口](evidence/js-07-assessment/proxy/after-390.png)、[窄屏返回](evidence/js-07-assessment/proxy/return-0-390.png)。[代理实测](evidence/js-07-assessment/proxy/runs.json)包括原对象绕写、接收对象与锁定属性三组。

[进度对照](evidence/js-07-assessment/proxy/progress.json)覆盖六入口各三种初始状态。18 组小节跳转、目录切换、刷新与返回前后记录相同。主动从头阅读到末尾，捕获一次 100% 写入。另验整篇中的[生成器](evidence/js-07-assessment/proxy/same-generator.json)、[分页](evidence/js-07-assessment/proxy/same-pages.json)、[接收对象](evidence/js-07-assessment/proxy/same-reflect.json)和[不变量](evidence/js-07-assessment/proxy/same-invariant.json)跳转。

以上为隔离数据、内存分页与桌面 Chrome 模拟视口。未验证其他浏览器、真机、真实网络、实际模型评分质量或学习效果。

[命令摘录](evidence/js-07-assessment/checks.txt)合计 66 个 Playwright 用例通过。首批 27 项、B01 重新核对 1 项、专项流程 2 项、恢复后同步与阅读导航等 36 项。该批次只跑受影响的用例。

## 调度器首次全量验证与图谱回归

2027-01-01，调度器的包构建、内容、链接、静态检查、单测和生产构建通过。全站 Playwright 首次运行 165 项通过、1 项失败。图谱将 VUE-05 筛到已掌握后，Tab 已选中 VUE-04，但按回车后详情仍是 VUE-05。

[新增用例](../../apps/web/e2e/knowledge-graph.spec.ts)在同一帧内触发筛选并把焦点移至搜索结果。修复前在画布更新后观察到 VUE-04 按钮失焦。原因是检查器的下一帧回调只保护筛选框，仍会从搜索区取走焦点。现在只在同一知识点主动筛选、没有待恢复阅读记录时扩展焦点保护。保留原来的 Tab、回车和历史往返测试。新增用例直接从当前焦点按回车，避免定位器重新聚焦掩盖问题。

在 apps/web 执行 `node node_modules/@playwright/test/cli.js test knowledge-graph js07-contract`，项目配置重建生产页面并使用隔离数据库，Chrome 159.0.8154.113 [16 项全部通过](evidence/js-07-assessment/graph-regression.txt)。图谱组件 ESLint、vue-tsc --noEmit 和 node scripts/check-bundle-budget.mjs 通过。修复后未重跑全站套件。

## 2027-01-01 · dffcefb 后的三项返工

- [练习](evidence/js-07-assessment/practice-request.json)、[提示](evidence/js-07-assessment/hint-request.json)与上表的四份评分请求已更新。实测机制预算不变。练习断言 Proxy 术语中的陷阱、Reflect 静态方法中的 Reflect.get，首考检查两处章节，复测检查无两篇 MDN 代理资料。复测保存的脚本保留原代理对照，变动仅在同步控制与通知计数。
- 测试进程从仓库讲义提取 js07-audit，分别执行原版与注入版后生成记录。注入版比较异常对象身份，预期通知由 1 变 0，同一借用归还一次。M1、M3、M4 的正向样本用于验证阶段对应与请求传递，不是五组实验的完整示范答卷。M2 使用空壳和伪造记录。另在隔离库逐次替换复测答卷并重评，[七组反例](evidence/js-07-assessment/run-guards.json)即使收到满分也都进入人工复核。该测试只运行仓库固定夹具，产品服务不执行答卷。
- [挑战会话单测](../../apps/web/src/features/assessment/useAssessmentSession.test.ts)对 FIRST 和 RETEST 模拟旧记录重载、编辑、提交失败、重新运行和清空。提示本身只追加提示内容，保留答案重载时本地无记录也优先于服务端旧副本。SQLite 实测清空后自检字段为 NULL，空答卷不能锁卷，提交与新源码不匹配的旧记录也写为 NULL。
- 使用 Node v22.14.0 调用 pnpm 12.10.1 的 JavaScript 入口。pnpm content:check、pnpm content:links、pnpm lint、pnpm test 通过，四个包分别为 18、21、354、56 项。链接检查本地 1,700 个全部有效，远程 953 个中 946 个可访问，7 个暂无法确认，未见 404 或 410。未验证真实模型质量或学习效果。
- pnpm build 通过。直接调用构建后的 hasIterationSource 验证原空壳返回 false。[命令摘录](evidence/js-07-assessment/rework.txt)包含本轮 4 项 Playwright、单测、链接和构建结果。首轮沙箱内 Chrome 启动失败，重试遇到 SQLite 模块正在重建，随后修正模拟锁卷错误漏填的 retryable。最终在沙箱外复用与本轮构建 manifest 一致的生产预览，沿用项目 globalSetup 的隔离配置，仅跳过重复构建并指定预览副本。端口 42730/42731，Chrome 159.0.8154.113。未重跑全站 Playwright。
- 两个视口均由站内 Worker 运行首考基线与复测注入版。每次编辑立即回到 NOT_RUN，失焦保存响应的 deterministicResult 为 null，刷新后保留新代码。再次运行并编辑，提交时真实保存五题，模拟锁卷失败后重载、刷新均未恢复旧记录。重跑并刷新恢复 SUCCESS。见[桌面首考](evidence/js-07-assessment/1440-M1-edited.png)、[桌面复测](evidence/js-07-assessment/1440-M4-edited.png)、[窄屏首考](evidence/js-07-assessment/390-M1-edited.png)、[窄屏复测](evidence/js-07-assessment/390-M4-edited.png)。实际锁卷、评分和重评由服务端集成测试验证，模型响应为模拟值。
