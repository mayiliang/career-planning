# VUE-05 验证记录

2026-12-19（Asia/Shanghai），auto_coding，基线 4c3f95f。见[逐题合同与来源分工](vue-05-assessment-contract.md)和[官方小节定位核对](evidence/vue-05/official-sections.json)。使用工作副本内的 pnpm 12.10.1 入口。服务测试使用绝对路径 DATA_DIR 指向 tmp/issue22/data 或测试自己在工作副本 tmp 下新建的库，CAREER_ATLAS_ENV_FILE 为空，AUTO_BACKUP=false。浏览器用临时配置，不读取用户数据。

## 组件与故障复现

运行 `node scripts/verify-vue05-examples.mjs docs/auto-coding/evidence/vue-05/components tmp/framework-entry-examples/vue/node_modules`。见[验证脚本](../../scripts/verify-vue05-examples.mjs)与[构建、逐步日志和原始采样](evidence/vue-05/components/components.json)。使用 Node 22.14.0、Vue 3.5.43、TypeScript 5.7.3、vue-tsc 2.2.12、Vite 6.4.4、@vitejs/plugin-vue 5.2.4，Chrome 158.0.8127.109。沙箱内 Chrome 启动退出，经批准改用隔离浏览器。生产预览地址为 http://127.0.0.1:42822/correct.html 。

逐字对照基线的八个原始代码块和历史题源，核对原 14 个二、三级标题全部保留。从 VUE-01 提取配置和入口，从 VUE-05 提取原八块、组合源码和四份 diff。用独立目录编译各版本，入口 HTML 指向对应目录的 main.ts。每份补丁先检查再应用，再反向恢复逐文件比较。复测另断言整个文件集合只改变 failC。vue-tsc 与 Vite 通过。

- 原示例按六个页面运行。尺寸 180→320，卸载后 disconnect 一次。模式变化只更新自动收集，主题变化后两行一致。一次点击的更新前后分别为数据 3、DOM 0 和数据 3、DOM 3。原快慢请求保留 B，故障重读成功。计时页离开后返回保稿、清缓存重置。旧异步包装器首次失败后可重建，父稿仍在。
- 主实验每次等待 DOM 记录。0 等待 A，10 清理并取消 A 再等待 B，20 清理并取消 B 再等待 C。120、210、300 依次交付 C、B、A，结果赋值共一次。独立卸载后 A 仍成功交付，无结果写入。协作组 A/B 均停止。异步观察依次记录 0/0、1/1，停止后无新增。
- 甲乙甲乙甲每次总数 1，事件只交给当前定稿。最终卸载总数 0，再发消息日志不变。独立甲乙甲丙乙中乙2 和甲1 依次卸载，乙4 显示乙初稿。报表首败聚焦 retry，连续 Enter 保持 retry，只新增一次加载。F8 后聚焦 ready，Tab 到继续编辑。两份草稿保持定稿。
- stale 遮罩关闭时显示先 B 后 A，打开后显示等待当前资料，两组均有 B/A 错写。leak 的五次计数为 1、2、3、4、5，消息按实际订阅重复。fatal 在父稿有焦点时按 F8，工作区和重试消失，焦点落到 BODY。外围日志仍在。组合按 all、two、fatal、correct 四个入口检验，每次仅撤销一项，尚未修复的症状仍可见。
- retest 在 120 提交 C 读取失败，210 和 300 显示原错误。随后 C2 成功，报表仍独立首败再恢复。两页往返、淘汰和性能对照同时复验。

[局部失败](evidence/vue-05/components/local-error.png)、[报表恢复](evidence/vue-05/components/recovered.png)和[复测错误](evidence/vue-05/components/retest-error.png)分别展示可用区域、定稿和恢复入口。脚本另外比较报表操作前后的请求日志，断言业务重试在六步结束前不可用。

## 真实导入与模拟提供方

将 VUE05_EVIDENCE_DIR 设为本目录下 evidence/vue-05/server 的绝对路径，运行 `pnpm --filter @career-atlas/server exec vitest run src/services/vue05-contract.test.ts`。五项通过。[合同测试](../../apps/server/test/react-component-contract-suite.ts)从真实题源导入，创建题目在本地完成。提供方响应由测试模拟，保存请求正文，不保存认证头。

