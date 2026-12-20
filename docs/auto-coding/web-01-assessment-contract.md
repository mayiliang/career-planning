# WEB-01 姓名表单与键盘考核

2026-12-20，基线 d36b150。版本 `web01-name-v1`，练习活动 `strict-practice@web01-name-v1`。保留原知识点、路径、六个示例标识和所有旧标题。新小节加入 B04 目录。WEB-01 无站内硬前置，React、Vue 与暂不学习框架的推荐规则不变。仅此点新增考核就绪，JS-01、JS-03 不变。

## 逐题追溯

[旧题存档](../knowledge/assessment-contracts/framework-foundation-legacy.json)按 WEB-01 读取。[当前题源](../knowledge/knowledge-base/01-javascript-browser.md#web-01)是题干与标准的唯一入口。以下小节均在[主讲义](../knowledge/chinese-guides/web-01-html-semantics-forms-accessibility.md#web-01)。

| 旧题意图 | 小节与输入 | 操作、预期与评分证据 |
| --- | --- | --- |
| 1 定位 label、错误、焦点、ARIA | 名称描述与状态分别回答一个问题、用原生 dialog 完成一次进出弹窗、下表官方小节 | 写出资料名、小节及其支持的断言。区分原生交互与描述关系，外链只提供定位信息 |
| 2 解释 div 模拟按钮和无名弹窗 | 链接负责去哪里按钮负责做什么、分别破坏名称归焦和描述 | 比较键盘激活、字段标签、按钮文本、弹窗标题关联与关闭目标。树上分别读三个节点 |
| 3 必填姓名与设置弹窗 | 在同一页填写姓名和调整设置、留下别人能复核的记录 | 可运行 HTML。空提交回 person，帮助与错误同时成为描述。改为林小禾，只收一对 guest。settings → dense，取消、保存、Escape 回 settings，重开核对草稿。交步骤或录像、实际 DOM、树快照与摘录、焦点序列 |
| 4 按钮无名、关闭到 body、错误未关联 | 分别破坏名称归焦和描述 | 保留旧症状作诊断线索。固定代码主动转到 person，不能照抄 body。只改名称、弹窗调用与归焦、描述。三个单错及组合都跑相同键盘路径，依次恢复按钮、归焦、描述，每步比较剩余异常和反证。另删标题引用作对照 |
| 5 三分钟复述 | 动态提示要出现也要适度、留下别人能复核的记录 | 说明 ARIA 可能覆盖可见名称、错误如何连回字段，区分状态通知与实际听到的内容 |

练习只取第 3、4 题及首考资料，保留编码栏目。活动的脚本执行语言为空，表单源码由学习者保存为 HTML 后在浏览器打开。不会把 HTML 当 TypeScript 或无 DOM 的 Worker 脚本。只有起始注释不能交给语义评分。新挑战 AUTO 落库为 CODING，第 3 题是 CODE_WRITE，语言 html，其他四题为 ESSAY。生成在本地完成，没有远程生成调用。M1、M2 允许的帮助上限分别为提纲、提示，M3 与 M4 独立完成。只做鼠标操作、缺树证据、原生控件被伪装或修复后仍错误均不能通过。评分根据文字记录，录像与图像由人复核。

## 复测只改变首次报错的时机

通过 M3 至少七天后，按《只把首次提示提前到失焦》切换 onLeave。五题依次定位失焦与取证小节、解释一轮的边界、交 HTML 和单行差异及全路径证据、用重复提交与修正再失效反证聚焦必然再通知、说明还原与不变量。排错题不要求再注入首考故障。

- 空姓名 Tab 到 submitName 就显示关联错误。Enter 阻止提交并定位 person。重复 Tab、Enter 仍只有一次向 notice 写入非空错误提醒。新页面直接 Enter 也阻止提交、定位姓名并提醒一次。
- 输入有效值清除错误，再删空、Tab 才进入下一轮。guest、标签与弹窗不变。另从姓名经提交按钮进入设置，核对取消、保存、Escape 和重开。
- 抢回失焦焦点、重复通知、无效提交成功、改变其他协议或缺本题证据均否决。描述变化、焦点移动、清空状态及成功反馈单独记录。真实播报须有实测依据。

## 题源和技术核验

2026-12-20（Asia/Shanghai）逐篇核对以下在线正文。日期为本次读取版本，能在返回正文确认的 MDN 更新日期另列。中文五篇作为题面参考，评分正文取自已审读的本地小节。

| 资料 | 阅读位置和用途 |
| --- | --- |
| [MDN ARIA](https://developer.mozilla.org/zh-CN/docs/Web/Accessibility/ARIA) | 开头原生元素警告及“支持”。原生语义优先，辅助技术组合需要实测。更新于 2025-06-25 |
| [MDN dialog 元素](https://developer.mozilla.org/zh-CN/docs/Web/HTML/Reference/Elements/dialog) | “无障碍考虑”“使用说明”。autofocus、showModal、Escape、method=dialog 和返回值。更新于 2026-04-10 |
| [MDN label](https://developer.mozilla.org/zh-CN/docs/Web/HTML/Reference/Elements/label) | “属性”中的 for 与同文档 id 的关联，显式与隐式标签 |
| [MDN 表单数据校验](https://developer.mozilla.org/zh-CN/docs/Learn_web_development/Extensions/Forms/Form_validation) | “required 属性”、validity.valueMissing 表和 novalidate 示例。自动提示与脚本读取约束可分开 |
| [MDN FormData](https://developer.mozilla.org/zh-CN/docs/Web/API/FormData/FormData) | “参数”和构造示例，核对传入 form 后收集的表单值。更新于 2024-07-27 |

另以 [MDN blur](https://developer.mozilla.org/en-US/docs/Web/API/Element/blur_event)（更新于 2026-10-26）核对失焦、不冒泡和不可取消，以 [WAI 表单通知](https://www.w3.org/WAI/tutorials/forms/notifications/)核对 aria-describedby 的错误关联，以 [APG 模态弹窗](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)核对初始焦点、退出返回及例外。这三篇供编写者核验。姓名、文案、必填只判空、一次写入和固定焦点顺序是本题约定。

## 版本和保护

全量先校验 13 个完整小节和[十份代码摘要](../knowledge/assessment-contracts/web01-name-v1.json)，上限 24,000 字符。表格示例独立执行，不进入本次任务。首考与练习排除失焦补丁，复测排除三处故障小节及补丁。缺节、摘要不符或超预算时只保留结构草稿，挑战在写会话和调用模型前拒绝。评分使用创建时保存的分阶段题源、标准和完整正文，重评不重新选节。

旧 strict-practice 解析为 framework-foundation-legacy，只读保留。没有机制快照的旧挑战显示历史依据限制，沿用原题、sourceBasis 和归档标准。新版缺快照拒绝评分。没有变更表结构或重写用户记录。见[验证与证据](web-01-validation.md)。
