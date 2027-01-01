# 公式打包与阅读验证 · #41

2027-01-01，Asia/Shanghai。工作副本 auto_coding，以 a0caca7 为基线。两次生产构建沿用同一锁文件、Node 22.14.0、pnpm 12.10.1、Vite 6.4.4、Rollup 4.64.0 和 TypeScript 5.7.3。默认 pnpm 启动器切换版本失败，改用调度环境 bin 中的同版可执行文件。未修改依赖、预算或目录编码。

## 为什么可以共享这一条导入

[锁文件](../../pnpm-lock.yaml)与本地包声明显示，@mdit/plugin-katex 1.1.3 要求 ^0.18.9，Mermaid 11.17.2 要求 ^0.16.47。范围没有交集。应用直接依赖的 0.18.10 与正文插件、样式及字体已经配套。根据 [Vite 6 共享配置](https://v6.vite.dev/config/shared-options#resolve-dedupe)和[当前说明](https://vite.dev/config/shared-options.html#resolve-dedupe)，仅在 [Web 的 resolve.dedupe](../../apps/web/vite.config.ts) 中指定 katex，统一从 Web 根解析。项目外、服务端和独立 Node 脚本仍按各自依赖解析。Mermaid 在 Web 中使用了声明范围外的版本，后续升级需要重跑验证。

- [正文](../../apps/web/src/utils/markdown.ts)经 markdown-it 15.0.2、@mdit/plugin-tex 1.1.2 和插件静态引入 renderToString。行内和独立公式分别传 displayMode，默认输出 HTML 与 MathML，throwOnError 为 false。原始 HTML 关闭，链接检查与 DOMPurify 保留。代码、脚注和围栏沿用原规则。旧版 math 围栏已经生成公式，却被外层代码框套上深色背景和无效的复制按钮，见[旧版窄屏](evidence/formula-bundle/before-fence390.png)。现在只对插件精确识别的 math 围栏直接返回公式，普通代码继续高亮和复制。
- [渲染组件](../../apps/web/src/components/MarkdownRenderer.vue)静态引入 katex/dist/katex.min.css，遇到图形才动态导入 Mermaid，保留 strict、缓存、修订号检查及错误反馈。按 [Mermaid 11.17.2 的数学说明](https://raw.githubusercontent.com/mermaid-js/mermaid/mermaid%4011.17.2/packages/mermaid/src/docs/config/math.md)和[该版源码](https://raw.githubusercontent.com/mermaid-js/mermaid/mermaid%4011.17.2/packages/mermaid/src/diagrams/common/common.ts#L300-L345)，图内双美元标记触发动态导入，默认走原生 MathML，强制兼容模式走 htmlAndMathml。两者均以展示模式渲染，遇错抛出，去掉 annotation。未开启回退且缺少 MathML 时仍走原提示。[当前官网](https://mermaid.js.org/config/math.html)已是 v13，不能直接套用。官网 /11/config/math.html 未能打开，采用上述版本标签正文。
- 同日查阅 [KaTeX 选项](https://katex.org/docs/options.html)、[支持函数](https://katex.org/docs/supported.html)、[0.18.10 发布页](https://github.com/KaTeX/KaTeX/releases/tag/v0.18.10)及[版本源码](https://raw.githubusercontent.com/KaTeX/KaTeX/v0.18.10/katex.ts#L65-L115)。官网文档标示 0.19.6，实际行为用本地两个版本验证。[八组对照](evidence/formula-bundle/modes.json)按图内参数调用，再去换行和 annotation。复杂度、分式上下标、求和的 MathML 逐字一致，缺分母均抛 ParseError。混合输出中 base、strut、sizing 增加 katex- 前缀，与现有 0.18.10 样式一致。仅在对照中去掉这些前缀后样本一致，产品保留原输出。没有据此外推任意 TeX 都等价。

## 生产产物

[基线](evidence/formula-bundle/before.json)与[最终结果](evidence/formula-bundle/after.json)按字节统计。两次分别执行 pnpm build，并用同配置 Vite build 的只读 generateBundle 钩子记录 chunk.moduleIds 与 getModuleInfo 的 importers、dynamicImporters。首屏按 manifest 入口静态依赖闭包计算，全部 JS 累加 dist/assets 下每个 js 文件。gzip 是对每个文件运行 Node gzipSync 后求和，不能代表一次浏览的流量。

| 项目 | 改前 | 改后 |
| --- | ---: | ---: |
| JS 文件数 | 86 | 85 |
| 全部 JS | 8,388,233 | 8,128,053 |
| 距 8 MiB | 375 | 260,555 |
| 全部 JS 分文件 gzip | 2,495,384 | 2,418,220 |
| 首屏 JS | 281,586 | 281,586 |
| 首屏 CSS | 31,142 | 31,142 |
| 最大常规块 cynefin | 690,855 | 690,855 |
| 按需 TypeScript | 3,570,839 | 3,570,839 |
| 独立 KaTeX 0.16.47 | 261,329 | 0 |
| MarkdownRenderer JS | 491,707 | 492,804 |
| Mermaid 核心 | 666,976 | 667,028 |
| MarkdownRenderer CSS | 40,777 | 40,777 |
| KaTeX 外置字体文件（59 个） | 1,072,948 | 1,072,948 |

净减 260,180 字节。独立解析器移除后，正文块增加 1,097 字节，图形核心增加 52 字节。仅去重时总量为 8,127,983，修复围栏再增加 70 字节。两条导入最终落到 MarkdownRenderer 内同一个 katex.mjs。[生产构建断言](../../apps/web/scripts/check-formula-bundle.ts)要求最终只有一个解析器模块，同时存在插件的静态边与 Mermaid 动态边。断言不依赖产物哈希。若上游改入口、导入方式或自带解析实现，需重新核查模块与资源。

## 实际资源与页面

Chrome 159.0.8154.113，Playwright 使用生产预览。沙箱内 Chrome 启动退出，经审批后在沙箱外运行。临时配置复用项目 globalSetup 的服务启动和清理，跳过重复构建，预览已构建的 dist 或基线副本。端口为 42730/42731、42930/42931。各组在工作副本 tmp/e2e 建独立 SQLite 数据目录，关闭真实配置、备份及模型密钥。没有访问用户数据库或付费模型。

[冷启动测试](../../apps/web/e2e/formula.spec.ts)每例新建浏览器上下文，先通过本地 API 保存样本，再打开 CS-03 的笔记预览。1280×720，等正文或节点内容可见且字体就绪。下表仅计 /assets/ 下的资源。记录顺序为路径、Resource Timing 的 encodedBodySize 和 decodedBodySize，单位字节，不含请求头和 API。

| 样本 | 资源数 | 编码后 | 解码后 | KaTeX 字体数 |
| --- | ---: | ---: | ---: | ---: |
| [纯文本](evidence/formula-bundle/text.json) | 18 | 406,160 | 1,182,402 | 0 |
| [行内公式](evidence/formula-bundle/inline.json) | 20 | 448,872 | 1,225,114 | 2 |
| [普通图](evidence/formula-bundle/flow.json) | 27 | 606,164 | 1,961,896 | 0 |
| [节点公式](evidence/formula-bundle/math.json) | 27 | 606,164 | 1,961,896 | 0 |
| [强制混合输出](evidence/formula-bundle/legacy.json) | 29 | 648,876 | 2,004,608 | 2 |

纯文本预览仍加载带公式能力的 MarkdownRenderer。纯文本和行内公式两组未请求 Mermaid，五组都未请求 TypeScript。节点公式和普通图请求相同的 JS，兼容模式另取本地字体。测试分别定位节点内原生 mfrac 和混合输出中可见的 HTML 分式。

[CS-01 讲义](../knowledge/chinese-guides/computer-science-for-frontends.md#cs-01)第 17 行以普通文本讲解数组扩容。测试将该例的 O(n) 与摊还 O(1) 写成中文相邻的行内公式，保留原讲义。独立夹具补充分式、上下标、求和、数学围栏、60 项横滚、代码里的美元符号、脚注和链接。

| 检查 | 1440×1000 | 390×844 |
| --- | --- | --- |
| 页面地址、节点坐标和版本 | [CS-01](evidence/formula-bundle/1440.json) | [CS-02](evidence/formula-bundle/390.json) |
| 旧笔记和图内分式 | [桌面](evidence/formula-bundle/original1440.png) | [窄屏](evidence/formula-bundle/original390.png) |
| 缺分母与未闭合节点 | [桌面](evidence/formula-bundle/error1440.png) | [窄屏](evidence/formula-bundle/error390.png) |
| 修正、围栏、横滚和代码 | [桌面](evidence/formula-bundle/revised1440.png) | [窄屏](evidence/formula-bundle/revised390.png) |
| VUE-02 列表计算图 | [桌面](evidence/formula-bundle/vue1440.png) | [左端](evidence/formula-bundle/vue390.png)、[右端](evidence/formula-bundle/vue-right390.png) |
| JS-07 原文查阅和返回 | [请求与位置](evidence/formula-bundle/after-js-01-1440.json)、[复制](evidence/formula-bundle/after-js-01-1440-copy.png) | [请求与位置](evidence/formula-bundle/after-js-01-390.json)、[复制与横滚](evidence/formula-bundle/after-js-01-390-copy.png) |

在基线副本和改后预览中分别插入同格式的历史笔记，原始 Markdown 与版本 1 均含公式及流程图。键盘切换预览，等待超过 1,200 ms 保存窗口，再逐字段比较笔记及历史行。只读无变化。先后输入不完整流程图、节点内错误公式、普通图，快速改为其他图及纯文本，再恢复原图并补全正文。两种宽度本次均从一版变成两版。首版原样保留，末版和重开后的编辑框逐字匹配。测试允许编辑停顿触发中间版本，检查连续版本号与最新内容。没有持久化变更。

图内检查覆盖分式和上下标元素、字符内容、节点边界及 SVG 边界。窄屏在图内横滚可读 VUE-02 两端，页面本身无需横滚。截图中的助手没有遮住目标分式、复制按钮和阅读节点。窄屏笔记下方的格式提示末尾有时与助手重叠，旧版也可见，滚动可移开。本轮未调整全站助手。错误提示仍保留上游英文解析详情。未测实体手机、其他浏览器、无 MathML 的真实旧环境或学习效果。

## 检查与撤销

- pnpm content:check、pnpm content:links、pnpm lint、pnpm test、pnpm build 和 node apps/web/scripts/check-bundle-budget.mjs 通过。单测 18 + 21 + 354 + 57，共 450 项。1,700 个本地链接无失效，953 个远程地址无明确失效，[地址一](https://www.cac.gov.cn/2025-10/17/c_1762449728720008.htm)、[地址二](https://www.cac.gov.cn/2026-07/24/c_1786638883119336.htm)、[地址三](https://www.cac.gov.cn/2025-03/14/c_1743654684782215.htm?s=08)网络请求失败，未核实。
- node --experimental-strip-types --test apps/web/scripts/compact-learning-catalog.test.mjs 三项通过，覆盖所有目录字段、自定义路径和发音清单。用前后模块记录回放构建检查，双解析器、去掉动态导入两个反例均被拒绝。
- Playwright 通过项目测试目录运行，设置 FORMULA_EVIDENCE 和 ITERATION_EVIDENCE 为工作副本内已建目录可留档。基线先走两组笔记操作，定位围栏问题。共享解析器后运行 core-route、experience、framework-route、iteration-reading、js07-contract、knowledge-graph 的相关用例。前十四例使用修复围栏前的共享构建，包括目录、链接、复制、局部查阅、刷新与返回、方向、焦点及暂缓。从 JS-01、JS-03 进入 JS-07 后未向目标发送进度写入。公式套件七例在最终产物通过。
- [逐例结果](evidence/formula-bundle/playwright.txt)中首轮 24 项通过 23 项。JS-07 桌面挑战等待 M4 时超时。并行重建替换了预览目录，trace 记录到旧版 MarkdownRenderer-C6llNHrX.js 等资源返回 404。固定最终产物后在独立端口重跑该例通过，窄屏同样通过。旧挑战显示原题、原答卷和原反馈。后续并行验证应给每份构建使用独立预览目录。测试只覆盖已有协议和模拟失败，不评价真实模型评分。

回滚时一并撤去 Vite 中的 katex 去重和 checkFormulaBundle 注册，再以原锁文件构建。数学围栏的修复独立可留。若要完全复现基线，再撤去其直接返回分支和对应断言。预算不变，完整回滚会恢复双解析器和极少余量。无需重写笔记或回滚数据库。
