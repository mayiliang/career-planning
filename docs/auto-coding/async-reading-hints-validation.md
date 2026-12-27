# JS-04 个人补读建议核验

2026-12-27，Asia/Shanghai。基线 `3ca04fb`，路线版本 `framework-foundation-v2`。Node v22.14.0，pnpm 12.10.1。使用仓内 `tmp/issue31/db` 与 `tmp/e2e` 下的独立 SQLite，服务禁用真实配置、自动备份和模型密钥。没有调用付费模型。

## 同一份阅读记录，两个版本的建议

在 127.0.0.1 的 42831 端口启动基线服务。以下请求均相对于 `/api/v1/`。将方向设为 NONE，依次 POST `learning/points/{code}/complete` 完成 JS-01、JS-03、WEB-01。每次 PATCH 短文进度后 GET `learning/route`。[请求与响应节选](evidence/async-reading-hints/before.json)中两次写入均返回 81% 和 completed=true，但下一步始终是 JS-04，补读提示一直有两项。证据省略请求编号及与本次无关的审定范围。

沿用这两条记录，设 JS-04 为学习焦点，增加历史样本。对比[旧服务](evidence/async-reading-hints/before-focus.json)与[新服务](evidence/async-reading-hints/after.json)，两次都是 CONTINUE JS-04、NONE、修订号 1，完成时间相同。焦点和顶层的 blockers 同时由两项变为零项。

[同库摘要](evidence/async-reading-hints/sqlite.json)按 rowid 排序，逐表读取所有列，记录行数和行数组 JSON 的 SHA-256。比较基线、新服务读取后、两次 POST `import/execute` 后及再读八次路线后，14 张表完全一致，外键检查无异常。两次导入各跳过 223 项。样本含知识点 ID、code、焦点、暂缓、方向修订号、旧路线选择、笔记及两版历史、两份练习、挑战会话、题目、答卷、评分、掌握事件、打卡及关联、两份完整阅读记录。无迁移。

## 身份和状态矩阵

[共享资料定义](../../packages/shared/src/domain/async-pilot-nodes.ts)提供阅读器、建议和进度查询使用的身份。服务在原事务内按需读取，仅匹配以下文件、规范化锚点和已持久化的完成标志。

| 资料 | 文件和锚点 | 用途 |
| --- | --- | --- |
| PREJS-04 | `javascript-scheduled-callbacks.md#prejs-04` | 区分登记和执行回调 |
| PREJS-07 | `javascript-promises-and-cancellation.md#prejs-07` | 用 await 等待 Promise 的结果 |

[40 组 HTTP 结果](evidence/async-reading-hints/matrix.json)在完成同库核验后另设测试条件。每行依次为场景、完成组合和响应节选。将 READING 的编号提到 readings，blockers 保留 POINT。每组清理隔离样本的进度后，按组合调用真实 PATCH 保存 81%，再 GET 路线。

| 组合 | 已看完 | 应提示且实际返回 |
| --- | --- | --- |
| 0 | 无 | PREJS-04、PREJS-07 |
| 1 | PREJS-04 | PREJS-07 |
| 2 | PREJS-07 | PREJS-04 |
| 3 | 两篇 | 无 |

上述顺序适用于 NONE 共同基础 START、FOCUS 当前点 CONTINUE、REACT-04 和 VUE-05 经 JS-05 递归补学的 PREREQUISITE。框架场景已完成同框架此前各点。其余六组不产生补读提示。JS-01 未学、暂缓或目录缺失时分别建议 JS-01、暂停或报告 DATA_GAP。JS-04 暂缓时暂停，已学完时到 JS-05。未选方向且无焦点时等待选择。

[共享测试](../../packages/shared/src/domain/learning-route.test.ts)另核对 JS-04 正在学习时 JS-01 未学、暂缓和缺失仍保留真实基础。[SQLite 集成测试](../../apps/server/src/services/learning/reading-hints.test.ts)对比完整规划结果和 SQLite 累计写入数。覆盖无记录、42%、80%、81%、大写锚点、重复保存、迟到的 12%、错文件、错锚点和完成标志与百分比不一致。读取不补算完成度。首轮单测发现无关路线多准备一条语句，改为规划器访问 readingStates 时再读取并在事务内复用，保留原查询次数检查。另去掉手工接口服务的 PORT 环境变量后重跑默认端口测试。

改成按需查询后，在新的隔离库重跑 40 组请求，结果与首次矩阵逐字节相同。逐组去除两处 readings 后，其余记录字段完全相同。

## 页面与返回时序

[补读专项](../../apps/web/e2e/reading-hints.spec.ts)按文件和锚点准备两条隔离进度。使用 Chrome 159.0.8154.113，桌面 1440 × 1000 和模拟窄屏 390 × 844。两组均从核心路线按 Enter 打开回调短文，读到末尾，等服务确认看完后用浏览器后退。再用键盘进入 Promise 短文，从文末返回。焦点先落到仍可补读的短文，再落到 JS-04。两次返回后焦点都在视口内，未见助手盖住建议链接或整页横向溢出。两篇均看完时没有空列表，进入详情仍为“未开始”，可复习两篇或直接打开练习。

