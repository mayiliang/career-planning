# JS-07 代理选读验证

2026-12-28（Asia/Shanghai），基线 `d20e7d0`。技术来源与最小阅读范围见[选读约定](js-07-proxy-reading-contract.md)。使用 Node 22.14.0、pnpm 12.10.1、Playwright 1.63.0 和 Chrome 159.0.8154.113。系统 pnpm 启动器没有正确切换版本，改用本机已安装的 12.10.1 入口。未安装或升级项目依赖。

## 点击、阅读与返回

原始 [1440×1000](evidence/js-07-proxy/before-1440.png) 和 [390×844](evidence/js-07-proxy/before-390.png) 都落在 `/knowledge/materials/js-07-iteration-metaprogramming-resources.md/js-07`，不含片段，也没有小节提示。点击后观察 900 毫秒，[桌面请求](evidence/js-07-proxy/before-1440.json)和[窄屏请求](evidence/js-07-proxy/before-390.json)仅见 VUE-02 分别保存 15% 和 16%。没有据此判定旧版已误写 JS-07。

[新桌面入口](evidence/js-07-proxy/after-1440.png)和[新窄屏入口](evidence/js-07-proxy/after-390.png)聚焦 Proxy 标题。保留上方生成器正文和目录。对照表初版第三列超出窄屏，合并后[两列均可见](evidence/js-07-proxy/paths-390.png)。[复制代码](evidence/js-07-proxy/copy-390.png)核对剪贴板全文和代码块横向滚动。助手开关后检查面板消失和启动按钮回焦。使用桌面 Chrome 调整视口，没有真机测试。

[桌面路径](evidence/js-07-proxy/after-1440.json)和[窄屏路径](evidence/js-07-proxy/after-390.json)记录来源链接、地址、滚动坐标与进度请求。键盘从 VUE-02 经 Proxy、[Reflect](evidence/js-07-proxy/reflect-390.png) 到 [JS-02 getter](evidence/js-07-proxy/getter-390.png)，按文末按钮逐层回到[接收对象说明](evidence/js-07-proxy/return-2-390.png)、[Proxy 后续](evidence/js-07-proxy/return-1-390.png)和[原课链接](evidence/js-07-proxy/return-0-390.png)。检查链接可见、获焦、纵向误差小于 5 像素。

复测前进时，等待目标正文就绪后两个视口都停在[文末按钮](evidence/js-07-proxy/forward-before.jpg)，原链接在视口之外。修复仅涉及讲义正文链接的历史记录和路由滚动恢复。无记录或找不到原链接时保留原路由行为。修复后[桌面](evidence/js-07-proxy/forward-1440.png)与[窄屏](evidence/js-07-proxy/forward-390.png)前进均恢复原链接焦点和坐标，再后退仍回到 VUE-02。

[九组 SQLite 对照](evidence/js-07-proxy/progress.json)逐一从 VUE-02、JS-03、JS-02 经渲染后的链接打开目标，分别从无记录、42% 和已看完的 95% 起步。滚到底、用目录切换到不变量、刷新再返回，JS-07 无进度写请求，连同完成时间在内的整行记录保持原样。无来源直达时不展示“返回原文位置”。主动从头阅读并滚到底后保存 100%。两种模式都比较了知识点、关系及来源、焦点、方向、练习和历史等表，未改变学习状态。来源整篇正常阅读产生的进度另计。

## 可执行对照

改造前用 Node 从实际 Markdown 提取并执行[原三个示例](evidence/js-07-proxy/original.json)。另将基线三例送入[站内 Worker](evidence/js-07-proxy/original-worker.json)，并按新讲义临时改成通过代理核对写入，观察到额外的 get page，撤销后恢复。改造后由[专项浏览器测试](../../apps/web/e2e/proxy-reading.spec.ts)按同一 ID 提取，在隔离的 JS-02 练习编辑器借用站内 Worker，不提交答卷。对每轮逐行比对，只去掉执行器附加的耗时行。[运行日志](evidence/js-07-proxy/runs.json)另收录两个浏览器模块，唯一替换是把裸导入 vue 指向本地 Vue 3.5.43 的生产 ESM 文件。

