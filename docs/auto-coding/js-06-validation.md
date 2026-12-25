# JS-06 模块边界验证

2026-12-24 至 25 日（Asia/Shanghai），基线为 `ae4b03a`。在工作副本运行 Node v22.14.0、Chrome 159.0.8154.113。服务测试使用仓内临时 SQLite，端到端服务使用 `tmp/e2e` 下的新目录及回环端口 42730、42731（复核截图另用 42740、42741），关闭自动备份与真实配置加载。测试数据均为合成记录。详见[题目与版本映射](js-06-assessment-contract.md)及[官方资料与核验日期](js-06-sources.md)。

## 真实执行讲义

执行 `node scripts/verify-js06-examples.mjs`。从[实际 Markdown](../knowledge/chinese-guides/js-06-es-modules-module-boundaries.md#js-06)读取 HTML 和分文件源码，在临时目录提供静态 HTTP 服务，为每个场景新建页面。与基线逐段比较，原 16 个标题和八组 18 个示例代码块均保留。旧题归档与基线 JS-06 段去掉首尾空白后相同。

[Chrome 的 21 个场景](evidence/js-06/examples/browser-results.json)包括八组原例和以下对照。

| 输入或操作 | 实际观察 |
| --- | --- |
| 固定入口先进入 progress，再进入 rules | rules.mjs 第 2 行第 22 列读取 ready，抛出 ReferenceError。改用 var 读到 undefined。保留 const 并在初始化后调用函数，读到 true。 |
| 提取 base，保留图表故障 | 配置等待、配置就绪、入口读取 true 依次出现。修改前为 0，修改后实时读数为 1，快照仍为 0。此时 missing.mjs 仍为 404，空 catch 让图表停留在初始文字。 |
| 补提示，再改回成功路径 | 404 时出现“图表暂不可用”。恢复 chart.mjs 的调用后显示“图表已显示”。正文与进度保持可用，重复监听仍会把计数推到 2、4。修复监听后，重复启动、停止、重启和再停止得到 1、1、2、2。 |
| chart.mjs 存在且顶层抛错 | 请求 200，显示失败提示。再点一次仍拒绝，只有一次模块请求。仅吞掉该错误时无提示，撤销两项修改后成功。 |
| 从修复版移走 chart.mjs，再恢复 | 新文档请求原地址得到 404，正文仍可见，进度仍就绪。比较 14 个路径，只有目标文件缺失。恢复后摘要全部相同，新页面请求 200 并显示图表。撤销所有修复后再次复现初版异常。 |

[Node 单独运行 consumer.mjs](evidence/js-06/examples/node-results.json)。删除前、移除后、恢复后三次均输出“学习资料卡 进度：1”。包根入口和公开子路径均能使用，未列入 exports 的私有路径返回 ERR_PACKAGE_PATH_NOT_EXPORTED。

## 题目、评分和历史

运行 `pnpm --filter @career-atlas/server exec vitest run src/services/js06-contract.test.ts src/services/learning.service.test.ts`，25 项通过。将 `JS06_EVIDENCE_DIR` 设为工作副本内 `docs/auto-coding/evidence/js-06/server` 的绝对路径可重建请求记录。测试真实导入资料并保存题目，拦截模型请求并模拟响应。固定五题由服务生成，没有调用模型出题。

- [完整机制](evidence/js-06/server/complete-context.json)包含 17 节、36 个文件摘要，占 22,732 / 24,000 字符。[练习](evidence/js-06/server/practice-request.json)和首考使用 22,504 字符，排除删除变式。复测使用 20,729 字符，排除两节首考操作。检查逐题来源、题面链接、提示和实际发送的评分正文，排除站内脚本回执与框架工程要求。
- [M1](evidence/js-06/server/M1-assessments.json)、[M2](evidence/js-06/server/M2-assessments.json)、[M3](evidence/js-06/server/M3-assessments.json)、[M4](evidence/js-06/server/M4-assessments.json)均将 AUTO 解析为 CODING。修改当前数据库题源并替换讲义读取结果后，评分和重评请求仍相同。M2 故意只交注释，模拟高分也进入人工复核。其余三次模拟通过仅验证流程。[M1 提示](evidence/js-06/server/hint-request.json)依据首考题，M3、M4 拒绝提示。
- [缺节、摘要失配、超预算](evidence/js-06/server/context-guards.json)均只保存草稿，挑战创建数及模型调用数均为零。无模型配置、空白源码、注释、HTML 声明或文字说明不能完成练习。源码格式检查只能发现明显空缺，实际行为仍需结合提交记录逐题复核。
- [SQLite 对比](evidence/js-06/server/compatibility.json)覆盖原五项已学、JS-06 已学或暂缓、焦点、VUE 偏好及修订号 7、旧路线选择、两版笔记、42% 阅读、练习、挑战、答案、评分、掌握事件和打卡。比较 223 个标识，首次更新一项，再导入跳过全部 223 项，完整性和外键检查通过。两种旧活动只读，新活动另存。[缺快照的历史重评](evidence/js-06/server/legacy-regrade-request.json)只用旧依据，模拟调用失败后原结果保留。

## 路线与界面

`framework-foundation-v2` 在共同基础加入 JS-06，完整学习沿 JS-05 进入。路线单测遍历已审关系，核对端点、重复、环和目录。NONE 在原五项学完后推荐 JS-06，缺项、暂缓、已有焦点及全部完成各走原分支。UNDECIDED 保留方向选择。REACT、VUE 各自的直接前置和链末行为不变。既有人工关系、来源和旧分组不参与新增门槛。

通过 `pnpm --filter @career-atlas/web exec playwright test` 运行 async-pilot、core-route、framework-entry、framework-route、js03-contract、js06-contract、knowledge-graph 七份 spec。沿用项目配置与隔离启动流程，临时配置复用本轮生产构建。中断前 8 项已通过，续跑余下 25 项全部通过。检查历史页时发现原合成数据把默认零分标成通过，已改为未通过并增加断言。M4 的保存示例改为保留动态导入调用的片段。调整后两个视口再次通过，[逐项记录](evidence/js-06/playwright.txt)附各次执行结果。

[桌面 1440 × 1000](evidence/js-06/pages/1440.json)和[窄屏 390 × 844](evidence/js-06/pages/390.json)各记录了 17 个页面状态。每张截图以视口宽度和记录中的操作名命名，保存在[页面证据目录](evidence/js-06/pages/)。地址指向当次隔离服务，历史答卷标识只在该测试库内有效。

- 图谱用键盘往返 [JS-05 前置](evidence/js-06/pages/1440-graph-JS-05.png)与两个框架选读，返回后关系按钮重新获得焦点。从 React 和 Vue 讲义进入静态补读，通过目录选择“返回框架入口”，回到原课的[学习前先确认](evidence/js-06/pages/390-return-REACT-01.png)，原链接在视口内。
- [核心路线](evidence/js-06/pages/1440-plan.png)展开 JS-06 后只有 JS-05 一项直接前置。由 JS-05 的个人建议进入 JS-06 详情和[组合实验](evidence/js-06/pages/390-lab.png)。核对文件名、目录和返回位置。小节查阅后进度仍为 31%，正常阅读至页尾为 100%。复制结果逐字匹配代码，长行在代码框内横滚，页面整体无横向溢出。[窄屏依赖图](evidence/js-06/pages/390-diagram.png)按依赖边分行，无需横滚。
- 在[练习](evidence/js-06/pages/390-practice.png)查看旧答卷、保存新草稿，学习状态仍为未开始。手动完成笔记和学习后，分别进入[首考](evidence/js-06/pages/390-M1.png)和[复测](evidence/js-06/pages/1440-M4.png)，检查五题、保存代码、取消挑战，再查看[历史题目、答案和反馈](evidence/js-06/pages/390-history.png)。页面仅模拟 AI 连通性，复测资格用隔离库设置后还原。评分和重评在服务测试中验证，没有调用付费模型，也没有研究实际学习效果。

## 内容与生产构建

- `pnpm content:check` 通过。14 项题源检查、160 份资料、211 条直接前置、149 篇主讲义、1,668 个概念入口，含 JS-06 的 36 份源码摘要。另跑 `node --experimental-strip-types --test apps/web/scripts/compact-learning-catalog.test.mjs`，3 项通过。
- `pnpm content:links` 的本地 1,648 个链接全部通过。远程 951 个地址中 857 个可访问（含 1 个限流或鉴权），94 个批量检查未能确认，无明确 404 或 410。12 月 25 日单独打开了批量请求失败的 [MDN 静态 import](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/import)，核对了实时绑定。其余未确认链接不能据此判定可用。
- `pnpm lint`、`pnpm test`、`pnpm build` 通过。内容解析、共享包、服务端、前端分别通过 18、10、326、52 项。增加阶段消息断言后复跑上述 25 项专项、lint 和全量单测。
- [构建记录](evidence/js-06/bundle.json)按 Vite manifest 从入口递归遍历静态 imports，并另统计 assets 下全部 JS 原始字节。首屏 JS 281,296 字节，CSS 31,142 字节。全部 JS 8,385,611 字节，原 8 MiB 上限还剩 2,997 字节。核心路线 CalendarPage 和图谱 KnowledgeGraphPage 均为动态入口，不在首屏集合中。构建仍提示存在大分块，没有调整预算阈值。