- [全量机制](evidence/vue-05/server/complete-context.json)含 16 节和 15 份摘要，22,546/24,000 字符。[练习](evidence/vue-05/server/practice-request.json)为 PRACTICE、DEBUGGING、Vue 工程文本答卷，只评题 3 和 4。练习和首考 15 节、14 份摘要、21,892 字符。复测 15 节、12 份摘要、20,795 字符。
- [M1](evidence/vue-05/server/M1-assessments.json)从 AUTO 解析，[M2](evidence/vue-05/server/M2-assessments.json)、[M3](evidence/vue-05/server/M3-assessments.json)及 [M4](evidence/vue-05/server/M4-assessments.json)显式选择 DEBUGGING。五题按题源入库，逐题核对阶段、资料定位和否决项。创建后替换数据库题源与讲义读取结果，评分仍使用旧快照，重评请求与首评逐字段相等。
- [缺节、摘要不符和超预算](evidence/vue-05/server/context-guards.json)只保存 DRAFT、STRUCTURE_ONLY，零模型请求、零新会话。结构检查的 passed 不能当作语义通过。[相邻合同](evidence/vue-05/server/other-node-guards.json)保留各节点题型及 M3、七天限制。路线测试临时注入待修订状态，核对结构活动和禁止调用的保护仍有效。
- [SQLite 比对](evidence/vue-05/server/compatibility.json)首轮更新一点，第二次跳过全部 223 点。比较全部点的 ID、分组、学习状态和焦点，以及个人表中的两版笔记、42% 阅读、旧活动、旧路线选择、打卡、掌握、挑战、答案、评分与 Vue 偏好修订号 7。两份数据库 quick_check 均为 ok。[历史和回滚](evidence/vue-05/server/legacy-and-rollbacks.json)验证新版独立保存、两类旧活动只读，以及导入、草稿写入和第三题写入失败的恢复。[旧挑战重评](evidence/vue-05/server/legacy-regrade-request.json)不加载新版机制，模拟失败后旧结果保留。

## 性能采样

每组新建同形数据。先运行一轮预热，再对三个原始样本逐列取中位数。下表单位是毫秒。建立只计注册，操作包含修改、调度至 nextTick，未测绘制。先 getter 再深度，运行时还有其他测试负载，不能用两轮差异推断 C 失败对性能的影响。0 表示本次计时精度下无可见差值。

| 版本和观察范围 | 建立 | 目标加一 | 无关加一 | 全部加一 |
| --- | ---: | ---: | ---: | ---: |
| 首考 getter | 0.2 | 0.1 | 0 | 19.5 |
| 首考深度 | 316.2 | 340.3 | 282.6 | 407 |
| 复测 getter | 0.1 | 0.1 | 0 | 17.5 |
| 复测深度 | 118.6 | 120.4 | 139 | 121.2 |

两版的三步保存值均为 1、1、2。getter 回调数 1、0、1，深度组 1、1、1，后者每次新旧引用相同。两组只对保存目标字段的业务等价，变更所有行时批处理也不会产生 5,000 条历史。没有时间阈值。

## 仓库验证

`pnpm content:check` 通过。初次运行发现缺少复测题源声明、固定输入和审计表映射，另有四个文件名被粗体标记识别成读音术语。补全映射并改用行内代码后复验通过。`pnpm content:links` 常规检查本地 1,594 条无失效，远程 943 个地址无明确失效，两条 GNU Bash 手册链接及一条网信办链接受网络影响未确认，均不在本次题源内。六个官方题源另逐个比对 HTML 锚点和标题。

`pnpm lint`、`pnpm test`、`pnpm build` 通过。四包单测分别为 18、10、299、51 项。生产构建仍有 Vite 分块大于 500 kB 提示。`node apps/web/scripts/check-bundle-budget.mjs` 通过，首屏 JS 273.4 KiB、CSS 30.0 KiB，全部 JS 8,387,992 字节，距原上限还有 616 字节。`node --experimental-strip-types --test apps/web/scripts/compact-learning-catalog.test.mjs` 两项通过，验证全目录字段、默认与命名导出，以及非标准文件名和锚点。