- 身份比较为 false。两次读取 1 只有代理触发 get。代理写 2 产生一次 set，原对象写 3 没有记录，代理再读得到 3 并只触发 get。
- getter 中两项身份比较依次为真与假、假与真、真与假，名称依次为子对象、目标对象、子对象。
- 三行分别核对可写、可配置、目标值、拦截函数返回值和最终结果。目标始终为 7，两次锁定读取分别得到 7 和 TypeError，第三行仅放开可写后得到 99。代码在 catch 中核对 instanceof，其他异常重新抛出。
- Vue 代理实验为 false true、第 1 页、第 2 页。绕写实验为 0、1 0、4。普通代理实验没有计算缓存。

## 数据与考核

服务测试在项目 tmp 下使用隔离 SQLite。浏览器端口为 42730/42731、42930/42931、42932/42933 和 42934/42935，各用独立 DATA_DIR，禁用外部配置和自动备份。采用真实导入、本地生成题目和模拟模型响应，不调用付费模型。

[考核请求对比](evidence/js-07-proxy/assessments.json)来自[服务合同套件](../../apps/server/test/react-component-contract-suite.ts)。在修改前后分别设置 JS02_EVIDENCE_DIR、JS03_EVIDENCE_DIR 和 VUE02_EVIDENCE_DIR 指向独立目录，执行三门课的合同测试，各 22 项通过。保留选节、示例清单、[题目和评分请求节选](evidence/js-07-proxy/request-excerpts.json)及请求对比，未保存请求头。比较时去掉场次元数据并统一随机 UUID，逐项核对练习、M1 至 M4、重评及旧题请求。五题生成指令、阶段要求、否决项和示例摘要保持一致。首考与复测仍各用对应示例和评分依据。

| 完整选节 | 版本 | 修改前后字符数 |
| --- | --- | --- |
| JS-02 | js02-receiver-v1 | 17,848 → 17,848 |
| JS-03 | js03-graph-v1 | 18,931 → 18,931 |
| VUE-02 | vue02-filter-v1 | 20,264 → 20,277 |

VUE-02 的 reactive 选节带入新的链接文字及地址。还原该句及其派生的正文摘要、已用字符数后，请求一致。三个实验均未进入来源课作答要求。历史记录按保存的版本重评，缺失快照的旧题仍沿用旧题源，无法补回当时未保存的正文。

各课兼容样本首次导入更新一个模拟旧点，重复导入跳过全部 223 点。比较两版笔记、旧分组、进度、偏好修订号、旧路线、练习、挑战、评分、掌握事件、打卡和焦点，另验证失败回滚。[路线测试](../../apps/server/src/services/learning/route-contract.test.ts)确认 WEB-01 和 VUE-01 已学时，JS-07 未学、暂缓、已学三种状态的完整推荐一致，下一项均为 VUE-02。[图谱](evidence/js-07-proxy/graph.png)单列可选关系，唯一直接前置仍为 VUE-01。未新增已审课程。

## 检查结果与限制

- `pnpm content:check` 通过 14 项内容测试、1,672 个概念入口、390 个通用示例和发音检查。初版漏掉 Proxy、trap 和 metaprogramming 的关键术语标记，已恢复并复跑。最后一次 `pnpm content:links` 检查 1,659 个本地链接，失效 0 个。952 个远程地址中 947 个可访问，5 个网信网地址因网络未确认，未发现 404 或 410。
- `pnpm lint` 和模块边界检查通过。`pnpm test` 通过解析器 18、共享 14、服务端 341、前端 54，合计 427 项。
- [Playwright 分批记录](evidence/js-07-proxy/checks.txt)覆盖 B01、JS-02、JS-03、VUE-02、图谱、讲义导航、阅读提示与代理专项。修复前 31 项中 29 项通过，失败的两项均为浏览器前进。补充图谱通过，两个视口再次复现错位。修复版单独构建到工作副本 tmp，使用同一套隔离服务配置另分端口复跑，代理 4 项及跨课导航和进度 5 项全部通过。额外使用基线 Markdown 的 Worker 探针也通过。未对修复版重跑所有端到端用例。
- 测试仅说明指定输入、浏览器和隔离样本的行为。未验证真机、不同浏览器、跳转途中改变屏幕尺寸、实际模型评分或学习效果。
- `pnpm build` 通过。[正式构建清单](evidence/js-07-proxy/build.json)与修复版预览相符。首屏 JS 281,586 字节（275.0 KiB），CSS 31,142 字节（30.4 KiB）。86 个 JS 共 8,386,633 字节，比基线增加 103 字节，距原 8 MiB 上限还有 1,975 字节。讲义页面与 TypeScript 编译器仍按需加载，未在产物中找到三段实验源码的特征串。保留大分块提示和原有阈值。

