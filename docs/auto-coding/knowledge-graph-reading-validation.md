# 图谱阅读空间与跨域返回验证

2026-12-24，Asia/Shanghai。基线为 auto_coding 的 d8a0d55，路线为 framework-foundation-v1。[上轮截图](knowledge-graph-validation.md)用于发现问题。下列前后图片和坐标均来自本轮 Chrome 159.0.8154.113 的实际页面。

## 遮挡复现

在 http://127.0.0.1:42731/knowledge/graph 搜索 VUE-05，点击搜索结果，聚焦 JS-05，等路由过渡结束后记录推荐阅读第一项 REACT-04。地址是 [VUE-05 图谱](http://127.0.0.1:42731/knowledge/graph?domain=11&point=VUE-05)。截图保留整幅视口。坐标以视口左上角为原点，单位为 CSS 像素。

初始测量在按钮宽高各 10%、50%、90% 的交点取样。JSON 的 initial 和 centered 分别记录聚焦 JS-05 后与将 REACT-04 滚到中间后的情况。hits 记录最近按钮、导航或检查器的 class，空串表示无 class，null 表示没有匹配元素或采样点已在视口外。不能仅用空串判断命中，因此另用下文的目标包含检查与真实点击复核。

| 视口 | 改造前 | 初始位置被助手截获 | 改造后 | 展开来源、跨域返回 |
| --- | --- | --- | --- | --- |
| 1440×1000 | [截图](evidence/knowledge-graph-reading/before1440.png) · [坐标](evidence/knowledge-graph-reading/before1440.json) | 4/9 | [截图](evidence/knowledge-graph-reading/after1440.png) · [坐标](evidence/knowledge-graph-reading/after1440.json) | [截图](evidence/knowledge-graph-reading/1440-deep.png) · [坐标](evidence/knowledge-graph-reading/1440-deep.json) |
| 1366×768 | [截图](evidence/knowledge-graph-reading/before1366.png) · [坐标](evidence/knowledge-graph-reading/before1366.json) | 2/9，按钮底端在屏外 | [截图](evidence/knowledge-graph-reading/after1366.png) · [坐标](evidence/knowledge-graph-reading/after1366.json) | [截图](evidence/knowledge-graph-reading/1366-deep.png) · [坐标](evidence/knowledge-graph-reading/1366-deep.json) |
| 1024×768 | [截图](evidence/knowledge-graph-reading/before1024.png) · [坐标](evidence/knowledge-graph-reading/before1024.json) | 0/9，按钮仅露出顶部 | [截图](evidence/knowledge-graph-reading/after1024.png) · [坐标](evidence/knowledge-graph-reading/after1024.json) | [截图](evidence/knowledge-graph-reading/1024-deep.png) · [坐标](evidence/knowledge-graph-reading/1024-deep.json) |
| 390×844 | [截图](evidence/knowledge-graph-reading/before390.png) · [坐标](evidence/knowledge-graph-reading/before390.json) | 2/9 | [截图](evidence/knowledge-graph-reading/after390.png) · [坐标](evidence/knowledge-graph-reading/after390.json) | [截图](evidence/knowledge-graph-reading/390-deep.png) · [坐标](evidence/knowledge-graph-reading/390-deep.json) |
| 320×640 | [截图](evidence/knowledge-graph-reading/before320.png) · [坐标](evidence/knowledge-graph-reading/before320.json) | 0/9，按钮在屏外 | [截图](evidence/knowledge-graph-reading/after320.png) · [坐标](evidence/knowledge-graph-reading/after320.json) | [截图](evidence/knowledge-graph-reading/320-deep.png) · [坐标](evidence/knowledge-graph-reading/320-deep.json) |

1440 下原助手范围为 x=1228–1418、y=922–980，推荐标题从 y=910 延伸至 946，按钮从 y=951 延伸至 986。390 下按钮右边界为 357，助手从 x=324、y=712 开始，底部导航从 y=776 开始。改造后入口跟随工具栏滚动，可回页首或用 Ctrl/⌘ + Shift + A 调用。[窄屏工具栏](evidence/knowledge-graph-reading/390-overview.png)保留 Atlas AI 名称。1366 和 1024 下检查器从 765 降至 536 像素，画布从 618 降至 388 像素，选读项需要滚动，当前节点与检查器仍可并排查看。窄屏不再给检查器单独分配滚动区域。

同尺寸首次返回时，五组的页面 scrollY 和检查器 scrollTop 均与跳转前相同。按表格顺序，两项读数分别为 (80, 488)、(76, 604)、(275, 629)、(876, 0)、(1049, 0)。切到 390 再返回时读数变为 (430, 0)，焦点仍是 REACT-04。各图的 deep.json 中 page 表示页面滚动，top 表示检查器滚动，rect.top 是操作目标相对视口的纵坐标。

