# JS-03 发布验证

2026-12-22（Asia/Shanghai），auto_coding，基线 59f5dae。[考核合同、决策和来源](js-03-assessment-contract.md)。Node 22.14.0、pnpm 12.10.1，使用工作副本 tmp/issue25/data，环境文件指向不存在的测试路径，关闭自动备份并清空模型密钥。服务端套件和页面服务各自在工作副本 tmp 下建立临时库。未访问个人数据库，未调用付费模型。

## 示例行为

- 将基线与现行讲义按标题及 example 标识比较，原二、三级标题全部存在，原 15 段代码逐字一致。旧题源与基线 JS-03 段逐字相同。资料结构检查覆盖对象短文的直接可达性、无环和传递性重复。隔离库关系同步后，JS-03 无硬前置，JS-02 为相关关系。REACT-01 与 VUE-02 的边界、人工边保留和事务回滚见[路线测试](../../apps/server/src/services/learning/route-contract.test.ts)。
- 执行 `node scripts/verify-js03-examples.mjs docs/auto-coding/evidence/js-03/examples`。[专项脚本](../../scripts/verify-js03-examples.mjs)从讲义提取代码，逐项比对预测表、核对代码、输出和答案表。原 15 例、预测、无环对照和八组实验均通过。详见[观察值](evidence/js-03/examples/observations.json)。
- 从 A 浅复制后误写，afterA 立即变为三个 2。从 B 误写时 beforeB 还是三个 1，afterB 变成三个 2。数组先写旧项时 original 变为 [2,4]。循环 JSON 抛 TypeError，无环时日期成为字符串、两个集合均丢失类型和成员。组合版两组断言都失败，分别撤掉任一补丁均精确恢复另一故障，全部撤掉回到原文。
- 复测补丁与仅增加一行 set 的源码逐字相等，反向撤销回到原文。原版、复测版均通过。故意让 Map 指回原根时 self 仍通过，map 检查失败。Node 探针收集两次断言，站内 Worker 会在第一条失败断言中止，故完整观察在断言前输出。

## 导入、请求及历史

设置 JS03_EVIDENCE_DIR 为 evidence/js-03/server 的绝对路径，运行 `pnpm --filter @career-atlas/server exec vitest run src/services/js03-contract.test.ts` 和全量测试。使用[真实导入与模拟提供方套件](../../apps/server/test/react-component-contract-suite.ts)，只保存请求正文。题目由本地合同生成，创建不调用模型。

- [完整依据](evidence/js-03/server/complete-context.json)含 15 节、22 个代码摘要，共 18,906/24,000 字符。[练习](evidence/js-03/server/practice-request.json)和首考为 14 节、21 个摘要、18,371 字符。复测为 14 节、19 个摘要、17,604 字符。练习仅评 3、4 题。无预测、12 项正确、缺断言或只有起始注释均不调用模型。
- [M1](evidence/js-03/server/M1-assessments.json)由 AUTO 解析为 CODING。[M2](evidence/js-03/server/M2-assessments.json)预测 13/15，无预测否决项。[M3](evidence/js-03/server/M3-assessments.json)自检通过但预测 12/15，首评和重评均有 JS03_PREDICTION。首轮测试预期 FAIL，查阅共享裁决后确认有否决项应进入 MANUAL_REVIEW，改为精确断言该状态。[M4](evidence/js-03/server/M4-assessments.json)包含双回指和反向恢复要求。创建后替换当前讲义和题源，评分仍用创建时快照，重评请求逐字段相同。模拟模型固定给零分，无真实学习者成绩。
- [缺节、摘要不符、超预算](evidence/js-03/server/context-guards.json)均只保留结构草稿，模型调用和新增挑战均为零。[相邻节点](evidence/js-03/server/other-node-guards.json)保留各自题型及 M4 间隔。已审 14 点就绪，其他 209 点不自动加入推荐。
- [SQLite 对比](evidence/js-03/server/compatibility.json)首次更新 1 点，再导入跳过 223 点，前后 quick_check 均为 ok。比较全部点的 ID、分组、状态、焦点和等级，及两版笔记、JS-03 42%、PREJS-03 37%、偏好修订号 7、旧路线选择、打卡、掌握事件、旧练习、挑战原题、答案和评分。[旧活动与回滚](evidence/js-03/server/legacy-and-rollbacks.json)覆盖版本并存、导入失败、草稿写入失败与第三题插入失败。[旧题重评](evidence/js-03/server/legacy-regrade-request.json)不发送新合同，失败后旧评分仍保留。

## 仓库检查