## 返工复核 · 从 JS-07 整篇进入同篇小节

2026-12-28（Asia/Shanghai）。在 1440×1000 的 Chrome 159.0.8154.113 中，从无片段地址打开 JS-07，滚到 Proxy 实验下方，等页面确认保存并再等 800 毫秒。两条正文链接都渲染成带片段的站内完整路径。原实现只在加载、点击裸片段或使用目录时切换模式，同篇路径复用实例，导致标题已定位，进度仍按整篇计算。

[阅读器](../../apps/web/src/features/knowledge/KnowledgeMaterialPage.vue)现在从路由片段计算小节模式和返回入口，浏览器前进、后退也使用同一判断。离场实例忽略其他路径的滚动。正文链接继续在导航前保存原链接索引和滚动位置。未改保存阈值、数据库、课程、路线或考核。

[新增用例](../../apps/web/e2e/proxy-reading.spec.ts)在每次检查前等过 650 毫秒的保存窗口，同时比较 PATCH 序列和 SQLite 完整行，包括完成时间与更新时间。复用正式构建预览，临时配置沿用项目的隔离服务启动逻辑，跳过重复构建。基线预览使用 42936/42937，修复版使用 42730/42731，分别创建工作副本 tmp/e2e 下的临时 DATA_DIR，关闭外部配置和自动备份。Chrome 在沙箱内启动失败，后续通过授权在沙箱外运行，使用临时浏览器配置。

在 Vite 加载时用 `git show edd6781:apps/web/src/features/knowledge/KnowledgeMaterialPage.vue` 提供旧组件，生成的阅读器分块仍为 `KnowledgeMaterialPage-wdvyxNa1.js`。从基线 Playwright trace 只提取 [JS-07 的 PATCH 请求体和响应](evidence/js-07-proxy/same-page/before.json)。点击 Reflect 后进度从 79% 升到 82%，点击不变量后从 79% 升到 91%。两次服务端都返回已完成并写入完成时间。不变量用例在随后等待时超时，以上结论取自已经收到的 HTTP 200 响应。

| 真实正文链接 | 修复后落点 | 请求与 SQLite 记录 |
| --- | --- | --- |
| Reflect 的接收对象 | [标题和小节提示](evidence/js-07-proxy/same-page/same-reflect.png) | [完整往返](evidence/js-07-proxy/same-page/same-reflect.json) |
| 代理的不变量 | [标题和小节提示](evidence/js-07-proxy/same-page/same-invariant.png) | [完整往返](evidence/js-07-proxy/same-page/same-invariant.json) |

两例均在 79% 保存后点击。定位、浏览器后退与前进、滚到底、刷新再滚到底、文末返回均无新写入，完成时间保持为空。两次回到无片段地址都恢复了来源链接的焦点与位置。再次以整篇模式滚到底，才提交 100% 并获得完成时间。

本轮 `pnpm content:check`、`pnpm content:links`、`pnpm lint`、`pnpm test`（427 项）和 `pnpm build` 通过。链接检查中 1,659 个本地地址无失效，952 个远程地址中 4 个未确认，未发现 404 或 410。[构建清单](evidence/js-07-proxy/same-page/build.json)记录首屏 JS 281,586 字节、CSS 31,142 字节，86 个 JS 合计 8,386,602 字节，比返工前少 31 字节，原 8 MiB 预算剩余 2,006 字节。讲义与 TypeScript 编译器仍按需加载。

[分批结果](evidence/js-07-proxy/same-page/checks.txt)覆盖 B01、代理专项、选读定位和阅读提示共 17 项。首次 12 项通过，4 项在计时大幅跳变时等待超时，桌面助手关闭后面板计数仍为 1。另一次启动在 16 次探测间累计 785 秒后超时。第二批窄屏逐层返回通过，其余 5 项超时。末批 5 项全部通过，未修改超时阈值或放宽断言。合计 17 项均有通过记录，包括[三门来源课 × 三种阅读状态](evidence/js-07-proxy/same-page/progress.json)。未重跑全站端到端套件，未验证真机或其他浏览器。修复仅防止新的误写，无法区分旧记录中真实阅读和误触产生的完成时间，未回写历史数据。

