# REACT-02 实施验证

本轮续作日期：2026-11-24 至 2026-11-30（Asia/Shanghai）；基线 `9df33321fb99c3fa81ac44fd54d997cda0f9d9cd`，工作分支 `auto_coding`。恢复后基线为 `13f07dbe81494958f1dc407cfdffb588ee3f69f8`，新增提交仅修改 automation 两个文件，产品实现未变。保留此前检查点实现，未提交、推送或部署。最终独立验收由调度器安排。

## 自动检查与组件实测

日志位于 [本轮证据目录](evidence/react-02/final/)，命令及退出状态见 [checks.json](evidence/react-02/final/checks.json)。

- `pnpm content:check`、`pnpm content:links`、`pnpm lint`：退出 0。内容检查包含正文示例输出与 TypeScript 检查；链接检查不等于全部外部正文已阅读。
- `pnpm test`：退出 0；解析器 18、shared 10、服务端 269、前端 51，共 348 项通过。
- 最后增加夹具清单版本/六块摘要的完整性保护后，再运行服务端合同测试 5 项与 lint，均退出 0；缺正文、缺代码块、摘要不符、超预算、空清单和错误版本均不能触达 Provider。
- `pnpm build`：首次错误沿用 `NODE_ENV=test`，打包完成但总 JS 8.08 MiB 超过既有 8 MiB 预算，退出 1。纠正为 `NODE_ENV=production` 后退出 0，首屏 JS 273.2 KiB、CSS 30.0 KiB，总 JS 日志四舍五入为 8.00 MiB，实际通过预算；没有修改预算阈值或依赖。
- `node scripts/verify-react02-examples.mjs`：首次沙箱内 Chrome 启动 SIGABRT/EPERM，保留失败日志；获准重试后类型检查、构建与六变式真实 Chrome 交互全部通过。见 [组件结果](evidence/react-02/final/components/results.json)。单选、双面板、全集错误、删除保存检查、稳定 key、索引 key 分开记录，不以源码关键字代替行为。

运行版本：Node 22.14.0、React/React DOM 19.2.0、TypeScript 5.7.3、Vite 6.4.4；浏览器版本与视口由组件和页面结果文件记录，在线文档版本不代替安装版本。示例服务仅用 42744 端口。当前 pnpm 系统转发入口不能正常启动，本轮通过 `tmp/react02-work/bin/pnpm` 调用已有 pnpm 12.10.1；未安装或升级依赖。

最后的历史原题答案展示修复后，重新执行 lint 和前端单测：均通过，前端 51 项；日志为 `lint-history.txt`、`web-history.txt`。

## 题源与历史记录证据

[完整上下文](evidence/react-02/final/server/context.json)包含 14 个完整机制小节，17,453/24,000 字符，6 块夹具摘要及整体内容摘要。首考与复测均保存创建时题目、通过标准与机制快照；评分和重评在改写当前数据库正文后仍只使用已存快照。

- [首考题目](evidence/react-02/final/server/M1-questions.json)、[复测题目](evidence/react-02/final/server/M4-questions.json)。
- [练习请求](evidence/react-02/final/server/practice-request.json)、[首考评分输入](evidence/react-02/final/server/M1-grading-request.json)、[复测评分输入](evidence/react-02/final/server/M4-grading-request.json)：实际服务边界捕获，含提示词，去除请求头；Provider 为模拟，无付费调用。
- [保护失败结果](evidence/react-02/final/server/guards.json)、[其余六点](evidence/react-02/final/server/pending-six.json)：六点全部拒绝新语义挑战且结构草稿可保存。
- [导入前 SQLite](evidence/react-02/final/server/before-import.sqlite)、[导入后 SQLite](evidence/react-02/final/server/after-import.sqlite)、[兼容对比](evidence/react-02/final/server/compatibility.json)：来自工作副本 `tmp/tests`，含旧 strict-practice、待修订期结构草稿、旧题/答案/评分、掌握事件、部分阅读、笔记及版本、焦点、偏好修订、完成和暂缓、打卡。两次导入逐表及状态比较一致；新活动独立保存；草稿写失败不变、题目插入失败回滚会话。

冻结的 legacy 题源逐行核对基线 HEAD，未改写旧题。活动 ID 明确区分 legacy、draft 与 v1，历史解析不依赖当前发布名单。旧挑战无创建时机制快照时标示依据限制，不用新版正文填补。读旧记录并不代表已验证其旧评分准确性。

## 正文审读与来源

已全文审读主讲义及对应五题、复测和通过标准，保留工作台、原章节与锚点；新增同步订单、旧入口解释、错误补丁与完整双面板补丁。概念—章节—题目—断言及旧要求逐项承接见 [合同](react-02-assessment-contract.md)。该文记录本轮实际阅读的官方来源、精确链接、核验日期及中英文页面版本差异。

## 产品页面

回归范围为 `react02-contract`、`framework-entry`、`framework-route`、`b01-materials`、`assessment-save`、`async-pilot` 六个 Playwright 文件，共 19 个用例。首批运行中断前 17 项通过（`pages.txt`，没有最终退出状态）；路线暂缓用例在补跑中通过（`pages-recovery.txt`）。批次分别记账，不宣称一次全量页面运行通过。