- `pnpm content:check` 通过，14 项题源检查、390 个通用示例及两组 JavaScript 专项均通过。初次检查发现复测题源未显式声明、交付用语不明确，均已修正。`pnpm content:links` 本地 1,632 个失效 0 个。远程 951 个中 913 个可访问（含 1 个限流或需鉴权），38 个网络未确认，明确失效 0 个。七篇 MDN 题源及 WHATWG 算法已另行打开核验。
- `pnpm lint` 通过，模块边界检查无循环或越界。
- `pnpm test` 通过，解析器、共享包、服务端、前端分别为 18、10、315、51 项。原练习检查发现起始注释缺 fixedInput，已补全操作说明。M4 创建一致性测试显式发送 RETEST，继续检查缺变式及写入回滚。
- `pnpm build` 通过，首屏 JS 273.6 KiB、CSS 30.0 KiB。全部 JS 8,384,704 字节，距 8 MiB 预算仅 3,904 字节，保留大分块警告。
- 直接用 Node 运行目录测试时无法加载 TypeScript，改用 `node --experimental-strip-types --test apps/web/scripts/compact-learning-catalog.test.mjs`，两项通过。覆盖全部目录字段、关系及自定义路径和锚点。重跑示例脚本后用 cmp 与归档逐字节对比一致。

## 页面与实际 Worker

Chrome 159.0.8154.113，Playwright 1.63.0。沙箱内 Chrome 启动收到 SIGABRT，获准后使用独立临时浏览器配置。临时配置复用已构建前后端和仓库 globalSetup 的端口检查、隔离建库、启动与清理流程。首轮发现窄屏共享图溢出 9 像素，改为短箭头和重复身份标签。桌面首题的资料定位要求补明逐项填写，保留原断言。

- 在 127.0.0.1 的 42750/42751 执行 `pnpm --filter @career-atlas/web exec playwright test --config ../../tmp/issue25/pw2.ts e2e/js03-contract.spec.ts e2e/b01-materials.spec.ts e2e/framework-route.spec.ts e2e/framework-entry.spec.ts e2e/js01-contract.spec.ts e2e/web01-contract.spec.ts`，当时的 17 项通过。后增加的窄屏组合故障用例单独在 42760/42761 使用 extra.ts 和 `-g 组合故障` 运行，1 项通过。见[结果摘录](evidence/js-03/checks.txt)、[共用页面流程](../../apps/web/e2e/component-contract-journey.ts)与[补丁测试](../../apps/web/e2e/js03-contract.spec.ts)。
- [桌面 1440×1000](evidence/js-03/pages/desktop-pages.json)和[窄屏 390×844](evidence/js-03/pages/narrow-pages.json)记录实际地址、浏览器、视口、运行输出、学习状态和链接定位。方向 NONE，准备 JS-01 完成样本，按 Enter 从 [REACT-01 补学](evidence/js-03/pages/desktop-supplement.png)，[暂缓](evidence/js-03/pages/narrow-deferred.png)后[返回入口](evidence/js-03/pages/narrow-entry-return.png)，重新进入并恢复。从 [JS-01 的下一步](evidence/js-03/pages/desktop-previous-next.png)打开 JS-03，完成笔记后跟随推荐进入 [WEB-01](evidence/js-03/pages/narrow-web01.png)。检查已审、已发布和未审数量，框架链末尾无自动跨方向推荐。
- 检查 [PREJS-03](evidence/js-03/pages/narrow-prejs-03.png) 与[返回位置](evidence/js-03/pages/narrow-prejs-03-return.png)、目录与键盘焦点、内部链接及外部链接安全属性。[预测表](evidence/js-03/pages/desktop-predictions.png)共 15 行，窄屏滚动 350 像素可见[末列](evidence/js-03/pages/prediction-end.png)。[共享图](evidence/js-03/pages/narrow-material-state-diagram.png)与[回指图](evidence/js-03/pages/narrow-clone-diagram.png)无横向溢出。按 Enter 复制代码与正文逐字相同，代码块在桌面和窄屏分别可横滚 154、660 像素，页面宽度未超出视口。查阅小节前后进度保持 31%。
- 真实站内执行[原版](evidence/js-03/pages/desktop-worker-baseline.png)和[复测](evidence/js-03/pages/narrow-worker-retest.png)，两条断言通过。让 [Map 指回原根](evidence/js-03/pages/narrow-worker-wrong-root.png)时 map 为假而 self 仍为真，自检失败。编辑后旧结果变为 NOT_RUN。[窄屏故障日志](evidence/js-03/pages/faults.json)使用从实际阅读器提取的补丁，验证旧数组被改、组合异常、撤销 JSON 后仍串改、全部撤销后通过。
- 保存[练习和旧记录](evidence/js-03/pages/desktop-practice-history.png)，临时移除隔离库讲义链接，提交并核对[结构草稿](evidence/js-03/pages/narrow-structure-draft.png)后恢复。到此学习状态仍为未开始，焦点与掌握等级不变。主动完成后检查未配置预检，只替换浏览器连通状态，真实创建[首考](evidence/js-03/pages/desktop-challenge.png)和[复测](evidence/js-03/pages/narrow-challenge-retest.png)，均从 0/5 开始。首考运行第 3 题自检并保存，取消两场挑战后还原模拟的 M3 等级，核对[旧答案、评分与依据限制](evidence/js-03/pages/narrow-challenge-history.png)。
- 窄屏为桌面 Chrome 缩小视口。表格与长代码需在块内滚动，浮动助手及底栏可能暂时遮挡局部正文。未覆盖其他浏览器、真机或软键盘。页面未进行真实模型评分，模拟请求不能证明真实评分质量或学习效果。

