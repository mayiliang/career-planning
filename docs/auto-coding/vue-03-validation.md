# VUE-03 验证记录

2026-12-18（Asia/Shanghai），auto_coding，基线 3ecb387。[合同](vue-03-assessment-contract.md)列出官方小节与本站约定。以下分别记录示例工程、产品页面和服务端请求。全程未调用付费模型，没有验证真实语义评分质量或学习效果。

## 从讲义运行组件

在仓库根目录执行 `node scripts/verify-vue03-examples.mjs docs/auto-coding/evidence/vue-03/components tmp/framework-entry-examples/vue/node_modules`。末尾参数复用 VUE-01 的隔离依赖，省略则由脚本在工作副本 tmp 新建工程并安装。录像需要 Playwright 的 ffmpeg，本轮用 `pnpm --dir apps/web exec playwright install ffmpeg` 安装到工作副本的 tmp/issue20/browsers，安装与运行时均把 PLAYWRIGHT_BROWSERS_PATH 指向该目录。沙箱中 Chrome 启动失败，获准后使用临时 Chrome 配置验证。

[验证脚本](../../scripts/verify-vue03-examples.mjs)从 VUE-01 提取入口和配置，从 VUE-03 提取八个旧组件、一个编辑页、四个错误补丁、反转补丁和控制台序列。Node 22.14.0、Vue 3.5.43、vue-tsc 2.2.12、TypeScript 5.7.3、Vite 6.4.4、@vitejs/plugin-vue 5.2.4，Chrome 158.0.8127.109，生产预览 http://127.0.0.1:42820/correct.html 。[版本、构建、诊断和浏览器观察](evidence/vue-03/components/components.json)与[浏览器交互录像](evidence/vue-03/components/interaction.webm)配套使用。录像为自动操作的页面画面，未录制系统候选窗或开发者工具。

五份 diff 各自通过 git apply --check、应用和反向撤销，逐字比对原文件。单独断言反转版只替换一个布尔值。作用域故障先独立检查，其余 13 个入口一起通过类型检查和构建。八个旧页面逐个操作，覆盖禁用与文本、隐藏、重排、冒泡、选择、分钟必填、中文文本回车提交、指令聚焦。

| 单独改变 | 实测失败 | 撤销后相同操作 |
| --- | --- | --- |
| index | b 写“先读”按 F2。原节点 1 自然归属 c，恢复到 b 时节点是 2。文字仍为“先读” | 三次记录同为 b 的节点 1 |
| scope | vue-tsc 报 src/App.vue(66,17) TS2339，row 不在模板上下文 | 只循环可见列表，类型通过，F2 显示 b、c |
| zero | input.value 与编辑 count 均为空串，保存 quantity 却为数字 0 | 同一 b 行提交 null |
| ime | 合成组合期间主动 requestSubmit，组合结束，再明确提交，记录数为 1、1、2 | 正确版和反转版均为 0、0、1，最终 b 备注为“资料” |

- 过滤保留 a 的“明早看”，恢复后可读。F8 从源记录删除 a，重复切换过滤不能带回草稿。F4 删除当前项依次测试下一行、上一行和空列表入口。另用 Enter 激活 b 的删除按钮，原序到 c，反序到 a。过滤按钮按 Space 后保持焦点。
- b 行用 Enter 保存“先读”、null、false、null。0、-1、1.5、3x、空格和 9007199254740992 均被拒绝，完整历史数组不变。按钮提交得到“先读”、数字 3、true、字符串 2026-12-18。每步比较完整数组，检查新增条数、ID、值、类型和既有快照。
- 反转先在完整列表聚焦 c，a、b、c 变 c、b、a。before 为 note-c 引用 1，natural 为 BODY 引用 2，主动恢复后回到 note-c 引用 1。实际提交 c、“周末读”、2、false、null。再复跑过滤、删除、数量与收藏日期的组合。引用编号以单次页面加载为界。

### 真实输入法仍待人工复核

当前是无头 Chrome 自动化，无法用可观察的系统中文候选窗选词。直接填入中文和合成事件都没有覆盖真实中文输入法。人工复核时使用可见桌面，记录操作系统、输入法名称与版本、候选确认键、浏览器完整版本和录像时间码。

