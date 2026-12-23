# 核心路线展示验证

2026-12-23（Asia/Shanghai），工作副本 `auto_coding`，基线 `e303e9a`。对应[展示合同](core-route-presentation-contract.md)。本轮验证页面行为、教学映射与数据兼容，未开展学习者访谈、理解度测量或长期学习效果研究。

## 入口复核

| 位置 | 修改与兼容理由 |
|---|---|
| CommandPalette.vue | ROUTE、核心路线、学习路线均命中 /plan。删除求职优先和先学框架的描述，保留独立的求职支线与知识点搜索。 |
| KnowledgePage.vue | 清单用于查找资料。和命令面板一样，只有存在 planWeek 才显示旧分组。能力层筛选继续按独立的 capabilityLayer 展示。 |
| SettingsPage.vue | 移除固定核心批次数，说明旧分组与推荐用途。保留导入、备份与重置说明。 |
| CalendarPage.vue、CapabilityList.vue、PersonalLearningRoute.vue | 结构与建议可分区定位。每个已审点均有目标、名称、状态、考核发布说明和详情链接。原分组保留 B 编号、搜索、折叠和逐点访问，删去全局进度环与推测的当前批次。详情和讲义内的 FrameworkEntry 保留补学返回。 |

定向检查上述入口的“求职优先”“先 React/Vue”“核心批次”“专项路线”“当前批次”“旧分组阅读进度”。未替换站内求职业务、历史文档或材料目录的独立称谓。

## 隔离与记录

Playwright 使用工作副本 `tmp/e2e/career-atlas-e2e-*` 下的独立 DATA_DIR，后端 42730、生产预览 42731。NODE_ENV=test，CAREER_ATLAS_ENV_FILE 和模型密钥为空，AUTO_BACKUP=false。没有接入个人数据库或付费模型。初次在沙箱内启动 Chrome 收到 SIGABRT，获准在沙箱外使用相同隔离设置运行。常规入口在启动前构建，复测使用工作副本临时配置复用已构建的生产页面，保留相同服务、隔离建库、回收和单工作进程逻辑。

- [各状态与逐表行数](evidence/core-route-presentation/states.json)由 core-route.spec.ts 在临时 SQLite 中产生。以本次改造前格式插入非空记录，浏览前后逐字段比较知识点含 ID、编号、焦点、暂缓和等级，另比对旧选择、原笔记与版本、练习、挑战、掌握事件、打卡及关联点、阅读记录。打开详情不改变上述数据或偏好。显式保存 NONE 后同样比较，偏好变为 NONE 且修订号增加一。没有数据库结构变更或需要迁移的标识。
- 未选方向时提示选择。NONE 从 JS-01 开始，完成后为 JS-03。相同进度下 React 补 JS-03，Vue 补 WEB-01。Vue 偏好不覆盖正在学的 REACT-03。暂缓 WEB-01 得到 PAUSED_PREREQUISITE，临时改名模拟目录缺失得到 DATA_GAP，恢复编号并完成 Vue 链后无下一步。逐次对照实际 GET /api/v1/learning/route。另测目录请求失败、空列表、路线请求失败及分别重试，状态缺失时允许按编号查阅。
- 无焦点的新用户选择 Vue，B01 的 JS-01 未开始，建议为 WEB-01，旧分组没有焦点标记。存在显式焦点时用详情 API 的组号对照唯一标记。搜索会过滤其他组，返回旧组时恢复原搜索与展开状态。
- [全量旧组号对照](evidence/core-route-presentation/groups.json)按 code 比较 legacy-route-map.ts 的 week 和 materials/b*.json 的 batch。此版本两侧各 149 项，没有真实同编号异组样本。故在浏览器拦截列表响应，仅把 VUE-02 的 planWeek 改成 31，从旧 B31 进入详情后仍打开原 vue-02-ref-reactive-computed-boundaries.md/vue-02，阅读器显示材料 B04。此为故障注入，没有改写原目录。
- framework-entry.spec.ts 与 async-pilot.spec.ts 分别验证按小节进入和正常阅读。小节定位、目录跳转不增加整篇进度，正常滚动过阈值才记为读完，学习状态、掌握和焦点不随查阅改变。检查正文、复制代码、窄屏代码横滚和外链属性。旧分组只显示学习状态和掌握等级。

## 检查记录

- pnpm content:check 通过。pnpm content:links 核对 1,632 个本地链接，失效 0。951 个远程地址中 925 个可访问，26 个因网络无法确认，无明确 404 或 410。[未确认清单](evidence/core-route-presentation/links.txt)。
- pnpm test 共 398 项通过，覆盖共享合同、依赖无环、目录完整性、偏好协议、导入兼容与新增展示测试。node --experimental-strip-types --test apps/web/scripts/compact-learning-catalog.test.mjs 的 3 项均通过，包括发音清单的完整往返。
- pnpm lint 和 pnpm build 通过。[检查摘要](evidence/core-route-presentation/checks.txt)保留预算输出。首屏 JS 273.6 KiB、CSS 30.0 KiB。总 JS 按 dist/assets 下全部 .js 文件字节数求和为 8,386,264，距离 8 MiB 仅余 2,344 字节。Vite 仍提示部分分块超过 500 kB，现有预算与源码映射检查均保留。

## 实际页面与键盘路径