## 2026-12-22 返工复验 · 练习结论与提交版本

基线 9dd2aac。练习记录继续沿用原 ID。旧实现等待模型后仅按 ID 写回，导致另一标签页保存的未执行代码也可能得到旧版通过结论。[迁移 0017](../../apps/server/drizzle/0017_practice_revision.sql) 为已有记录补充版本 0。[保存与验证](../../apps/server/src/services/practice.service.ts) 在同一条 SQL 中写草稿并取回递增版本。写回要求 ID、版本同时匹配，直接返回被更新的行。匹配失败时向请求方报告结论已丢弃，既不覆盖当前记录，也不把别人的新结论当作本次结果返回。

- [延迟模拟模型](../../apps/server/test/react-component-contract-suite.ts) 用真实导入、讲义代码输出和隔离 SQLite，控制两个响应的释放顺序。A 验证期间另存 B，再放行 A 的通过结果，B 仍为 DRAFT、NOT_RUN，输出为空，验证字段为空。新版先通过、旧版后失败时，新版完整记录保持不变。相同内容重提也通过此检查。
- [旧库迁移](../../apps/server/src/db/framework-route-migration.test.ts) 在登记 0017 时注入失败，确认新增列和数据一起回滚。重试及重复迁移后逐字段比较旧样本，练习只多出版本 0。原有导入、保存失败和历史活动测试继续通过。
- 页面编辑只使本地结果失效，未保存的编辑不会改写服务端已保存的版本。改说明保留当前代码的 Worker 输出，改代码同时清空自检。重新执行、保存、验证时清除旧结论。仅当前版本可以显示语义通过并通知详情页。
- [页面回归](../../apps/web/e2e/js03-contract.spec.ts) 在真实 Chrome 中仅对验证流模拟取消未生效，延后首个通过响应到编辑说明之后。旧响应到达后没有完成提示。随后两次未编辑的提交均正常点亮通过，分别编辑说明、代码后立即撤下通过状态及详情提示。[页面记录](evidence/js-03/review/review.json)与[编辑后截图](evidence/js-03/review/edited-draft.png)显示三个验证阶段均未点亮。截图下方“已学完”来自同一隔离库中先前的阅读与笔记流程，与练习验证分开记录。
- 使用项目调度环境的 pnpm 12.10.1。执行 `pnpm lint`、`pnpm test`（397 项）、`pnpm build`、`pnpm test:e2e js03-contract.spec.ts`（4 项）及 `git diff --check` 均通过。首次沿用 NODE_ENV=test 构建时全部 JS 为 8.07 MiB，清除该覆盖后生产构建为 8,385,089 字节，距原预算 3,519 字节。首次沙箱内 Chrome 启动失败，获准后在沙箱外使用原隔离配置重跑通过。服务端和浏览器均模拟语义结果，未调用真实模型，未验证评分质量与学习效果。

### 2026-12-23 调度器超时复查

第二次交付的 `check-3.log` 显示服务端运行 7,164.80 秒，六项测试超过 5 秒，另有三次 Vitest 的 `onTaskUpdate` 通信超时。JS-03、REACT-03、REACT-04、VUE-02 的历史导入用例各耗时约 1,078 秒，讲义读取和 REACT-02 的历史导入也超时。日志未显示断言不符，无法据此确定进程为何长时间停顿。

保留原超时设置、并发配置和全部断言，在工作副本隔离库运行 `pnpm test`，397 项通过，服务端 46 个文件共 318 项耗时 26.48 秒。再单独运行六个超时文件、路线合同和旧库迁移，78 项全部通过，耗时 6.39 秒。JS-03 历史导入用例耗时 654 毫秒，三种延迟验证场景均通过，两轮均无通信错误。见[命令和结果摘录](evidence/js-03/review/retry.txt)。本次复查未改动上次浏览器验证后的产品代码。
