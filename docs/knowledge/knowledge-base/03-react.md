# 03 React 原理、状态、Hooks、路由与性能

所有“通过”均需满足[统一考核规则](00-assessment-rules.md)。考核使用函数组件，要求能说明 React 代码背后的状态模型，而不只是记 API。

### 渲染与组件边界

## REACT-01 渲染、组件纯度与 state snapshot

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文主讲义：REACT-01 渲染纯度、状态快照与提交](../chinese-guides/react-01-render-purity-state-snapshot.md#react-01)、[Render and Commit](https://zh-hans.react.dev/learn/render-and-commit)、[State as a Snapshot](https://zh-hans.react.dev/learn/state-as-a-snapshot)、[Keeping Components Pure](https://zh-hans.react.dev/learn/keeping-components-pure)。覆盖范围：通过独立 TSX 组件观察更新队列、混合更新、延迟发送、纯列表、草稿 key 和派生筛选，讲清 render/commit/绘制、快照与闭包、批处理、Strict Mode、不可变数据及并发与 Hydration 边界；提供逐步操作和结果对照。
- 严格考核：挑战类型：CODING；首考题 1（资料定位）：只允许使用《中文主讲义：REACT-01 渲染纯度、状态快照与提交》《Render and Commit》《State as a Snapshot》《Keeping Components Pure》；外链仅作参考索引，评分依据是中文主讲义的完整机制。定位中文主讲义的更新队列、手动释放回调与纯度反例章节，说明每处支持哪条断言；首考题 2（机制解释）：分别解释一次点击内三次 setter、三次独立点击、同一渲染创建的两个延迟回调，区分 event、render、commit observation 与绘制；首考题 3（最小产出）：使用中文讲义“建立可复现的练习工程”和“用手动释放回调固定观察顺序”的完整源码，初始 count=0，每组刷新。运行表格五组操作并编写组件测试，逐步交付输入、入队过程、output 和 callback snapshot；预期值式单次=1、函数单次=3、三次独立点击=1/2/3、预约后先加三再释放的值式=3/1/1、函数式=3/4/5；保存分阶段日志，不按固定 render 次数判断；运行纯度反例并验证输入是否被污染；首考题 4（受限排错）：固定失败为预约值式后先加三，再释放导致计数回到 1。仅比较“旧快照替换”“函数更新累积”“重复用户事件”三个候选，提交最小复现、逐项证伪和改为函数更新后的 3/4/5 回归；另以纯度片段的 push 反例验证修复前后输入和输出，不能依赖 Date.now 两次不同；首考题 5（学习复述）：说明快照与闭包的关系、值式与函数式适用场景、为何 render 不应改输入。复测变式：只把完整组件初始 count 从 0 改为 10，保持五组操作与纯度协议；预期 11、13、11/12/13、13/11/11、13/14/15，交付新的队列和断言。命题边界：framework-entry-v2，仅按以上中文正文机制与固定输入评分，不考 Vue、Effect 深入机制或渲染次数。
- 通过标准：五组状态序列、两个回调快照、纯度输入保护均有组件运行证据；日志区分事件、计算、提交。否决项：混淆一次点击与三次点击、只交最终数值、修改输入或按固定渲染次数评分。结构自检不等于语义通过。评估边界：仅按本点固定输入、中文正文机制与可复核产出评分。
- 预计耗时：资料 105 分钟；练习 165 分钟；项目 150 分钟；考核 90 分钟；复测 75 分钟

## REACT-02 组件边界、数据流与组合

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文主讲义：REACT-02 组件边界、数据流与组合](../chinese-guides/react-02-component-boundaries-data-flow-composition.md#react-02)。覆盖范围：资料工作台保留筛选外详情；固定订单工程仅编辑可见订单；父层所有权、props/意图回调、children、稳定 key、函数更新与旧入口检查。render prop 与异步保存为延伸阅读，不计入考核。合同 framework-foundation-v1；夹具 react02-orders-v1（单选）、react02-orders-broken-v1（单函数错误补丁）、react02-orders-multi-v1（双面板补丁）。
- 严格考核：挑战类型：DESIGN_CASE；首考题 1（资料定位）：只允许使用《中文主讲义：REACT-02 组件边界、数据流与组合》必读部分，定位工作台与订单的两种筛选规则、状态提升、props/children、稳定身份和旧入口协议，逐项说明章节与任务关系；首考题 2（机制解释）：沿“筛选事件→父层状态→列表派生→编辑器有效性→保存意图上行→最新状态核对”解释最小所有者、props 契约、children 边界和纯更新函数，说明为何不能把外部保存副作用放进更新函数；首考题 3（最小产出）：运行主讲义 react02-orders-v1 完整工程，固定 A{id:1,title:'A 订单'}、B{id:2,title:'B 订单'}、selectedId=1、drafts={1:'A 草稿',2:'B 草稿'}、saved=[]，谓词 title.includes(query.trim())；输入 B 后关闭 A 且不自动选 B，清空筛选不恢复选择但保留按 ID 草稿；显式选 B、改为“B 已改”、同步保存得到 [{id:2,title:'B 已改'}]；筛选前保留 A 提交入口，筛选提交完成后调用，日志不得保存 A。交付组件树、各组件 props/意图回调、children 实现与筛选/切换/保存/失效提交断言；首考题 4（受限排错）：按主讲义 react02-orders-broken-v1 单函数补丁复现“筛掉 A 后仍保存 A”，只比较“selectedId 在编辑器内部”“索引 key 复用”“父层从全集计算可编辑对象而未按可见集合约束”三个候选；用源码与操作证伪前两项，交付根因、单函数修复和完整回归；另运行备注反转的稳定 key/索引 key 对照，说明与本故障的区别；首考题 5（学习复述）：3 分钟说明共同状态最小放置点、children 如何减少透传，以及资料详情保留与订单编辑关闭各适用什么业务。复测变式：仅应用主讲义 react02-orders-multi-v1 四处补丁，将单选改为 openIds=[1,2]；其他输入、过滤、草稿和同步保存协议不变；先改 B 为“B 未保存”，保留 A 入口再筛选 B，A 关闭、B 草稿保留、旧 A 入口不保存，B 保存载荷为 {id:2,title:'B 未保存'}；清空筛选不重开 A，显式选择才重开并保留草稿；提交新组件树、props 流向和 A/B 断言；复测排错题仅诊断上述正确补丁的回归，记录预期与实际，用源码和操作反证“关闭 A 必须清空 B 草稿”与“隐藏按钮即可拒绝旧入口”，不要求制造新故障。命题边界：只依据本篇必读机制、完整夹具和上述交付物；不考异步请求、render prop、Effect、跨框架或通用架构。
- 通过标准：组件树、所有权、props/意图回调、children 实现与固定输入/预期/实际证据齐全；筛选关闭 A、不自动选 B、清空不恢复选择、草稿按 ID 保留、B 保存及旧 A 拒绝均有行为断言；排错含两个证伪与独立 key 反例；复测保留 B 草稿和保存能力。否决项：按视觉块机械拆分、以全局状态掩盖边界、props 泄漏页面私有细节、无证伪记录、只隐藏按钮而允许无效提交、在更新函数里执行外部保存。评估边界：仅评估固定同步订单合同，不以阅读完成或结构检查替代语义正确性。
- 预计耗时：资料 105 分钟；练习 165 分钟；项目 150 分钟；考核 90 分钟；复测 75 分钟

### 状态、副作用与逻辑复用

## REACT-03 状态建模、派生状态与受控模式

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文主讲义：REACT-03 状态建模、派生数据与受控边界](../chinese-guides/react-03-state-model-derived-controlled.md#react-03)、[选择 State 结构](https://zh-hans.react.dev/learn/choosing-the-state-structure#avoid-redundant-state)（小节：避免冗余的 state；重点：用当前价格和有效数量在渲染时计算 total）、[在组件间共享状态](https://zh-hans.react.dev/learn/sharing-state-between-components#lifting-state-up-by-example)（小节：举例说明一下状态提升；重点：区分 App 负责的记录和当前选择与 Editor 自己的数量文本和草稿）、[对 state 进行保留和重置](https://zh-hans.react.dev/learn/preserving-and-resetting-state#resetting-a-form-with-a-key)（小节：使用 key 重置表单；重点：同一记录刷新保留输入，切换记录身份重置输入）。覆盖范围：以固定 A/B 同步表单练习状态所有权、有效数量解析、受控输入、渲染派生总额和稳定身份。计划输入、请求状态、草稿版本冲突、集合、URL 草稿和撤销历史保留为补充阅读，Actions 等版本能力留给 REACT-09。必读机制为[同步价格与数量表单](../chinese-guides/react-03-state-model-derived-controlled.md#同步价格与数量表单)与[独立排错与空数量复测](../chinese-guides/react-03-state-model-derived-controlled.md#独立排错与空数量复测)；复测另读[空数量复测](../chinese-guides/react-03-state-model-derived-controlled.md#空数量复测)。活动版本 react03-form-v1，夹具 react03-form-v1、react03-form-broken-v1、react03-form-empty-v1。
- 严格考核：挑战类型：CODING；首考题 1（资料定位）：只允许使用《选择 State 结构》《在组件间共享状态》《对 state 进行保留和重置》《中文主讲义：REACT-03 状态建模、派生数据与受控边界》及其中的《同步价格与数量表单》《独立排错与空数量复测》，逐项写出资料名、小节名及用途。用三处 React 中文文档说明如何在渲染时派生总额、分配状态所有权和按 key 重置编辑器，再用主讲义定位固定 DOM 与载荷断言；首考题 2（机制解释）：沿“受控输入→源状态→render 派生 total→key 改变重置”解释 App 管记录和当前选择、Editor 管数量文本与草稿，区分文本、有效数量和展示值，说明同 ID 刷新与换 ID 的差异；首考题 3（最小产出）：运行固定夹具 react03-form-v1。由 A（id=1，价格 10，数量文本 `2`，草稿 `x`）开始提交，再把草稿改为 `x 已改`，刷新 A 价格至 12 并提交，切到 B（id=2，价格 7，数量文本 `3`，草稿 `y`）再提交。交付状态图、完整表单源码、三组断言（同 ID 刷新与保留编辑、换 ID 重置、提交日志）与逐步更新记录。A 总额 20→24，B 总额 21，核对三条 `{id,price,quantity,draft,total}` 载荷；首考题 4（受限排错）：用 react03-form-broken-v1 的两个独立差异，从同一正确源码分别复现“刷新后总额仍为 20”与“B 获得 A 的输入”，只比较“total 被缓存为 state”“Effect 同步 total”“输入所有权/key 未改变”。逐项写明源码、操作和单项修复后仍发生与已恢复的行为，交付两次最小修复和刷新价格、切换对象、提交日志的回归；首考题 5（学习复述）：3 分钟说明为什么在 render 中计算 total、Effect 回写增加什么同步责任，以及什么恢复承诺才要求持久化草稿。复测变式：仅用 react03-form-empty-v1 将 A 初始数量文本由 `2` 改为 `''`。首开实际提交被拒，编辑原草稿并刷新价格后仍显示空输入与 `—`，再次实际提交并证明日志仍为 `[]`。恢复数量 `2` 后提交价格 12、数量 2、草稿 `x 已改`、总额 24 的 A 载荷；切到 B 再提交原定载荷。保持价格、草稿、身份切换和提交协议不变，随补丁交付 DOM/载荷断言和更新记录。复测题源包含《空数量复测》。命题边界：仅据必读机制及指定表单状态评分；英文资料不得作为独立首考题源。
- 通过标准：首考状态图、源码、三组断言和更新记录可复核；总额由当前输入与价格在 render 中计算；同 ID 保留草稿、不同 ID 重置；两种故障独立复现并用操作和载荷验证最小修复，三项候选逐一对照源码。复测：仅改 A 数量初值，实际触发两次提交并验证占位与空日志，恢复数量后验证 A、B 的 DOM 和载荷。否决项：Effect 回写可计算总额、空串静默当 0、输入所有权混淆。首考否决项：只修复一种故障或缺候选证伪。复测否决项：只观察按钮而未触发复测提交。评估边界：限定同步客户端表单；服务端缓存、请求竞态、草稿版本冲突及撤销历史留作延伸。
- 预计耗时：资料 105 分钟；练习 165 分钟；项目 150 分钟；考核 90 分钟；复测 75 分钟

## REACT-04 Effect、外部同步与清理

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文主讲义：REACT-04 Effect、外部同步与清理](../chinese-guides/react-04-effects-external-sync-cleanup.md#react-04)、[useEffect](https://zh-hans.react.dev/reference/react/useEffect#parameters)（小节：参数；重点：依赖改变与卸载时逐轮清理的顺序）、[使用 Effect 进行同步](https://zh-hans.react.dev/learn/synchronizing-with-effects#what-are-effects-and-how-are-they-different-from-events)（小节：什么是 Effect，它与事件（event）有何不同？；重点：区分渲染计算、用户意图与外部同步）。覆盖范围：房间连接、订阅与已排队消息，开发模式重放和可观察的写入尝试。实验小节：[手动推进房间连接](../chinese-guides/react-04-effects-external-sync-cleanup.md#手动推进房间连接)、[八个候选各自由谁触发](../chinese-guides/react-04-effects-external-sync-cleanup.md#八个候选各自由谁触发)、[让 B 在切换时失败](../chinese-guides/react-04-effects-external-sync-cleanup.md#让-b-在切换时失败)、[从同一轮日志排除故障](../chinese-guides/react-04-effects-external-sync-cleanup.md#从同一轮日志排除故障)、[独立交付立即失败时间线](../chinese-guides/react-04-effects-external-sync-cleanup.md#独立交付立即失败时间线)。
- 严格考核：挑战类型：CODING；首考题 1（资料定位）：只允许使用《中文主讲义：REACT-04 Effect、外部同步与清理》《useEffect》《使用 Effect 进行同步》《手动推进房间连接》《八个候选各自由谁触发》《让 B 在切换时失败》《从同一轮日志排除故障》，定位《useEffect》的“参数”、《使用 Effect 进行同步》的“什么是 Effect，它与事件（event）有何不同？”以及主讲义《手动推进房间连接》《八个候选各自由谁触发》《从同一轮日志排除故障》，逐项说明对应操作与断言；首考题 2（机制解释）：画 t=0 A 建立并预排、t=50 A 清理再建立 B、t=130 B 就绪、t=150 卸载并清理 B、t=300 交付 A 旧消息的时序图，区分句柄、退订与已排队回调的寿命；首考题 3（最小产出）：运行固定夹具 react04-room-v1，交付同步 Hook 和实验源码、时序图、带房间和轮次的 setup/cleanup、订阅及写入日志、逐步 DOM 快照。证明卸载后旧消息送达且没有调用 setter，另开一轮在 B 仍挂载时交付 A 并验证 B 仍就绪。将八个候选按渲染、事件、外部同步归类，实际移除至少一个纯计算 Effect 并验证展示；首考题 4（受限排错）：应用 react04-room-broken-v1，在同样的两个交付点复现额外写入与覆盖。仅比较“缺 cleanup”“依赖遗漏导致旧连接”“未取消/忽略回调”“订阅未注销”，用源码和逐轮日志证伪至少两项。提交根因、最小修复与三组回归（A→B、卸载、B 失败），第三组使用《让 B 在切换时失败》的 react04-room-failure-v1；首考题 5（学习复述）：3 分钟解释为何纯计算放在渲染中，以及 Strict Mode 额外建立与清理如何暴露不对称资源，用每轮配对、有效订阅数与可见行为举证。复测变式：只应用 react04-room-failure-v1，使 B 在 t=50 立即失败，保持 A、切换、卸载和观察点不变。按 t=0、50、130、150、300 提交完整源码、清理与错误时间线、DOM 和日志断言，证明 B 的错误归属、卸载后 A 已交付且没有写入。复测题源包含《独立交付立即失败时间线》。命题边界：以已教房间夹具与中文资料小节为据。
- 通过标准：首考源码、时序图、日志与 DOM 可复核，八项归类与纯计算移除有展示断言，四候选至少证伪两项，三组回归通过，能定位资料并复述 Strict Mode。复测：仅替换 B 结果，提交五时刻的源码、DOM、资源与写入断言。否决项：关闭依赖检查、卸载后写状态、仅交最终截图。首考否决项：缺少挂载期间交付或候选证伪。复测否决项：没有卸载前的 B 错误态或遗漏旧消息交付证据。评估边界：仅评估本地测试服务。
- 预计耗时：资料 105 分钟；练习 165 分钟；项目 150 分钟；考核 90 分钟；复测 75 分钟

## REACT-05 Hooks 规则与自定义 Hook

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文主讲义：REACT-05 Hook 规则、自定义 Hook 与复用合同](../chinese-guides/react-05-hooks-rules-custom-hooks.md#react-05)、[Reusing Logic with Custom Hooks](https://zh-hans.react.dev/learn/reusing-logic-with-custom-hooks)、[Rules of Hooks](https://zh-hans.react.dev/reference/rules/rules-of-hooks)。覆盖范围：以独立计数、条件工作、防抖搜索和共享外部 store 讲清 Hook 调用规则、输入输出、稳定性和资源所有权；完整处理计时器与请求清理，区分复用逻辑与共享状态，并说明 Context、稳定快照、SSR 初始数据及公开接口边界。
- 严格考核：挑战类型：CODING；首考题 1（资料定位）：只允许使用《Reusing Logic with Custom Hooks》《Rules of Hooks》《中文主讲义：REACT-05 Hook 规则、自定义 Hook 与复用合同》，定位调用顺序、不应条件调用、自定义 Hook 契约与 debounce 固定实现；首考题 2（机制解释）：以 `useDebouncedSearch` 按“每次 render 相同 Hook 顺序→输入参数变化→旧 timer cleanup→新 timer→结果返回”说明参数/返回值和生命周期隐藏边界；首考题 3（最小产出）：固定输入为依次键入 `a`、50ms 后 `ab`，delay 300ms，初始时刻后 400ms 卸载；实现 `useDebouncedSearch` 与调用组件，交付调用序列、取消日志、测试和五段 Hook 规则审查；断言只发出 `ab`、卸载后无结果写入、hook API 不包含权限决策；首考题 4（受限排错）：给定错误“条件调用 Hook 后下一次渲染状态错位，卸载后仍收到搜索结果”，仅排查“条件调用”“依赖数组遗漏”“timer cleanup 缺失”“普通函数被误写为 Hook”四个候选；提交最小复现、排除记录、根因、修复与条件切换/快速输入/卸载回归；首考题 5（学习复述）：3 分钟说明普通函数何时优于 Hook，以及为什么 Hook 不应隐藏权限决定。复测变式：仅将 delay 从 300ms 改为 0，保留 `a→ab`、50ms 间隔和初始时刻后 400ms 卸载；预期两个输入各按 0ms 定时规则产生记录但卸载后无写入，提交新的调用时间戳与取消断言。命题边界：仅在「Hooks 规则与自定义 Hook」资料、指定输入和测试内评分；英文资料不得作为独立首考题源。
- 通过标准：hook 源码、调用组件、取消日志、三组测试和审查表可复核；调用顺序固定、API 意图明确。否决项：条件调用 Hook、以延时掩盖泄漏、把权限决定藏入通用 Hook 或未提交证伪记录。评估边界：不评估完整搜索后端，只评估 Hook 规则与此 debounce 生命周期。
- 预计耗时：资料 105 分钟；练习 165 分钟；项目 150 分钟；考核 90 分钟；复测 75 分钟

## REACT-06 Reducer、Context 与跨组件状态

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文主讲义：REACT-06 Reducer、Context 与状态域](../chinese-guides/react-06-reducer-context-state-domains.md#react-06)、[Extracting State Logic into a Reducer](https://zh-hans.react.dev/learn/extracting-state-logic-into-a-reducer)、[Scaling Up with Reducer and Context](https://zh-hans.react.dev/learn/scaling-up-with-reducer-and-context)。覆盖范围：主讲义以删除与选择联动、乱序保存回执和嵌套 Provider 三组完整场景，说明纯 reducer、动作事实、非法变化、过期结果、Context 传播、读写拆分、状态寿命，以及 URL、外部 store 与服务端数据的职责。
- 严格考核：挑战类型：CODING；首考题 1（资料定位）：只允许使用《Extracting State Logic into a Reducer》《Scaling Up with Reducer and Context》《中文主讲义：REACT-06 Reducer、Context 与状态域》，定位 reducer 纯度、Provider 更新与讲义转换表；首考题 2（机制解释）：按“action→纯 reducer→Provider value→读消费者 render→写消费者 dispatch”画出 `SUBMIT→APPROVE/REJECT` 状态转换与渲染传播；首考题 3（最小产出）：固定 fixture 为审核单初态 `draft`，允许 `SUBMIT→pending→APPROVED|REJECTED`，非法 `draft→APPROVED`；按单一转换表实现 reducer、读/写 Context 与表驱动测试，交付状态表、源码、非法跃迁断言、只读摘要的 Profiler 前后证据；首考题 4（受限排错）：给定失败现象“无关 `theme` 更新使全部审核摘要重渲染，且 `draft→APPROVED` 被错误接受”，仅排查“reducer 允许非法跃迁”“Provider value 身份变化”“读写 Context 未拆分”“卸载后异步 dispatch”四个候选；交付 profiler/测试证据、排除项、根因、修复和无关更新/非法 action/卸载回归；首考题 5（学习复述）：3 分钟说明 Context、外部 store 与服务端缓存的职责边界。复测变式：仅将 Provider 的无关 `theme` 从 light 改为 dark，保留审核 action 与消费者树；预期审核状态不变且只读摘要渲染次数不增加，提交新的 Profiler commit 记录和状态表断言。命题边界：不得把 Context 当选择器或权限系统；仅评估列出资料、转换表与 fixture。
- 通过标准：状态表、reducer 测试、Context 分层与 Profiler 证据齐全；非法跃迁被拒绝，非相关更新不扩大消费者渲染。否决项：reducer 内副作用、把所有状态塞入单一 Context、未排除候选或无转换/渲染证据。评估边界：不评估第三方状态库实现，仅评估 reducer/Context 的本点职责。
- 预计耗时：资料 105 分钟；练习 165 分钟；项目 150 分钟；考核 90 分钟；复测 75 分钟

### 性能与可恢复体验

## REACT-07 性能测量、memo 与大列表

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文主讲义：REACT-07 性能测量、memo 与大列表](../chinese-guides/react-07-performance-memo-large-lists.md#react-07)、[React Profiler](https://zh-hans.react.dev/reference/react/Profiler)、[`memo`](https://zh-hans.react.dev/reference/react/memo)、[`useMemo`](https://zh-hans.react.dev/reference/react/useMemo)、[`useCallback`](https://zh-hans.react.dev/reference/react/useCallback)。覆盖范围：以用户等待和分层测量为起点，用缓存工作台、错误比较器、固定高度窗口和延后结果四组完整页面，解释 Profiler 时长、props/闭包、不可变更新、DOM 规模、焦点、Worker、内存和 Hydration；不预设任何性能收益，Compiler 留给 REACT-09。
- 严格考核：挑战类型：TOOL_OPERATION；首考题 1（资料定位）：只允许使用《React Profiler》《`memo`》《`useMemo`》《`useCallback`》《中文主讲义：REACT-07 性能测量、memo 与大列表》，定位提交时间、缓存失效、虚拟化与反证实验章节；首考题 2（机制解释）：按“筛选输入→props 身份→组件 render→commit→键盘焦点恢复”区分 React commit 耗时、用户交互延迟与网络等待，并解释 memo 仅在 props 稳定时有效；首考题 3（最小产出）：固定 fixture 为 10,000 行、同一筛选脚本执行三次、每行可键盘聚焦；用 Profiler 提交三次 commit 记录、中位数、离群原因与一个明确瓶颈的优化或“不优化”结论；若采用 memo/窗口化，交付删除该优化后的反证测量及键盘焦点检查录像；首考题 4（受限排错）：给定记录“加 `memo` 后 commit 未降、滚动后焦点跳到错误行、网络慢 2s”，仅排查“props 每次新建”“key 错误”“窗口化焦点管理”“把网络等待归因 React”四个候选；交付 profiler、两项证伪、根因、修复和筛选/键盘/离线网络回归；首考题 5（学习复述）：说明何时不使用 memo 或虚拟化。复测变式：仅将固定行数从 10,000 改为 100，保留筛选脚本、浏览器条件和键盘焦点路径；预期用同一三次测量证明优化应撤销或保留，提交新的中位数、删除反证和焦点录像。命题边界：比较必须使用同一脚本、数据集和浏览器条件；仅评估本点工具证据。
- 通过标准：提交三轮测量、脚本、Profiler 轨迹、反证记录和焦点证据；结论由指标支持，至少改善明确指标 30% 或可证明无需优化。否决项：只报一次数据、无对照直接加 memo、把网络问题归因 React、虚拟化破坏键盘焦点。评估边界：不评估服务端性能，只评估给定列表的 React 渲染与交互证据。
- 预计耗时：资料 105 分钟；练习 165 分钟；项目 150 分钟；考核 90 分钟；复测 75 分钟

## REACT-08 错误边界、异步 UI 与可恢复体验

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文主讲义：REACT-08 错误边界、异步 UI 与恢复](../chinese-guides/react-08-error-boundaries-suspense-recovery.md#react-08)、[Error Boundary](https://zh-hans.react.dev/reference/react/Component#catching-rendering-errors-with-an-error-boundary)、[`Suspense`](https://zh-hans.react.dev/reference/react/Suspense)、[React `use`](https://zh-hans.react.dev/reference/react/use)。覆盖范围：主讲义对照渲染错误、同步 Effect setup 与普通异步失败，通过可控 Promise、边界重建、transition 和 lazy 四组完整场景说明等待、真实重试、局部恢复与笔记保留，并解释 SSR、焦点和发布资源边界；普通 Effect 请求不会自动触发 Suspense。
- 严格考核：挑战类型：CODING；首考题 1（资料定位）：只允许使用《中文主讲义：REACT-08 错误边界、异步 UI 与恢复》《Error Boundary》《`Suspense`》《React `use`》，定位渲染错误、Promise、局部恢复与 Effect 请求限制；首考题 2（机制解释）：按“资源读取 Promise→Suspense fallback/错误边界→重试缓存键→局部恢复”解释链路，并说明 Effect 请求的错误为何不会自动进入该链路；首考题 3（最小产出）：固定 fixture 为订单页输入框已填“note”、左侧数据抛渲染异常、右侧接口 500、第三段请求被取消；实现加载、空、错误、无权限、部分失败与重试边界，交付状态图、运行页、三种失败注入记录和恢复后的输入快照；断言左侧失败不卸载右侧、取消不显示错误、重试不丢 `note`；首考题 4（受限排错）：给定日志“点击重试后请求持续递增，Effect 请求只显示 loading，错误边界未出现”，仅排查“重试依赖循环”“Promise 缓存键变化”“在 Effect 中请求”“错误发生于事件处理”四个候选；交付复现、候选证伪、根因、修复和渲染错误/500/取消/重试回归；首考题 5（学习复述）：比较框架集成数据源与 Effect 请求的适用边界。复测变式：仅将右侧请求结果从 500 改为取消，保留左侧渲染异常、输入 “note” 与边界结构；预期取消不显示错误、左侧仍隔离、输入保留，提交新的 DOM 快照和取消/恢复断言。命题边界：答案必须回指列出的中文资料和给定失败 fixture；第三方查询库不作为本点题源。
- 通过标准：状态图、失败注入、DOM 快照、恢复断言和资料定位可复核；错误隔离与输入保留符合 fixture。否决项：把所有失败吞为 loading、让局部失败卸载整页、取消显示错误、无候选证伪或恢复丢输入。评估边界：仅评估渲染/异步 UI 的边界，不评估后端重试策略。
- 预计耗时：资料 105 分钟；练习 165 分钟；项目 150 分钟；考核 90 分钟；复测 75 分钟

### 编译优化、服务端边界与路由

## REACT-09 React Compiler、服务端组件边界与安全升级

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文主讲义：REACT-09 Compiler、RSC 边界与安全升级](../chinese-guides/react-09-compiler-rsc-security-upgrades.md#react-09)、[React 19.2](https://zh-hans.react.dev/blog/2025/10/01/react-19-2)、[React Compiler v1.0](https://zh-hans.react.dev/blog/2025/10/07/react-compiler-1)、[RSC 远程代码执行安全公告](https://react.dev/blog/2025/12/03/critical-security-vulnerability-in-react-server-components)（英文原文，仅用于版本核验）、[RSC 拒绝服务与源码暴露跟进公告](https://react.dev/blog/2025/12/11/denial-of-service-and-source-code-exposure-in-react-server-components)（英文原文，仅用于版本核验）。英文原文仅用于版本核验，不作为必读或独立首考题源。覆盖范围：以同源码编译对照、Activity 通知与服务端规则模拟区分运行时、Compiler、RSC 和框架；解释序列化与公开数据、主体/资源/版本、身份缓存和安全回滚。截至 2026-09-09 追踪至官方 2026-07-21 公告，所列 RSC 传输包修补为 19.0.8 / 19.1.9 / 19.2.8；不把旧补丁或顶层 React 版本等同完整安全结论，实施时仍需重查实际制品。
- 严格考核：挑战类型：TOOL_OPERATION；首考题 1（资料定位）：只允许使用《中文主讲义：REACT-09 Compiler、RSC 边界与安全升级》《React 19.2》《React Compiler v1.0》，定位 Compiler 配置、手工 memo、Activity、服务端输入安全与连续补丁核验依据；首考题 2（机制解释）：按“编译配置→组件变换→props 比较→commit 轨迹”与“client 输入→Server Function→会话再校验→允许/拒绝→依赖补丁核验”两条链路说明优化和信任边界；首考题 3（最小产出）：固定 fixture 为 1,000 行列表、一个 props 依赖不完整的手工 memo、Server Function 输入 `{role:'admin', userId:'u2'}` 和一份含 RSC 传输包的锁文件；启用 Compiler，交付构建/lint/运行版本记录、Performance Tracks 前后比较、删除 memo 的反证、Activity 切换记录、实际依赖树/锁文件与公告受影响范围对照，以及服务端按会话重新校验 role 的审计结论；以筛选结果、活动状态、拒绝伪造 role、无受影响 RSC 传输包的断言验证；首考题 4（受限排错）：给定现象“Compiler 已启用但切换筛选后 props 不更新，Server Function 接受 client role，顶层 React 已升级但锁文件仍含早期不完整补丁”，仅排查“Compiler 未生效/版本不配”“memo 依赖遗漏”“服务端信任客户端输入”“实际 RSC 传输依赖未修补”四个候选；提交轨迹、依赖树或日志、逐项证伪、根因、修复和筛选/10 行/伪造 role/供应链扫描回归；首考题 5（学习复述）：3 分钟解释 Server Component 为何不是授权边界、为何不能只看顶层 `react` 版本，以及何时保留手工 memo。复测变式：仅将 Server Function 的 client 输入从 `{role:'admin', userId:'u2'}` 改为 `{role:'viewer', userId:'u2'}`，保留 1,000 行列表、Compiler、锁文件与会话中的真实角色；预期服务端依真实会话而非 client role 决定允许/拒绝，依赖核验结论不变；提交新的请求/审计日志、授权断言和依赖扫描摘要。命题边界：只在「React 19.2、Compiler 与服务端边界安全」中文资料、固定工具记录和输入内评分；英文原文仅用于版本核验，不作为独立首考题源。
- 通过标准：配置、实际依赖树与锁文件、公告版本对照、Compiler 轨迹、反证与服务端再校验记录完整；行为不回归且伪造 role 被拒绝。否决项：只看配置不核对已安装版本、将 Server Component 当授权、无前后对照、没有安全候选证伪或回滚说明。评估边界：不评估完整部署，仅评估 fixture 中的 Compiler、RSC 依赖与信任边界。
- 预计耗时：资料 105 分钟；练习 165 分钟；项目 150 分钟；考核 90 分钟；复测 75 分钟

## REACT-10 React 路由、数据路由与框架模式

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文主讲义：REACT-10 路由、数据路由与框架模式](../chinese-guides/react-10-router-data-framework-modes.md#react-10)、[React Router 模式选择](https://reactrouter.com/start/modes)（英文原文，仅用于版本核验）、[React Router Routing](https://reactrouter.com/start/data/routing)（英文原文，仅用于版本核验）、[React Router Data Loading](https://reactrouter.com/start/data/data-loading)（英文原文，仅用于版本核验）、[React Router Actions](https://reactrouter.com/start/data/actions)（英文原文，仅用于版本核验）。英文原文仅用于版本核验，不作为必读或独立首考题源。覆盖范围：主讲义通过 URL 标签、完整 loader/action/Form/fetcher 页面与草稿离开确认，串起读取、输入校验、写后重验证、并发导航和局部错误；区分三种模式、草稿基线、客户端取消、服务端职责及深链部署。截至 2026-09-09 核验 React Router 8.3.1，浏览器模拟不代替真实后端或 SSR 验证，实施时仍需重查版本。
- 严格考核：挑战类型：CODING；首考题 1（资料定位）：只允许使用《中文主讲义：REACT-10 路由、数据路由与框架模式》，定位路由匹配、loader/action、重验证和错误边界章节；首考题 2（机制解释）：按“导航→路由匹配→并行 loader→render→action 提交→revalidation→局部错误恢复”画时序，并比较声明式、数据路由和框架模式；首考题 3（最小产出）：固定 fixture 为 `/products/7/orders/42`、`/products/7/orders/not-number`、未保存备注“draft”、loader A 300ms 与紧随导航 B 50ms；实现嵌套布局、参数校验、懒加载、loader/action、并发导航、局部错误边界和阻止导航，交付路由表、运行页、五步验收脚本及地址/网络/DOM 记录；断言深链刷新可用、非法参数进入局部错误、B 不被 A 覆盖、取消导航保留备注；首考题 4（受限排错）：给定失败日志“提交后 loader 重复请求、后退显示 A 的陈旧页面、未登录仍进入 action”，仅排查“loader revalidation 配置”“导航 abort/竞争”“重定向循环”“客户端路由当授权”四个候选；交付请求时间线、逐项证伪、根因、修复和刷新/后退/取消/未授权回归；首考题 5（学习复述）：说明何时只用声明式路由、何时采用数据路由、何时进入框架模式。复测变式：仅将深链路径从 `/products/7/orders/42` 改为 `/products/7/orders/404`，保留备注 “draft”、A/B loader 时序和路由结构；预期只出现局部资源错误、布局和备注保留且 B 不被 A 覆盖，提交新的地址/网络/DOM 记录。命题边界：路由层不得替代服务端授权或把组件通用缓存包装成路由职责；英文原文仅用于版本核验，不作为独立首考题源。
- 通过标准：路由表、五步脚本、地址/网络/DOM 证据、候选证伪和模式取舍记录可复核；深链、刷新、前进后退、404 与并发导航均符合 fixture。否决项：仅配置路径表、客户端隐藏页面代替授权、无导航时间线或未保存状态丢失。评估边界：仅评估给定产品/订单路由 fixture，不评估服务端授权实现本身。
- 预计耗时：资料 120 分钟；练习 180 分钟；项目 165 分钟；考核 105 分钟；复测 90 分钟

## 领域综合考核

- [ ] 已通过领域综合考核
- 任务：实现一个带查询、分页、详情编辑、并发请求取消和 10000 行虚拟列表的 React 管理页面，包含错误恢复、可访问性和性能报告。
- 通过标准：6 小时内完成；组件测试覆盖关键行为；无 Effect 竞态；Profiler 有前后证据；现场随机改变需求后能在 30 分钟内安全调整状态模型。评估边界：领域综合考核只依据本领域列出的资料、题目输入和可复核产出；不得用资料外经验替代跨知识点整合证据。
- 预计耗时：资料 105 分钟；练习 165 分钟；项目 150 分钟；考核 90 分钟；复测 75 分钟
