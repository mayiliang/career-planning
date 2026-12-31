# JS-07 异步选读验证 · #39

2026-12-31（Asia/Shanghai），基线 `3e60415`。运行环境为 Node v22.14.0、pnpm 12.10.1 和 Chrome 159.0.8154.113。技术来源与旧题覆盖见[实验合同](js-07-async-reading-contract.md)。

## 前后页面

改造前直接打开已有锚点。JS-05 首屏为可取消计时器，后面直接进入任务组。JS-07 分页首屏为立即兑现的两页，取消首屏为交甲后检查信号。改造后保留原例，分页首屏增加每次推进的解释和补读入口，取消首屏区分两项之间与正在等待。下面各记录含实际 URL、滚动位置、视口、浏览器与进度请求。三个锚点均获得焦点，未观察到进度写入。

| 视口 | 改造前 | 改造后 |
| --- | --- | --- |
| 1440 × 1000 | [记录](evidence/js-07-async/before-1440.json) · [等待](evidence/js-07-async/before-1440wait.png) · [分页](evidence/js-07-async/before-1440pages.png) · [取消](evidence/js-07-async/before-1440cancel.png) | [记录](evidence/js-07-async/after-1440.json) · [等待](evidence/js-07-async/after-1440wait.png) · [分页](evidence/js-07-async/after-1440pages.png) · [取消](evidence/js-07-async/after-1440cancel.png) |
| 390 × 844 | [记录](evidence/js-07-async/before-390.json) · [等待](evidence/js-07-async/before-390wait.png) · [分页](evidence/js-07-async/before-390pages.png) · [取消](evidence/js-07-async/before-390cancel.png) | [记录](evidence/js-07-async/after-390.json) · [等待](evidence/js-07-async/after-390wait.png) · [分页](evidence/js-07-async/after-390pages.png) · [取消](evidence/js-07-async/after-390cancel.png) |

[桌面入口](evidence/js-07-async/entry-1440.png)与[窄屏入口](evidence/js-07-async/entry-390.png)都位于计时器解释之后。键盘从 JS-05 到分页、取消，再回查可取消等待，刷新后逐层返回，浏览器前进再后退，核对每层 URL、原链接焦点和滚动位置。见[桌面链路](evidence/js-07-async/js-05-1440.json)、[窄屏链路](evidence/js-07-async/js-05-390.json)。JS-01 经同步清理进入分页，执行同样的检查，见[桌面](evidence/js-07-async/js-01-1440.json)、[窄屏](evidence/js-07-async/js-01-390.json)。

窄屏隐藏桌面目录栏，首次用桌面侧栏可见性作断言失败。改查两端的“从头阅读本篇”按钮与查阅提示，桌面另验侧栏。随后发现三列表宽于正文，合并后[桌面表](evidence/js-07-async/table-1440.png)和[窄屏表](evidence/js-07-async/table-390.png)均无需横滚。复制后逐字比较剪贴板和代码块，窄屏实际横滚再归零，见[桌面复制](evidence/js-07-async/copy-1440.png)和[窄屏复制](evidence/js-07-async/copy-390.png)。截图中未见助手遮住当前标题、表格或复制入口。没有修改阅读器。

## 实验、考核和存储

