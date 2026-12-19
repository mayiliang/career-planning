# VUE-03 模板与原生表单考核合同

2026-12-18（Asia/Shanghai），版本 `vue03-editor-v1`，唯一直接前置为 VUE-02。[权威题源](../knowledge/knowledge-base/11-vue-development.md#vue-03)与[主讲义](../knowledge/chinese-guides/vue-03-template-directives-events-forms.md#vue-03)共用同一组输入。练习活动为 `strict-practice@vue03-editor-v1`，练习和挑战用 CODING，在 VUE-01 工程运行 App.vue。站内只收源码和说明，脚本自检不能执行组件。VUE-02 继续使用 DEBUGGING 文本报告。

## 从旧题逐项追踪

| 旧要求 | 教学位置 | 这次怎样做与判断 |
| --- | --- | --- |
| 题 1 限定资料，定位指令、事件和表单 | 文本插值与属性绑定、列表 key、prevent 和 stop、原生控件 | 逐项写出资料名、具体小节和它能验证的断言。补足列表身份和条件作用域 |
| 题 2 闭卷解释 DOM、状态、默认行为，模板无副作用 | 事件处理器、中文输入、输入过程、先看草稿再看焦点 | 从输入到草稿、submit、载荷，另从可见列表到节点和实际焦点。解释 .number、.prevent 和 .stop，模板求值不写业务状态 |
| 题 3 同名编辑项与中文草稿 | [三份同名资料的编辑页](../knowledge/chinese-guides/vue-03-template-directives-events-forms.md#三份同名资料的编辑页) | a、b、c 标题都为资料，标签含 ID，初始备注空、数量文本 2、未收藏、无日期。隐藏 a 后 b 原引用不变，恢复 a 时从源记录读回草稿 |
| 题 3 排序后仍对应原 ID | [先看草稿再看焦点](../knowledge/chinese-guides/vue-03-template-directives-events-forms.md#先看草稿再看焦点) | 首考改用过滤和删除造成的位置变化。b 聚焦时删 a，b 保留草稿和节点。删当前行依次选下一条、上一条、过滤按钮。删除清除对应草稿，主动操作过滤按钮不夺焦点。反转移到 M4 |
| 题 3 四类字段、键盘路径、录像、DOM 和 payload | [逐次核对提交记录](../knowledge/chinese-guides/vue-03-template-directives-events-forms.md#逐次核对提交记录) | b 写“先读”，数量清空按 Enter 得 null、false、null。非法非空不追加。改 3、勾选、选 2026-12-18 后按钮保存得数字 3、true 和日期字符串。逐条核对 ID、原文、类型、次数，选词期间为零 |
| 自定义日期组件 | 本点改为原生 date，按[基础路线裁决](framework-foundation-route-contract.md)拆分 | [VUE-04 已承接](vue-04-assessment-contract.md)。父层传入 modelValue 为 YYYY-MM-DD 或 null，子组件选择、清空各发一次 update:modelValue，检查事件名、值与类型，父层接受后提交同一值，非法值不得写入。[组件和父层载荷实测](vue-04-validation.md) |
| 题 4 四个注入错误与三项假设 | [四份独立的表单故障](../knowledge/chinese-guides/vue-03-template-directives-events-forms.md#四份独立的表单故障) | 每次重置，逐一应用 index、scope、zero、ime。分别比较 b 与原节点、条件诊断、空串到 0、选词期间日志。每项交预期、实际、三项假设、两项反证、根因、限制在模板或事件表单层的最小修复和同操作回归 |
| 题 5 解释 key 与删除后的草稿归属 | 列表 key、先看草稿再看焦点 | 说明同一文本为何可能来自新节点，区分删前项和删本行，指出状态所有者和下一键落点 |
| 复测只启用排序 | [只启用反转排序](../knowledge/chinese-guides/vue-03-template-directives-events-forms.md#只启用反转排序) | 仅将 allowReverse 改为 true。完整列表 c 写“周末读”按 F6，从第三到第一。检查原引用、自然焦点与恢复焦点、草稿和实际提交 ID，再跑过滤、删除、四字段和组合守卫。五题依次交定位、机制、差异与运行证据、对两种错误判断的反证、回归交接 |

## 计分与历史

- 练习只评题 3、4。M1 至 M3 使用首考五题，排除反转节与复测标准。M4 使用同一变量的五项交付，排除故障节与首考否决项。完整检查 [15 个代码块](../knowledge/assessment-contracts/vue03-editor-v1.json)和 14 个三级小节后才按阶段筛选。缺节、摘要不符或完整正文超过 24,000 字符时只存结构草稿，创建挑战在请求前失败。
- 正确实现必须稳定标识、支持键盘、模板无业务副作用，提交证据覆盖真实值与类型。错误版的失败用来证伪。缺少录像时间码、逐步 DOM 和载荷证据不能通过，复测只测 b 或多改条件也不能通过。录像随项目交人工复核，答卷粘贴与时间码对齐的操作日志。文本模型只评收到的材料，文件名、源码关键词和截图无法证明运行行为。
- 创建时冻结题源、阶段规则和机制，评分与重评读取该快照。[旧题档案](../knowledge/assessment-contracts/framework-foundation-legacy.json)取自 3ecb387，保留旧排序冲突和自定义日期要求供历史解释。strict-practice 与 foundation-structure-draft 按原活动只读，缺快照的旧挑战显示历史依据限制。未改动 ID、分组、路径、原章节或原八个示例，无个人记录迁移。验证见[报告](vue-03-validation.md)。

## 来源分工

2026-12-18（Asia/Shanghai）核对 Vue 3 中文在线正文和 MDN 英文正文。在线指南未标 Vue 补丁号，运行版本另见报告。模型使用中文讲义全文选节，官方链接只提供定位。题源每个外部页面保留一个定位，相关第二小节在讲义延伸阅读列出。

- [模板语法的调用函数](https://cn.vuejs.org/guide/essentials/template-syntax#calling-functions)说明求值可能重复，支持检查副作用。[列表的 key](https://cn.vuejs.org/guide/essentials/list#maintaining-state-with-key)和[条件与循环](https://cn.vuejs.org/guide/essentials/list#v-for-with-v-if)支持就地更新、身份与作用域诊断。
- [事件修饰符](https://cn.vuejs.org/guide/essentials/event-handling#event-modifiers)区分默认行为与传播。[表单文本](https://cn.vuejs.org/guide/essentials/forms#text)、[复选框](https://cn.vuejs.org/guide/essentials/forms#checkbox)与[数字转换](https://cn.vuejs.org/guide/essentials/forms#number)说明组合输入、布尔绑定与空串。[DOM 更新时机](https://cn.vuejs.org/guide/essentials/reactivity-fundamentals#dom-update-timing)支持更新后查询。
- [日期值](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/date#value)、[提交事件](https://developer.mozilla.org/en-US/docs/Web/API/HTMLFormElement/submit_event#description)和[组合标记](https://developer.mozilla.org/en-US/docs/Web/API/KeyboardEvent/isComposing)用于核对值格式、提交路径和组合区间。[activeElement](https://developer.mozilla.org/en-US/docs/Web/API/Document/activeElement)与[focus](https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/focus)分别用于读取和设置焦点。
- 三条初值、数量范围和空值编码、过滤删除、焦点回退、证据格式与复测顺序是本站教学约定。浏览器实际失焦与类型诊断只代表本轮环境。
