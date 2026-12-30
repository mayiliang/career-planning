# JS-07 同步选读验证

2026-12-29（Asia/Shanghai），从 `auto_coding` 的 `10508b5` 开始。使用 Node 22.14.0、pnpm 12.10.1、Playwright 1.63.0、Chrome 159.0.8154.113。默认 pnpm 启动器切换失败，使用工作副本 tmp 下的启动脚本调用本机同版本 pnpm.mjs。无依赖升级。[选读约定](js-07-iteration-reading-contract.md)记录技术来源、旧题对应范围和限制。

## 从原课程出发

改前先从整篇页面滚到真实链接，用 Enter 打开。四组均聚焦对应的三级标题，显示小节提示，地址含标题片段。等待 900 毫秒后截图。原资源入口第一屏已经出现生成器、yield、try/finally，原迭代器入口先介绍 next、value、done 和 Symbol.iterator，接着只给独立游标。新入口分别从订阅归还和两人共用一本书开始。以下图片同尺寸对照，旁边的 JSON 记录地址、进度请求及浏览器版本。

|来源和视口|改前|改后|返回原课|
|---|---|---|---|
|JS-01，1440×1000|[首屏](evidence/js-07-iteration/before-js-01-1440.png) · [请求](evidence/js-07-iteration/before-js-01-1440.json)|[首屏](evidence/js-07-iteration/after-js-01-1440.png) · [请求](evidence/js-07-iteration/after-js-01-1440.json)|[焦点](evidence/js-07-iteration/after-js-01-1440-return.png)|
|JS-01，390×844|[首屏](evidence/js-07-iteration/before-js-01-390.png) · [请求](evidence/js-07-iteration/before-js-01-390.json)|[首屏](evidence/js-07-iteration/after-js-01-390.png) · [请求](evidence/js-07-iteration/after-js-01-390.json)|[焦点](evidence/js-07-iteration/after-js-01-390-return.png)|
|JS-03，1440×1000|[首屏](evidence/js-07-iteration/before-js-03-1440.png) · [请求](evidence/js-07-iteration/before-js-03-1440.json)|[首屏](evidence/js-07-iteration/after-js-03-1440.png) · [请求](evidence/js-07-iteration/after-js-03-1440.json)|[焦点](evidence/js-07-iteration/after-js-03-1440-return.png)|
|JS-03，390×844|[首屏](evidence/js-07-iteration/before-js-03-390.png) · [请求](evidence/js-07-iteration/before-js-03-390.json)|[首屏](evidence/js-07-iteration/after-js-03-390.png) · [请求](evidence/js-07-iteration/after-js-03-390.json)|[焦点](evidence/js-07-iteration/after-js-03-390-return.png)|

[专项用例](../../apps/web/e2e/iteration-reading.spec.ts)继续进入[生成器](evidence/js-07-iteration/after-js-01-390-detail.png)或 [JS-01 独立状态](evidence/js-07-iteration/after-js-03-390-detail.png)。刷新后核对标题可见且获焦，用文末按钮退两层，浏览器前进后再后退。每次核对原链接可见、获焦和纵坐标误差小于 5 像素。两轮的来源课写入相同，JS-01 分别为 58% 和 59%，JS-03 桌面为 100%，随后窄屏没有新写入。没有 JS-07 进度请求。

核对目录中的分页小标题，检查[桌面](evidence/js-07-iteration/after-js-01-1440-table.png)和[窄屏](evidence/js-07-iteration/after-js-01-390-table.png)的两列表格未横向溢出。[窄屏代码](evidence/js-07-iteration/after-js-01-390-copy.png)可以独立横滚，剪贴板与代码全文一致。首屏和表格未见助手遮挡，另由代理回归在两个视口开关助手并检查回焦和面板移除。

## 实验与故障

改前从 Markdown 提取 12 个同步示例，逐行比对[Node 结果](evidence/js-07-iteration/original.json)。保留提取的源码供后续的[原版 Worker 对照](evidence/js-07-iteration/original-worker.json)使用。新版共 15 个同步示例，含未改动的代理三例。[站内 Worker 结果](evidence/js-07-iteration/worker.json)来自隔离 JS-02 练习编辑器，不提交答卷。每版各两轮，去掉执行耗时后输出一致。新版另在每轮先注入预取错误，再恢复运行。核对执行前后的知识点、偏好、掌握事件、阅读进度整表。