- [正文行为脚本](../../scripts/verify-js07-examples.mjs)按 ID 提取代码，独立检查请求页、交付页、关闭通知、错误及清理时序。Node 通过 `getEventListeners` 对照真实监听。第二页等待时漏传、响应、排队三组的工作数分别为 1、1、1，停止后为 1、0、1。归还前工作、可用名额和监听均为 0，归还后池中恰有原名额。只去掉移除监听的调用、保留计数自减，读错路径仍能检出泄漏。
- [站内 Worker 两轮](evidence/js-07-async/worker.json)在练习区执行从 Markdown 读取的 JS-07 原例与新增示例，核对每行实际输出。漏传导致第二页继续交付，去掉提交判断触发“迟到写入”，重复入池触发“资源不符”。修复后重跑通过。执行前后比较知识点、偏好、掌握和进度表。异步实验没有网络或定时器。
- [考核对照](evidence/js-07-async/assessments.json)记录改造前后真实导入后生成的 M1、M4 各五题和模拟评分请求、练习请求的摘要与节选。归一化随机 UUID 后三组完整内容一致。JS-05 的题目按合同本地生成，生成期间 fetch 调用为零。首考任务仍用原五项协议，复测指令要求变式且不重做首考。原评分 rubric 同时保留首考和复测文字，阶段区别由题目和指令表达，并非物理裁掉另一阶段的合同。未改变这一既有边界。模拟响应只验证请求构造。
- async-v2 的 14 节共用 17,549 / 24,000 预算。JS-05 没有单独发布的多文件夹具清单，证据中按代码块计算 SHA-256，包含 `js05-abortable-wait`。改写测试库当前题源后重评，请求仍与创建时一致。没有 JS-07 实验进入要求。
- [服务端测试](../../apps/server/src/services/async-pilot.test.ts)在工作副本 tmp/tests 分库导入。保留 JS-01、JS-05、JS-07 三篇 27%、48%、95% 的记录和旧 JS-04 记录。加入 JS-07 暂缓、两版笔记、方向修订号 7 及旧路线选择，连续两次导入逐行比较 15 张表，含 223 个知识点、403 条关系、挑战和评分，计数见考核对照。讲义正文按文件读取，知识库导入源和稳定 ID 均未变，无需迁移。
- [路线回归](../../apps/server/src/services/learning/route-contract.test.ts)覆盖共同基础、JS-05 直接后继 JS-06、两个框架入口及 JS-07 未学、暂缓、已学时的个人建议。JS-07 保持未审，未发布新考核。

## 复现和构建

默认 pnpm 启动器自动切换版本失败，使用工作副本相邻的调度器 bin 中的 pnpm 12.10.1。测试与运行数据只用工作副本 tmp 下的隔离目录，关闭真实配置与自动备份，模型仅用模拟响应。Chrome 在沙箱中启动收到 SIGABRT，获准后在沙箱外使用同一工作副本。Playwright 沿用项目 globalSetup 的隔离服务和清理逻辑，临时配置复用 Vite 生产预览，端口 42730/42731、42930/42931，分库串行运行各批用例。可在 apps/web 使用项目默认配置执行 `node node_modules/@playwright/test/cli.js test async-iteration async-navigation async-pilot b01-materials iteration-reading material-navigation proxy-reading reading-hints`。

- [稳定性清单](evidence/js-07-async/stability.json)按 `git show 3e60415:路径` 与当前正文对比，三篇原二至四级标题全部保留，原 49 段带 ID 的代码逐段相同。JS-07 新增 3 段，20 段均在站内执行两轮。
- `pnpm content:check` 通过 14 项、1,672 个概念入口、396 个通用示例、正文行为和发音检查。`pnpm content:links` 核对本地链接 1,679 个，失效 0。远程唯一地址 953 个，949 个可访问，1 个限流或鉴权，4 个网信办地址未确认，无明确 404/410。
- `pnpm lint` 及模块边界通过。`pnpm test` 通过解析器 18、共享 21、服务端 348、前端 54，共 441 项。
- `pnpm build` 通过，保留 Vite 大分块提示。[生产清单](evidence/js-07-async/build.json)按 manifest 递归统计首屏静态依赖，JS 281,586 字节，CSS 31,142 字节。86 个 JS 共 8,387,298 字节，距 8 MiB 还有 1,310 字节，与 #38 相同。讲义页和 TypeScript 编译器均在首屏静态依赖之外，全部 JS 不含清单所列新增实验特征串。
- [Playwright 与命令摘录](evidence/js-07-async/checks.txt)记录实际批次。新增直达和链路 6 项通过，补入口截图并在截图前复位代码横滚后复跑 JS-05 两项通过。其余 50 项首次 49 项通过。六入口用例在生产构建重写共用预览目录期间，访问 JS-01 收到 HTTP 404。构建完成后在独立预览库原样复跑通过。共 56 个不同用例分批通过，含 #38 短文分别判断和迟到保存回归。
- [进度记录](evidence/js-07-async/progress.json)覆盖六入口 × 无记录、42%、95% 三组。JS-05 进入分页后用目录切到取消，再刷新、返回。18 组前后记录逐行一致，ID、完成时间等字段保留，均未写 JS-07 整篇进度。主动从头阅读再滚到底，观察到一次 100% 保存。

以上为内存实验、桌面 Chrome 与模拟窄屏、隔离 SQLite 和模拟模型请求。未验证真机、其他浏览器、真实网络取消、真实模型评分质量或学习效果，未跑全站端到端套件。