1. 刷新正确版，Tab 至 b 备注，开启中文拼音并输入 ziliao。录下候选窗、输入框、编辑状态和底部数组。记录 compositionstart、input、keydown 的 isComposing、compositionend、submit 顺序。
2. 用该输入法的选词键确认“资料”，单独记录 Enter 在候选窗中的实际动作。确认前后数组都应为空。若 Enter 上屏拼音或取消候选，照实记录，不能当作选中“资料”。
3. 结束组合后再明确按 Enter，核对只新增 b、“资料”、2、false、null。刷新后改用按钮提交，重复反转版。若选词本身触发保存或最终备注过期，保留原片和日志，按该环境重新评估守卫。

## 服务端请求与历史

在工作副本独立 DATA_DIR 设置 CAREER_ATLAS_ENV_FILE 为空、AUTO_BACKUP=false。把 VUE03_EVIDENCE_DIR 设为本报告 evidence/vue-03/server 的绝对路径，执行 `pnpm --filter @career-atlas/server exec vitest run src/services/vue03-contract.test.ts`。五项通过。[测试实现](../../apps/server/test/react-component-contract-suite.ts)导入真实题源、持久化会话及答案，只模拟提供方响应，归档请求正文，不保存认证头。

- [完整机制](evidence/vue-03/server/complete-context.json)选入 14 节、15 个摘要，共 22,134/24,000 字符。[练习请求](evidence/vue-03/server/practice-request.json)为 PRACTICE、CODING，含题 3、4、Vue 工程、四个官方小节、产物及练习否决项。与首考同为 13 节、14 个摘要、21,378 字符。
- [M1](evidence/vue-03/server/M1-assessments.json)、[M2](evidence/vue-03/server/M2-assessments.json)、[M3](evidence/vue-03/server/M3-assessments.json)不发送反转补丁。[M4](evidence/vue-03/server/M4-assessments.json)发送反转任务，排除故障节，13 节、10 个摘要、18,209 字符。每份包含创建输入、持久化五题及评分请求，重评与首次请求深比较相同。创建后改变当前题源和模拟讲义内容，评分仍读取创建时快照。
- [缺节、摘要错误、超预算](evidence/vue-03/server/context-guards.json)均在模型调用前拒绝挑战，零新会话。练习仅保留 DRAFT、STRUCTURE_ONLY，passed 表示结构栏目齐全。[相邻保护](evidence/vue-03/server/other-node-guards.json)覆盖 VUE-04、VUE-05 与旧节点。
- [隔离 SQLite 比较](evidence/vue-03/server/compatibility.json)首次导入只更新 VUE-03，再次跳过 223 点。比较个人表、知识点 ID 与旧分组、学习和暂缓、焦点、掌握、打卡、Vue 偏好与修订号 7、两版笔记、42% 阅读进度及旧题、答案与评分。[历史与回滚](evidence/vue-03/server/legacy-and-rollbacks.json)核对旧练习、结构草稿、新活动分别解析，导入、练习写入和第三题写入中途失败后恢复原记录。[旧挑战重评](evidence/vue-03/server/legacy-regrade-request.json)未使用当前合同，模拟失败后旧评分保留。

## 仓库检查

使用 Node 22.14.0 和 pnpm 12.10.1。默认启动器报执行格式错误，复用工作副本 tmp/issue19/bin 中指向同版本 pnpm.mjs 的启动脚本。

- `pnpm content:check`、`pnpm lint`、`pnpm test` 通过。四包分别通过 18、10、290、51 项。原讲义 14 个三级标题保留，八个旧组件源码与基线逐字一致。
- `pnpm content:links` 常规模式通过，1,571 个本地链接无失效，931 个远程地址有 928 个可访问，明确失效为零。两个网信办链接与 Playwright 的 Trace Viewer 页面发生网络错误，无法确认，均不在本点题源中。
- `pnpm build` 通过，首屏 JS 273.4 KiB、CSS 30.0 KiB。全部 JS 8,388,547 字节，8 MiB 上限剩余 61 字节，未更改阈值。Vite 仍提示有超过 500 kB 的分块。`node --experimental-strip-types --test apps/web/scripts/compact-learning-catalog.test.mjs` 对全部目录的默认与章节导出逐字段比较通过。整理服务端产物和执行说明的选择逻辑后再次通过 `pnpm build:server`、静态检查和全量单测。

## 产品页面

