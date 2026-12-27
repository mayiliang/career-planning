# 讲义导航验证记录

2026-12-25，Asia/Shanghai。基线为 `70961f2`，Node v22.14.0，pnpm 12.10.1，Chrome 159.0.8154.113。使用工作副本内独立的 `tmp/e2e` SQLite 和回环服务，导航专项使用 42730、42731，回归使用 42740、42741。服务禁用自动备份、真实配置和模型密钥。浏览器复用生产构建，临时配置沿用项目 globalSetup 的隔离启动和清理，省略重复构建。未调用付费模型。

## 从正文到练习、课程与目录

[旧桌面](evidence/material-reading-navigation/before/1440.json)、[旧窄屏](evidence/material-reading-navigation/before/390.json)、[新桌面](evidence/material-reading-navigation/after/1440.json)、[新窄屏](evidence/material-reading-navigation/after/390.json)分别记录同视口的地址、版本和真实相邻链接。截图以宽度和编号命名，带 `-route` 的截图从练习入口开始。两次均在 1440 × 1000 和 390 × 844 打开同一组讲义。

| 本篇 | 原同组下一篇 | 现在的课程后续 |
| --- | --- | --- |
| [REACT-01](evidence/material-reading-navigation/before/390-REACT-01.png) | VUE-01 | [REACT-02 组件协作](evidence/material-reading-navigation/after/390-REACT-01-route.png) |
| [REACT-02](evidence/material-reading-navigation/before/1440-REACT-02.png) | VUE-03 | [REACT-03 表单状态](evidence/material-reading-navigation/after/1440-REACT-02-route.png) |
| [VUE-04](evidence/material-reading-navigation/before/390-VUE-04.png) | REACT-03 | [VUE-05 与 JS-05 的用途](evidence/material-reading-navigation/after/390-VUE-04-route.png) |
| [REACT-04](evidence/material-reading-navigation/before/1440-REACT-04.png) | VUE-05 | [已审范围到此结束](evidence/material-reading-navigation/after/1440-REACT-04-route.png) |

- [导航专项](../../apps/web/e2e/material-navigation.spec.ts)按共享链逐项比对练习地址、服务端 next 和讲义链接。测试通过隔离 API 明确标记学完。NONE 依次走 JS-01、JS-03、WEB-01、JS-04、JS-05、JS-06，完成后无 TS-01 建议。React 从入口到表单，Vue 从 WEB-01 到 VUE-04，两边均核对 JS-05 说明、进入补学详情、标记完成后返回，再进入各自最后一篇。当前篇仍待学习时，个人建议回本篇练习。
- 未选方向时 WEB-01 只列共同基础的后续及 JS-01 补学入口。验证前置暂缓、目标暂缓和另一方向的学习焦点。挂起 WEB-01 的建议，切换到 REACT-01 后使新请求失败，重试成功再释放旧结果，仍显示 REACT-02。浏览 VUE-01 后重新比较服务端路线及偏好，均未改变。隔离库临时移走 JS-03 时，JS-01 保留正文、详情和同组 JS-02，结构区指出缺项，个人区提示检查导入。直接打开组末 JS-07 可回详情。
- 两种宽度均用键盘打开 JS-07 的迭代和代理、TS-02 的状态转换、REACT-05 的外部快照、VUE-06 的异步封装。逐一核对目标标题焦点、原链接焦点及返回后的视口，目标整篇进度保持原值。异步辅助从 PREJS-04 接入 PREJS-07，再进入 JS-04、JS-05。

## 选节、快照与记录

使用 [buildAsyncPilotContext](../../apps/server/src/services/async-pilot-context.ts) 读取磁盘讲义。按完整范围、FIRST、RETEST 各生成一次，对比[修改前](evidence/material-reading-navigation/context-before.jsonl)与[修改后](evidence/material-reading-navigation/context-after.jsonl)的版本、用量及小节摘要。JS-03 的总结、REACT-04 的复用讨论和 VUE-05 的延伸阅读均在选节外，这三篇各阶段摘要不变。JS-05 原链接位于“新请求开始后旧请求的清理也可能过期”，移到“参考与延伸阅读”后，该课各阶段从 17,679 降至 17,549 字符。没有新增选节。四篇上限仍为 24,000，全部完整。另在[服务测试](../../apps/server/src/services/async-pilot.test.ts)中用实际导入的任务链接逐阶段排除四个延伸目标。没有更改示例、题源、合同版本或历史快照。

[同库比较](evidence/material-reading-navigation/after/sqlite.json)使用一次性 Playwright 样本。在同一隔离服务上拦截首轮 HTML 与静态资源，用改造前保存的前端构建打开 JS-03 浅拷贝小节。解除拦截后刷新，展开已审范围，查阅 JS-07 代理小节并返回，再执行两次导入。对每个阶段按 rowid 排序逐行比较 14 张表，包括 223 个知识点、焦点、暂缓、方向修订号 7、旧路线选择、笔记和版本、42% 阅读、旧练习、挑战题目与答卷、评分、掌握事件和打卡。五次摘要相同。两版共用当次讲义正文，比较的是阅读器行为。

[另一个隔离服务样本](evidence/material-reading-navigation/compatibility.json)复跑 JS-06 历史兼容测试，覆盖两版笔记、两类旧练习、历史评分依据和暂缓后再导入。完整性和外键检查通过。不同测试库各自生成标识，只在同库比较。无需持久化迁移。

## 检查与预算

