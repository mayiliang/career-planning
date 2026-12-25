# JS-06 ES Modules 与模块边界考核

独立版本 `js06-modules-v1`，活动 `strict-practice@js06-modules-v1`。直接前置为 JS-05，React 和 Vue 入口只推荐静态模块读段。正式题源及代码以 [JS-06 知识点](../knowledge/knowledge-base/01-javascript-browser.md#js-06)、[中文主讲义](../knowledge/chinese-guides/js-06-es-modules-module-boundaries.md#js-06)和[多文件摘要](../knowledge/assessment-contracts/js06-modules-v1.json)为准。

## 从原题到操作证据

| 原要求 | 固定输入与可复核证据 |
| --- | --- |
| 静态依赖、实时绑定、循环初始化、动态导入与导出边界的资料定位 | 在题下的中文主讲义和 MDN 定位对应小节。说明每一处怎样解释工程观察。第三方官方英文页面只用于作者核验。 |
| 解释 a/b 循环求值和缺失模块 | 八组入门示例保留 a/b 固定环。组合中 `rules → progress → rules`，记录实际读取 `ready` 抛 ReferenceError 的文件位置。初版单改为 var 得到 undefined，保持 const 且延迟到函数调用得 true，两项均不消除图中的环。 |
| 重构循环与公开入口 | 资料卡保留 HTML 可读。提取 base 以后，保留 `boot → progress → rules → base` 与 `progress → base`。再分别断言配置完成先于入口，直接读取从 0 到 1，先取的快照为 0。Node 夹具 `@example/study` 与 `/format` 可导入，既有私有文件对应的包子路径 `/private` 拒绝解析。交前后图、按路径标记的源码、日志及包导出表。 |
| 受限排错及最小修复 | 只检查循环依赖、顶层执行顺序、导出/错误边界。以堆栈定位尚未初始化的绑定，用配置完成与入口记录证实顶层等待。对照 `missing.mjs` 的 404、`chart.mjs` 的 200 但顶层抛错、同一求值故障被空 catch 吞掉及恢复后的成功。独立观察每步效果，再回归组合版。两次启动、派发、停止、再派发在旧监听得到 2、4，修复后为 1、1。 |
| 三分钟学习复述 | 向维护者说明绑定与值、初始化和可选模块的错误处理层、资源归属。用章节与可复核日志支持独立解释。 |
| 仅删除动态导入目标的延迟复测 | 从已修复工程只删除 `chart.mjs`，依赖方向、调用点、包导出表和其他源码保持原样。新文档点击后捕获网络拒绝并显示降级，正文和进度继续可用。交删除差异、失败 UI、拒绝记录、实时绑定及清理回归、Node 公开路径回归。恢复原文件后在新文档重新验证图表成功。 |

## 逐题与独立性

练习只核对首考题 3、4，提交工程源码及文字记录。挑战 AUTO 解析为 CODING。第 3 题为 JavaScript 编码提交，另外四题分别为资料定位、机制、排错和复述。源码写在第 3 题答案内并按相对路径标记。运行证据来自浏览器与 Node 终端。服务保存源码和记录，空源码、纯注释或仅有结构草稿均不能获得语义通过。模型须将实际结果与源码和规则对照，不得声称审阅了未传入的截图、录像或运行记录。

M1 可请求至提纲级的帮助，M2 可请求至提示级。M3 与 M4 独立作答。M4 要求已独立通过 M3 且间隔至少七天。M4 五题分别定位动态拒绝与删除差异、解释正文继续可读和失败种类、提交复测工程与记录、定位并恢复、交接变式。题目保留原题序号以便审计。首考否决项包括延时或全局变量掩盖循环、吞掉拒绝、绕过公开表面、用草稿或截图替代源码与实测，以及复述仅摘抄原文。复测只允许上述单文件变动。

## 发布与历史

先收齐完整三级小节并验证源码摘要，检查 24,000 字符预算，再依阶段过滤。36 个摘要以示例组和相对路径为键。练习和 M1–M3 排除单文件删除复测。M4 排除首考故障操作与独立吞错对照小节，保留模块机制、修复版源码与失败例对照所需的解释。创建时保存机制正文、摘要和阶段合同。评分、重评使用创建时的快照。缺节、摘要失配或超限时仅能保存练习草稿，挑战不入库。

保持原知识点标识、讲义路径、锚点和八组示例 ID。历史 `strict-practice` 和结构草稿保持只读，版本化活动独立保存。[原题归档](../knowledge/assessment-contracts/framework-foundation-legacy.json)用于无快照历史答卷，只结合当时保存的题目依据。新版缺快照拒绝重评。无需迁移个人数据表。

- 隔离 SQLite 用例覆盖真实导入和重复导入、M1–M4 生成、模拟练习与评分请求、快照重评、历史依据、完整性与外键检查。[服务端证据](evidence/js-06/server/)
- 正文夹具实测使用浏览器控制台、网络、DOM 与 Node。练习及挑战请求的返回值是测试模拟。[浏览器与 Node 实验](evidence/js-06/examples/)

## 一手资料核验

2026-12-24（Asia/Shanghai）核对了官方在线文档。中文 MDN 指南的导出、导入、动态加载与循环小节用于首考资料定位。Node 文档用于作者核对宿主行为与包边界。[MDN JavaScript 模块](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Modules) [MDN import()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/import) [Node.js ECMAScript modules](https://nodejs.org/api/esm.html) [Node.js Packages](https://nodejs.org/api/packages.html)