[Playwright 用例](../../apps/web/e2e/component-contract-journey.ts)运行在 Chrome 158.0.8127.109，前端 http://127.0.0.1:42731 ，后端 http://127.0.0.1:42730 。globalSetup 每轮在工作副本 tmp/e2e 下创建隔离 DATA_DIR，关闭真实配置和自动备份。执行 `pnpm test:e2e vue03-contract.spec.ts vue02-contract.spec.ts react03-contract.spec.ts react04-contract.spec.ts framework-route.spec.ts` 共 10 项通过。

- [桌面 1440×1000](evidence/vue-03/pages/desktop-pages.json)与[窄屏 390×844](evidence/vue-03/pages/narrow-pages.json)记录实际地址、浏览器和状态。选择 Vue 后，通过测试 API 标记 WEB-01、VUE-01、VUE-02 完成。从 [VUE-02 推荐](evidence/vue-03/pages/desktop-previous-next.png)进入 [VUE-03 详情](evidence/vue-03/pages/desktop-detail.png)，确认合同版本和直接前置。
- [打开实验](evidence/vue-03/pages/narrow-material-form-section.png)后标题获得焦点。检查 VUE-01 工程内链、官方外链、[桌面图示](evidence/vue-03/pages/desktop-material-state-diagram.png)、窄屏图示[左侧](evidence/vue-03/pages/narrow-material-state-diagram.png)与[右侧](evidence/vue-03/pages/narrow-material-state-diagram-b.png)。用 Enter 复制代码并比对剪贴板。代码区域横向滚动桌面 477 像素、窄屏 984 像素，整页没有横向溢出。用目录键盘定位[故障节](evidence/vue-03/pages/narrow-material-diagnosis-section.png)，返回后原链接仍在视口，阅读进度仍为 31%。
- 对比[练习来源](evidence/vue-03/pages/desktop-practice-official-sources.png)与[首考来源](evidence/vue-03/pages/desktop-challenge-question-1-official-sources.png)的四条 URL、标题、阅读定位和用途。练习再次开小节并保存草稿，查看[两类旧练习](evidence/vue-03/pages/narrow-practice-history.png)，未改变学习状态。主动完成笔记后掌握仍为 0，下一步为仍受保护的 VUE-04。
- 先查[未配置预检](evidence/vue-03/pages/desktop-challenge-preflight.png)，再只模拟浏览器连通状态。用隔离服务实际创建首考、暂存答案并取消。窄屏另用满足时间和等级的测试记录打开[复测](evidence/vue-03/pages/narrow-challenge-retest.png)。[旧挑战](evidence/vue-03/pages/narrow-challenge-history.png)显示历史依据限制、原题、旧回答和反馈。页面流程未请求付费评分。
- 首轮[窄屏截图](evidence/vue-03/pages/narrow-before-contrast.png)发现普通答题框的悬停与聚焦白底覆盖了深色代码框。将这两条规则限于普通答案，代码区单独显示内侧焦点线。重新执行 `pnpm test:e2e vue03-contract.spec.ts`，两项通过。[桌面](evidence/vue-03/pages/desktop-challenge-code-focus.png)与[窄屏](evidence/vue-03/pages/narrow-challenge-code-focus.png)均在悬停并聚焦时断言深色背景和浅色文字，重新构建的产物通过 `node apps/web/scripts/check-bundle-budget.mjs`。

## 2026-12-19 调度器超时复核

首轮调度器的 `check-4.log` 显示服务端 290 项通过。前端 Vitest 在加载 `useAssessmentSession.test.ts` 的 SSR 模块时报告 `[vitest-worker]: Timeout calling "fetch"`，该文件收集到 0 项，其他 8 个文件通过 40 项。前端整个阶段耗时 936.21 秒，其中转换耗时 935.71 秒。日志无法确定延迟的外部原因，也没有显示保存或提交断言失败。

在同一工作副本设置独立 `DATA_DIR=tmp/issue20/recheck-data`（运行时展开为绝对路径），置空 `CAREER_ATLAS_ENV_FILE` 并关闭自动备份。执行 `pnpm --filter @career-atlas/web exec vitest run src/features/assessment/useAssessmentSession.test.ts`，11 项全部通过，耗时 1.36 秒。随后按调度器原命令执行 `pnpm test`，[四包结果摘录](evidence/vue-03/unit-recheck.txt)共 369 项通过，前端 9 个文件耗时 2.95 秒。未复现加载超时，保留全部断言、并发配置和超时阈值。
