# 异步链与个人路线核验

2026-12-31（Asia/Shanghai），基线 `58c9293`。工作副本使用 Node 22.14.0、仓内已有的 pnpm 12.10.1 和 Chrome 159.0.8154.113。独立服务使用 `NODE_ENV=test`、空配置路径和模型密钥、`AUTO_BACKUP=false`。SQLite 位于仓内 `tmp/38`、`tmp/tests` 和 `tmp/e2e` 的不同子目录。测试没有连接用户库或付费模型。

## 同一反例的两次观察

在 127.0.0.1 的 42730、42731 端口启动隔离服务和预览。将方向设为 NONE，按共同基础完成 JS-01、JS-03、JS-02、WEB-01，JS-04 未学。清空两篇短文的样本记录，只 PATCH `/api/v1/knowledge/materials/javascript-promises-and-cancellation.md/prejs-07/progress` 到 81%。对照共享函数、GET `/api/v1/learning/route` 和浏览器两处区域。

- [改造前](evidence/async-pilot-guidance/before.json)下一步为 START JS-04，接口有一项 PREJS-04。局部函数返回空 prerequisites，两页都说前置已满足，未展示回调短文。
- [改造后](evidence/async-pilot-guidance/after.json)下一步保持不变，局部知识点待补项为空，独立的 readings 只有 PREJS-04。JS-01 显示已学完，PREJS-07 显示已看完并可复习。

| 1440 × 1000 同视口区域截图 | 原个人路线 | 原异步链 | 新个人路线 | 新异步链 |
| --- | --- | --- | --- | --- |
| JS-04 详情 | [截图](evidence/async-pilot-guidance/before-detail-personal-route.png) | [截图](evidence/async-pilot-guidance/before-detail-async-pilot.png) | [截图](evidence/async-pilot-guidance/after-detail-personal-route.png) | [截图](evidence/async-pilot-guidance/after-detail-async-pilot.png) |
| JS-04 讲义 | [截图](evidence/async-pilot-guidance/before-lecture-personal-route.png) | [截图](evidence/async-pilot-guidance/before-lecture-async-pilot.png) | [截图](evidence/async-pilot-guidance/after-lecture-personal-route.png) | [截图](evidence/async-pilot-guidance/after-lecture-async-pilot.png) |

## 状态和记录兼容

[20 组 SQLite 对照](evidence/async-pilot-guidance/matrix.json)调用真实进度服务、getLearningRoute 与局部规划器。每个场景分别使用无记录、42% 与 80%、仅回调 81%、仅 Promise 81%、两篇 100%。每组提示依次为两项、两项、仅 Promise、仅回调、零项。共同基础 START、JS-04 焦点 CONTINUE、React 和 Vue 经 JS-05 回查时的 PREREQUISITE 均未改变。观察 SQLite total_changes，读取写入量为零。无记录用 0 表示，未写入 0% 的行。

[共享测试](../../packages/shared/src/domain/async-pilot.test.ts)检查未学、学习中、暂缓、缺失、已学不追溯和整链完成。[原服务测试](../../apps/server/src/services/learning/reading-hints.test.ts)另核对大小写、错文件、错锚点、完成标志优先和迟到低进度。正文的两个问题用于自测，B02 直接概念仍为 JS-01、PREJS-07，PREJS-04 可由自测直接打开。没有新增外部技术结论。

[同库摘要](evidence/async-pilot-guidance/sqlite.json)在隔离导入后写入 JS-01 已学、JS-04 为当前学习点、JS-05 暂缓，React 修订 12、旧路线选择、两版笔记、打卡与关联、旧练习、挑战、题目、答卷、评分、掌握事件及仅 PREJS-07 的 81% 记录。从 Git 读取基线共享模块转译后调用旧规划器，再调用新规划器和服务，重复导入两次。每个检查阶段交替查 JS-04、JS-05 八轮。14 张表按 rowid 排序后对全部列的 JSON 计算 SHA-256，行数和摘要均不变，外键检查为空。覆盖知识点 ID、百分比、完成标志与时间。没有创建 PREJS-04 进度，没有迁移。浏览器正常整篇阅读另用可写样本。

## 已发布题目与模型边界

[专项测试](../../apps/server/src/services/async-guidance.test.ts)实际导入资料，本地生成每组五题，创建不发模型请求。检查 prompt、阶段、题源与 async-v2。M1 另捕获 EXPLAIN 生成指令。提交模拟答卷后替换库中的当前题源和资料，截获评分、重评请求并返回模拟结果。两次用户消息摘要相同，包含创建时的正文和评分标准，没有替换标记或新增短文要求。记录仅保留摘要和节选。