## 调度器第二次验证后的复核

2026-12-28（Asia/Shanghai），调度器的包构建、内容检查、静态检查、单测与生产构建通过。端到端测试 102 项通过、6 项失败、34 项未运行。代理专项六项在该次运行中均通过，包括两条同篇链接和九组跨课进度对照。

[六份失败轨迹与睡眠时间对照](evidence/js-07-proxy/same-page/scheduler-gaps.csv)取自本次调度器留存的各个 trace.zip。将 test.trace 中的 startTime、endTime、time 去重排序，用首条记录的 wallTime 和 monotonicTime 换算最大相邻空档的本地时间。对照本机 `pmset -g log` 的 Sleep 和实际唤醒记录，六段空档均覆盖系统睡眠，结束时间与唤醒时间相差不到一秒。仅保留时间和事件类型。最短空档也有 439 秒，超过这些用例的等待时限。保留原超时、串行顺序和全部行为断言，未改动调度器。

本地 pnpm 启动器切换版本失败，改在 apps/web 执行 `caffeinate -i node node_modules/@playwright/test/cli.js test --output=../../tmp/issue33-retry-results`。沿用项目 globalSetup 重新构建，使用 42730/42731 和工作副本 tmp/e2e 内独立 DATA_DIR，禁用真实配置和自动备份。未筛选用例，另设输出目录保留失败现场。[完整复跑](evidence/js-07-proxy/same-page/full-recheck.txt)在单个 worker 上耗时 26.5 分钟，142 项一次通过，包含之前失败的 6 项、未运行的 34 项及代理专项 6 项。重新运行 `node apps/web/scripts/check-bundle-budget.mjs` 通过，核对产物总字节数及入口、按需分块文件名与上述构建清单一致。

## 2026-12-29 第三次调度验证后的定向复跑

第三次调度验证有 82 项通过、21 项失败、39 项未运行。沿用上节的时间换算方法，[21 份轨迹的最长空档](evidence/js-07-proxy/same-page/scheduler-third-gaps.csv)为 249.628 至 1,024.640 秒，结束时间与系统唤醒日志相差均小于 0.3 秒。电源日志精度为秒，差值仅用于对齐事件。原始轨迹已在工作副本 `tmp/issue33-recovery/third-failures` 另存并逐份核对 SHA-256，未将原始浏览器数据纳入交付。

以 WEB-01 桌面用例为例，测试运行器在北京时间 07:51:40.946 至 07:59:25.226 间空档 464.280 秒。对应的浏览器 `1-trace.trace` 也有 464.268 秒空档，两份网络轨迹最后一次请求开始时间均早于 07:51:40。系统于 07:59:25 唤醒。该区间没有页面或请求持续活动的证据。

恢复的返工与保存快照一致。第一次尝试在沙箱内启动 Chrome 收到 SIGABRT，未进入页面。随后在沙箱外从 apps/web 执行以下命令，另设证据目录，保留原超时、串行配置和行为断言。

```sh
PROXY_EVIDENCE="$PWD/../../tmp/issue33-recovery/probe" \
CAREER_ATLAS_E2E_EVIDENCE_DIR="$PWD/../../tmp/issue33-recovery/chrome-services" \
caffeinate -i node node_modules/@playwright/test/cli.js test \
  -g 'WEB-01 在 desktop 承接 JS-02|整篇 JS-07 正文选读后恢复进度保存' \
  --output=../../tmp/issue33-recovery/chrome-results --trace=on
```

[本次三项复跑摘要](evidence/js-07-proxy/same-page/recovery-probe.json)记录了真实 Chrome、隔离服务、各步 PATCH 和 SQLite 完成时间。运行期间确认防空闲睡眠断言生效，电源日志未出现睡眠事件。三项一次通过，耗时 1.8 分钟。WEB-01 最大空档降至 1.194 秒，两次创建考核均返回 HTTP 200。两条同篇选读均保持 79% 且无完成时间，回到整篇滚到底后才保存 100%。重新构建后体积检查通过，86 个 JS 共 8,386,602 字节，余量 2,006 字节。

时间对照与定向复跑支持系统睡眠导致超时的判断，无法排除其他间歇性问题。本次未再修改阅读器或课程。此前 142 项通过的记录属于上一次开发复核，本次仅跑上述三项，完整验证由调度器在持续唤醒环境中重新执行。
