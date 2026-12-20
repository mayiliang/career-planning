# 11 Vue 3 项目开发

所有“通过”均需满足[统一考核规则](00-assessment-rules.md)。VUE-01 先完成讲义固定入口工程；后续知识点按各自合同使用 Career Atlas 项目证据。

### 项目与响应式基础

## VUE-01 Vite 脚手架、SFC 与项目结构

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文主讲义：VUE-01 Vite、SFC 与项目结构](../chinese-guides/vue-01-vite-sfc-project-structure.md#vue-01)、[Vue Quick Start](https://cn.vuejs.org/guide/quick-start.html)、[Single-File Components](https://cn.vuejs.org/guide/scaling-up/sfc.html)、[Vite 为什么选择 Vite](https://cn.vite.dev/guide/why)。覆盖范围：沿 HTML、main.ts、App.vue 和两份独立卡片追踪页面，讲清脚手架、SFC 编译、模块与实例、开发/生产、目录、双端别名、公开环境变量、资源、开发代理、HMR、Scoped CSS、锁文件及类型与产物核对；完整文件标明路径和组合方式。
- 严格考核：挑战类型：CODING；首考题 1（资料定位）：只允许使用《中文主讲义：VUE-01 Vite、SFC 与项目结构》《Vue Quick Start》《Single-File Components》《Vite 为什么选择 Vite》；外链仅作参考索引，评分依据是中文主讲义的完整机制。定位中文主讲义的入口、实例隔离、别名、公开配置和 scoped CSS 章节；首考题 2（机制解释）：说明 HTML→main.ts→App.vue→ReadingCard.vue，区分模块求值与实例 setup、SFC 编译与浏览器执行；首考题 3（最小产出）：按中文讲义“建立可复现的练习工程”和“固定入口练习与单变量排错”实现无 Router 的双资料卡片项目。固定输入为两张卡片 25/30 分钟、@/ReadingCard.vue、VITE_API_BASE=/api、提示开关 false；提交全部源码、项目树、dev/typecheck/build/preview 日志和产物清单；断言第一张展开不影响第二张、公开配置显示 /api 与 false、卡片 scoped 标题不命中外部 h2；首考题 4（受限排错）：分别注入并恢复正文表格四项故障：只删除 Vite 别名、删除公开地址变量、删除 scoped、mount 改为 #missing；每项提交失败证据、可证伪假设、最小修复和回归；首考题 5（学习复述）：向只熟悉 HTML 与 JavaScript 的同学追踪一张卡片如何显示，解释类型检查与构建为何不能互相替代。复测变式：只把第二张卡片 minutes 从 30 改为 45；入口、配置和第一张卡片不变，交付类型/构建日志和两张卡片独立展开后的 25/45 断言。命题边界：framework-entry-v2，不要求 React、Router、懒加载或独立路由 chunk。
- 通过标准：dev/typecheck/build/preview、实例隔离、入口追踪、公开配置和样式边界均有可复核证据；四项故障单独诊断并恢复。否决项：只交脚手架截图、用 dev 代替类型/生产验证、将配置前缀当加密。结构自检不等于语义通过。评估边界：仅按本点固定输入、中文正文机制与可复核产出评分。
- 预计耗时：资料 105 分钟；练习 165 分钟；项目 150 分钟；考核 90 分钟；复测 75 分钟

## VUE-02 `ref`、`reactive`、`computed` 与响应式边界

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文主讲义：VUE-02 ref、reactive、computed 与边界](../chinese-guides/vue-02-ref-reactive-computed-boundaries.md#vue-02)、[十项预测表](../chinese-guides/vue-02-ref-reactive-computed-boundaries.md#十项预测表)、[筛选实验](../chinese-guides/vue-02-ref-reactive-computed-boundaries.md#筛选实验)、[逐个复现四种筛选故障](../chinese-guides/vue-02-ref-reactive-computed-boundaries.md#逐个复现四种筛选故障)、[只替换筛选容器](../chinese-guides/vue-02-ref-reactive-computed-boundaries.md#只替换筛选容器)、[响应式基础](https://cn.vuejs.org/guide/essentials/reactivity-fundamentals#dom-update-timing)（小节：DOM 更新时机；重点：状态写入与 DOM 提交）、[计算属性](https://cn.vuejs.org/guide/essentials/computed#best-practices)（小节：最佳实践；重点：计算时保留源数据）、[响应式 API 进阶](https://cn.vuejs.org/api/reactivity-advanced#shallowref)（小节：shallowRef()；重点：整体替换与对象身份）。覆盖范围：以中文讲义的十项预测、筛选组件、四份独立补丁和浅层变式为准，外链用于核对机制。
- 严格考核：挑战类型：DEBUGGING；首考题 1（资料定位）：只允许使用《中文主讲义：VUE-02 ref、reactive、computed 与边界》《十项预测表》《筛选实验》《逐个复现四种筛选故障》《响应式基础》《计算属性》《响应式 API 进阶》，定位十项预测表、筛选实验和四种故障，分别列出支持解包、纯度和身份检查的小节与断言；首考题 2（机制解释）：闭卷画出输入 vue 到 filters、visibleItems、总分钟与 DOM 提交的依赖链，说明 ref、reactive、computed 与普通实例的分工，比较 getter 内外解构；首考题 3（最小产出）：按十项预测表先预测再运行，提交逐项输出、原因及实际日志，至少 9/10。提交筛选组件源码，依次刷新、勾选未完成、输入 vue、标为完成，每步发送并核对，交触发日志、状态表、列表与 DOM 断言（3/90、2/65、1/35、0/0）、ReaderEngine 收到的 ID、引用相等与 isReactive 检查；首考题 4（受限排错）：仅改状态形态与派生层，分别应用并撤销浅层追加、求值排序、代理实例、结果副本四个补丁。每例交三项假设、两项反证、根因、最小修复和回归日志，分别比较源长度与派生计数、求值前后源顺序、实例身份与 ID、完成后的条件与副本；首考题 5（掌握挑战）：解释用 watch 同步副本增加哪些责任，区分草稿与生效条件的拥有者、应用和取消动作。复测变式：仅应用 vue02-retest，把 filters 从 ref 换成 shallowRef，仍整体替换 .value。固定数据、四步操作、派生规则、发送时机和 ReaderEngine，交差异、触发日志、状态表、DOM、ID 与身份断言，解释四步结果为何不变，不做嵌套写入。复测题源包含《只替换筛选容器》。命题边界：只依据中文讲义和题内操作，不按内部调用次数评分，不据代理推断性能。
- 通过标准：首考：资料定位与读写链准确，说明解构、watch 同步责任和草稿所有权，十项输出及原因至少 9/10，四步状态与 DOM、ID 和身份一致，四种故障分别证伪并修复。复测：仅改变筛选容器，提交实际差异与触发日志，解释整体替换，四步状态与 DOM 仍为 3/90、2/65、1/35、0/0，收到相同 ID 且保留未代理的原实例。首考否决项：用 watch 维持重复派生、忽略解构、只靠试错或只交页面截图、缺少三项假设与两项反证。复测否决项：混入就地写入、更换实例、遗漏状态或身份检查。评估边界：只评本阶段产物，故障复现时的错误结果用作反证。
- 预计耗时：资料 105 分钟；练习 165 分钟；项目 150 分钟；考核 90 分钟；复测 75 分钟

## VUE-03 模板语法、指令、事件与表单

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文主讲义：VUE-03 模板、指令、事件与表单](../chinese-guides/vue-03-template-directives-events-forms.md#vue-03)、[三份同名资料的编辑页](../chinese-guides/vue-03-template-directives-events-forms.md#三份同名资料的编辑页)、[先看草稿再看焦点](../chinese-guides/vue-03-template-directives-events-forms.md#先看草稿再看焦点)、[逐次核对提交记录](../chinese-guides/vue-03-template-directives-events-forms.md#逐次核对提交记录)、[四份独立的表单故障](../chinese-guides/vue-03-template-directives-events-forms.md#四份独立的表单故障)、[只启用反转排序](../chinese-guides/vue-03-template-directives-events-forms.md#只启用反转排序)、[模板语法](https://cn.vuejs.org/guide/essentials/template-syntax#calling-functions)（小节：调用函数；重点：避免绑定表达式产生副作用）、[列表渲染](https://cn.vuejs.org/guide/essentials/list#maintaining-state-with-key)（小节：通过 key 管理状态；重点：区分节点与位置）、[事件处理](https://cn.vuejs.org/guide/essentials/event-handling#event-modifiers)（小节：事件修饰符；重点：区分默认行为与传播）、[表单输入绑定](https://cn.vuejs.org/guide/essentials/forms#text)（小节：文本；重点：组合输入时机）。覆盖范围：八个独立示例和同名资料编辑页，按中文讲义的操作与字段协议验证，外链仅作机制索引。
- 严格考核：挑战类型：CODING；首考题 1（资料定位）：只允许使用《中文主讲义：VUE-03 模板、指令、事件与表单》《三份同名资料的编辑页》《先看草稿再看焦点》《逐次核对提交记录》《四份独立的表单故障》《模板语法》《列表渲染》《事件处理》《表单输入绑定》，分别定位指令、列表、事件和表单对应的断言；首考题 2（机制解释）：闭卷解释业务 key、按 ID 保存的草稿、nextTick 后的焦点恢复、v-model.number 清空、组合输入与 .prevent 和 .stop 的分工，说明模板求值为何不能提交；首考题 3（最小产出）：在 Vue 工程实现三份同名资料的编辑页，固定输入为资料 a、b、c，备注空、数量文本 2、未收藏、日期空。保持原序，隐藏并恢复 a，删除 a 后核对 b，再删除当前行直至清空。提交组件源码、交互录像时间码、键盘路径、DOM 断言和逐次载荷日志。预期观察=存活行节点与草稿不变，隐藏保留、删除清除，焦点按下一行、上一行、过滤按钮回退，主动操作过滤按钮不抢焦点。验证=记录 activeElement、ID、节点引用、草稿和提交次数，选词期间零提交，Enter 与按钮各明确提交一次，备注中文、数量空为 null 或正整数数字、非法拒绝、收藏两种布尔值、原生日期 YYYY-MM-DD 或 null；首考题 4（受限排错）：仅改模板、事件或表单处理，分别应用并撤销四份独立的表单故障。失败现象：索引 key 隐藏 a 后 b 换节点、同节点条件读不到循环变量、空数量变 0、组合中提前提交。每项交预期与实际、三项假设、两项反证、根因、最小修复和回归，附节点引用、作用域诊断、输入到载荷的对照及事件日志；首考题 5（掌握挑战）：向同伴解释为什么文本正确仍可能换节点，删除前一行如何保留草稿与焦点，删除本行如何选择下一处编辑位置。复测变式：仅应用 vue03-retest 启用反转，三个 ID、初值、中文草稿、过滤与删除规则、字段协议不变。在 Vue 工程先从完整列表反转到 c、b、a，验证 c 从末位到首位的节点、自然与恢复焦点、草稿和提交 ID，再复跑过滤、删除回退及四类字段和组合守卫，交差异、新录像时间码、键盘路径、DOM 与逐次载荷日志。题源包含《只启用反转排序》。命题边界：仅按中文讲义与本阶段记录核验，录像由人工回放，模型不得声称看过未传入的录像。
- 通过标准：首考：资料与机制对应，原序过滤恢复和删除回退正确，四种故障各三项假设、两项反证、受限修复和回归。复测：只启用反转，完整列表的 c 换位后节点、焦点、草稿与提交 ID 一致，再验过滤、删除与字段。首考否决项：正确版用索引作 key、仅鼠标操作、缺少录像时间码或 DOM 与载荷证据、模板求值有业务副作用。复测否决项：只看 b、改变其他条件、缺键盘路径或新录像时间码和实际载荷。评估边界：正确版必须稳定身份、模板无副作用、键盘可操作，选词零提交，四字段按协议核对值、类型、次数，录像人工复核，文本模型不得凭文件名或源码关键词确认行为。
- 预计耗时：资料 105 分钟；练习 165 分钟；项目 150 分钟；考核 90 分钟；复测 75 分钟

### 组件、副作用与逻辑复用

## VUE-04 类型化组件契约、Slots、`v-model` 与 Teleport

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文主讲义：VUE-04 类型化组件、Slot、Model 与 Teleport](../chinese-guides/vue-04-typed-components-slots-model-teleport.md#vue-04)、[谁决定筛选结果](../chinese-guides/vue-04-typed-components-slots-model-teleport.md#谁决定筛选结果)、[日期组件附件](../chinese-guides/vue-04-typed-components-slots-model-teleport.md#日期组件附件)、[六个独立反例](../chinese-guides/vue-04-typed-components-slots-model-teleport.md#六个独立反例)、[只延迟查询确认](../chinese-guides/vue-04-typed-components-slots-model-teleport.md#只延迟查询确认)、[Props](https://cn.vuejs.org/guide/components/props#one-way-data-flow)（小节：单向数据流；重点：检查嵌套写入）、[组件事件](https://cn.vuejs.org/guide/components/events#emitting-and-listening-to-events)（小节：触发与监听事件；重点：确认直接监听者）、[组件模型](https://cn.vuejs.org/guide/components/v-model#under-the-hood)（小节：底层机制；重点：拆开值与请求）、[插槽](https://cn.vuejs.org/guide/components/slots#scoped-slots)（小节：作用域插槽；重点：核对资料和索引）、[透传属性](https://cn.vuejs.org/guide/components/attrs#disabling-attribute-inheritance)（小节：禁用 Attributes 继承；重点：检查监听落点）、[类型化宏](https://cn.vuejs.org/api/sfc-script-setup#defineslots)（小节：defineSlots()；重点：检查参数类型）、[Teleport](https://cn.vuejs.org/guide/built-ins/teleport#using-with-components)（小节：搭配组件使用；重点：区分组件树和 DOM）。覆盖范围：七组基础示例与筛选器、日期和确认实验。以本阶段中文正文为准，外链仅作机制定位。
- 严格考核：挑战类型：DESIGN_CASE；首考题 1（资料定位）：只允许使用《中文主讲义：VUE-04 类型化组件、Slot、Model 与 Teleport》、《谁决定筛选结果》、《日期组件附件》、《六个独立反例》、《Props》、《组件事件》、《组件模型》、《插槽》、《透传属性》、《类型化宏》、《Teleport》，逐项定位输入、事件、类型与两棵树的断言；首考题 2（机制解释）：闭卷展开 query、page 具名模型，解释拒绝后的回写、业务事件与保存状态、result 参数和父层作用域，以及 Teleport 为何不改变事件与注入归属；首考题 3（最小产出）：在 Vue 工程实现《谁决定筛选结果》和《日期组件附件》，书、第 1 页起步，每页一项，同步确认。提交设计取舍、类型化 Props/Emits/Slots/Model 和可运行源码、类型检查、父子交互和键盘日志。预期观察=父层独占 query/page，翻页越界和 ! 被拒，图回到第 1 页，替换 result 保留完整类型，标签、禁用、描述和一次监听落在输入框，保存中、失败、成功和取消各有记录。验证=核对日期选择、注入非法值与清空的事件名、次数、值、类型和实际提交，独立断言 #overlays 归属、初焦、背景点击与聚焦限制、确认、取消、Escape、归焦、重开和卸载，逐个复现六个独立反例并修复回归；首考题 4（受限排错）：仅可改组件合同和浮层边界，同时应用日期放行和普通浮层补丁，失败现象为错误载荷通过且传到 #overlays 后背景仍可操作。逐一检验 prop 被直接修改、emit/model 载荷声明不一致、slot prop 被 any 绕过、Teleport 目标或焦点合同缺失，交假设、反证、事件与焦点序列、根因、分开修复后另一症状仍在的记录及同输入回归，另验目标错误；首考题 5（掌握挑战）：解释为何不用全局 store，评审把关闭命名为 update:modelValue 和把 Teleport 当安全边界的接口。复测变式：仅应用 vue04-retest，题源包含《只延迟查询确认》，在 Vue 工程手动推进 200 ms，保留书、第 1 页初值、字段、每页一项和父层所有权。分别刷新到第 2 页请求图和 !，记录发出、待定、接受和拒绝时的输入框、子层 prop、父层 query、结果和提交值。交设计、可运行源码差异、类型检查、事件及焦点序列，复跑分页、插槽、日期与模态回归。命题边界：仅按中文讲义与本阶段实际交付核验。
- 通过标准：首考：定位与接口解释准确，同步受控、日期三路、插槽、透传、保存和模态均有源码、类型与交互证据，六例和组合故障可独立复现、反证、修复和回归，评审覆盖共享范围、命名及安全。复测：仅延迟 query，待定期间允许提交上一次已确认值（书、第 2 页），结果仍为 b，接受和拒绝分别有五项观察与不变量回归。首考否决项：正确实现改写 prop、用 any 绕过检查、事件含混、把传送当安全隔离、只交截图或缺少实际载荷和焦点证据。复测否决项：将未确认的 query 写入提交载荷、在确认前改变父层权威值或筛选结果、拒绝后冲突、改动无关条件或缺失状态与键盘证据。评估边界：按阶段核对 Vue 工程设计、源码和实测记录，不能凭关键词确认行为。
- 预计耗时：资料 105 分钟；练习 165 分钟；项目 150 分钟；考核 90 分钟；复测 75 分钟

## VUE-05 生命周期、副作用清理与异步恢复

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文主讲义：VUE-05 生命周期、副作用与异步恢复](../chinese-guides/vue-05-lifecycle-effects-async-recovery.md#vue-05)、[清理属于每一轮工作必须尽早登记](../chinese-guides/vue-05-lifecycle-effects-async-recovery.md#清理属于每一轮工作必须尽早登记)、[手动推进资料工作区](../chinese-guides/vue-05-lifecycle-effects-async-recovery.md#手动推进资料工作区)、[沿日志核对六个时刻](../chinese-guides/vue-05-lifecycle-effects-async-recovery.md#沿日志核对六个时刻)、[按实例查监听和草稿](../chinese-guides/vue-05-lifecycle-effects-async-recovery.md#按实例查监听和草稿)、[用键盘恢复报表](../chinese-guides/vue-05-lifecycle-effects-async-recovery.md#用键盘恢复报表)、[比较五千项的观察范围](../chinese-guides/vue-05-lifecycle-effects-async-recovery.md#比较五千项的观察范围)、[逐项复现工作区故障](../chinese-guides/vue-05-lifecycle-effects-async-recovery.md#逐项复现工作区故障)、[只改变首次交付的结果](../chinese-guides/vue-05-lifecycle-effects-async-recovery.md#只改变首次交付的结果)、[生命周期](https://cn.vuejs.org/guide/essentials/lifecycle#registering-lifecycle-hooks)（小节：注册周期钩子；重点：核对同步注册）、[侦听器](https://cn.vuejs.org/guide/essentials/watchers#side-effect-cleanup)（小节：副作用清理；重点：核对旧轮失效）、[缓存](https://cn.vuejs.org/guide/built-ins/keep-alive#max-cached-instances)（小节：最大缓存实例数；重点：区分停用和淘汰）、[异步组件](https://cn.vuejs.org/guide/components/async#loading-and-error-states)（小节：加载与错误状态；重点：区分等待和失败）、[错误捕获](https://cn.vuejs.org/api/composition-api-lifecycle#onerrorcaptured)（小节：onErrorCaptured()；重点：追踪后代错误传播）、[Suspense](https://cn.vuejs.org/guide/built-ins/suspense#error-handling)（小节：错误处理；重点：核对实验性等待边界）。覆盖范围：单项机制与组合工程，外链仅作定位，按阶段使用中文讲义。
- 严格考核：挑战类型：DEBUGGING；首考题 1（资料定位）：只允许使用《中文主讲义：VUE-05 生命周期、副作用与异步恢复》、《清理属于每一轮工作必须尽早登记》、《手动推进资料工作区》、《沿日志核对六个时刻》、《按实例查监听和草稿》、《用键盘恢复报表》、《比较五千项的观察范围》、《逐项复现工作区故障》、《生命周期》、《侦听器》、《缓存》、《异步组件》、《错误捕获》、《Suspense》，逐项定位清理、淘汰和错误传播的断言；首考题 2（机制解释）：先独立解释同步注册与停止、watch 来源、watchEffect 首次 await 边界、失效和取消、默认与 post 的 DOM 差异，说明等待提示、业务失败、组件加载失败与捕获的分工。再核对本题资料，标注支持判断的具体小节；首考题 3（最小产出）：在 Vue 工程运行《手动推进资料工作区》，交 DEBUGGING 文本报告和可运行源码。固定 A/B/C 延迟 300/200/100 ms，按 0、10、20、120、210、300 逐步交付。预期观察=仅 C 提交，A/B 仍送达。验证=交清理、取消、等待与结果写入、DOM 时间线，另验协作取消和未完成卸载，核对宽度断开、来源和一次加三。记录 KeepAlive max=2 两页定稿往返、重复激活、第三页淘汰及最终卸载的实例与监听计数，报表首败、键盘重试、父稿和焦点，5,000 项两组建立与三步操作的原始耗时、回调、引用与业务结果；首考题 4（受限排错）：按《逐项复现工作区故障》独立和组合应用 stale、leak、fatal，仅改提交检查、停用清理和错误范围。逐一检验 watch cleanup/代次缺失、KeepAlive 生命周期策略缺失、Suspense 被误当错误边界、异步组件 retry/timeout 合同缺失，提交遮罩前后写入和显示、消息归属、工作区和焦点的证据，说明反证、根因、最小修复及逐项撤销时其余症状与同输入回归；首考题 5（掌握挑战）：用一个草稿编辑场景说明 computed、watch、watchEffect、KeepAlive、异步组件与实验性 Suspense 的选择边界，说明改变保存范围后如何避免漏记。复测变式：仅应用 vue05-retest，题源包含《只改变首次交付的结果》，在 Vue 工程把 t=120 的 C 成功改为失败，保持 A/B 时序、组件树、订阅、草稿、报表首次失败和 5,000 项数据。交六步清理、取消、交付、写入与 DOM，210、300 保留 C 错误，结束后单独重试业务，再独立验证报表重试、焦点、缓存与性能。命题边界：按本题要求核对实测，收到旧响应合法，故障版允许呈现缺陷。
- 通过标准：首考：定位及机制准确，源码、六步日志、卸载、协作对照、实例资源、焦点、性能原始记录完整，三个故障和四候选有独立证据与组合回归，选择符合业务范围。复测：仅改 C 首次结果，A/B 交付后保留可恢复错误，300 后业务重试成功，报表重试与缓存、焦点、采样独立复验。首考否决项：按本题判断，正确版或修复后写入旧结果、停用泄漏、失败丢稿或无法局部重试、把 Suspense 当稳定错误边界或缺少本题证据。复测否决项：改变无关条件、旧成功写入、提前重试、混淆两种重试或缺少本题证据。评估边界：允许收到旧响应，遮罩不能证明没有写入，耗时不设绝对门槛，不凭关键词或截图判定。
- 预计耗时：资料 105 分钟；练习 165 分钟；项目 150 分钟；考核 90 分钟；复测 75 分钟

## VUE-06 Composable、依赖注入与逻辑复用

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文主讲义：VUE-06 Composable、依赖注入与复用](../chinese-guides/vue-06-composables-injection-reuse.md#vue-06)、[Composables](https://cn.vuejs.org/guide/reusability/composables.html)、[Provide / Inject](https://cn.vuejs.org/guide/components/provide-inject.html)。覆盖范围：用独立计数、值/ref/getter 输入、显式作用域、嵌套 Provider 和 customRef 延后发布讲清 Composable 的实例、输入输出与资源责任；解释 readonly、InjectionKey、异步失效、共享资源释放、SSR 隔离及 Pinia/查询层边界。
- 严格考核：挑战类型：CODING；首考题 1（资料定位）：只允许使用《中文主讲义：VUE-06 Composable、依赖注入与复用》《Composables》《Provide / Inject》，定位输入/输出与注入边界；首考题 2（机制解释）：闭卷说明 `useKnowledge(idRef, api)` 如何让调用者持有业务状态、Composable 持有请求生命周期，以及为何用 InjectionKey 代替字符串；首考题 3（最小产出）：固定输入为可变 id、可替换 api、父级权限上下文；提交 Composable 类型签名、取消/错误/卸载测试、provide/inject 测试替身与最小消费组件；预期观察=id 改变时旧请求被取消，缺失注入产生明确诊断，卸载后无回调且不同实例不共享状态；验证=运行取消/错误/卸载及 provide/inject 替身测试，核对调用日志、类型检查和最小消费组件快照；首考题 4（受限排错）：受限范围：仅可改 Composable/注入层，注入未提供依赖、全局单例串实例、传入普通值丢响应和卸载后请求完成；提交调用日志、三项假设、修复回归；首考题 5（掌握挑战）：评审何时是普通函数、Composable、Pinia store，及为什么不能在 Composable 隐藏权限决定。复测变式：仅将同页第二个 Composable 实例的 id 从 `k-2` 改为 `k-3`；不变量=第一个实例的 id、api、父级权限上下文和两实例的注入键不变；预期变化=只有第二个实例取消旧请求并获取 `k-3`，第一个实例状态不变；证据=调用日志、双挂载测试和两份状态快照。命题边界：只在所列资料和覆盖范围内命题。
- 通过标准：响应输入、类型和资源释放可测试（证据=单测）；依赖可替换且缺失诊断明确（证据=注入测试）；实例无共享泄漏（证据=双挂载）；业务所有权不被隐藏（证据=接口说明）。否决项：模块级可变单例、字符串注入碰撞、或只抽文件不验证生命周期，均不能通过。 评估边界：仅以本点资料、题目输入与上述可复核产出评分，资料外经验不能替代证据。
- 预计耗时：资料 105 分钟；练习 165 分钟；项目 150 分钟；考核 90 分钟；复测 75 分钟

### 路由、客户端状态与服务器状态

## VUE-07 Vue Router、类型化/文件路由与导航边界

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文主讲义：VUE-07 路由、类型化/文件路由与导航边界](../chinese-guides/vue-07-router-navigation-boundaries.md#vue-07)、[动态路由匹配](https://router.vuejs.org/zh/guide/essentials/dynamic-matching.html)、[Route Lazy Loading](https://router.vuejs.org/zh/guide/advanced/lazy-loading.html)、[Navigation Guards](https://router.vuejs.org/zh/guide/advanced/navigation-guards.html)。覆盖范围：通过四文件阅读台与查询解析例子，串起 URL、组件复用、快慢读取、离开确认、导航失败、滚动和焦点；区分文件/类型生成、服务端授权与深链/SSR。正文使用 Vue Router 4.6.4 的稳定 API，v5 迁移与实验 loaders 按 2026-09-09 官方说明另述。
- 严格考核：挑战类型：CODING；首考题 1（资料定位）：只允许使用《中文主讲义：VUE-07 路由、类型化/文件路由与导航边界》《动态路由匹配》《Route Lazy Loading》《Navigation Guards》，定位匹配、守卫、v5 文件/类型路由迁移和实验能力边界；首考题 2（机制解释）：闭卷画 `/team/7/knowledge/42?tab=note` 从路由记录生成/匹配、参数校验、守卫、懒加载到 404/403 的链路，说明生成类型为何不能替代运行时校验，客户端守卫为何不是服务端授权；首考题 3（最小产出）：固定夹具含手写 v4 路由、同语义 v5 文件路由、深链、未保存草稿、无权限 403 和缺块懒加载；提交迁移 diff、生成 route map 类型、路由清单、E2E 日志、刷新/标题/404 断言；预期观察=两种模式深链语义一致，错误 route name/参数被类型或运行时拒绝，403 与 chunk 失败进入可恢复页面；验证=重放 v4 基线和 v5 迁移后的同一脚本，核对类型检查、路由清单、地址/历史、E2E 与服务端 403；首考题 4（受限排错）：固定失败为“生成路由跳错详情且守卫重定向循环”；仅在“文件路由生成记录错误”“route name/参数类型或运行时校验缺失”“守卫重定向条件”“动态 import 失败”四个候选中逐项证伪；提交导航/构建时间线、最小修复和同 fixture 回归；首考题 5（掌握挑战）：说明何时保留手写路由、何时采用文件/类型路由，以及实验 data loader 何时必须退回稳定读取路径。复测变式：仅将同级目标路由的授权结果从允许改为 403；不变量=v5 路由生成结果、详情参数、查询条件、未保存草稿和服务端规则结构不变；预期变化=导航进入可恢复无权限状态，既有草稿和查询不越过定义边界；证据=导航时间线、生成类型检查、E2E 与 403 响应记录。命题边界：只在所列中文资料和覆盖范围内命题；版本事实以中文讲义的核验日期为界，实施时重新核验；实验 API 不作稳定生产承诺。
- 通过标准：深链、404、懒加载错误均可恢复（证据=E2E）；守卫无隐藏写副作用（证据=时间线）；v4 基线与 v5 迁移后生成路由类型均通过 typecheck（证据=锁文件、迁移 diff 与类型日志）；实验性数据加载器可关闭并回退到稳定加载路径（证据=回归）；授权最终被服务端拒绝（证据=403 fixture）。否决项：守卫循环、仅前端保护、把实验性数据加载器当稳定合同、或只验证首页跳转，均不能通过。评估边界：仅以本点资料、题目输入与上述可复核产出评分，资料外经验不能替代证据。
- 预计耗时：资料 105 分钟；练习 165 分钟；项目 150 分钟；考核 90 分钟；复测 75 分钟

## VUE-08 Pinia 与状态分层

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文主讲义：VUE-08 Pinia 与状态分层](../chinese-guides/vue-08-pinia-state-layers.md#vue-08)、[Pinia 定义 Store](https://pinia.vuejs.org/zh/core-concepts/)、[Testing Stores](https://pinia.vuejs.org/zh/cookbook/testing.html)。覆盖范围：主讲义通过双摘要清单、快慢请求与重置、版本化显示设置三组完整场景，说明状态分层、Setup Store 的完整 state 登记、storeToRefs、实例寿命、过期结果、持久化迁移、订阅和动作观察；继续解释乐观更新、SSR 请求隔离与服务端数据职责。
- 严格考核：挑战类型：DESIGN_CASE；首考题 1（资料定位）：只允许使用《中文主讲义：VUE-08 Pinia 与状态分层》《Pinia 定义 Store》《Testing Stores》，定位 state/getter/action 和测试；首考题 2（机制解释）：闭卷将“主题偏好、跨页草稿、知识详情、会话令牌”分别归类并解释为何详情不是 Pinia 真相源、令牌不得浏览器持久化；首考题 3（最小产出）：固定夹具为两个页面共享草稿、刷新、过期详情缓存和登出；提交 store 契约、持久化 allowlist、单测与状态分层图；预期观察=允许持久化的跨页草稿可按当前用户恢复，过期详情不成为 store 真相源，会话令牌不落盘；验证=重放共享草稿、刷新、过期缓存和登出场景，核对 store 单测、状态分层图、持久化清单和存储快照；首考题 4（受限排错）：受限范围：仅可改 store/持久化边界，注入双数据源、跨用户草稿、getter 写状态和 localStorage 泄密；提交状态快照、三项假设、修复回归；失败现象：跨用户草稿从持久化恢复，getter 写入状态；首考题 5（掌握挑战）：向评审解释“全局可访问”不等于应放全局。复测变式：仅将当前账号从 `t1` 切换为 `t2`；不变量=共享草稿的 schema、持久化 allowlist、详情缓存策略和 UI 状态层级不变；预期变化=`t1` 的持久化草稿不得在 `t2` 恢复，临时 UI 状态不写入领域 store；证据=登出/登录状态快照、存储检查、store 单测和状态分层图。命题边界：只在所列资料和覆盖范围内命题。
- 通过标准：职责/持久化允许项清楚（证据=分层图）；store 单测覆盖四夹具（证据=日志）；服务端缓存未复制进 store（证据=依赖检查）；敏感信息不落盘（证据=存储检查）。否决项：万能 store、getter 副作用、或共享持久化串用户，均不能通过。 评估边界：仅以本点资料、题目输入与上述可复核产出评分，资料外经验不能替代证据。
- 预计耗时：资料 105 分钟；练习 165 分钟；项目 150 分钟；考核 90 分钟；复测 75 分钟

## VUE-09 Vue Query 与服务器状态

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[本地中文讲义：VUE-09](../chinese-guides/content-audit-10-12.md#vue-09)。覆盖范围：Vue Query 的 query key、缓存、失效、取消、去重、并发乐观更新和错误恢复；明确 TanStack Query 管理服务器状态，Pinia 管理客户端领域/界面状态，本点是 Vue 赛道可选数据层而非所有 Vue 项目的强制依赖。版本相关 API 只在实际选用该库时按锁文件与官方文档核验，不增加英文必读负担。
- 严格考核：挑战类型：DEBUGGING；首考题 1（资料定位）：只允许使用《本地中文讲义：VUE-09》，定位 key、失效、写入和反例；首考题 2（机制解释）：闭卷说明 key 中 `tenantId`、`knowledgeId`、过滤器的身份语义，以及乐观写入失败如何只回滚对应快照；首考题 3（最小产出）：固定夹具为租户 t1/t2、列表/详情、自评 mutation、拖拽日历和 409；提交 key 表、乐观前后缓存快照、失败回滚和授权测试；预期观察=409 仅回滚对应 mutation 快照，t1/t2 的列表和详情缓存不互见，服务端授权仍决定访问；验证=重放双租户、自评 mutation、拖拽日历和 409，核对 key 表、网络/缓存事件、前后快照和授权测试；首考题 4（受限排错）：受限范围：仅可改 Query 层，注入漏租户 key、双击 mutation、失效整个缓存、Pinia 复制详情；提交网络/缓存事件、三项假设、修复回归；失败现象：漏租户 query key 导致详情缓存串用户；首考题 5（掌握挑战）：解释 UI、客户端缓存、服务端真相源各自职责。复测变式：仅将已登录租户从 `t1` 切换为 `t2`；不变量=列表/详情输入、`knowledgeId`、过滤器、query key 结构和服务端授权规则不变；预期变化=`t2` 不可读取 `t1` 的旧详情，且 409 回滚仍仅作用于对应快照；证据=双租户缓存快照、网络事件、授权测试和回归断言。命题边界：只在所列资料和覆盖范围内命题。
- 通过标准：key/失效精确（证据=缓存快照）；409 后正确回滚（证据=事件记录）；租户不串缓存（证据=双租户测试）；无 Pinia 双数据源（证据=依赖图）。否决项：key 缺身份、全量失效掩盖错误、或前端缓存当授权，均不能通过。 评估边界：仅以本点资料、题目输入与上述可复核产出评分，资料外经验不能替代证据。
- 预计耗时：资料 105 分钟；练习 165 分钟；项目 150 分钟；考核 90 分钟；复测 75 分钟

### 测试、性能与全栈渲染

## VUE-10 组件测试、性能与生产构建

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文主讲义：VUE-10 组件测试、性能与生产构建](../chinese-guides/vue-10-testing-performance-production-build.md#vue-10)、[Vue Testing Guide](https://cn.vuejs.org/guide/scaling-up/testing.html)、[Vue Performance](https://cn.vuejs.org/guide/best-practices/performance.html)、[Vite Build](https://cn.vite.dev/guide/build)。覆盖范围：围绕可手动交付结果的保存表单，以两个行为测试说明校验、等待、失败保留和重试，连接替身范围、Vue 更新传播、缓存与窗口化、真实分块、base、公开配置、source map 与制品预算；按具体风险选择必要检查，不把套件规模当质量目标。
- 严格考核：挑战类型：DEBUGGING；首考题 1（资料定位）：只允许使用《中文主讲义：VUE-10 组件测试、性能与生产构建》《Vue Testing Guide》《Vue Performance》《Vite Build》，定位行为测试、性能和构建边界；首考题 2（机制解释）：闭卷说明用户可见断言、组件重复更新、路由分包和 source map 分别验证什么；首考题 3（最小产出）：固定夹具为异步详情页、重复渲染父组件、2 个懒路由；提交行为测试、连续 10 次结果、性能前后 trace、chunk 报告和 production 静态服务检查；预期观察=10 次测试结果一致，重复父渲染不导致额外用户可见更新，两个懒路由独立分包且 production 静态服务可映射错误；验证=连续运行 10 次行为测试，比较性能 trace、chunk 报告和 production 静态服务检查记录；首考题 4（受限排错）：受限范围：仅可改测试/渲染/构建层，注入测试依赖内部 state、慢请求 flake、未拆包、线上 source map 缺失；提交失败证据、三项假设、修复回归；首考题 5（掌握挑战）：解释为什么“测试绿”不能证明性能或产物正确。复测变式：仅将详情请求结果从成功改为一次可重试的 503；不变量=异步详情页、父组件渲染次数、两个懒路由、断言口径和构建配置不变；预期变化=测试仍稳定且详情状态不重复更新；证据=10 次测试报告、组件更新 trace、网络记录和回归断言。命题边界：只在所列资料和覆盖范围内命题。
- 通过标准：测试从用户行为断言且 10 次稳定（证据=报告）；优化有同条件 trace（证据=前后记录）；chunk/source map/静态服务可验证（证据=构建产物）；失败夹具均可定位。否决项：断言内部实现、单次性能截图、或只验证 dev，均不能通过。 评估边界：仅以本点资料、题目输入与上述可复核产出评分，资料外经验不能替代证据。
- 预计耗时：资料 105 分钟；练习 165 分钟；项目 150 分钟；考核 90 分钟；复测 75 分钟

## VUE-11 Nuxt 全栈渲染、数据获取与性能

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文主讲义：VUE-11 Nuxt 全栈渲染、数据与性能](../chinese-guides/vue-11-nuxt-rendering-data-performance.md#vue-11)。覆盖范围：用六文件 Nuxt 4.5.2 阅读台观察真实 SSR、payload、Hydration 和客户端导航；解释 useFetch/useAsyncData、key、请求实例、最小 DTO、runtime config、身份缓存、错误状态与 HTTP 状态，以及渲染策略和 Nitro 部署。实施信息核验于 2026-09-09，保留 Nuxt 3 支持期限与后续安全公告入口；公开示例不冒充私人授权或实验 streaming 验证。
- 严格考核：挑战类型：CODING；首考题 1（资料定位）：只允许使用《中文主讲义：VUE-11 Nuxt 全栈渲染、数据与性能》，定位 SSR/payload/key、数据获取时序、当前升级闸门与安全核验边界；首考题 2（机制解释）：闭卷画出首屏服务端取数、payload 接管、客户端导航重取的时序，说明 key 与认证上下文为何不能混用，并解释实验 streaming 为什么必须能退回稳定 SSR；首考题 3（最小产出）：固定输入为 SPA 列表/详情、匿名/登录两身份、一条服务端私有 token、一个 Nuxt 3 lockfile 和一个未修补的 4.5.0 lockfile；提交 Nuxt 4 SSR 页面、HTML/payload 对照、导航网络记录、依赖树/公告对照、产物扫描、错误页/键盘路由播报、构建报告与回滚步骤；预期观察=三阶段数据一致、身份缓存隔离、私有 token 不出客户端，两个旧锁文件都被升级闸门拒绝；验证=重放两身份首屏/导航与旧锁文件扫描，核对 HTML/payload、网络、依赖树、产物、错误路径和构建报告；首考题 4（受限排错）：固定失败为“登录 payload 串到匿名用户且旧 lockfile 被放行”；仅在“数据 key 缺身份范围”“模块级跨请求状态”“受影响 Nuxt/devtools 组合未升级”“实验 streaming/代理回退配置缺失”四个候选中逐项证伪；提交原始响应、依赖树、最小修复和同 fixture 回归；首考题 5（掌握挑战）：按内容新鲜度/个性化解释 SSR、CSR、预渲染取舍，并说明 Nuxt 3 项目迁移与 Nuxt 4 安全补丁不能只看顶层版本。复测变式：仅将导航后的身份从匿名改为登录；不变量=首屏匿名输入、列表/详情数据、数据 key 结构、私有 token、锁文件核验规则和 SSR 配置不变；预期变化=登录导航使用独立身份缓存且不读取匿名数据，私有 token 仍不暴露，升级闸门结论不变；证据=HTML/payload 对照、导航网络记录、缓存键快照、依赖树和产物扫描。命题边界：只在所列中文资料、固定输入与可复核产出内评分；版本事实只按讲义注明的核验日期使用，实施时重新核验；实验能力不作稳定生产承诺。
- 通过标准：三阶段数据一致（证据=HTML/payload/网络）；私密值未出客户端（证据=产物扫描）；四夹具回归（证据=响应/日志）；Nuxt 版本、实际依赖树与锁文件对应官方安全公告，升级前后 build/E2E 通过且保留可执行回滚（证据=版本对照、升级 diff 与回滚日志）；路由/键盘错误路径可恢复（证据=E2E）。否决项：只看首屏、共享认证缓存、继续使用已结束支持的基线而无迁移计划、忽略安全公告或 hydration warning，均不能通过。评估边界：仅以本点资料、题目输入与上述可复核产出评分，资料外经验不能替代证据。
- 预计耗时：资料 105 分钟；练习 165 分钟；项目 150 分钟；考核 90 分钟；复测 75 分钟

## 领域综合考核

- [ ] 已通过领域综合考核
- 任务：使用 Career Atlas 真实架构完成“知识列表 -> 详情学习 -> 自评掌握 -> 日历新增复测”的 Vue 垂直切片，包含 Router、Pinia、Vue Query、Element Plus、composable、组件测试和 E2E。
- 通过标准：8 小时内完成；typecheck、组件测试、E2E 和 build 通过；现场解释每一类状态为何放在组件、Pinia 或 Vue Query；能对照 React 说明至少 5 个相似点与关键差异。否决项：私密 token 进入 payload、认证缓存串身份、或只验证首屏。 评估边界：领域综合考核只依据本领域列出的资料、题目输入和可复核产出；不得用资料外经验替代跨知识点整合证据。
- 预计耗时：资料 105 分钟；练习 165 分钟；项目 150 分钟；考核 90 分钟；复测 75 分钟