- `pnpm content:check` 通过，149 篇主讲义、1,668 个概念入口、872 个正文内部引用。原示例及夹具校验通过。`pnpm content:links` 检查 1,649 个本地链接，失效 0 个。952 个远程地址中 944 个可访问，[8 个未确认](evidence/material-reading-navigation/links.txt)，没有明确 404 或 410。
- `pnpm lint`、`pnpm test` 通过。内容解析、共享包、服务端和前端分别通过 18、10、327、53 项。另跑 `node --experimental-strip-types --test apps/web/scripts/compact-learning-catalog.test.mjs`，三项通过，逐字段比较目录，含自定义路径、锚点与发音清单。
- `pnpm build` 通过。最后调整分组滚动后，单独运行 vue-tsc 和 Vite 生产构建到仓内临时目录，复用原预算脚本，仅替换产物路径。[最终清单统计](evidence/material-reading-navigation/bundle.json)从入口递归收集静态导入，首屏 JS 281,551 字节、CSS 31,142 字节。全部 JS 8,384,061 字节，8 MiB 内余 4,547 字节。核心路线和图谱均为动态入口。保留原阈值，大分块提示仍存在。
- 最后补充按正序和逆序构造学习记录的反例，两次服务端规划与课程后续均为 REACT-02。重新执行前端测试，54 项通过。目录状态请求单独失败时仍保留 WEB-01 个人建议，结构区从状态未知重试到未开始。

## 页面复核与边界

首轮窄屏检查发现浮动助手遮住补学说明，分组条也只露出尾部组号。讲义将助手放到已有工具栏，在[桌面](evidence/material-reading-navigation/after/1440-tools.png)和[窄屏](evidence/material-reading-navigation/after/390-tools.png)用键盘打开、关闭并确认焦点归还。分组条只在本区域横滚，当前组进入视口。[窄屏同组浏览](evidence/material-reading-navigation/after/390-VUE-04.png)保留原来的 React 资料，同时显示 Vue 方向和补学入口。复核视口未见页面级横向溢出。

[桌面模块往返](evidence/material-reading-navigation/modules/1440.json)与[窄屏模块往返](evidence/material-reading-navigation/modules/390.json)记录地址、视口和版本。保留部分操作截图，包括[静态补读](evidence/material-reading-navigation/modules/390-static-REACT-01.png)、[返回 Vue 入口](evidence/material-reading-navigation/modules/390-return-VUE-01.png)、[长行复制](evidence/material-reading-navigation/modules/390-code.png)、[依赖图](evidence/material-reading-navigation/modules/1440-diagram.png)和[练习](evidence/material-reading-navigation/modules/390-practice.png)。从两个框架查阅 JS-06 后进度仍为 31%，整篇读到底超过 80%。复制内容与代码框逐字一致。回归使用助手移到工具栏后的构建，最后的分组条定位调整用独立生产构建重跑导航专项。

只验证了 Chrome 桌面和模拟窄视口，未覆盖其他浏览器、实体触屏设备或真实学习效果。远程地址的可访问性检查没有核验远程正文。本次只调整站内编排，未引入新的技术结论。

[Playwright 逐项记录](evidence/material-reading-navigation/playwright.txt)依次包含基线取证 2 项、同库比较和导航 9 项、等待助手关闭动画后重新取证与目录故障 3 项，以及 41 项回归。回归覆盖 assistant、async-pilot、b01-materials、core-route、framework-entry、framework-route、js06-contract、knowledge-graph。导航用例按未选方向重新取证，避免其他测试的焦点影响截图。首轮测试曾把 WEB-01 的 JS-01 补学链接计为第二条课程后续，后改为单独检查讲义链接数量并排除两个框架编号。

## 2026-12-27 共享测试库复验

调度器首次全量运行 114 项通过，12 项失败。第 95–103 项导航检查已在同一用户下滚动到讲义末尾。随后 REACT-03、REACT-04、VUE-02 至 VUE-05 的桌面与窄屏用例均在进入小节前读到 100% 和已完成，预期为 31% 和未完成。[进度服务](../../apps/server/src/services/knowledge-material-progress.service.ts)保留更大的进度和原完成标记，重新提交 31% 无法建立测试起点。

[组件流程](../../apps/web/e2e/component-contract-journey.ts)将原有 JS、WEB 的单篇样本准备方式用于全部参与该流程的讲义。仅在 globalSetup 创建的隔离库内按 guide 和 anchor 清理当前样本，再通过原接口写入 31%。保留进入前的精确断言、小节查阅前后整条记录比较及历史练习和挑战检查。未调整产品的进度写入或重置规则。

在 `apps/web` 执行下列命令。项目指定的 pnpm 版本未能自动启动，直接调用本地 Playwright。沙箱内 Chrome 启动即退出，获准在沙箱外复跑，沿用项目配置、独立数据库与测试端口。

```sh
node node_modules/@playwright/test/cli.js test material-navigation.spec.ts 'react0[34]-contract.spec.ts' 'vue0[2345]-contract.spec.ts' web01-contract.spec.ts js01-contract.spec.ts js03-contract.spec.ts
```

[同库串行结果](evidence/material-reading-navigation/shared-db-retest.txt)共 29 项通过，耗时 9.8 分钟。第 7–15 项导航后紧接第 16–27 项原失败流程。另复跑目录压缩测试 3 项及生产构建预算检查，均通过。本次修复只改测试准备和验证记录，未重跑其余 97 项端到端用例。