| 资料 | 首考 M1 | 复测 M4 | 机制选节 |
| --- | --- | --- | --- |
| JS-04 | [首考](evidence/async-pilot-guidance/JS-04-FIRST.json) | [复测](evidence/async-pilot-guidance/JS-04-RETEST.json) | 10 节，10,442 字符预算用量 |
| JS-05 | [首考](evidence/async-pilot-guidance/JS-05-FIRST.json) | [复测](evidence/async-pilot-guidance/JS-05-RETEST.json) | 14 节，17,549 字符预算用量 |

两门课的首考与复测沿用同一组机制段落，题面分别使用 FIRST_ASSESSMENT 与 RETEST_VARIANT。未改变阶段规则。与基线逐段比对原文和[代码摘要](evidence/async-pilot-guidance/examples.json)，选节完全保留。[Chrome 输出](evidence/async-pilot-guidance/browser-examples.json)逐例与标注核对。既有异步合同测试还验证旧题历史依据、缺少新快照时拒绝替代和练习模拟请求。没有评估真实模型质量。

## 页面与时序

[阅读专项](../../apps/web/e2e/reading-hints.spec.ts)用 Enter 从核心路线进入 JS-04 详情，按课程顺序读两篇短文。每次均确认目标正文已就绪、尚未看完，再滚到文末等服务确认。接着进入 JS-04 讲义，核对两条自测链接，返回详情打开练习，再从 JS-05 查回 JS-04。

| 视口与逐页地址 | 详情 | 回调 | Promise | JS-04 | 练习 | JS-05 回查 |
| --- | --- | --- | --- | --- | --- | --- |
| [1440 × 1000](evidence/async-pilot-guidance/1440-chain.json) | [入口](evidence/async-pilot-guidance/1440-chain-detail.png) | [文末](evidence/async-pilot-guidance/1440-chain-callbacks.png) | [文末](evidence/async-pilot-guidance/1440-chain-promises.png) | [自测](evidence/async-pilot-guidance/1440-chain-lecture.png) | [工作区](evidence/async-pilot-guidance/1440-chain-practice.png) | [基础](evidence/async-pilot-guidance/1440-chain-review.png) |
| [390 × 844](evidence/async-pilot-guidance/390-chain.json) | [入口](evidence/async-pilot-guidance/390-chain-detail.png) | [文末](evidence/async-pilot-guidance/390-chain-callbacks.png) | [文末](evidence/async-pilot-guidance/390-chain-promises.png) | [自测](evidence/async-pilot-guidance/390-chain-lecture.png) | [工作区](evidence/async-pilot-guidance/390-chain-practice.png) | [基础](evidence/async-pilot-guidance/390-chain-review.png) |

- 从个人路线读完回调并后退，焦点落在 Promise 链接。第二次从文末返回，焦点落在 JS-04。见[桌面记录](evidence/async-pilot-guidance/1440.json)、[窄屏记录](evidence/async-pilot-guidance/390.json)和[第二次返回](evidence/async-pilot-guidance/390-return-1.png)。两篇均完成后，详情仍显示知识点未开始，可单独复习。
- 在 Vue 方向拦住进度读取，仍显示四篇资料。失败后只有未知状态，重试时移除目录中的 JS-01，再次重试恢复。把焦点切到 JS-06 后，个人建议继续 JS-06，当前课程仍可查两篇。单独中断讲义进度读取时自测链接可打开，重试后恢复已看完标记，往返后链接聚焦且在视口内。
- React 场景分别延迟路线与局部进度响应。整篇保存迟到时只移除对应短文。模拟个人刷新失败，旧列表已撤下，重试后两个区域一致。再释放旧响应，结果没有回退。切换 JS-04 到 JS-05 时拦住上一页的知识点响应，完成 JS-04 后再释放，JS-05 保留已学记录和复习入口。另测保存失败、继续滚动重试、后退时保留未提交的 Vue 选择、小节直达不推进整篇。
- [目录跳转](evidence/async-pilot-guidance/js04-mechanism-desktop.png)核对焦点与进度，[窄屏复制](evidence/async-pilot-guidance/js04-code-mobile.png)逐字比较剪贴板和代码，检查[表格横滚](evidence/async-pilot-guidance/js04-table-mobile.png)。本链正文没有 Mermaid 图，另用共享阅读器的 WEB-01 核对[桌面图示](evidence/async-pilot-guidance/1440-web01.png)和[窄屏图示](evidence/async-pilot-guidance/390-web01.png)，见[地址](evidence/async-pilot-guidance/diagrams.json)。窄屏助手浮在右下角，滚动时可与下方资料卡边缘重叠。居中查看的补读入口可操作，没有整页横向溢出。

## 命令、预算和限制