[行为测试](../../scripts/verify-js07-examples.mjs)独立于正文输出注释核对事件顺序，随 `materials:check` 执行。共享游标为 2、3、4、完，独立为 2、2、3、3。耗尽后复用得到 0 条，重新创建后又取得两页。正常耗尽没有 return，处理错误与 break 各触发一次，手动两次请求只归还一次，直接注入 stop 没有 return。除正常耗尽外，这四种生成器路径均只取第一页。预取多出“取2”，消费相同，页码断言报错。第二页读取错误由手写 next 抛出，循环未补调 return。漏归还、重复归还分别留下 0、2 个名额，修复后均为 1。故障和修复都检查了资源状态，错误沿原对象传出。完整对照见[六条路径](js-07-iteration-reading-contract.md#如何判读分页日志)。

## 同篇与跨课进度

[进度用例](../../apps/web/e2e/proxy-reading.spec.ts)在 1440×1000 下先从整篇滚到正文链接并等待保存。原来两条代理链接位于 79%，加长后两处均为 85%。旧断言在点击前就收到“阅读超过 80%，已自动标记为看完”。保留两个落点的请求和 SQLite 整行比较，再用前半篇两个入口验证未完成时的同篇查阅。没有更改阅读器或保存阈值。

- [生成器](evidence/js-07-iteration/same-generator.json)和[分页](evidence/js-07-iteration/same-pages.json)在跳转、浏览器后退前进、滚到底、刷新再到底、文末返回时分别保持 28% 和 13%，完成时间为空。回到整篇滚到底才保存 100%。
- [Reflect](evidence/js-07-iteration/same-reflect.json)和[不变量](evidence/js-07-iteration/same-invariant.json)在相同步骤及最终整篇到底均保留 85% 和原完成时间。每步等待 800 毫秒，超过 650 毫秒的保存窗口。
- [跨课对照](evidence/js-07-iteration/progress.json)覆盖 JS-01 清理、JS-03 游标和原有三个代理入口，各测无记录、42%、已完成 95%。逐一滚到底、切目录、刷新、返回，未见 JS-07 写入，前后完整行相等。无来源直达后主动选择从头阅读，滚到底保存 100%。同时比较知识点、关系、笔记、偏好、旧路线、练习、挑战、评分、掌握与打卡等表。

## 考核、导入与推荐

[合同套件](../../apps/server/test/react-component-contract-suite.ts)在改前和改后用 JS01_EVIDENCE_DIR、JS03_EVIDENCE_DIR 分目录捕获导入后的练习验证请求、M1 至 M4 创建参数与本地生成的五题、评分和重评请求及旧题重评。使用模拟响应，无付费模型请求。[对比摘要与节选](evidence/js-07-iteration/assessments.json)不含请求头。逐项比较时统一随机 UUID，剔除独立场次元数据，归一 JS-01 选读提示及其派生的 contentDigest，保留两版原摘要供核对。

JS-01 保留 js01-binding-v1 和 13,998 字符。清理小节的提示文字变更，js01-cleanup 及其他代码摘要均未变。JS-03 保留 js03-graph-v1 和 18,931 字符，选读句在选节外。各阶段题目、交付项、否决项和重评依据一致，首考与复测材料隔离。历史挑战继续按创建快照评分，缺少快照的旧题沿用原题源，无法补回当时未保存的正文。

隔离 SQLite 中为每门来源课模拟一条旧知识点和两类旧练习，保留 JS-07 已看完样本。首次导入更新一个点，重复导入跳过全部 223 点。逐行比较 223 个点的稳定标识、旧分组、学习状态、暂缓、焦点等字段和 403 条含来源的关系，以及两版笔记、进度、方向修订号、旧路线、练习、挑战、评分、掌握和打卡。失败回滚和 quick_check 通过。无需迁移。

[路线合同](../../apps/server/src/services/learning/route-contract.test.ts)核对 framework-foundation-v3、共同基础、两个框架入口和已审及考核范围。JS-07 未学、暂缓、已学时，两个方向分别保持原入口和个人推荐，VUE-02 仍仅直接依赖 VUE-01。

## 检查与复现

[分批检查记录](evidence/js-07-iteration/checks.txt)摘录实际命令输出。服务测试由项目 setup 在工作副本 tmp/tests 下按进程和 worker 分库，合同套件另用 tmp 下的临时目录。浏览器使用 tmp/e2e 的独立 DATA_DIR，关闭自动备份和真实配置，清空模型密钥。没有访问个人数据库。

- `pnpm content:check` 通过 14 项内容测试、1,672 个概念入口、393 个通用示例和发音检查。原 16 个二至三级标题与 14 个示例 ID 都在，新增 3 个四级标题和 3 个独立示例。`pnpm content:links` 核对 1,669 个本地链接，无失效。953 个远程地址中可访问 950 个，3 个网络未确认，未发现 404 或 410。
- `pnpm lint` 及模块边界检查通过。`pnpm test` 通过解析器 18、共享 14、服务端 343、前端 54，合计 429 项。两门来源课合同共 14 项、路线合同 28 项均有独立复跑。
- 在 apps/web 用 `caffeinate -i node node_modules/@playwright/test/cli.js test b01-materials js01-contract js03-contract proxy-reading material-navigation reading-hints` 跑受影响用例，端口 42730/42731。该批启动时仍是旧进度断言，运行过程中调整了同篇样本。29 项通过，Reflect 一项在整篇保存时失败。另一次新旧示例对照中，两条旧代理断言均复现同一问题。
- 使用工作副本 tmp 中的 Playwright 配置，复用 Vite 生产预览，按项目 globalSetup 启动独立的 42950/42951 服务，略过重复构建。先复跑 4 条同篇用例，全部通过。最后直接运行仓库的 `iteration-reading` 和 `proxy-reading`，用 `-g "同步选读|同步讲义|整篇 JS-07|五个入口"` 选取 10 项，全部通过。跨课 15 组另有一次通过记录。没有重跑全站端到端套件。

桌面补充截图包括[生成器落点](evidence/js-07-iteration/after-js-01-1440-detail.png)、[独立状态落点](evidence/js-07-iteration/after-js-03-1440-detail.png)和[代码复制](evidence/js-07-iteration/after-js-01-1440-copy.png)。本轮实际执行了内存示例和浏览器交互。窄屏使用桌面 Chrome 模拟，未验证真机、其他浏览器、真实网络取消、真实模型打分或学习效果。

## 生产构建

`pnpm build` 通过，保留 Vite 大分块提示和原预算。[产物清单](evidence/js-07-iteration/build.json)按 Vite manifest 递归汇总入口静态依赖。首屏 JS 281,586 字节、CSS 31,142 字节。86 个 JS 共 8,386,556 字节，比 #33 的 8,386,602 字节少 46 字节，离 8 MiB 上限还有 2,052 字节。讲义页面和 TypeScript 编译器都在首屏静态依赖之外，全部 JS 中未找到清单列出的三个分页与游标示例特征串。

## 2026-12-30 调度复验与启动修复

调度器第一次复验的包构建、内容检查、链接检查、静态检查、单测和生产构建均退出 0。该次链接检查有多处网络请求未确认，前述 950 个可访问地址是开发批次的结果。全站 Playwright 在 globalSetup 阶段停止，尚未执行页面用例。后端日志已显示监听，最后一次探测仍是连接拒绝。25 次探测用了 938,772 毫秒，系统时钟也前进了 938,769 毫秒。仅凭日志无法确认暂停原因。

原循环在下一轮开始前检查期限，长时间暂停后可能直接报告旧错误。[启动探测](../../apps/web/e2e/global-setup.ts)现在保留 60 秒预算，到期后检查子进程状态，只补一次限时 1 秒的 HTTP 请求。仍需成功响应才放行，失败保留最新错误和服务日志。[回归测试](../../apps/web/scripts/e2e-readiness.test.mjs)分别模拟系统时钟单独前跳、两种时钟同时跨过期限、服务持续失败和子进程提前退出。没有让设备实际休眠。

4 项启动回归与 JS-07 正文行为脚本通过。pnpm 启动器切换失败后直接调用仓库 Playwright CLI。首次前后端均就绪，但 Chrome 在沙箱内启动时收到 SIGABRT。经授权在沙箱外用默认 globalSetup 重新构建并启动隔离服务，JS-01 桌面选读、补读、刷新与返回用例通过。[复验记录](evidence/js-07-iteration/checks.txt)末尾列出服务就绪时间及命令。此次只复跑启动相关用例，未复跑全站浏览器套件。