页面检查发现并修复了新增 REACT-01 工程链接无法识别的问题：使用阅读器支持的 `../chinese-guides/` 路径。之后两次失败分别定位为测试遗漏切换“掌握挑战”页签、先打开整篇的延迟进度保存与小节检查竞态。补齐导航，并从直接小节入口开始检查；保留进度相等断言和默认超时。失败日志和页面快照均保留。

已实际查看桌面合同正文与窄屏代码截图：正文、目录及合同表格清晰，代码在块内横向滚动；没有以构建结果代替视觉检查。历史练习的 legacy/draft 只读标识和无密钥预检弹窗也已复核。旧挑战样本先修正 UUID、补齐旧答案、评分及 result_id 关联；随后发现实际页面在无逐题评审时隐藏原题答案，已增加仅展示保存内容的历史区，不伪造评审。最终补跑 `pages-accepted.txt` 退出 0（1 项，15.3 秒；含构建共 1.4 分钟），断言原题、旧答案、旧反馈均可见且没有“Result not available”。截图及地址清单归档在 `final/accepted-pages/`，隔离服务信息在 `final/accepted-services/`。实际复核最终历史挑战窄屏截图，依据限制提示和结果卡片正常显示；原题答案位于下方，另由浏览器可见性断言验证。浏览器为 Chrome 158.0.8127.38，桌面 1440×1000、窄屏 390×844，地址为 `http://127.0.0.1:42731`。19 项均有对应通过记录，仍按上述批次分别计证。

最终构建复测曾因历史区新增内容超出总 JS 预算 56 字节（`build-delivery.txt`）失败；随后移除与顶部依据提示重复的一段说明，保留标题、原题、答案及所有行为。修复后 `build-release.txt` 退出 0，前后端构建及原有体积预算通过。页面截图来自删除这段重复说明之前，最终差异仅为少一行说明，行为断言不变。

## 验证边界

组件行为、真实产品页面、模拟 Provider 请求和历史 SQLite 比较分别计证。未调用真实模型，未验证语义评分质量、学习效果或真实用户数据库迁移；页面“已发布考核合同”不作这些承诺。没有访问原主目录数据库或真实配置。历史 `checkpoint/` 仅保留前轮记录，不并入本轮通过项。

## 调度器 E2E 失败修复（2026-12-01）

调度器本次 build:packages、content:check、content:links、lint、test、build 均退出 0；全量 E2E 为 79 通过、1 失败。实际读取 check-6.log 后确认：framework-route 用例先写入 REACT-02/strict-practice，react02-contract 再插入相同活动槽，触发 SQLite 唯一约束；不是产品历史记录读取失败。

修复仅限 react02-contract 的测试夹具准备：定向重建 strict-practice 与 foundation-structure-draft 两个历史槽，保留页面创建的 strict-practice@framework-foundation-v1，并新增准备前后整行相等断言。未修改产品重置语义、唯一约束或原有页面行为断言。

实际执行 `pnpm --filter @career-atlas/web test:e2e e2e/framework-route.spec.ts e2e/react02-contract.spec.ts --output=../../tmp/react02-retry/accepted-results`，同一隔离数据库连续运行 3 项全部通过，退出 0，含构建共 1.5 分钟。首次沙箱运行因 Chrome 启动权限失败，未进入页面断言；授权重跑后成功。测试关闭真实配置与自动备份，未调用真实模型。已查看本次历史练习窄屏截图，两个版本的只读标签和原答卷正常显示。

日志、退出状态、服务隔离信息与页面截图显式归档在 [retry-e2e](evidence/react-02/retry-e2e/result.json)。原调度器失败日志及沙箱失败日志一并保留。这是针对跨用例冲突的连续回归，不宣称修复后重跑了全部 80 项；全量复验由调度器执行。`git diff --check` 通过。

## 2026-12-02：题目生成链路返工