Chrome 159.0.8154.113，地址以 http://127.0.0.1:42731 为根。分别核对[桌面 1440 × 1000](evidence/core-route-presentation/1440.json)和[窄屏 390 × 844](evidence/core-route-presentation/390.json)。使用桌面 Chrome 改变视口，未使用手机真机。按 Esc 后确认焦点返回快速查找按钮，等弹层退出后 Ctrl+K 再打开，输入“学习路线”并回车。核对全部已审节点与展开项，再从 VUE-02 进入详情和“逐个复现四种筛选故障”。用目录回到同一小节，后退两次检查原链接在视口中、获得焦点、依赖仍展开。搜索 JS-01，展开 B01 进入详情，返回后确认旧分组按钮获得焦点，再收起并用命令面板打开 VUE-11。

| 检查点 | 桌面 | 窄屏 |
|---|---|---|
| 选择 Vue 后的建议及分区入口 | [首屏](evidence/core-route-presentation/1440-plan.png) | [首屏](evidence/core-route-presentation/390-plan.png) |
| Vue 入口、长标题与键盘焦点 | [直接前置](evidence/core-route-presentation/1440-relationship.png) | [直接前置](evidence/core-route-presentation/390-relationship.png) |
| 详情与讲义定位 | [详情](evidence/core-route-presentation/1440-detail.png) · [正文](evidence/core-route-presentation/1440-section.png) | [详情](evidence/core-route-presentation/390-detail.png) · [正文与代码](evidence/core-route-presentation/390-section.png) |
| 筛选流程图 | [完整图示](evidence/core-route-presentation/1440-diagram.png) | [左侧](evidence/core-route-presentation/390-diagram.png) · [横滚至右侧](evidence/core-route-presentation/390-diagram-right.png) |
| 筛选与旧编号 | [B01](evidence/core-route-presentation/1440-legacy.png) | [B01](evidence/core-route-presentation/390-legacy.png) |

截图位置均检查文档宽度不超过视口。首次键盘回归发现同一编号在结构与旧分组各出现一次，后退误聚焦结构链接。现按来源区域匹配入口，浏览状态只留在当前历史条目。另修正测试选择器，将命令结果限制在列表框内，避免混入知识清单原生筛选项。隔离样本使用有效时间戳并在测试结束清理，以免影响后续笔记中心检查。

[受影响的 Playwright 回归](evidence/core-route-presentation/browser.txt)共 22 项通过。选择 async-pilot、core-route、framework-entry、framework-route 全部用例，另选 experience 的旧组、知识清单与笔记、设置、跨页归顶及窄屏用例，ui-polish 的命令键盘用例。未运行全站全部端到端测试。另见[小节与正常阅读分开验证后的完成页](evidence/core-route-presentation/js05-reading-complete-desktop.png)和[窄屏代码](evidence/core-route-presentation/VUE-01-mobile-code.png)。

补充窄屏图示横滚断言与旧分组详情地址后，重跑 core-route.spec.ts，4 项全部通过。流程图可在自身容器中滚到右侧，页面宽度保持不变。

## 调度器超时复核

2026-12-23 18:59（Asia/Shanghai），核对首次交付的 `check-3.log`。服务端 318 项中 4 项触发 5 秒超时。应用组装耗时 1,026,542 ms，JS-03、REACT-04、VUE-02 的重复导入与回滚用例耗时 947,358 至 948,164 ms。同轮通过的 Vue 组件评分用例也出现约 947 秒的耗时。日志没有断言不符或 SQLite 错误，无法仅凭计时确定停顿原因。

继续使用工作副本的 pnpm 12.10.1 和按进程、工作线程隔离的 `tmp/tests/server-*` 数据库，禁用配置加载、备份和真实模型。先单独运行上述四个文件，20 项通过，原失败用例分别耗时 445、451、580、596 ms。随后按调度器原命令运行 `pnpm test`，四个包合计 398 项通过，服务端 318 项用时 27.04 秒。[两次复跑摘要](evidence/core-route-presentation/recheck.txt)保留命令与计时。未复现超时，保留原测试时限、并发配置及所有断言。本次复核只补充验证记录，构建与浏览器结果沿用同一份源码的前述记录。

## 串行运行时保留已有阅读进度

2026-12-23 19:23（Asia/Shanghai），调度器第二轮的构建、内容检查、静态检查与单测通过。全站 Playwright 通过 103 项，唯一失败发生在准备 JS-03 样本时。单工作进程共用临时库，[重置学习状态](../../apps/server/src/services/import.service.ts)保留阅读进度，直接插入相同 guide 和 anchor 触发[联合唯一索引](../../apps/server/src/db/schema.ts)。

[路线用例](../../apps/web/e2e/core-route.spec.ts)现在先按讲义路径和锚点查询，已有记录逐字段复用，缺失时才创建 45% 的测试记录。保留原有十张表的快照比较，并检查清理后的 JS-03 记录与准备前一致。未修改生产逻辑、数据库约束或重置行为。

在 apps/web 下使用本地 Playwright CLI、此前的临时预览配置和第二轮构建产物，每次独立建库。沙箱内 Chrome 启动失败后，获准在沙箱外运行以下两组。修复后未重跑全站 104 项。

- `node node_modules/@playwright/test/cli.js test -c ../../tmp/26.config.ts core-route.spec.ts -g SQLite` 通过 1 项，耗时 21.3 秒。[单独运行](evidence/core-route-presentation/states.json)的 reusedReadingProgress 为 false，比较 1 条阅读记录。
- `node node_modules/@playwright/test/cli.js test -c ../../tmp/26.config.ts b01-materials.spec.ts core-route.spec.ts` 串行通过 8 项，耗时 1.1 分钟。[在 B01 后运行](evidence/core-route-presentation/states-after-b01.json)的 reusedReadingProgress 为 true，比较 2 条阅读记录。两次的九组路线结果一致。