## 真实操作与断言

- [图谱测试](../../apps/web/e2e/knowledge-graph.spec.ts)使用真实导入数据。五种视口分别通过 Enter 打开助手、Escape 关闭并归焦入口。搜索 VUE-05 后滚到选读，点击原记录，检查展开，再点击 REACT-04，转到 JS-05，后退两次、前进、再次后退。检查关系按钮焦点、展开状态、相邻用途、页面和检查器的滚动值。1440 的第二次返回前切到 390，优先检查原按钮可见，之后切回桌面。末条 VUE-06 是域内未审关系，另检查跳转、返回、展开与末尾说明。脚本滚动用于准备阅读位置，点击使用 Playwright 的正常指针操作。目标须至少 99% 进入视口，九个坐标均命中目标或其后代，页面横向溢出为零。
- [桌面地址](evidence/knowledge-graph-reading/1440.json)与[窄屏地址](evidence/knowledge-graph-reading/390.json)覆盖三条路径。VUE-05 查看 JS-05 的异步控制流，JS-05 从直接后继进入 REACT-04 的房间连接，REACT-01 查看 WEB-01 的表单。各自从详情进入主讲义，通过目录定位，检查标题焦点、正文代码、外链和小节查阅前后进度相等，WEB-01 另检查图示。逐层后退到详情、图谱的详情按钮、原关系按钮，核对地址和画布 transform。返回时可对照[桌面原后继](evidence/knowledge-graph-reading/1440-JS-05-return.png)和[窄屏原后继](evidence/knowledge-graph-reading/390-JS-05-return.png)。小节示例见[桌面讲义](evidence/knowledge-graph-reading/1440-REACT-04-section.png)、[窄屏讲义](evidence/knowledge-graph-reading/390-REACT-04-section.png)、[窄屏图示](evidence/knowledge-graph-reading/390-diagram.png)。
- [阅读测试](../../apps/web/e2e/async-pilot.spec.ts)单独验证 JS-05 小节直达不记完成，从头阅读到页尾写入阅读完成，学习状态、掌握程度和学习焦点未变。[核心路线测试](../../apps/web/e2e/core-route.spec.ts)对四种框架偏好分别在进入图谱前取快照，展开来源、从关系按钮用快捷键开关助手、跨领域再返回。对比 12 张表全部字段以及偏好和路线响应，范围包括知识点与领域、边、旧选择、笔记及版本、练习、挑战、掌握事件、打卡与关联、阅读进度。焦点和暂缓在知识点行内。[样本与行数](evidence/knowledge-graph-reading/graph-states.json)。没有迁移。
- 故障测试拦截领域响应，覆盖 Vue 晚于 React 返回、失败重试、未找到、筛选隐藏与恢复。320 宽的构造样本改写标题和用途，返回后移除选读边再重载，避免命中缓存。初版仅恢复容器焦点，超高检查器仍可能把标题留在视口外。改为无有效目标且检查器高于视口时从顶部展示。真实关系按种类与有向端点匹配，来源展开状态在恢复滚动前应用。

## 运行条件与依据

前端生产预览 42731，后端 42730。沿用 [global-setup](../../apps/web/e2e/global-setup.ts) 的端口检查、临时建库和回收，临时配置跳过重复打包。每组在工作副本 tmp/e2e/career-atlas-e2e-* 使用独立 DATA_DIR，后端 NODE_ENV=test、AUTO_BACKUP=false、CAREER_ATLAS_ENV_FILE 和模型密钥置空。Chrome 在沙箱内启动失败后获准在沙箱外验证。助手问答测试使用拦截响应，图谱开关不发起问答。