- `pnpm content:check` 通过。149 篇主讲义，1,672 个概念，888 条正文内部引用。210 条直接概念链接通过无环与传递重复检查。`pnpm content:links` 通过，1,671 个本地链接无失效，953 个远程地址中 950 个可访问，[3 个暂无法确认](evidence/async-pilot-guidance/links.txt)，未用其正文作为本次依据。
- `pnpm lint`、`pnpm test`、`pnpm build` 通过。解析包 18 项、共享包 21 项、服务端 347 项、前端 54 项。[生产清单](evidence/async-pilot-guidance/bundle.json)从入口递归统计静态导入，首屏 JS 281,586 字节、CSS 31,142 字节。全部 JS 8,387,196 字节，原 8 MiB 预算余 1,412 字节。路线、图谱、详情、讲义、TypeScript 编译器仍为动态入口。Vite 仍提示有分块超过 500 kB。
- Chrome 在沙箱内启动即退出，获准在沙箱外运行。临时配置复用 Playwright globalSetup 的隔离建库、服务和清理流程，预览已生成的生产包。首轮预览期间重新构建导致旧分块 404 和两次页面请求失败。另发现连续阅读用例只等任意正文就绪，可能命中即将卸载的旧页面。改为按目标路径等待，并在回查截图前确认 JS-05 状态和键盘焦点。以固定构建复跑结果为准。
- 只检查 Chrome 桌面和模拟窄屏，没有测试实体触屏、其他浏览器、跨标签实时同步或学习效果。没有改变 JS-07 或扩大已发布考核范围。

[命令结果节选](evidence/async-pilot-guidance/checks.txt)和[浏览器分组记录](evidence/async-pilot-guidance/playwright.txt)保留实际检查范围。Playwright 在 42750/42751 跑导航和路线 24 项，42730/42731 跑阅读提示 12 项、异步链和体验 8 项。另复查连续阅读两种宽度，等待过渡结束后截图。加上最终构建生成后完成的 WEB-01 两项图示检查，共 46 个不同用例通过。中间在 42740/42741 复查时仍使用旧的正文等待条件，后续以带目标路径断言的用例为准。未运行全站所有端到端用例。

## 2026-12-31 返工复测

使用 bbe24d9 上次交付的预览包，运行新增的两项 Playwright 用例。[两项断言均失败](evidence/async-pilot-guidance/rework/before.txt)。本轮仍在 42730、42731 使用隔离 SQLite 与 Chrome 159.0.8154.113，新增场景视口为 1280 × 720。

1. 在 PREJS-04 拦住不超过 80% 的首次 PATCH，滚到文末并等到看完提示后，再让旧请求返回 503。修复后阅读状态保持已看完，课程入口为“复习短文”。[实时反馈及两处建议](evidence/async-pilot-guidance/rework/late-failure.json)记录了页面地址和实际文本。短文页只展示课程顺序，因此从课程入口进入 JS-04 讲义，核对个人路线和局部列表都只剩 Promise 短文。检查了 aria-live 文本，未测试读屏软件语音。
2. 从 PREJS-07 正文按 Enter 打开 PREJS-04，在文末挂起保存，后退到原文后才放行，并中断随后的进度读取。对照同一条链接，[旧版仍标未读](evidence/async-pilot-guidance/rework/before.png)，[新版保留链接并撤下徽标](evidence/async-pilot-guidance/rework/refresh-failed.png)，[重试后显示已看完](evidence/async-pilot-guidance/rework/refresh-retried.png)。三张图均截取实际链接所在列表项。

本轮 `pnpm content:check`、`pnpm content:links`、`pnpm lint`、`pnpm test`（440 项）和 `pnpm build` 通过。[链接检查](evidence/async-pilot-guidance/rework/links.txt)有 4 个远程地址暂无法确认。[生产清单复核](evidence/async-pilot-guidance/rework/bundle.json)首屏 JS 281,586 字节，全部 JS 8,387,298 字节，余 1,310 字节，五个动态入口仍按需加载。沿用上一轮的考核和数据兼容证据，本次未重新生成各阶段数据库摘要。

JS-04 详情正文实际链接到主讲义。初测错误地在正文查找 PREJS-07，按实际入口修正断言后，验证了迟到保存触发刷新失败时主讲义链接仍可见、旧徽标撤下，重试后恢复原标记。两处建议只剩回调短文，未提交的 Vue 选择仍保留。

[浏览器分组记录](evidence/async-pilot-guidance/rework/playwright.txt)覆盖异步链、核心路线、框架路线、材料导航和阅读提示。一次预览启动超时。随后 34 项中 26 项直接通过，5 项超时后重试通过，3 项仍超时。运行期间系统时间多次大幅跳变，部分超时用例计时超过 15 分钟。保持相同生产包和原超时设置，单独复跑这 3 项和本轮 3 项时序测试，6 项均首次通过。未重跑全站端到端测试。
