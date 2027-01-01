# 01 Web 平台核心基础

所有“通过”均需满足[统一考核规则](00-assessment-rules.md)。建议把代码、答卷和分析报告保存在 `evidence/JS-xx/`。

### JavaScript 语言模型

## JS-01 执行上下文、作用域与闭包

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文主讲义：JS-01 执行上下文、作用域与闭包](../chinese-guides/js-01-execution-context-scope-closure.md#js-01)、[等三个回调到齐再核对](../chinese-guides/js-01-execution-context-scope-closure.md#等三个回调到齐再核对)、[画出回调找到的变量](../chinese-guides/js-01-execution-context-scope-closure.md#画出回调找到的变量)、[分开修复三处故障](../chinese-guides/js-01-execution-context-scope-closure.md#分开修复三处故障)、[从原版只改循环声明](../chinese-guides/js-01-execution-context-scope-closure.md#从原版只改循环声明)、[MDN 闭包](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Closures)（小节：在循环中创建闭包：一个常见错误；重点：区分共享与独立绑定）、[MDN 移除监听](https://developer.mozilla.org/zh-CN/docs/Web/API/EventTarget/removeEventListener)（小节：匹配要删除的事件监听器；重点：核对函数身份和捕获标志）。覆盖范围：调用栈、变量查找、闭包、实例隔离和清理。按阶段使用实验补丁，前置短文只辅助阅读。
- 严格考核：挑战类型：CODING；首考题 1（资料定位）：只允许使用《中文主讲义：JS-01 执行上下文、作用域与闭包》、《等三个回调到齐再核对》、《画出回调找到的变量》、《分开修复三处故障》、《MDN 闭包》、《MDN 移除监听》，逐项写出资料名、小节名及用途，定位执行上下文、词法环境、循环、清理和可达性；首考题 2（机制解释）：给定 for (var i = 0; i < 3; i++) 的三个定时回调和两次 createCounter()，画作用域图，解释登记与读取的区别、为何全是 3、哪些方法共享绑定；首考题 3（最小产出）：固定输入为《等三个回调到齐再核对》的 js01-binding-v1，站内 JavaScript 等三次交付，记录原版 [3,3,3]，保留 var 用普通函数传参修复为 [0,1,2]。实现私有计数、撤销和订阅，分别订阅 A/B 从 (0,0) 开始，空撤销返回 false，A 加两次到 (2,0) 发 A=1、A=2，B 加一次到 (2,1) 发 B=1，A 撤销到 (1,1) 发 A=1，取消 B 两次后 B 加到 (1,2) 无通知，A 加到 (2,2) 发 A=2，取消 A 再加到 (3,2) 无通知，新实例为 0。交修复版代码、两幅绑定图、逐步预期与实际输出、断言和清理记录，验证重复运行无全局泄漏；首考题 4（受限排错）：按《分开修复三处故障》分别复现全打印 3、B 操作改变 A、取消 B 仍触发，只在 var 声明作用域、捕获变量、订阅清理中排查，逐项提交输入、预期、实际、候选解释、反证、最小修复和组合版每步回归，核对 A 仍通知；首考题 5（学习复述）：用 3 分钟说明闭包保留什么、何时可能释放及为何不应长期持有 DOM。复测变式：从 js01-binding-v1 原版仅应用 js01-retest，题源包含《从原版只改循环声明》，把 var 改为 let，不叠加参数修复，保持收集方法和计数操作不变。站内 JavaScript 等三次交付，预期 [0,1,2]，分别订阅 A/B 从 (0,0) 开始，空撤销返回 false，A 加两次到 (2,0) 发 A=1、A=2，B 加一次到 (2,1) 发 B=1，A 撤销到 (1,1) 发 A=1，取消 B 两次后 B 加到 (1,2) 无通知，A 加到 (2,2) 发 A=2，取消 A 再加到 (3,2) 无通知，新实例为 0。交单行差异、作用域图、新输出、逐步隔离与取消断言及反向恢复记录。命题边界：只评估执行上下文、作用域和闭包，收集工具直接使用，不考 Promise 实现、框架生命周期和回收时刻。
- 通过标准：首考：能定位资料、画图解释原版与传参版、复述清理边界，三项排错及组合回归可复核。复测：从原版仅改循环声明，解释逐轮绑定并交新证据和恢复记录。首考否决项：只换声明、未解释捕获环境或缺原始失败与修复回归。复测否决项：叠加参数修复、改变其他协议或缺单行差异。否决项：未收齐三次交付、全局泄漏、缺两实例逐步输出、撤销或取消后派发证据、把无通知当成已回收。评估边界：不评估收集工具实现。
- 预计耗时：资料 90 分钟；练习 150 分钟；项目 135 分钟；考核 90 分钟；复测 75 分钟

## JS-02 原型、对象模型与 `this`

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文主讲义：JS-02 原型、对象模型与 this](../chinese-guides/js-02-prototype-object-model-this.md#js-02)、[追踪五次调用和一次派发](../chinese-guides/js-02-prototype-object-model-this.md#追踪五次调用和一次派发)、[分别修复三处调用故障](../chinese-guides/js-02-prototype-object-model-this.md#分别修复三处调用故障)、[只替换登记的监听函数](../chinese-guides/js-02-prototype-object-model-this.md#只替换登记的监听函数)、[MDN this](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Operators/this)（小节：函数上下文；重点：严格独立调用的接收值）、[MDN 对象模型](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Inheritance_and_the_prototype_chain)（小节：继承属性；重点：查找与遮蔽）。覆盖范围：原型委托、方法调用、监听器与构造返回。短文按需查阅，无站内知识点硬前置。
- 严格考核：挑战类型：CODING；首考题 1（资料定位）：只允许使用《中文主讲义：JS-02 原型、对象模型与 this》、《追踪五次调用和一次派发》、《分别修复三处调用故障》、《MDN this》、《MDN 对象模型》，逐项写出资料名、小节名及用途，定位原型、严格调用、监听和构造规则；首考题 2（机制解释）：画 child → parent → grand → null 的原型图，区分变量与属性查找，标出 name、两层 tone、共享 say 和 tags、继承 getter label 的归属与接收对象，解释写入、删除和再次读取；首考题 3（最小产出）：固定输入为《追踪五次调用和一次派发》的 js02-receiver-v1。用站内 JavaScript 验证 user.name 为 Ada、other.name 为 Lin、f = user.say，依次记录 user.say()、f()、f.call(other)、f.bind(user).call(other)、user.make() 创建的箭头以 other 调用时的接收值和返回或异常。捕获 TypeError 后继续。交付三层原型图和读写断言、apply 与普通简化 bind 的接收对象、预置与后续参数和返回值、简化 new 的参数、实例原型、默认、原始值、{kind:'override'} 和函数返回，并与原生绑定构造保留参数且不写 other 对照。在名为 Bell 的 EventTarget 上登记绑定到 user 的 say，派发 read，记录监听期间的 this、currentTarget 和读值，移除同一函数再派发。提交源码、逐项预期与实际、身份断言和重复清理记录；首考题 4（受限排错）：按《分别修复三处调用故障》独立复现严格调用器直接执行 f 抛 TypeError、箭头读 Lin、显式对象返回丢失。只在调用形式、箭头词法环境、绑定与构造返回规则中排查，逐项交输入、预期、实际、候选反证、最小修复与组合回归；首考题 5（学习复述）：用 3 分钟解释 class 的共享方法与实例状态，举例说明何时组合优于继承。复测变式：题源包含《只替换登记的监听函数》，从 js02-receiver-v1 仅应用 js02-retest，把绑定监听换成 user.say。保持方法、名称、read 事件构造、原型链、五次调用与构造输入不变。提交站内 JavaScript 源码、单行差异、绑定 user 读 Ada、未绑定 target 读 Bell、恢复 user 读 Ada 的身份与读数，三次 currentTarget 均为 target，移除后不再触发。附五次调用、原型与构造不变的回归断言。命题边界：只评估对象模型和 this，不要求完整内建实现。
- 通过标准：首考：定位和复述准确，五组接收值与结果、原型图、事件基线、简化实现及三项排错可复核。复测：只换监听函数，验证派发与撤销恢复。首考否决项：用箭头绕开普通调用、缺脱离失败证据或组合回归。复测否决项：改变其他输入、漏掉移除或反向恢复。否决项：混淆独立调用和监听接收对象、把派发返回值当监听结果、忽略显式对象或函数返回。评估边界：客户端结果只供核对，不要求简化 bind 支持构造，不评原型污染。
- 预计耗时：资料 90 分钟；练习 150 分钟；项目 135 分钟；考核 90 分钟；复测 75 分钟

## JS-03 类型、相等、拷贝与不可变更新

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文主讲义：JS-03 类型、相等、拷贝与不可变更新](../chinese-guides/js-03-types-equality-copy-immutability.md#js-03)、[先预测十五次比较](../chinese-guides/js-03-types-equality-copy-immutability.md#先预测十五次比较)、[核对十五次比较](../chinese-guides/js-03-types-equality-copy-immutability.md#核对十五次比较)、[从共享对象到独立快照](../chinese-guides/js-03-types-equality-copy-immutability.md#从共享对象到独立快照)、[分开排查串改和克隆异常](../chinese-guides/js-03-types-equality-copy-immutability.md#分开排查串改和克隆异常)、[只改已有键的值](../chinese-guides/js-03-types-equality-copy-immutability.md#只改已有键的值)、[MDN 数据类型](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Data_structures)（小节：访问器属性；重点：读取属性时执行的代码）、[MDN 相等比较](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Equality_comparisons_and_sameness)（小节：注意：Object.is() 和 NaN；重点：同值比较的数字边界）、[MDN 结构化克隆](https://developer.mozilla.org/zh-CN/docs/Web/API/Window/structuredClone)（小节：描述；重点：克隆后的自引用）、[MDN 数组映射](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Array/map)（小节：返回值；重点：返回新数组与元素身份）、[MDN JSON 序列化](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/JSON/stringify)（小节：关于序列化循环引用的问题；重点：循环图抛错的原因）、[MDN Worker 克隆](https://developer.mozilla.org/zh-CN/docs/Web/API/WorkerGlobalScope/structuredClone)（小节：异常；重点：不可克隆的函数属性）、[MDN 带键集合](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Keyed_collections)（小节：Map 和 Set 的键值相等；重点：集合识别键的规则）。覆盖范围：对象身份、转换、四种比较规则、浅拷贝、循环图和不可变更新。短文按需查阅，无站内知识点硬前置。
- 严格考核：挑战类型：CODING；首考题 1（资料定位）：只允许使用《中文主讲义：JS-03 类型、相等、拷贝与不可变更新》、《先预测十五次比较》、《核对十五次比较》、《从共享对象到独立快照》、《分开排查串改和克隆异常》、《MDN 数据类型》、《MDN 相等比较》、《MDN 结构化克隆》、《MDN 数组映射》、《MDN JSON 序列化》、《MDN Worker 克隆》、《MDN 带键集合》，逐项写出资料名、小节名及用途，定位对象身份、比较、集合、克隆与数组规则；首考题 2（机制解释）：给定 first 和 second 各为新建的 { id: 7 }、alias = first、NaN 和带符号零，区分业务 ID、字段、身份和四种相等规则，画出 A/B 共享与更新后的引用图；首考题 3（最小产出）：固定输入为《先预测十五次比较》的 15 项和《从共享对象到独立快照》的 js03-graph-v1。先在代码注释单独写 // 原始预测：后接 15 个连续大写 T/F，再交实际值和错项解释。用站内 JavaScript 克隆 date 为 new Date(0)、map 为 x→1、set 含 1、child.n 为 1、self 回指自身的 fixture，验证新根、类型、时间、成员、child 隔离、自引用、地址副本内部共享及函数拒绝。A、B 共享 fixture.child，从 A 创建 nextA 改为 2，A/B/fixture 保持 1，变化路径换身份，keep 不变。数组只改 7 号从 1 到 2，8 号仍为 4，核对新数组、目标新身份、未变项原身份和原值，附错误对照。提交源码、标量快照、预期与实际、身份断言；首考题 4（受限排错）：按《分开排查串改和克隆异常》重置后从 B 浅拷贝写入，观察旧 A 串改，另用 JSON 往返复制循环根，捕获异常并给出无环类型对照。只在引用路径、浅拷贝层级、循环处理中排查，逐项交输入、预期、实际、候选反证、最小修复和组合回归，验证旧 A/B 均为 1；首考题 5（学习复述）：用 3 分钟说明为何不默认深拷贝，何时选择身份比较、结构共享或独立快照。复测变式：题源包含《只改已有键的值》，仅应用 js03-retest，将既有 Map 键 x 的值由 1 改为 fixture，保持 self、日期、Set、共享 child、A/B 和数组操作不变。预期 clone.map.get('x') === clone 且 clone.self === clone，两者都不指回原根。提交相同 15 项原始预测（第 3 题单独写 // 原始预测：后接 15 个连续大写 T/F）、实测与错项解释、单行差异、站内 JavaScript 源码、双回指与类型断言、函数拒绝、A/B 双向隔离和数组值与身份回归、撤销后 x 恢复为 1 的新证据。命题边界：只评估相等、拷贝和不可变更新，不要求实现通用克隆库。
- 通过标准：首考：定位、解释和三分钟复述准确，分别交更新与独立排错证据。复测：只有 Map 既有值变化，双回指和撤销可复核。首考否决项：缺 B 串改、循环异常、无环对照或组合回归。复测否决项：改变其他输入、任一回指错误或缺少恢复记录。否决项：原始预测低于 13/15、用核对输出替代预测、未解释错项、把 JSON 当通用深拷贝、缺 A/B 隔离或数组原值与身份、未验证 Date、Map、Set、child 和循环引用，均不能通过。评估边界：预测与必交实验独立检查，客户端输出只供核对，不评估持久化数据结构库。
- 预计耗时：资料 90 分钟；练习 150 分钟；项目 135 分钟；考核 90 分钟；复测 75 分钟

## JS-07 迭代协议、元编程与资源生命周期

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文主讲义：JS-07 迭代协议、元编程与资源生命周期](../chinese-guides/js-07-iteration-metaprogramming-resources.md#js-07)、[在同一次运行中分开核对三个故障](../chinese-guides/js-07-iteration-metaprogramming-resources.md#在同一次运行中分开核对三个故障)、[逐项撤销分页故障](../chinese-guides/js-07-iteration-metaprogramming-resources.md#逐项撤销分页故障)、[向暂停位置传值和抛错](../chinese-guides/js-07-iteration-metaprogramming-resources.md#向暂停位置传值和抛错)、[异步迭代把等待也纳入协议](../chinese-guides/js-07-iteration-metaprogramming-resources.md#异步迭代把等待也纳入协议)、[取消请求和停止消费需要合作](../chinese-guides/js-07-iteration-metaprogramming-resources.md#取消请求和停止消费需要合作)、[Reflect 保留原本的读取关系](../chinese-guides/js-07-iteration-metaprogramming-resources.md#reflect-保留原本的读取关系)、[代理必须尊重目标已经固定的事实](../chinese-guides/js-07-iteration-metaprogramming-resources.md#代理必须尊重目标已经固定的事实)、[中文｜MDN 迭代协议](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Iteration_protocols)、[中文｜MDN Proxy](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Proxy)（小节：术语；重点：陷阱与不变量，对照 get 读取操作）、[中文｜MDN Reflect](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Reflect)（小节：静态方法；重点：查找 Reflect.get，核对读取转发时的 receiver 参数）。覆盖范围：从 iterable/iterator 进入生成器，逐步解释 next/yield/throw/return、一次性消费、三类结束路径、生产者失败、异步迭代与协作取消，再连接 Proxy/Reflect、receiver、对象身份和不变量。用内存模拟资源观察打开、消费与关闭顺序，区分关闭通知、取消工作与实际释放。
- 严格考核：挑战类型：CODING；首考题 1（资料定位）：只允许使用《中文主讲义：JS-07 迭代协议、元编程与资源生命周期》《在同一次运行中分开核对三个故障》《逐项撤销分页故障》《向暂停位置传值和抛错》《异步迭代把等待也纳入协议》《取消请求和停止消费需要合作》《Reflect 保留原本的读取关系》《代理必须尊重目标已经固定的事实》《中文｜MDN 迭代协议》《中文｜MDN Proxy》《中文｜MDN Reflect》，定位迭代与生成器、异步关闭、协作取消、代理读取约束的具体小节，说明每份依据能验证什么，外链只作补充；首考题 2（机制解释）：沿一次“推进、取1、交1,2、用1、用2、关闭、归还”记录解释谁请求、在哪里暂停、谁通知和谁清理，比较提前退出、消费者异常、生产者读取失败与向暂停位置注入异常，再用 getter 解释为何保留接收对象；首考题 3（最小产出）：在站内 Worker 交独立 JavaScript，可分段复用讲义的包装器和可控等待，标明自改部分。每组交输入、预测、实际、原因、断言和重置方法。①用生成器和 finally 按需读 [[1,2],[3,4]]，禁止预取，一次一页，用完 1、2 后 break，核对启动与游标身份、推进、请求页码和交付顺序。②对照耗尽、消费者异常、读取失败和手动两次结束，核对原错误对象、return 通知次数、借用标识、实际归还次数 closeCount 和池状态，借到才还且只还一次。③异步生成器交出 Promise.resolve([5]) 的兑现值，分别记页和数字。④第二页通知已开始再取消，对照漏传和响应信号，核对在途工作、提交归属、监听清理与归还。⑤读目标自有数据属性 id = 7（writable: false、configurable: false），对照正常转发、返回 99 和只改为可写。保留 fixedInput、expected、actual 和 contract-normal、contract-boundary 两条 console.assert；首考题 4（受限排错）：沿用题 3 输入，按《逐项撤销分页故障》分别启用故障。①只查启动、推进和取页，按游标身份、启动次数和首次交付前后的请求排查预取、重复消费、额外推进。②只查结束与归还，对照同一借用标识、通知、归还记录和池状态，检查重复结束、多个清理出口、缺少重复保护。③单独在第二页开始后取消，只查信号传递、读取响应和提交判断，分别验证工作停止与迟到写入。④只查 id 描述符与 get 转发，核对错误返回、可写条件和 getter 接收对象。再组合①②④逐项撤销，记录剩余问题。各组交症状、候选、反证、根因、最小修复及回归，证据不足可列待补观察；首考题 5（学习复述）：用 3 分钟围绕逐页读取比较普通集合、独立游标、生成器与代理，说明所有者、提前结束、等待清理及显式管理资源的取舍。复测变式：从已修复的同步基线开始，只把用完第一页后 break 改为手动推进一次并向暂停处调用 iterator.throw(new Error('stop'))，可先保存错误供身份比较。页码、消费位置、包装器、异步实验与代理条件不变，无需重做无关实验。命题边界：js07-iteration-v1，客户端输出仅供与源码逐步核对，预写日志不能证明行为，不考显式资源管理语法或支持情况。
- 通过标准：首考：五题依据可定位，逐项核对请求与交付先后、同一借用只还一次、池状态、原错误、取消与提交、描述符及组合修复证据。复测：提交可逆差异及新的推进、注入、原错误身份、未请求第二页和同一名额归还一次的断言。首考否决项：正确版或修复后预取、泄漏、重复归还、吞错、迟到写入、误判固定属性，或缺源码、反证与回归。复测否决项：改变其他输入、混同循环体抛错与注入、缺差异或实际记录。评估边界：客户端日志须与源码核对，单交成功输出或结构草稿不通过。
- 预计耗时：资料 105 分钟；练习 165 分钟；项目 150 分钟；考核 90 分钟；复测 75 分钟

### 计算机基础与数据处理

## CS-01 复杂度、数据规模与工程成本判断

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文核心讲义：CS-01](../chinese-guides/cs-01-complexity-scale-engineering-cost.md#cs-01)。覆盖范围：从订单查找逐次计数，解释独立输入规模、常见增长、O/Θ/Ω、最坏与平均情况、摊还成本、辅助空间、分配与 GC、延迟与吞吐；通过重复键反例、增长表和分段执行关联，帮助判断何时改算法、分块或调整数据边界。
- 严格考核：挑战类型：DESIGN_CASE；首考题 1（资料定位）：只允许使用《中文核心讲义：CS-01》，定位复杂度、摊还分析、基准预热与主线程预算；首考题 2（机制解释）：以 O(n) 两种实现一个有缓存命中一个频繁分配为例，解释相同 Big-O 的常数、内存和规模反例；首考题 3（最小产出）：固定 fixture 为排序数组 1k/10k/100k、相同随机种子和 30 次预热后 10 次采样；设计线性扫描与嵌套扫描实验，交付基本操作推导、CSV 曲线、P95、堆峰值和超过 16ms 帧数，并以 Performance 录制验证采样结果；首考题 4（受限排错）：给定日志“100k 时 P95 从 18ms 升至 820ms，火焰图显示 `find` 被调用 100000 次”；仅在嵌套查找、缓存未命中、序列化分配三项中排查，逐项提交证伪测量、根因改动和 1k/100k 回归表；首考题 5（学习复述）：用 3 分钟说明何时改算法、何时分块/Worker、何时移交服务端。复测变式：仅把输入规模从 100k 改为 1m，保持数据分布与采样命令不变，提交新曲线、内存峰值和帧预算证据。命题边界：不考竞赛技巧。
- 通过标准：推导、命令/采样记录、曲线、P95 和内存证据可复核；能区分最坏、平均、摊还及浏览器边界。否决项：只测一个规模、忽略预热/缓存或只报告平均耗时。评估边界：只评估复杂度判断与测量设计，不评估具体算法库。
- 预计耗时：资料 105 分钟；练习 165 分钟；项目 150 分钟；考核 90 分钟；复测 75 分钟

## CS-02 常用数据结构、算法模式与正确性

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文核心讲义：CS-02](../chinese-guides/cs-02-data-structures-algorithms-correctness.md#cs-02)、[中文｜MDN Map](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Map)、[中文｜MDN Set](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Set)。覆盖范围：用撤销与排队、记录索引、堆、二分区间表、双指针、滑动窗口、BFS、拓扑排序、会议安排和找零钱，逐步解释结构选择、不变量、终止条件、贪心交换论证与动态规划；明确重复边、环、负数输入、对象身份和空输入等边界。
- 严格考核：挑战类型：CODING；首考题 1（资料定位）：只允许使用《中文核心讲义：CS-02》《中文｜MDN Map》《中文｜MDN Set》，定位结构操作、不变量和退化边界；首考题 2（机制解释）：给定依赖图和 Top-K 流，解释 Map 身份、入度不变量与堆/数组取舍；首考题 3（最小产出）：固定 fixture 为依赖 `A→C,B→C,C→D`、事件 `[a:3,b:9,a:4,c:2]`、空输入和重复边 `A→C`；实现拓扑排序与动态 Top-2，交付顺序/Top-2 输出、环/重复/空输入测试、关键不变量和复杂度说明；首考题 4（受限排错）：给定日志“拓扑结果缺 D，重复边令入度为 2，`A→B→A` 无限处理”；仅在入度初始化、去重集合、环检测三项中排查，逐项提交证伪用例、根因和回归；首考题 5（学习复述）：用 3 分钟说明为何此处不用数组扫描，并回答对象键何时不可靠。复测变式：仅把 fixture 的 `C→D` 改为 `C→A`，保持 Top-K 输入不变，提交环错误、未输出部分序列和不变量测试。命题边界：不考冷门模板。
- 通过标准：输出、空/重复/环测试和不变量记录可复核；不会将对象字符串化当稳定键。否决项：忽略环、以递归无限重试或仅通过理想样例。评估边界：只评估数据结构选择与正确性。
- 预计耗时：资料 105 分钟；练习 165 分钟；项目 150 分钟；考核 90 分钟；复测 75 分钟

## CS-03 前端大数据、Worker 并行、增量计算与内存边界

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文核心讲义：CS-03](../chinese-guides/cs-03-large-data-workers-incremental-memory.md#cs-03)、[中文｜MDN Web Worker](https://developer.mozilla.org/zh-CN/docs/Web/API/Web_Workers_API/Using_web_workers)、[中文｜MDN Streams API](https://developer.mozilla.org/zh-CN/docs/Web/API/Streams_API)、[中文｜MDN 可转移对象](https://developer.mozilla.org/zh-CN/docs/Web/API/Web_Workers_API/Transferable_objects)。覆盖范围：沿完整数据路径区分虚拟化、增量、分块和 Worker；包含可运行的增量计数、完整 Worker 往返、克隆与转移示例，并通过在途批次表、任务版本和引用路径解释背压、取消、错误处理、共享内存边界与峰值内存。AI 推理任务池归 WEBAI-04。
- 严格考核：挑战类型：CODING；首考题 1（资料定位）：只允许使用《中文核心讲义：CS-03》《中文｜MDN Web Worker》《中文｜MDN Streams API》《中文｜MDN 可转移对象》，定位复制、Transferable、背压、取消与内存边界；首考题 2（机制解释）：以 100k Float64Array 和 500 条批次为例，解释主线程、Worker 和服务端模拟的复制成本与交互差异；首考题 3（最小产出）：固定 fixture 为 100000 条 `{id,score}`、Top-10、500 条批次、在第 20 批取消；实现筛选/聚合 Worker，分别运行 structured clone 与 Transferable，交付三方案吞吐、INP/长任务、堆峰值、消息数和取消后无新结果的记录；首考题 4（受限排错）：给定日志“每批 clone 80MB、队列积压 2400 条、取消后仍收到 6 批、堆持续增长”；仅在传输方式、背压阈值、缓存释放三项中排查，逐项证伪、修复并回归 100k；首考题 5（学习复述）：用 3 分钟给出客户端、Worker、服务端分层决策。复测变式：仅把数据量改为 1m，保持批次/Top-K/取消点不变，提交取消延迟、峰值内存和降级决策证据。命题边界：Worker 不消除计算成本。
- 通过标准：三方案测量、消息/内存记录和取消测试可复核；Worker 有批量、背压和清理。否决项：只展示最终算完、无取消证据或把复制成本忽略。评估边界：不评估 AI 推理任务池。
- 预计耗时：资料 105 分钟；练习 165 分钟；项目 150 分钟；考核 90 分钟；复测 75 分钟

### 异步、模块与宿主运行时

## JS-04 异步、Promise 与事件循环

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文核心讲义：JS-04](../chinese-guides/js-04-async-promise-browser-event-loop.md#js-04)、[中文｜MDN 微任务指南](https://developer.mozilla.org/zh-CN/docs/Web/API/HTML_DOM_API/Microtask_guide)。覆盖范围：结果链、执行器、任务与微任务、await 恢复、渲染机会、启动和等待、成功任务的并发限制与输入槽位。完整取消、清理和旧结果归 JS-05。资料核验（2026-10-29）：MDN 中文 Promise 指南的组合段落把拒绝误写为终止其他操作。正确含义是组合结果拒绝，其他操作仍继续；取消由支持信号的操作协作完成。以站内讲义、[MDN 英文组合段落](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises#composition)（英文原文，仅用于事实核验）与 [DOM 取消标准](https://dom.spec.whatwg.org/#aborting-ongoing-activities)（英文原文，仅用于事实核验）为核验依据。英文资料不作为必读，不得作为独立首考题源。中文外链用于术语与入门，完整任务协议由站内讲义覆盖。
- 严格考核：挑战类型：CODING；合同版本：async-v2；首考题 1（资料定位）：只允许使用《中文核心讲义：JS-04》《中文｜MDN 微任务指南》，英文资料不得作为独立首考题源；定位结果链、任务、微任务、渲染机会与并发领取；首考题 2（机制解释）：给定 `console.log("A"); Promise.resolve().then(()=>console.log("B")); setTimeout(()=>console.log("C"),0)`，写出 A→B→C 的队列变化，解释 await 已兑现结果不保证绘制；首考题 3（最小产出）：实现成功任务的 runLimited，输入为四个手动完成的启动函数，limit=2，返回值分别为 10、20、30、40。启动 1、2，完成 2 并等待其消费者恢复，启动 3，完成 3 后启动 4，再完成 1、4；交付启动序列 1,2,3,4、完成序列 2,3,1,4、输入槽位结果 [10,20,30,40]、peak=2 与 active=0 的断言，以及空数组和非法上限测试；首考题 4（受限排错）：给定异常“递归微任务使 timer 得不到机会；传入已启动 Promise 后 active=4；按完成顺序 push 导致结果错位”，仅在微任务递归、启动位置、槽位索引三处排查，提交有限步队列 trace、修复及回归；首考题 5（学习复述）：说明 Promise 管结果、调度管续体、执行器管启动的区别。复测变式：只将 limit 从 2 改为 1，保持四项输入、返回值与结果槽位规则不变，按已启动任务逐项手动完成；预期启动与完成均为 1,2,3,4，结果仍为 [10,20,30,40]，peak=1。命题边界：全部任务成功，不要求实现取消协议，不使用 Node 专有顺序或真实毫秒竞速。
- 通过标准：队列 trace、启动与完成序列、固定结果槽位、并发上限与边界输入均可复核。否决项：把 Promise 回调当普通任务、预先启动全部任务、按完成顺序汇总、未提交 trace。评估边界：只评估浏览器调度与成功任务，不评估取消或 Node 事件循环。
- 预计耗时：资料 90 分钟；练习 150 分钟；项目 135 分钟；考核 90 分钟；复测 75 分钟

## JS-05 Promise 错误处理与异步控制流

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文主讲义：JS-05 Promise 错误处理与异步控制流](../chinese-guides/js-05-promise-errors-async-control-flow.md#js-05)、[中文｜MDN Promise](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Using_promises)、[中文｜MDN AbortController](https://developer.mozilla.org/zh-CN/docs/Web/API/AbortController)。覆盖范围：通过提前结束的保存、return await、错误原因、HTTP 状态、两种 finally、逐项结果、可取消等待和旧请求清理等完整例子，建立异步工作的等待、恢复、提交与结束责任；区分有限重试、幂等、超时与远端结果未知，不围绕站内挑战组织。 资料核验（2026-10-29）：MDN 中文 Promise 指南的组合段落把拒绝误写为终止其他操作。正确含义是组合结果拒绝，其他操作仍继续；取消由支持信号的操作协作完成。以站内讲义、[MDN 英文组合段落](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises#composition)（英文原文，仅用于事实核验）与 [DOM 取消标准](https://dom.spec.whatwg.org/#aborting-ongoing-activities)（英文原文，仅用于事实核验）为核验依据。英文资料不作为必读，不得作为独立首考题源。中文外链用于术语与入门，完整任务协议由站内讲义覆盖。
- 严格考核：挑战类型：CODING；合同版本：async-v2；首考题 1（资料定位）：只允许使用《中文主讲义：JS-05 Promise 错误处理与异步控制流》《中文｜MDN Promise》《中文｜MDN AbortController》，英文资料不得作为独立首考题源；定位拒绝传播、逐项结果、取消前检查、任务组和旧清理；首考题 2（机制解释）：画出连续搜索的启动、取消、提交和清理时间线，区分取消、网络、业务和程序错误；首考题 3（最小产出）：分两步提交。任务组：实现讲义 runControlled 协议，五个手动完成任务、limit=2，启动 1、2，完成 2 并等待消费者领取 3，然后取消；预期启动 1,2,3，输入槽位 [cancelled,fulfilled,cancelled,skipped,skipped]，第 2 项值保留，peak=2，结束 active=0、监听数=0，取消后不得启动 4、5；普通失败继续领取，预取消全部 skipped，空输入返回 []。搜索：依次启动 a、ab、abc，取消前两项；模拟 a 忽略取消，先完成 abc，再让 ab 以取消拒绝、a 成功晚到；最终仅显示 abc，旧成功、旧错误和旧 finally 都不能覆盖新状态，取消不展示错误；另核对 allSettled([resolve(1),reject("E")]) 的输入槽位，提交取消/网络/业务/程序错误四类测试；首考题 4（受限排错）：给定异常“取消后继续领取；监听未释放；旧 finally 关掉新 loading；finally 覆盖原拒绝；POST 被重复重试”，仅在领取检查、清理所有权、版本比较、finally 返回值和重试幂等性中排查，逐项保留证伪与修复证据；首考题 5（学习复述）：说明停止领取、停止在途操作、抑制旧结果各自解决什么。复测变式：任务组保持五项输入、并发上限2与结果槽位协议不变，先依次完成 1、2，让 3 普通失败、完成 5，每次等待消费者恢复，再取消；预期启动 1,2,3,4,5，结果 [fulfilled,fulfilled,rejected,cancelled,fulfilled]；搜索只将 abc 改为网络失败，最终显示最新网络错误且 a 仍不得提交。命题边界：手动完成顺序，不依赖真实毫秒；失败继续领取，取消停止领取；未启动为 skipped，已启动取消为 cancelled；重试只限已约定可安全重放操作。
- 通过标准：逐项报告、取消前后时间线、并发上限、普通失败继续领取、取消后停止领取、资源归零、输入槽位及旧成功/错误/清理抑制均有断言；四类错误可区分。否决项：取消后启动新任务、遗留监听或 timer、旧请求改写新状态、把取消展示成失败、非幂等 POST 自动重试或吞掉原拒绝。评估边界：不评估真实 HTTP 客户端库。
- 预计耗时：资料 90 分钟；练习 150 分钟；项目 135 分钟；考核 90 分钟；复测 75 分钟

## JS-06 ES Modules 与模块边界

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文主讲义：JS-06 ES Modules 与模块边界](../chinese-guides/js-06-es-modules-module-boundaries.md#js-06)、[动态导入让可选功能有自己的失败入口](../chinese-guides/js-06-es-modules-module-boundaries.md#动态导入让可选功能有自己的失败入口)、[组合实验修好资料卡的模块边界](../chinese-guides/js-06-es-modules-module-boundaries.md#组合实验修好资料卡的模块边界)、[核对完整修复后的结构](../chinese-guides/js-06-es-modules-module-boundaries.md#核对完整修复后的结构)、[逐项修复并复测组合故障](../chinese-guides/js-06-es-modules-module-boundaries.md#逐项修复并复测组合故障)、[单独对照吞错与成功](../chinese-guides/js-06-es-modules-module-boundaries.md#单独对照吞错与成功)、[只删除图表目标模块](../chinese-guides/js-06-es-modules-module-boundaries.md#只删除图表目标模块)、[中文｜MDN JavaScript 模块](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Modules)（小节：导出模块的功能、导入功能到你的脚本、动态加载模块、循环导入；重点：实时绑定、模块求值和拒绝边界）。覆盖范围：模块入口、绑定、解析与求值、循环、动态导入、顶层 await、显式资源清理、公共导出及浏览器与 Node 的差异。
- 严格考核：挑战类型：CODING；合同版本 js06-modules-v1；首考题 1（资料定位）：只允许使用《中文主讲义：JS-06 ES Modules 与模块边界》、《动态导入让可选功能有自己的失败入口》、《组合实验修好资料卡的模块边界》、《核对完整修复后的结构》、《逐项修复并复测组合故障》、《单独对照吞错与成功》、《中文｜MDN JavaScript 模块》，定位静态依赖、实时绑定、循环初始化、动态导入及公共导出边界，分别说明章节怎样支撑资料卡的观察；首考题 2（机制解释）：对照 `rules.mjs` 与 `progress.mjs` 的初始化环，沿解析、连接和求值解释为何读取未初始化的绑定会抛 ReferenceError，说明 `ready` 改为 `var` 后过早读取为何得 `undefined`，保留 `const` 延至初始化结束后为何读到 `true`。解释实时读取从 0 到 1 而快照仍为 0，说明顶层 await 如何推迟依赖者以及动态导入拒绝应在何处被观察；首考题 3（最小产出）：给定 js06-study-card 和 js06-study-package 固定工程，运行并提交按相对路径标记的可运行源码、修复前后依赖图、逐步日志、浏览器 DOM 和动态导入拒绝断言；核对图表成功基线，分别记录 `missing.mjs` 404、图表已取回却在求值抛错及吞错对照，正文始终可读。对照 `ready` 的 `var` 和延后读取两种运行结果、实时值 0→1 与快照 0、配置就绪先于入口、重复启动及清理后的监听计数，并用 Node 实测入口与公开子路径可导入、深导入拒绝；首考题 4（受限排错）：在同一资料卡工程只检查循环依赖、顶层执行顺序、导出/错误边界三项。用原始堆栈与依赖图定位环，比较顶层 await 的完成顺序及模块顶层 throw 与目标缺失的证据，对照浏览器网络、DOM 与 Node 公开入口记录。交逐项复现、候选的支持或排除证据、最小改动、单项复查及组合回归，核对正文、图表、公开路径和资源清理；首考题 5（学习复述）：三分钟向维护者解释实时绑定、快照、初始化环、可选功能失败的处理层及显式清理，引用可复核的资料位置。复测变式：独立从已修复基线只删除 `chart.mjs`，保持其余源码、单向依赖图、动态导入调用及包的 `exports` 表不变；在新页面访问图表，交删除差异、依赖图、网络拒绝、失败 UI、正文仍可读、实时绑定与公开表面回归以及恢复文件后的成功验证。复测题源包含《只删除图表目标模块》。命题边界：只评估原生 JavaScript ES Modules，浏览器和 Node 用于实际工程验证，不要求框架或额外英文资料。
- 通过标准：按题核对精确资料位置、解释与三分钟复述，验证真实源码、前后依赖图、初始化与绑定日志、动态导入和 DOM、监听清理、Node 的 `exports` 及受限排错组合回归。首考否决项：以延时或全局变量掩盖循环、吞掉动态导入拒绝、绕过公开表面、用草稿或截图代替源码和实测，或复述仅摘抄原文。复测：只删除 chart.mjs，核对拒绝、图表失败 UI、正文继续可读及不变量，恢复后图表可用。复测否决项：更改其他源码、依赖边、动态导入调用或导出表，或缺少本题源码、实测与恢复证据。评估边界：说明 tree shaking、宿主差异和 ESM/CJS 互操作的边界，不考打包器私有实现。
- 预计耗时：资料 90 分钟；练习 150 分钟；项目 135 分钟；考核 90 分钟；复测 75 分钟

## WASM-01 WebAssembly 通用运行时、宿主边界与工程化

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文核心讲义：WASM-01](../chinese-guides/web-foundations-and-wasm.md#wasm-01)、[中文｜MDN WebAssembly API 总览（查表）](https://developer.mozilla.org/zh-CN/docs/WebAssembly)、[WebAssembly Core 3.0](https://webassembly.github.io/spec/core/)（英文原文，仅用于版本核验）、[WebAssembly JavaScript API](https://webassembly.github.io/spec/js-api/)（英文原文，仅用于版本核验）。英文原文仅用于版本核验，不作为必读或独立首考题源。覆盖范围：核心讲义完整承担 Module/Instance/import/export/Memory/Table、流式实例化回退、JavaScript/Wasm ABI、所有权与 `free`、`memory.grow()` 旧视图、4MB/1000×4KB 基准、JS fallback、构建供应链和成熟度边界；MDN 根页只作 API 概念/入口查表。Component Model 与 WASI 不作为浏览器基线。
- 严格考核：挑战类型：CODING；首考题 1（资料定位）：只允许使用《中文核心讲义：WASM-01》《中文｜MDN WebAssembly API 总览（查表）》，定位模块/实例、导入导出、线性内存、流式实例化和成熟度边界；首考题 2（机制解释）：给定 Wasm `sum(ptr,len)`，解释获取—验证—实例化—内存视图—导入调用链，并以 grow 后旧视图为反例；首考题 3（最小产出）：固定 fixture 为 `Uint8Array([1,2,3,4])`、一次 4MB 缓冲区和 1000 次 4KB 调用；构建含 `sum`/`free` 的 Wasm 模块及 JS fallback，执行 `instantiateStreaming`（失败时 fallback），交付 ABI 表、两组基准命令/结果、memory.grow 前后视图断言、释放/异常日志和包体大小；首考题 4（受限排错）：给定日志“import `env.log` 不存在，grow 后读到 0，`free` 未调用导致 heap 增长”；仅在导入名、视图重建、所有权释放三项中排查，逐项证伪、修复和两组基准回归；首考题 5（学习复述）：用 3 分钟比较 JS、Wasm、WebGPU、服务端原生模块和 Component Model。复测变式：仅将一次 4MB 调用替换为 1000 次 4KB 调用，保持算法/数据总量不变，提交边界开销、内存和 fallback 新证据。命题边界：WASI/Component Model 不作为通用浏览器基线；英文原文不作为独立首考题源。
- 通过标准：ABI、基准命令/日志、视图/释放断言和 fallback 记录可复核；能区分沙箱、宿主导入和业务授权。否决项：仅加载现成 wasm、只报单次跑分或忽略 grow 后视图。评估边界：不评估 WASI 服务器部署。
- 预计耗时：资料 135 分钟；练习 195 分钟；项目 180 分钟；考核 105 分钟；复测 90 分钟

### Web 标准与可访问性

## WEB-01 HTML 语义、表单与可访问性基础

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文主讲义：WEB-01 HTML 语义、表单与无障碍基础](../chinese-guides/web-01-html-semantics-forms-accessibility.md#web-01)、[在同一页填写姓名和调整设置](../chinese-guides/web-01-html-semantics-forms-accessibility.md#在同一页填写姓名和调整设置)、[留下别人能复核的记录](../chinese-guides/web-01-html-semantics-forms-accessibility.md#留下别人能复核的记录)、[分别破坏名称归焦和描述](../chinese-guides/web-01-html-semantics-forms-accessibility.md#分别破坏名称归焦和描述)、[只把首次提示提前到失焦](../chinese-guides/web-01-html-semantics-forms-accessibility.md#只把首次提示提前到失焦)、[MDN ARIA](https://developer.mozilla.org/zh-CN/docs/Web/Accessibility/ARIA)（小节：支持；重点：原生语义优先）、[MDN dialog 元素](https://developer.mozilla.org/zh-CN/docs/Web/HTML/Reference/Elements/dialog)（小节：无障碍考虑；重点：初始焦点和退出）、[MDN label](https://developer.mozilla.org/zh-CN/docs/Web/HTML/Reference/Elements/label)（小节：属性；重点：核对 for 与 id）、[MDN 表单数据校验](https://developer.mozilla.org/zh-CN/docs/Learn_web_development/Extensions/Forms/Form_validation)（小节：required 属性；重点：核对必填约束）、[MDN FormData](https://developer.mozilla.org/zh-CN/docs/Web/API/FormData/FormData)（小节：参数；重点：核对表单取值）。覆盖范围：从原生语义、标签和约束到姓名登记、弹窗草稿、树快照与键盘复核。外链作定位，具体操作以对应阶段的中文讲义为准。
- 严格考核：挑战类型：CODING；首考题 1（资料定位）：只允许使用《中文主讲义：WEB-01 HTML 语义、表单与无障碍基础》、《在同一页填写姓名和调整设置》、《留下别人能复核的记录》、《分别破坏名称归焦和描述》、《MDN ARIA》、《MDN dialog 元素》、《MDN label》、《MDN 表单数据校验》、《MDN FormData》，逐项写出资料名、小节名及用途，定位标签、错误描述、弹窗焦点与 ARIA 边界；首考题 2（机制解释）：给定 div 模拟的提交按钮和只有可见标题却没有名称关联的 dialog，解释为什么原生按钮、字段标签、错误描述与弹窗名称不能互相代替，说明关闭后如何继续操作；首考题 3（最小产出）：固定输入为《在同一页填写姓名和调整设置》的空姓名和林小禾。用原生 HTML 实现必填表单和独立设置按钮，Tab 到提交后 Enter 显示关联错误并聚焦姓名，修正后只显示一份 guest 结果，验证弹窗初始焦点、背景限制、取消、保存、Escape 归焦与重开草稿。交可运行 HTML、键盘步骤或录像、焦点序列、实际 DOM、可访问性树快照和文字摘录；首考题 4（受限排错）：旧日志为按钮无名、Escape 后落到 body、可见错误未关联。按《分别破坏名称归焦和描述》复现三处故障，实际错误落点为 person。只改标签与 ARIA 名称、dialog 调用与归焦、aria-describedby，逐项交预期、实测、反证、最小修复与回归，用无名弹窗作对照，组合版每步验证剩余症状；首考题 5（学习复述）：用 3 分钟说明 ARIA 何时有害、错误如何关联输入，举例说明树快照不能证明什么。复测变式：仅应用 web01-retest，题源包含《只把首次提示提前到失焦》，把首次提示提前到 blur。空姓名 Tab 到提交按钮，Enter 阻止提交并定位姓名，同轮主动错误通知一次。另测直接 Enter、修正再失效、林小禾有效提交、从姓名进入弹窗及取消、保存、Escape 和重开，保持名称、字段、结果与归焦协议，交 HTML、键盘记录、状态写入计数与新树快照摘录。命题边界：仅核对本阶段 HTML、表单与弹窗的实际文本证据，不推断未传入的录像、树快照或真实播报。
- 通过标准：首考五题的定位、解释、复述可核对，源码、树快照与摘录、提交键值、焦点和三项修复证据齐全。复测：仅改首次提示时机，Tab 不抢焦点，提交仍校验定位，同轮只通知一次，修正可重置，树、提交和弹窗回归完整。首考否决项：用 ARIA 伪装原生控件、只有鼠标操作、缺树快照或错误关联、归焦、修复回归缺失。复测否决项：改变其他协议、抢焦点、重复通知、无效提交成功或缺少本题证据。评估边界：只评实际提供的文字，不得声称看过未传入的录像或树快照，不以状态更新推断播报，不考完整 WCAG 治理。
- 预计耗时：资料 90 分钟；练习 150 分钟；项目 135 分钟；考核 90 分钟；复测 75 分钟

## WEB-02 CSS 布局、层叠与响应式

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文核心讲义：WEB-02](../chinese-guides/web-02-layout-cascade-responsive-logical-properties.md#web-02)、[中文｜MDN CSS 层叠](https://developer.mozilla.org/zh-CN/docs/Web/CSS/CSS_cascade/Cascade)。覆盖范围：给出完整桌面布局页，以长文件名溢出、局部表格、方向切换、窗口断点与原生对话框解释盒模型、内在尺寸、Grid/Flex、层叠、定位和滚动；补充字体放大、打印、强制颜色与逐层排查，不扩展移动端适配；直接前置为 WEB-01。
- 严格考核：挑战类型：CODING；首考题 1（资料定位）：只允许使用《中文核心讲义：WEB-02》《中文｜MDN CSS 层叠》，定位 Flex/Grid、层叠上下文、溢出与最小尺寸；首考题 2（机制解释）：以 320/768/1440、200 字标题和被裁剪弹层解释布局链及 z-index 反例；首考题 3（最小产出）：固定 fixture 为上述三视口、200 字不换行标题、吸顶工具栏和弹层；无组件库实现列表，运行 Playwright 截图命令并交付三张截图、`scrollWidth===clientWidth` 断言、层叠上下文说明和键盘可操作弹层；首考题 4（受限排错）：给定日志“320px `scrollWidth=412`，弹层 z-index 9999 仍在吸顶栏下”；仅在 transform 创建层叠上下文、祖先 overflow、flex `min-width` 三项中排查，提交 DevTools 截图证伪、修复和三视口回归；首考题 5（学习复述）：用 3 分钟比较 Flex/Grid，并回答 z-index 为什么不能脱离层叠上下文。复测变式：仅把 `writing-mode` 改为 `vertical-rl`，保持内容/视口不变，提交逻辑属性、无溢出和弹层截图。命题边界：不评估设计系统 Token。
- 通过标准：三视口截图、宽度断言、层叠证据和回归可复核。否决项：大量 `!important`、固定像素碰巧通过或只截图宽屏。评估边界：只评估布局、层叠与响应式。
- 预计耗时：资料 90 分钟；练习 150 分钟；项目 135 分钟；考核 90 分钟；复测 75 分钟

## WEB-03 现代 CSS 架构、容器查询与渐进增强

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文核心讲义：WEB-03](../chinese-guides/web-03-modern-css-architecture-container-progressive.md#web-03)、[中文｜MDN Container Queries](https://developer.mozilla.org/zh-CN/docs/Web/CSS/CSS_containment/Container_queries)、[中文｜MDN Cascade Layers](https://developer.mozilla.org/zh-CN/docs/Web/CSS/@layer)、[MDN CSS Anchor Positioning](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Anchor_positioning)（英文原文，仅用于版本核验）、[MDN Scroll-driven Animations](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Scroll-driven_animations)（英文原文，仅用于版本核验）、[CSS Color Module Level 5](https://www.w3.org/TR/css-color-5/)（英文原文，仅用于版本核验）。英文原文仅用于版本核验，不作为必读或独立首考题源。覆盖范围：给出同一视口内 280/520 px 卡片、增强开关、主题、三种级联结果与 Subgrid 的完整页面；解释命名容器、单位、scope、嵌套、自定义属性、能力回退、渲染与迁移边界，明确关闭增强不等于真实旧浏览器兼容证明；直接前置为 WEB-02。
- 严格考核：挑战类型：DESIGN_CASE；首考题 1（资料定位）：只允许使用《中文核心讲义：WEB-03》《中文｜MDN Container Queries》《中文｜MDN Cascade Layers》，定位容器状态、层顺序、回退和成熟度；首考题 2（机制解释）：给定同一卡片置于 240px/480px 容器，解释容器查询与视口断点、层叠层和脚本职责边界；首考题 3（最小产出）：固定 fixture 为 240px/480px 容器、`@layer reset,components,utilities`、reduced-motion 和不支持容器查询浏览器；重构卡片，交付 CSS、支持矩阵、两宽度截图、`CSS.supports` 回退记录、键盘/打印验证与层顺序说明；首考题 4（受限排错）：给定日志“240px 卡片仍三列，utility 层覆盖组件色，旧浏览器无内容布局”；仅在 `container-type`、layer 声明顺序、fallback 选择器三项中排查，提交逐项证伪、修复和两宽度回归；首考题 5（学习复述）：用 3 分钟说明哪些现代 CSS 能替代脚本、哪些仍需脚本/服务端状态。复测变式：仅将容器从 480px 改为 240px，保持数据/DOM 不变，提交单列预期、键盘路径和回退截图。命题边界：英文原文不作为独立首考题源。
- 通过标准：CSS、矩阵、截图、supports 回退和键盘/打印证据可复核；容器响应不依赖页面宽度。否决项：只在最新浏览器截图、把实验能力作为唯一路径或用轮询替代 CSS 状态。评估边界：不定义 Token 治理。
- 预计耗时：资料 90 分钟；练习 150 分钟；项目 135 分钟；考核 90 分钟；复测 75 分钟

## A11Y-01 WCAG 2.2、无障碍测试与工程治理

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文核心讲义：A11Y-01](../chinese-guides/a11y-01-wcag-testing-governance.md#a11y-01)、[中文｜MDN ARIA](https://developer.mozilla.org/zh-CN/docs/Web/Accessibility/ARIA)、[中文｜Chrome DevTools 无障碍参考](https://developer.chrome.com/docs/devtools/accessibility/reference?hl=zh-cn)、[中文｜Lighthouse 无障碍评分](https://developer.chrome.com/docs/lighthouse/accessibility/scoring?hl=zh-cn)。覆盖范围：以完整标题编辑与排序页面讲解 WCAG 层次、名称角色、焦点、错误恢复、实时通知、等价操作、桌面偏好和治理；区分 DOM 更新与实际播报，官方条目用于核对要求与例外。
- 严格考核：挑战类型：TOOL_OPERATION；首考题 1（资料定位）：只允许使用《中文核心讲义：A11Y-01》《中文｜MDN ARIA》《中文｜Chrome DevTools 无障碍参考》《中文｜Lighthouse 无障碍评分》，定位 WCAG 2.2、ARIA 使用边界、自动扫描局限和人工验证依据；首考题 2（机制解释）：闭卷解释语义树、焦点、名称计算、动态通知和用户偏好如何共同影响辅助技术体验，并说明单页修复为何不能替代工程治理；首考题 3（最小产出）：审计并修复一个含命令面板、拖拽、表单错误、AI 流式回答、生成图片、媒体和动画的页面，同时提交组件准入清单、CI 门禁、缺陷分级、例外到期与回归策略；首考题 3 固定 fixture：给定命令面板焦点丢失、拖拽仅鼠标可用、流式区域每 token 宣告、图片无替代文本、视频无字幕和动画未尊重 reduced-motion；交付修复页、无障碍树快照、键盘/读屏记录、CI 规则和例外清单，并以 Lighthouse、键盘、无障碍树和读屏四项验证；首考题 4（受限排错）：给定日志“Tab 从命令面板跳到 body；读屏连续播报 40 次”，仅限检查焦点陷阱/返回焦点、`aria-live` 节流、名称计算和组件准入规则；提交 DOM/无障碍树证据、两个被证伪候选、根因、修复与回归；首考题 5（学习复述）：3 分钟说明自动扫描为什么不能替代人工测试和治理闭环，并追问：为何可访问性例外必须有到期日。复测变式：仅将流式区域的宣告批量大小从每 1 token 改为每 8 token，保持总计 40 个 token、命令面板/拖拽/表单/图片/视频/动画 fixture、焦点管理、名称计算、CI 门禁和例外规则不变；预期读屏只收到 5 次批量通知，焦点与其他基线验证结果不变；提交新的五次通知读屏记录、焦点回归和无障碍树快照作为新证据。命题边界：不得用单一分数或单次人工演示代表持续合规。
- 通过标准：关键流程满足 WCAG 2.2 AA；焦点、动态状态、错误、AI 流式结果和生成媒体均可被辅助技术正确感知；自动扫描无严重问题并附键盘、无障碍树和屏幕阅读器记录；组件准入、CI、缺陷负责人、例外期限和回归基线形成可执行闭环。否决项：Lighthouse 分数、ARIA 数量或单一读屏器通过均不能单独作为通过证据。评估边界：只评估该 fixture 的关键流程与治理闭环。
- 预计耗时：资料 120 分钟；练习 180 分钟；项目 165 分钟；考核 105 分钟；复测 90 分钟

### 浏览器运行时与原生能力

## BROWSER-01 渲染流水线、DOM 事件与存储

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文核心讲义：BROWSER-01](../chinese-guides/browser-01-render-events-storage.md#browser-01)、[中文｜MDN 关键渲染路径](https://developer.mozilla.org/zh-CN/docs/Web/Performance/Guides/Critical_rendering_path)、[中文｜MDN 事件冒泡与委托](https://developer.mozilla.org/zh-CN/docs/Learn_web_development/Core/Scripting/Event_bubbling)、[中文｜MDN IndexedDB 总览](https://developer.mozilla.org/zh-CN/docs/Web/API/IndexedDB_API)、[中文｜MDN Web Storage 总览](https://developer.mozilla.org/zh-CN/docs/Web/API/Web_Storage_API)。覆盖范围：从渲染阶段、同步布局与事件路径进入存储选型；通过监听清理页面和 IndexedDB 请求成功后回滚的例子，解释事务范围、升级阻塞、多标签通知和证据边界。
- 严格考核：挑战类型：TOOL_OPERATION；首考题 1（资料定位）：只允许使用《中文核心讲义：BROWSER-01》《中文｜MDN 关键渲染路径》《中文｜MDN 事件冒泡与委托》《中文｜MDN IndexedDB 总览》《中文｜MDN Web Storage 总览》，定位渲染阶段、事件路径、事务与存储边界；首考题 2（机制解释）：给定一次 class 修改、委托点击和草稿写入，解释 style/layout/paint/composite、冒泡和事务原子性；首考题 3（最小产出）：固定 fixture 为 100 个列表项、一次点击第 73 项、草稿 `{id:'d1',step:1→2}` 和版本 1→2；用 DevTools Performance 录制，执行委托/cleanup 与 IndexedDB upgrade 事务，交付渲染轨迹、事件路径日志、事务前后记录和中断恢复测试；首考题 4（受限排错）：给定日志“点击一次触发 2 次，事务中断后只写 step=1，轨迹连续 Layout”；仅在监听器清理、事件冒泡目标、事务 scope/读写三项中排查，逐项证伪、修复和回归；首考题 5（学习复述）：用 3 分钟说明 Cookie、Web Storage、IndexedDB 的选型边界。复测变式：仅在事务写入 step=2 前中断，保持 schema 不变，提交原子恢复记录、事件清理和轨迹证据。命题边界：不以容量作为唯一准则。
- 通过标准：轨迹、事件日志、事务记录和恢复测试可复核；不存储不应落盘的敏感数据。否决项：只背渲染阶段、重复监听未验证或部分写入仍通过。评估边界：不评估认证存储方案。
- 预计耗时：资料 105 分钟；练习 165 分钟；项目 150 分钟；考核 90 分钟；复测 75 分钟

## BROWSER-02 观察器、调度、页面生命周期与多标签页协同

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文核心讲义：BROWSER-02](../chinese-guides/browser-02-observers-scheduling-lifecycle-coordination.md#browser-02)、[中文｜使用 scheduler.yield](https://developer.chrome.com/blog/use-scheduler-yield?hl=zh-cn)、[中文｜Chrome 页面生命周期](https://developer.chrome.com/docs/web-platform/page-lifecycle-api?hl=zh-cn)、[中文｜MDN BroadcastChannel](https://developer.mozilla.org/zh-CN/docs/Web/API/BroadcastChannel)、[中文｜MDN Web Locks API](https://developer.mozilla.org/zh-CN/docs/Web/API/Web_Locks_API)。覆盖范围：用三类观察器页面、可取消切片和双标签持锁例子解释变化信号、回退调度、Worker、页面生命周期、分区广播、锁与幂等检查点；每例标明恢复能力与实际验证边界。
- 严格考核：挑战类型：CODING；首考题 1（资料定位）：只允许使用《中文核心讲义：BROWSER-02》《中文｜使用 scheduler.yield》《中文｜Chrome 页面生命周期》《中文｜MDN BroadcastChannel》《中文｜MDN Web Locks API》，定位优先级、冻结/恢复、锁和降级；首考题 2（机制解释）：给定可见/隐藏标签、冻结/恢复和两标签抢锁，解释调度、生命周期与领导者协议；首考题 3（最小产出）：固定 fixture 为 10000 项分片、每片 100、12ms 后 Abort、标签 A/B、A 在第 20 片冻结、无 `scheduler` 路径；实现优先任务/回退、可见性保存和单领导者，交付启动/取消日志、INP/总耗时比较、锁消息序列与冻结恢复断言；首考题 4（受限排错）：给定日志“hidden 标签仍每秒运行，恢复后订阅两次，A/B 同时 leader”；仅在 visibility 清理、pageshow 恢复、锁超时/消息版本三项中排查，逐项证伪、修复并回归；首考题 5（学习复述）：用 3 分钟说明帧、空闲、优先任务、Worker、广播与锁的选型。复测变式：仅把 A 的状态从前台改为冻结后恢复，保持 B/任务不变，提交唯一 leader、无重复订阅和降级路径新证据。命题边界：Scheduling API 不是 Baseline。
- 通过标准：日志、INP/耗时比较、锁序列和冻结恢复测试可复核；优先级、取消和降级有效。否决项：只调用一次 yield、只演示单标签或使用固定延时碰运气。评估边界：不评估服务端分布式锁。
- 预计耗时：资料 120 分钟；练习 180 分钟；项目 165 分钟；考核 105 分钟；复测 90 分钟

## WEB-04 原生分层 UI、视图过渡与渐进增强

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文核心讲义：WEB-04](../chinese-guides/web-04-native-layered-ui-view-transitions.md#web-04)、[中文｜MDN popover 属性](https://developer.mozilla.org/zh-CN/docs/Web/HTML/Reference/Global_attributes/popover)、[中文｜MDN View Transition API](https://developer.mozilla.org/zh-CN/docs/Web/API/View_Transition_API)、[中文｜MDN Navigation API](https://developer.mozilla.org/zh-CN/docs/Web/API/Navigation_API)。覆盖范围：用带内联基础路径的完整桌面资料页解释 top layer、popover、dialog、焦点、过渡阶段与失败；区分业务更新和动画，接续真实链接、导航拦截、历史与能力检测。
- 严格考核：挑战类型：CODING；首考题 1（资料定位）：只允许使用《中文核心讲义：WEB-04》《中文｜MDN popover 属性》《中文｜MDN View Transition API》《中文｜MDN Navigation API》，定位 top layer、焦点、过渡和渐进增强；首考题 2（机制解释）：给定菜单、dialog、列表详情，解释 top layer/`inert`、历史和 View Transition 快照如何协作，并说明无过渡反例；首考题 3（最小产出）：固定 fixture 为菜单按钮、命令面板、详情链接、Escape/外点关闭、关闭过渡和不支持 API 浏览器；不用库实现，交付能力检测代码、键盘序列、历史长度/焦点断言、启用/关闭过渡截图和普通链接 fallback；首考题 4（受限排错）：给定日志“关闭后焦点在 body，背景仍可 Tab，返回产生两条 history”；仅在 dialog/popover 归焦、`inert`、导航提交三项中排查，逐项证伪、修复和关闭过渡回归；首考题 5（学习复述）：用 3 分钟说明何时选原生、框架或普通链接/表单。复测变式：仅关闭 View Transition，保持 DOM/链接不变，提交焦点、历史与任务可用的新证据。命题边界：实验能力不是核心唯一路径。
- 通过标准：键盘序列、历史/焦点断言、截图和 fallback 可复核。否决项：只展示动画、单浏览器验证或用 div 伪装原生控件。评估边界：不评估框架路由实现。
- 预计耗时：资料 90 分钟；练习 150 分钟；项目 135 分钟；考核 90 分钟；复测 75 分钟

## WEB-05 Web Components、Shadow DOM 与跨框架互操作

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文核心讲义：WEB-05](../chinese-guides/web-05-web-components-shadow-dom-interoperability.md#web-05)、[中文｜MDN Web Components](https://developer.mozilla.org/zh-CN/docs/Web/API/Web_components)、[中文｜MDN 使用自定义元素](https://developer.mozilla.org/zh-CN/docs/Web/API/Web_components/Using_custom_elements)、[中文｜MDN 使用 Shadow DOM](https://developer.mozilla.org/zh-CN/docs/Web/API/Web_components/Using_shadow_DOM)。覆盖范围：用完整评分表单解释注册升级、提前 property 赋值、属性反射、连接清理、Shadow DOM、slot、事件重定向、ElementInternals、表单回退、框架适配与版本所有权；官方页核对具体平台行为。
- 严格考核：挑战类型：CODING；首考题 1（资料定位）：只允许使用《中文核心讲义：WEB-05》《中文｜MDN Web Components》《中文｜MDN 使用自定义元素》《中文｜MDN 使用 Shadow DOM》，定位生命周期、slot、事件和封装边界；首考题 2（机制解释）：以 light DOM、shadow tree、composed event 和表单关联解释封装与非安全沙箱反例；首考题 3（最小产出）：固定 fixture 为 `<user-score name="Ada" score="7">`、slot 标题、`score-change` 事件、表单值 `7`、键盘 Enter 和无 Shadow DOM/SSR；实现元素并在原生/React/Vue 消费，交付属性/事件/样式契约、三环境测试、表单提交输出和 SSR fallback 截图；首考题 4（受限排错）：给定日志“第二次注册抛错，属性回写循环，事件未到宿主，表单值为空”；仅在注册守卫、attributeChanged 回写、`composed`/form-associated 三项中排查，逐项证伪、修复和三环境回归；首考题 5（学习复述）：用 3 分钟说明 Web Component、框架组件、普通函数取舍。复测变式：仅将消费端改为 SSR 无 Shadow DOM，保持属性/事件不变，提交可读 HTML、表单和事件降级证据。命题边界：不以封装库 API 代替平台标准。
- 通过标准：三环境测试、契约、表单输出和 fallback 截图可复核。否决项：只在单框架运行、依赖全局样式碰巧成功或关闭 Shadow DOM 回避边界。评估边界：不评估组件包发布流程。
- 预计耗时：资料 105 分钟；练习 165 分钟；项目 150 分钟；考核 90 分钟；复测 75 分钟

### 网络与系统化诊断

## NET-01 浏览器网络协议、Fetch 与请求可靠性

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文核心讲义：NET-01](../chinese-guides/net-01-browser-network-fetch-reliability.md#net-01)、[中文｜MDN HTTP 总览与参考地图](https://developer.mozilla.org/zh-CN/docs/Web/HTTP)、[中文｜MDN HTTP 的发展](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Guides/Evolution_of_HTTP)、[中文｜MDN HTTP 缓存](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Guides/Caching)、[中文｜MDN CORS](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Guides/CORS)、[中文｜Chrome Network 参考](https://developer.chrome.com/docs/devtools/network/reference?hl=zh-cn)。覆盖范围：用独立本地服务观察 HTTP 错误、正文错误、过期响应、取消与结果未知；结合单飞、分块解码例子解释缓存、重试、幂等、账号隔离、CORS 与证据边界。
- 严格考核：挑战类型：CODING；首考题 1（资料定位）：只允许使用《中文核心讲义：NET-01》《中文｜MDN HTTP 总览与参考地图》《中文｜MDN HTTP 的发展》《中文｜MDN HTTP 缓存》《中文｜MDN CORS》《中文｜Chrome Network 参考》，定位 Timing、缓存、CORS、取消和重试；首考题 2（机制解释）：给定 GET 与 POST，画出 DNS/TLS/缓存/响应提交，并区分传输、HTTP、业务、UI 四层成功；首考题 3（最小产出）：固定 fixture 为两次 `/search?q=a`（30ms/10ms）、刷新 token 的 401×3、GET 503 后成功及 POST `/pay` 503；实现 Abort/去重/singleflight/stale 抑制/退避，交付清理后的 Network HAR、最终状态、请求数、缓存策略表和 GET/POST 自动测试；首考题 4（受限排错）：给定日志“旧 a 覆盖新 a，401 发出 3 次 refresh，POST 重复扣款”；仅在请求序号、refresh singleflight、幂等/重试资格三项中排查，逐项证伪、修复和离线重连回归；首考题 5（学习复述）：用 3 分钟说明四层成功状态。复测变式：仅把 GET 503 fixture 改成非幂等 POST 503，保持超时/取消不变，提交无自动重试、HAR 和 UI 新证据。命题边界：不实现传输协议。
- 通过标准：HAR、请求数、状态测试和故障注入证据可复核；取消不提交旧状态，重试受预算。否决项：无限重试、清缓存当修复、只处理 GET 或未验证副作用。评估边界：不评估服务端协议实现。
- 预计耗时：资料 120 分钟；练习 180 分钟；项目 165 分钟；考核 105 分钟；复测 90 分钟

## DEBUG-01 浏览器、异步与生产环境系统化调试

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文核心讲义：DEBUG-01](../chinese-guides/debug-01-systematic-debugging-evidence-causality.md#debug-01)、[中文｜Chrome JavaScript 调试](https://developer.chrome.com/docs/devtools/javascript?hl=zh-cn)、[中文｜Chrome 断点参考](https://developer.chrome.com/docs/devtools/javascript/breakpoints?hl=zh-cn)、[中文｜Chrome Source Map](https://developer.chrome.com/docs/devtools/javascript/source-maps?hl=zh-cn)、[中文｜Pro Git 使用 Git 调试](https://git-scm.com/book/zh/v2/Git-工具-使用-Git-调试)。覆盖范围：用零值缺省、可控响应顺序、语言缓存键、完整调试页面与可运行 bisect 仓库讲清复现、证伪与最小修复；解释断点、调用栈、网络、Source Map、日志、性能、内存和低频观察边界，无硬前置并连接前面框架章节。
- 严格考核：挑战类型：DEBUGGING；首考题 1（资料定位）：只允许使用《中文核心讲义：DEBUG-01》《中文｜Chrome JavaScript 调试》《中文｜Chrome 断点参考》《中文｜Chrome Source Map》《中文｜Pro Git 使用 Git 调试》，定位断点、Source Map、bisect 和证伪流程；首考题 2（机制解释）：以竞争、DOM 点击、缓存和压缩栈说明复现—取证—假设—验证—回归链与相关性反例；首考题 3（最小产出）：固定 fixture 为版本 `v17` 正常/`v18` 异常、压缩栈 `app.min.js:1:1842`、缓存响应 `X-Cache:HIT`、双请求 30/10ms；执行同制品 Source Map 映射和确定性 `git bisect run`，交付四类脱敏证据、首坏提交、最小修复和回归测试；首考题 4（受限排错）：给定日志“仅 v18 生产环境偶发旧响应覆盖，Source Map 指向 handler”；仅在请求竞争、构建 Source Map、缓存版本三项中排查，禁止先改代码，逐项证伪并提交 bisect/回归；首考题 5（学习复述）：用 3 分钟复盘事实、假设、证据和排除项。复测变式：仅将生产版本从 v18 改回 v17，保持输入/缓存不变，提交 bisect 结论反转和新 HAR。命题边界：禁止以重启、清缓存或全量回滚替代根因。
- 通过标准：复现步骤、断点/栈/HAR/bisect 记录和回归可复核；每个结论有证据。否决项：偶然修好、只描述最终改动或未排除竞争假设。评估边界：不评估真实生产发布权限。
- 预计耗时：资料 120 分钟；练习 180 分钟；项目 165 分钟；考核 105 分钟；复测 90 分钟

### Web 安全与可信边界

## SEC-01 XSS、CSRF 与前端输入输出信任边界

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文核心讲义：SEC-01](../chinese-guides/sec-01-xss-csrf-trust-boundaries.md#sec-01)、[OWASP XSS 防护](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)（英文原文，仅用于版本核验）、[OWASP CSRF 防护](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html)（英文原文，仅用于版本核验）、[OWASP DOM Clobbering](https://cheatsheetseries.owasp.org/cheatsheets/DOM_Clobbering_Prevention_Cheat_Sheet.html)（英文原文，仅用于版本核验）、[OWASP Prototype Pollution](https://cheatsheetseries.owasp.org/cheatsheets/Prototype_Pollution_Prevention_Cheat_Sheet.html)（英文原文，仅用于版本核验）。英文原文仅用于版本核验，不作为必读或独立首考题源。覆盖范围：以评论预览、受限返回地址、对象合并对照与写入决策模型讲解 source-transform-sink、净化、DOM clobbering、原型污染、CSRF 和资源授权；保留正常与边界输入，明确教学模型的范围。
- 严格考核：挑战类型：DEBUGGING；首考题 1（资料定位）：只允许使用《中文核心讲义：SEC-01》，定位 XSS/CSRF、命名遮蔽、危险键与授权边界；首考题 2（机制解释）：给定不可信 HTML、`id=redirectTo` 和 JSON `__proto__`，说明它们分别进入 sink、命名全局和不安全深合并，以及隐藏按钮反例；首考题 3（最小产出）：固定 fixture 为 Markdown `<img onerror=1>`、`JSON.parse('{"__proto__":{"admin":true}}')`、`next=https://evil.test`、无 CSRF token 的转账请求；交付数据流图、上下文编码/安全 sink、任一级危险键拒绝、origin/token/服务端授权和自动攻击回归结果；首考题 4（受限排错）：给定日志“预览执行 handler，merge 后 `config.admin=true`，隐藏 approve 按钮仍可请求”；仅在 DOM sink、`__proto__/constructor.prototype` 拒绝、服务端授权/CSRF 三项中排查，逐项证伪、修复和六攻击回归；首考题 5（学习复述）：用 3 分钟说明各防线阻断的数据流。复测变式：仅将 Markdown 输入替换为危险对象键，保持业务操作不变，提交 sink/合并双边界的新攻击记录。命题边界：不要求背诵 payload；英文原文不作为独立首考题源。
- 通过标准：数据流图、四攻击回归、请求/拒绝日志可复核；输出编码与 sink 匹配，授权由服务端执行。否决项：只装净化库、只隐藏按钮或只让一个 payload 失败。评估边界：不评估身份会话生命周期。
- 预计耗时：资料 120 分钟；练习 180 分钟；项目 150 分钟；考核 105 分钟；复测 90 分钟

## SEC-02 CSP、Trusted Types 与安全违规报告

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文核心讲义：SEC-02](../chinese-guides/sec-02-csp-trusted-types-reporting.md#sec-02)、[MDN CSP 指南](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Guides/CSP)、[MDN Trusted Types API](https://developer.mozilla.org/en-US/docs/Web/API/Trusted_Types_API)（英文原文，仅用于版本核验）、[MDN upgrade-insecure-requests](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/upgrade-insecure-requests)。英文原文不作为必读或独立首考题源。覆盖范围：通过带真实响应头的本地服务对照 Report-Only 与强制模式，观察 nonce、未获准脚本、Trusted Types sink、净化 policy 和报告分类；继续解释缓存一致性、默认 policy、文档控制及渐进迁移。
- 严格考核：挑战类型：TOOL_OPERATION；首考题 1（资料定位）：只允许使用《中文核心讲义：SEC-02》《MDN CSP 指南》《MDN upgrade-insecure-requests》，定位 nonce、Trusted Types、Report-Only 与违规报告；英文原文不得用于独立命题；首考题 2（机制解释）：给定 Markdown sink、第三方脚本和错误 nonce，解释 CSP、Trusted Types、报告链与净化边界；首考题 3（最小产出）：固定 fixture 为 `script-src 'nonce-n1' 'strict-dynamic'`、合法 SDK、未知 `evil.test`、旧 nonce `n0`、裸字符串 `innerHTML` 和 `csp-endpoint`；执行 Report-Only→Enforce，交付完整响应头、仅允许 `markdown` 的 policy、四种请求/控制台/脚本副作用/报告记录、脱敏去重样例和第三方 owner 清单；首考题 4（受限排错）：给定日志“缓存返回 n0，合法 SDK 被拦，报告同页 100 条”；仅在 nonce 缓存、policy 来源、报告去重三项中排查，逐项证伪、修复并回归四 fixture；首考题 5（学习复述）：用 3 分钟说明第三方脚本为何等同站点权限。复测变式：仅把当前 HTML 标签从 `n1` 换成缓存的 `n0`，保持响应头/脚本/页面不变，提交阻断、脱敏报告和修复后合法路径的新证据。命题边界：不以 host allowlist、`unsafe-inline` 或 `unsafe-eval` 规避。
- 通过标准：响应头、四类记录、报告与 owner 清单可复核；合法路径无误报，危险 sink/源被观测阻断。否决项：长期 Report-Only、广泛 allowlist、unsafe-inline/unsafe-eval 或只看控制台。评估边界：不评估 SRI/HTTPS 部署。
- 预计耗时：资料 120 分钟；练习 180 分钟；项目 150 分钟；考核 105 分钟；复测 90 分钟

## SEC-04 跨源隔离、嵌入式上下文与权限策略

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文核心讲义：SEC-04](../chinese-guides/sec-04-cross-origin-isolation-embedding-permissions.md#sec-04)、[中文｜MDN COEP](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Reference/Headers/Cross-Origin-Embedder-Policy)、[中文｜MDN 权限策略](https://developer.mozilla.org/zh-CN/docs/Web/HTTP/Guides/Permissions_Policy)、[MDN COEP 完整版](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cross-Origin-Embedder-Policy)（英文原文，仅用于版本核验）、[MDN COOP](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Cross-Origin-Opener-Policy)（英文原文，仅用于版本核验）。英文原文仅用于版本核验，不作为必读或独立首考题源。覆盖范围：独立主讲义用三来源页面、图片策略对照和消息回执讲清 origin/site、COOP/COEP/CORP/CORS、共享内存回退、sandbox 与功能权限、消息格式、弹窗及隔离迁移。
- 严格考核：挑战类型：DESIGN_CASE；首考题 1（资料定位）：只允许使用《中文核心讲义：SEC-04》《中文｜MDN COEP》《中文｜MDN 权限策略》，定位隔离、iframe 最小授权、消息 Schema 与降级；首考题 2（机制解释）：给定顶层页、partner iframe 和 SAB，解释 COOP/COEP/CORP/CORS、sandbox/allow、postMessage origin/source 与通配来源反例；首考题 3（最小产出）：固定 fixture 为 `https://app.test`、`https://partner.test`、未知 `https://evil.test`、无 CORP 图片和 SAB feature；交付隔离/iframe 响应头、sandbox/allow、消息 `{version:1,type:'ready'}` Schema、自动化 `crossOriginIsolated`/拒绝 origin/source/camera/恶意父页测试和无隔离 fallback 截图；首考题 4（受限排错）：给定日志“partner 图片被 COEP 拦截，`*` 消息被接受，iframe 调用 camera”；仅在 CORP/CORS/request mode、origin/source/Schema、父头与 iframe allow 三项中排查，逐项证伪、修复和六 fixture 回归；首考题 5（学习复述）：用 3 分钟说明隔离为何改变第三方资源与 popup 集成。复测变式：仅把 partner origin 改为 evil.test，保持消息 Schema/权限不变，提交消息拒绝、隔离状态和 fallback 新证据。命题边界：英文原文不作为独立首考题源。
- 通过标准：响应头、自动测试、消息日志、权限表和 fallback 证据可复核。否决项：关闭隔离、使用 `*`、放宽 iframe 权限或只加遮罩。评估边界：不评估真实第三方合同。
- 预计耗时：资料 120 分钟；练习 180 分钟；项目 150 分钟；考核 105 分钟；复测 90 分钟

## SEC-03 WebAuthn、Passkey 与安全认证体验

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文核心讲义：SEC-03](../chinese-guides/sec-03-webauthn-passkeys-authentication.md#sec-03)、[中文｜MDN Web Authentication API](https://developer.mozilla.org/zh-CN/docs/Web/API/Web_Authentication_API)、[中文｜web.dev 创建通行密钥](https://web.dev/articles/passkey-registration?hl=zh-cn)。覆盖范围：独立主讲义用认证时序和分阶段模拟页讲清 challenge、RP/origin、服务端验证、API 转换、取消与迟到结果、条件式入口、防枚举、同步与恢复；真实接入片段明确服务端前提。
- 严格考核：挑战类型：DESIGN_CASE；首考题 1（资料定位）：只允许使用《中文核心讲义：SEC-03》《中文｜MDN Web Authentication API》《中文｜web.dev 创建通行密钥》，定位 ceremony、challenge、RP/origin、恢复和降级；首考题 2（机制解释）：给定一次性 challenge、错误 RP ID/origin、同步型凭证和无凭证设备，解释服务端验证链、签名计数边界与“前端 resolve 即成功”反例；首考题 3（最小产出）：固定 fixture 为注册/登录/重放/错误 origin/取消/无 Passkey，challenge `c1`、RP `app.test`、origin `https://app.test`/`https://evil.test`；交付时序图、UI 状态机、服务端 checks/会话计数、重放/钓鱼/恢复威胁表和防枚举 fallback 测试；首考题 4（受限排错）：给定日志“UI 显示成功但服务端拒绝 `challenge used`”；仅在 challenge 绑定/过期/原子消费、RP/origin、credential 状态/服务端结果三项中排查，逐项证伪、修复和六 fixture 回归；首考题 5（学习复述）：用 3 分钟说明 Passkey 降低钓鱼但不等于授权或安全恢复。复测变式：仅将设备改为不支持条件式 UI，保持 RP/challenge 不变，提交传统安全回退、枚举保护和验证日志。命题边界：不实现认证器算法或自写密码学验证。
- 通过标准：时序、模拟验证日志、威胁表和回退测试可复核；challenge 由服务端一次性校验。否决项：前端成功即认证、错误泄露账号或无恢复路径。评估边界：不评估真实凭证存储服务。
- 预计耗时：资料 120 分钟；练习 180 分钟；项目 150 分钟；考核 105 分钟；复测 90 分钟

## SEC-05 Web Crypto、密钥生命周期与客户端密码学边界

- [ ] 自评已掌握
- [ ] 已通过严格考核
- 学习资料：[中文核心讲义：SEC-05](../chinese-guides/sec-05-web-crypto-key-lifecycle.md#sec-05)、[中文｜MDN SubtleCrypto](https://developer.mozilla.org/zh-CN/docs/Web/API/SubtleCrypto)。覆盖范围：独立主讲义用加密笔记展示 AES-GCM、IV/AAD/信封、篡改拒绝、不可导出、复用保护与换钥迁移，进一步解释随机数、存储、KDF、KMS/HSM、重放和泄漏边界。
- 严格考核：挑战类型：CODING；首考题 1（资料定位）：只允许使用《中文核心讲义：SEC-05》《中文｜MDN SubtleCrypto》，定位 AES-GCM、CryptoKey usages、导入导出、轮换与失败路径；首考题 2（机制解释）：给定 AES-GCM 信封，解释 IV/AAD/tag、不可导出 key 与服务端可信根，并区分编码/哈希/HMAC/签名/加密；首考题 3（最小产出）：固定 fixture 为明文 `salary=100`、AAD `user:1`、随机 12-byte IV、`extractable:false` key、版本 `v1→v2`、篡改 ciphertext/IV/AAD；实现固定 A256GCM 信封，交付加密/解密结果，并用自动断言验证三篡改拒绝、IV 复用拒绝、key export 失败、轮换/失败回滚和脱敏日志；首考题 4（受限排错）：给定日志“GCM 认证失败、两个信封 IV 相同、exportKey 成功”；仅在编码/算法参数、IV/keyVersion、key usages/extractable 三项中排查，逐项证伪、修复和六 fixture 回归；首考题 5（学习复述）：用 3 分钟说明浏览器与服务端/KMS/HSM 的密码学边界。复测变式：仅将 AAD 从 `user:1` 改为 `user:2`，保持 ciphertext/key/IV 不变，提交解密拒绝、脱敏审计日志和其他不变量证据。命题边界：禁止自创算法、用 Base64 当加密、记录密钥/明文或把客户端成功当服务端授权。
- 通过标准：信封、三篡改测试、key export、轮换和验证日志可复核；nonce/usages 最小正确。否决项：只让示例成功、复用 nonce、可导出密钥或无攻击验证。评估边界：不评估真实 KMS 运营。
- 预计耗时：资料 135 分钟；练习 195 分钟；项目 180 分钟；考核 105 分钟；复测 90 分钟

## 领域综合考核

- [ ] 已通过领域综合考核
- 任务：独立实现一个无框架的可访问数据看板，包含异步请求、缓存、取消、响应式布局、错误处理和安全渲染，并附 DevTools 网络/渲染分析报告。
- 通过标准：4 小时内完成；自动测试覆盖核心逻辑；键盘可用；无明显 XSS 风险；能闭卷解释任意 5 处实现的浏览器底层原因。评估边界：领域综合考核只依据本领域列出的资料、题目输入和可复核产出；不得用资料外经验替代跨知识点整合证据。
- 预计耗时：资料 120 分钟；练习 180 分钟；项目 150 分钟；考核 105 分钟；复测 90 分钟