2026-12-24 核对 [Vue Teleport 的禁用与延迟挂载](https://vuejs.org/guide/built-ins/teleport.html#deferred-teleport)，本地 Vue 3.5.43，工具栏与助手同轮挂载。浏览器部分核对 MDN 的 [focus 防止滚动](https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/focus#parameters)、[scrollIntoView 对齐和边距](https://developer.mozilla.org/en-US/docs/Web/API/Element/scrollIntoView#controlling_topbottom_alignment)及 [elementFromPoint 视口命中](https://developer.mozilla.org/en-US/docs/Web/API/Document/elementFromPoint)。未新增图形库接口。以上为桌面 Chrome 改变视口的结果，未测试手机真机、软键盘、安全区实机值、其他浏览器或辅助阅读设备，也没有研究学习速度、理解度或长期掌握效果。

## 构建与检查

[生产清单统计](evidence/knowledge-graph-reading/bundle.json)按 Vite manifest 从入口递归遍历静态 imports。首屏 JS 281,296 字节，CSS 31,142 字节。图谱 174,077 字节、核心路线 10,005 字节，均为动态入口且不在首屏静态依赖内。全部 JS 8,383,297 字节，比基线多 1,088 字节，8 MiB 预算还剩 5,311 字节。预算和源码映射检查未调整。Vite 仍有超过 500 kB 的分块提示。

[检查摘录](evidence/knowledge-graph-reading/checks.txt)包含 pnpm content:check、pnpm lint、pnpm test（四包共 400 项）、pnpm build 和最终前端 52 项单测复跑。初次构建发现查询详情按钮的类型过宽，明确 HTMLButtonElement 后完整生产构建通过。pnpm content:links 检查的 1,632 个本地链接全部有效，951 个远程地址中 944 个可访问，7 个暂无法确认，没有明确 404 或 410。[链接日志](evidence/knowledge-graph-reading/links.txt)。

最终生产预览串行通过 34 项，其中 5 项是本轮临时 measure28 同视口采样，另外 29 项为仓库回归用例，覆盖图谱、核心路线、阅读、助手、AIAPP-03、窄屏和主要页面多视口检查。没有运行全站全部端到端用例。

## 2026-12-24 返工复测 · 筛选框保持焦点时后退

基线为 7286c64。本节记录同日返工，前文的截图、首轮测试数量和体积统计保留原值。使用项目指定的 pnpm 12.10.1，因本机默认启动器无法切换版本，改用该版本的 pnpm.mjs。沿用上文的隔离建库和端口配置，临时 Playwright 配置跳过重复打包，直接预览 pnpm build 产物。

在 1366×768 搜索 VUE-05，展开 REACT-04 原记录并将整条关系滚到中央，点击选读按钮。到达 REACT-04 后分别只聚焦筛选框、聚焦并选择“尚未开始”。后者等待地址和“显示全部状态”按钮更新，再跨两帧检查焦点，避免在页面回调执行前误判。两条用例均确认了筛选值和焦点。旧版后退时节点已变回 VUE-05，两个用例都在原关系按钮归焦断言失败。产品经理独立复现时记录的滚动值 232 来自另一种滚动位置，本次比较各自跳转前后的实际读数。

[返工生产清单](evidence/knowledge-graph-reading/filter-bundle.json)显示首屏 JS 281,296 字节、CSS 31,142 字节，图谱 174,118 字节、核心路线 10,005 字节，均按需加载。全部 JS 8,383,338 字节，比 7286c64 增加 41 字节，余量 5,270 字节。未调整预算。pnpm content:check、content:links、lint、test（400 项）和 build 均通过。1,632 个本地链接无失效，951 个远程地址中 938 个可访问，13 个暂无法确认，无明确 404 或 410。

Chrome 159.0.8154.113 的[仅聚焦记录](evidence/knowledge-graph-reading/filter-ALL.json)和[选择尚未开始记录](evidence/knowledge-graph-reading/filter-NOT_STARTED.json)中，filter 是离开 REACT-04 前的筛选值，before、after 依次记录页面 scrollY 和检查器 scrollTop。两次都从 (76, 604) 回到 (76, 604)，VUE-05 筛选值为 ALL，RELATED:REACT-04:VUE-05 的原记录保持展开。Playwright 确认焦点回到“REACT-04 Effect、外部同步与清理”，按钮和相邻用途各自九点命中，随后再次聚焦筛选框并前进，REACT-04 恢复各自的筛选值，检查器获得焦点。这些是自动化操作和断言，未新增真机或学习效果研究。

[返工测试摘录](evidence/knowledge-graph-reading/filter-checks.txt)保留修复前失败断言和修复后的结果。图谱、核心路线、异步阅读和助手四个测试文件共 28 项全部通过，包含五种图谱视口及隔离 SQLite 记录比对。本次未复跑全站端到端套件。

### 调度器中断后的复核

调度器在共享包运行 Vitest 2.1.9 时报告工作进程请求 `/@vite/env` 超时。该次只完成了 4 项，不能计为通过。保留返工代码和测试配置，21:35 重新执行 `pnpm test`，内容解析、共享包、服务端和前端分别通过 18、10、320、52 项。另连续三次执行 `pnpm --filter @career-atlas/shared test`，每次两个文件、10 项均通过。现有日志无法确定首次超时的根因，未放宽超时或排除测试。运行结果见[返工测试摘录末尾](evidence/knowledge-graph-reading/filter-checks.txt)。

再次执行 `pnpm build` 通过，逐项核对生产清单、首屏依赖和文件字节数，与返工清单一致。沙箱内 Chrome 启动即退出，未进入页面断言。获准在沙箱外使用同一隔离配置复跑两条筛选框用例，均通过，生成的两份 JSON 与上文归档逐字节一致。