基线 d50bff76acdf04e3ceac9b2a710cc5e3d70148e7，保留此前已接受实现。本轮修复首考/复测混入、M4 未定义故障及显式类型被关键词覆盖三个问题。修改及规则见[合同补充](react-02-assessment-contract.md#2026-12-02阶段题源修正)。新证据单独归档于 [question-stage-fix](evidence/react-02/question-stage-fix/checks.json)，不覆盖旧 final 证据。

实际验证：

- 服务端全量 270 项通过（server-all.txt）；随后收敛 M4 的 sourceBasis 和阶段通过标准，最终源码再跑合同、考核、框架入口及异步四文件，共 31 项通过，退出 0（final-unit.txt）。包含实际正文的四种分隔写法、M1–M3 三字段隔离、AUTO 创建的实际类型、Provider 输入、历史 v1 字段缺省回退及其余六点保护。
- 服务端最终 TypeScript 构建、全库 lint、最终服务端 lint、content:check 均通过。命令和退出码见 checks.json。完整仓库 test/build、content:links 和全量 E2E 本轮未重跑，按最新返工反馈交由调度器执行；不沿用上一交付通过记录冒充本轮结果。
- 从未改动的实际正文提取六个组件变式，类型检查、构建及 Chrome 交互通过（components/results.json）。其中 multi 验证 A 关闭、B 草稿保留、旧 A 入口拒绝、B 精确载荷及清空/重开；broken 与 unchecked 仍由“日志应为空”的断言拒绝。已查看 multi 截图，保存日志只有 B，重开后 A 草稿仍在。
- 最终页面批次为 react02-contract 与 assessment-save 两文件，共 3 项通过，退出 0（pages-final.txt）。Chrome 158.0.8127.38，桌面 1440×1000、窄屏 390×844，测试地址 http://127.0.0.1:42731；实际路径、进度与状态比较见 pages/pages.json。已查看桌面合同正文及窄屏新挑战截图。目录焦点、复制与代码横滚、阅读进度不增加、草稿保存、无配置预检及历史展示均由原断言保留验证；新增 API 断言逐题检查 question/givenInput/referenceDirection 不含复测、openIds 或双面板，并确认 DESIGN_CASE。
- 页面服务使用工作副本新建隔离 DATA_DIR、NODE_ENV=test、AUTO_BACKUP=false、空配置文件与空模型密钥；服务记录见 services/services.json。未读取用户主目录数据库。
- 首考和复测创建请求、实际题目及机制快照、练习请求、评分/重评 Provider 边界输入重新捕获于 server/。首考 rubric 与通过标准不含复测交付；完整机制材料保留已教章节。所有请求不包含认证头，Provider 为模拟。旧 v1 快照没有阶段字段时仍读取保存的完整原合同，绝不从当前正文追补。隔离 SQLite 重导入与回滚回归再次通过，比较结果见 server/compatibility.json；原前后 SQLite 证据继续保留在 final/server，本轮未重复归档二进制样本。

失败和中断如实保留：首次新增断言发现练习请求未显式包含类型，已在请求加入 challengeProfile 后通过；日志 unit.txt 保留。组件与页面首次 Chrome 沙箱启动失败，获准在相同隔离范围重试后通过，失败日志为 components.txt、pages.txt。连接中断时的最后测试和页面重试未产出完成状态，恢复后先检查进程已退出，再重跑最终批次；不将未结束日志计为通过。

本轮只调整本站合同及解析，无新增外部技术结论，未重新核验官方网页；来源沿用合同文档已注明日期的记录。未调用真实模型，未验证语义评分质量或学习效果。未部署、提交或推送，提交和最终独立验收由调度器负责。
## 2026-12-03 讲义目录定位回归

第 4 次交付检查中，从 JS-03 讲义后退到 JS-01，再点击目录，标题实际停在距视口顶端 93.44 像素处，原用例要求 96 像素。路由切换时，讲义容器会向上移动 5 像素，浏览器在位移结束前计算了锚点位置。本次调整保留讲义的淡入效果，并使标题在入场期间保持原位。

在隔离的 Chrome 中使用原有桌面用例连续验证 5 次，全部通过。命令为 `playwright test e2e/b01-materials.spec.ts:28 --project=desktop-chrome --workers=1 --repeat-each=5`。原来的位置断言和等待条件均保留。

## 2026-12-04 题型与练习评分边界复验

在基线 409e50a 上先加入回归断言，四项失败分别复现了 REACT-01 两种请求的题型变化、REACT-02 显式理论请求被覆盖，以及单选练习评分标准夹带复测条件。修复后，以相同正文运行 REACT-02、框架入口、挑战及异步合同四个测试文件，35 项全部通过。[修复前记录](evidence/react-02/profile-scope/baseline.txt) · [定向测试](evidence/react-02/profile-scope/targeted.txt)

模拟 Provider 收到的练习请求中，passCriteria 与 M1 评分快照全文相同，包含筛选关闭 A、旧 A 拒绝、独立 key 对照、全部否决项与评估边界。M4 的实际评分输入单独要求 B 草稿保留、B 载荷准确。两次挑战均使用 AUTO 创建，保存的会话及五题均为 DESIGN_CASE。测试还验证评分与重评读取创建时的快照、旧记录重导入和写入失败回滚。此处验证的是请求与数据兼容性，未调用真实模型。[完整练习请求](evidence/react-02/profile-scope/practice-request.json) · [首考与复测评分字段](evidence/react-02/profile-scope/grading-comparison.json)

独立 HTTP 复核在隔离 SQLite 上执行。REACT-01 的理论请求保存为 THEORY_ONLY，第 3 题为 ESSAY。自动实践请求的会话保留 AUTO，第 3 题按 TOOL_OPERATION 生成 OUTPUT。REACT-02 的自动请求保存为 DESIGN_CASE。三组创建、查询和取消均返回 HTTP 200，查询的题目与数据库记录一致。[REACT-01 理论](evidence/react-02/profile-scope/REACT-01-THEORY_ONLY.json) · [REACT-01 自动实践](evidence/react-02/profile-scope/REACT-01-AUTO.json) · [REACT-02 自动实践](evidence/react-02/profile-scope/REACT-02-AUTO.json)