## 产品页面

运行 `pnpm test:e2e vue05-contract.spec.ts vue04-contract.spec.ts vue03-contract.spec.ts vue02-contract.spec.ts react03-contract.spec.ts react04-contract.spec.ts framework-route.spec.ts`，14 项通过。[页面脚本](../../apps/web/e2e/component-contract-journey.ts)由 globalSetup 新建 tmp/e2e 下的独立数据库，后端 http://127.0.0.1:42730 ，前端 http://127.0.0.1:42731 。首轮 Chrome 158.0.8127.109，最终两份页面证据为 Chrome 159.0.8154.108。[桌面 1440×1000](evidence/vue-05/pages/desktop-pages.json)和[窄屏 390×844](evidence/vue-05/pages/narrow-pages.json)分别记录页面地址、前后状态、链接和代码滚动量。

1. 选择 Vue。测试 API 将 WEB-01、VUE-01 至 VUE-04、JS-01、JS-04 和 JS-05 置为已完成，便于从 [VUE-04 推荐](evidence/vue-05/pages/desktop-previous-next.png)进入 [VUE-05 详情](evidence/vue-05/pages/desktop-detail.png)。经前置链接进入 [JS-05 正文](evidence/vue-05/pages/narrow-js05.png)，再经详情返回。此处补读的是已有完成记录的资料。
2. 从详情进入[组合工程](evidence/vue-05/pages/desktop-material-form-section.png)，检查标题焦点、工程内链、官方外链和图示。Enter 复制 App.vue，剪贴板与正文代码逐字相等。[代码块](evidence/vue-05/pages/narrow-material-code.png)可横滚，桌面 120 像素、窄屏 626 像素，页面本身没有横向溢出。用目录键盘进入[时刻表](evidence/vue-05/pages/narrow-material-diagnosis-section.png)，核对六行和横向滚动。返回详情后原链接在视口内，整篇阅读保持 31%。
3. 从[练习](evidence/vue-05/pages/narrow-practice.png)打开讲义小节，保存文本草稿，查看[旧练习与结构草稿](evidence/vue-05/pages/narrow-practice-history.png)。此时学习状态、焦点与掌握不变。主动完成笔记后为已学完、掌握 0，推荐返回 AUDITED_CHAIN_COMPLETE、next 为 null。
4. 先验未配置预检，再仅模拟浏览器端可连接状态，实际创建[首考](evidence/vue-05/pages/desktop-challenge.png)，核对[练习](evidence/vue-05/pages/desktop-practice-official-sources.png)与[首题](evidence/vue-05/pages/desktop-challenge-question-1-official-sources.png)的六个官方小节，暂存并取消。通过隔离记录准备满足 M3 和时间条件的[复测](evidence/vue-05/pages/narrow-challenge-retest.png)，取消后恢复测试等级。查看[旧题、答案、评分与历史依据限制](evidence/vue-05/pages/narrow-challenge-history.png)。

首轮截图中流程图过宽，缩放后文字偏小。改为聚焦交付后的判断，清理先后保留在表格。见[窄屏左侧](evidence/vue-05/pages/narrow-material-state-diagram.png)和[右侧](evidence/vue-05/pages/narrow-material-state-diagram-b.png)。复测第一题改用完整小节名并分隔追溯说明。重新运行内容检查、服务端构建与合同测试、静态检查，最终执行 `pnpm test:e2e vue05-contract.spec.ts` 两项通过，核对题面和最新截图，构建预算复验通过。

## 未覆盖范围

窄屏为桌面 Chrome 缩小视口。长题面滚动时底部固定提交栏和右侧助手会遮住局部文字，需上下滚动查看，未调整全站导航和悬浮工具。未测真机软键盘、其他浏览器、远端分块故障或真实网络。模型输入来自隔离模拟，未调用付费模型，未验证真实语义评分质量或学习效果。