| 视口及逐步地址 | 初始 | 读完回调 | 读完 Promise | 进入练习 |
| --- | --- | --- | --- | --- |
| [桌面](evidence/async-reading-hints/1440.json) | [两篇](evidence/async-reading-hints/1440-plan.png) | [剩一篇](evidence/async-reading-hints/1440-return-0.png) | [知识点入口](evidence/async-reading-hints/1440-return-1.png) | [练习区](evidence/async-reading-hints/1440-practice.png) |
| [窄屏](evidence/async-reading-hints/390.json) | [两篇](evidence/async-reading-hints/390-plan.png) | [剩一篇](evidence/async-reading-hints/390-return-0.png) | [知识点入口](evidence/async-reading-hints/390-return-1.png) | [练习区](evidence/async-reading-hints/390-practice.png) |

- React 方向完成 REACT-01 至 03，个人建议补齐 JS-04。从建议进入 PREJS-04，拦住超过 80% 的 PATCH，快速后退。先让旧 GET 在服务器取到两项，再完成保存。等页面只显示 PREJS-07 后释放旧响应。页面仍只有一项，点进 JS-04 并设为当前学习后方向仍为 React。
- 从 PREJS-07 的“下一步学习什么”小节读到页尾，返回学习台仍有两项。正常整篇阅读时令完成请求失败，核对阅读器反馈和真实路线，再滚动触发重试。成功后学习台和 JS-04 讲义末尾只提示 PREJS-04。
- [异步链回归](../../apps/web/e2e/async-pilot.spec.ts)检查[目录定位](evidence/async-reading-hints/js04-mechanism-desktop.png)、[窄屏复制与长行](evidence/async-reading-hints/js04-code-mobile.png)和[表格横滚](evidence/async-reading-hints/js04-table-mobile.png)。复制结果与代码块逐字比较，目录查阅不推进整篇进度。

## 检查和预算

- `pnpm content:check` 通过，149 篇主讲义、1,668 个概念入口、872 条正文内部引用。示例和发音清单检查通过。`pnpm content:links` 检查 1,649 个本地链接，失效 0 个。952 个远程地址中 938 个可访问，[14 个未确认](evidence/async-reading-hints/links.txt)，没有明确 404 或 410。未使用远程正文作本次产品依据。
- `pnpm lint` 和 `pnpm test` 通过。内容解析 18 项、共享包 14 项、服务端 331 项、前端 54 项。通过工作副本已有的 pnpm 12.10.1 可执行文件运行，未升级依赖。
- 首次误将隔离服务的 NODE_ENV=test 传给构建，全部 JS 为 8,468,606 字节，超过限制。移除该变量，按原命令 `pnpm build` 生产构建通过。[清单统计](evidence/async-reading-hints/bundle.json)从入口递归计算静态导入，首屏 JS 281,509 字节，CSS 31,142 字节。全部 JS 8,385,797 字节，8 MiB 预算余 2,811 字节。核心路线与图谱仍为动态入口，未提高预算。Vite 仍提示存在超过 500 kB 的分块。
- 沙箱中 Chrome 启动即退出，获准在沙箱外验证。首次专项使用项目 Playwright 配置及 42730、42731 端口。最终[串行回归 32 项](evidence/async-reading-hints/playwright.txt)使用生产构建，临时配置沿用项目 globalSetup 的建库、启动和清理，改用 42740、42741，跳过重复打包。覆盖 async-pilot、b01-materials、core-route、framework-route、material-navigation、reading-hints、web01-contract 和 experience 的超过 80% 进度用例。没有运行全部端到端用例。

保留 #30 同组浏览与课程后续区分、异步四篇连续导航、小节返回定位和进度隔离。另一种返回时序在 JS-04 详情先显示两篇，再修改方向选择但不提交。延迟的 PREJS-07 保存成功后只留下 PREJS-04，下拉框保留 Vue，服务仍为 NONE。短文和 JS-04 无 Mermaid 图，使用复用个人建议的 WEB-01 核对[桌面图示](evidence/async-reading-hints/1440-web01-diagram.png)和[窄屏图示](evidence/async-reading-hints/390-web01-diagram.png)，见[地址和视口](evidence/async-reading-hints/diagrams.json)。该用例模拟模型连通状态，不触发评分。

窄屏第一次返回时，右下角助手与下方“核心能力结构”的一小段说明重叠，可滚动查看，未遮住补读或 JS-04 链接。本轮未调整全站助手。只验证 Chrome 桌面和模拟窄视口，未验证实体触屏、其他浏览器、跨标签页实时同步或学习效果。依据均为本仓库的协议与实测，未引入新的浏览器或框架技术结论。
