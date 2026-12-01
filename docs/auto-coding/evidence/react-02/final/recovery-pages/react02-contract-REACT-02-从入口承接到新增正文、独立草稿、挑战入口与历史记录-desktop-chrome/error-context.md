# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: react02-contract.spec.ts >> REACT-02 从入口承接到新增正文、独立草稿、挑战入口与历史记录
- Location: e2e/react02-contract.spec.ts:9:1

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for locator('.markdown-body').getByRole('link', { name: 'REACT-01 的固定工程', exact: true })

```

# Page snapshot

```yaml
- generic [ref=f1e3]:
  - link "跳到主要内容" [ref=f1e4] [cursor=pointer]:
    - /url: "#main-content"
  - navigation "主导航" [ref=f1e5]:
    - list [ref=f1e6]:
      - listitem [ref=f1e7]:
        - link [ref=f1e8] [cursor=pointer]:
          - /url: /
          - strong [ref=f1e13]: 学习台
      - listitem [ref=f1e14]:
        - link [ref=f1e15] [cursor=pointer]:
          - /url: /knowledge/map
          - strong [ref=f1e20]: 知识体系
      - listitem [ref=f1e21]:
        - link [ref=f1e22] [cursor=pointer]:
          - /url: /notes
          - strong [ref=f1e27]: 笔记中心
      - listitem [ref=f1e28]:
        - link [ref=f1e29] [cursor=pointer]:
          - /url: /plan
          - strong [ref=f1e34]: 核心路线
      - listitem [ref=f1e35]:
        - link [ref=f1e36] [cursor=pointer]:
          - /url: /jobs
          - strong [ref=f1e41]: 求职支线
  - generic [ref=f1e42]:
    - banner [ref=f1e43]:
      - generic [ref=f1e44]: 中文学习资料
      - generic [ref=f1e46]:
        - button "快速查找，快捷键 Command 或 Control 加 K" [ref=f1e47] [cursor=pointer]
        - link "设置与数据" [ref=f1e50] [cursor=pointer]:
          - /url: /settings
    - main [ref=f1e53]:
      - paragraph [ref=f1e54]: 中文学习资料页面已打开
      - main [ref=f1e57]:
        - region "我的下一步" [ref=f1e58]:
          - generic [ref=f1e59]:
            - heading "我的下一步" [level=2] [ref=f1e60]
            - link "查看学习路线" [ref=f1e61] [cursor=pointer]:
              - /url: /plan
          - generic [ref=f1e62]:
            - generic [ref=f1e63]:
              - text: 框架方向
              - combobox "框架方向" [ref=f1e64]:
                - option "尚未选择"
                - option "React" [selected]
                - option "Vue"
                - option "暂不进入框架"
            - button "保存方向" [ref=f1e65] [cursor=pointer]
          - paragraph [ref=f1e66]: 选择只影响推荐，不改变当前学习点、暂缓状态或阅读进度。
          - status [ref=f1e67]: 按当前偏好与学习记录推荐；可自由查阅其他资料。
          - link "查看下一步 · REACT-02 →" [ref=f1e68] [cursor=pointer]:
            - /url: /knowledge/REACT-02
          - group [ref=f1e69]:
            - generic "本次已审范围：共同基础与一个可选框架方向" [ref=f1e70] [cursor=pointer]
          - link "浏览全部资料" [ref=f1e71] [cursor=pointer]:
            - /url: /knowledge
        - complementary "练习合同状态" [ref=f1e72]:
          - strong [ref=f1e73]: 已发布考核合同 · framework-foundation-v1
          - paragraph [ref=f1e74]: 新增可见订单、旧提交入口与双面板章节，可按目录补读；已有阅读进度和学习记录保留。合同发布不代表真实模型评分质量已验证。
          - paragraph [ref=f1e75]:
            - text: 本篇基础：
            - link "REACT-01" [ref=f1e76] [cursor=pointer]:
              - /url: /knowledge/REACT-01?entryReturn=REACT-02
            - text: 。可自由阅读、自主标记学完；掌握挑战可选。
        - navigation "讲义操作" [ref=f1e78]:
          - button "← 返回上一页" [ref=f1e79] [cursor=pointer]
          - generic [ref=f1e80]:
            - button "从头阅读本篇" [ref=f1e81] [cursor=pointer]
            - button "复制本页链接" [ref=f1e82] [cursor=pointer]
        - navigation "切换学习批次" [ref=f1e83]:
          - link "B01" [ref=f1e84] [cursor=pointer]:
            - /url: /knowledge/materials/js-01-execution-context-scope-closure.md/js-01
          - link "B02" [ref=f1e85] [cursor=pointer]:
            - /url: /knowledge/materials/cs-01-complexity-scale-engineering-cost.md/cs-01
          - link "B03" [ref=f1e86] [cursor=pointer]:
            - /url: /knowledge/materials/js-05-promise-errors-async-control-flow.md/js-05
          - link "B04" [ref=f1e87] [cursor=pointer]:
            - /url: /knowledge/materials/ts-03-generics-constraints-keyof-indexed-access.md/ts-03
          - link "B05" [ref=f1e88] [cursor=pointer]:
            - /url: /knowledge/materials/react-02-component-boundaries-data-flow-composition.md/react-02
          - link "B06" [ref=f1e89] [cursor=pointer]:
            - /url: /knowledge/materials/react-04-effects-external-sync-cleanup.md/react-04
          - link "B07" [ref=f1e90] [cursor=pointer]:
            - /url: /knowledge/materials/react-06-reducer-context-state-domains.md/react-06
          - link "B08" [ref=f1e91] [cursor=pointer]:
            - /url: /knowledge/materials/vue-07-router-navigation-boundaries.md/vue-07
          - link "B09" [ref=f1e92] [cursor=pointer]:
            - /url: /knowledge/materials/git-01-object-index-references-recovery.md/git-01
          - link "B10" [ref=f1e93] [cursor=pointer]:
            - /url: /knowledge/materials/eng-01-module-graph-build-output-source-maps.md/eng-01
          - link "B11" [ref=f1e94] [cursor=pointer]:
            - /url: /knowledge/materials/test-01-test-design-oracles-properties-mutation.md/test-01
          - link "B12" [ref=f1e95] [cursor=pointer]:
            - /url: /knowledge/materials/career-02-architecture-diagrams-boundaries-adrs.md/career-02
          - link "B13" [ref=f1e96] [cursor=pointer]:
            - /url: /knowledge/materials/a11y-01-wcag-testing-governance.md/a11y-01
          - link "B14" [ref=f1e97] [cursor=pointer]:
            - /url: /knowledge/materials/web-05-web-components-shadow-dom-interoperability.md/web-05
          - link "B15" [ref=f1e98] [cursor=pointer]:
            - /url: /knowledge/materials/sec-04-cross-origin-isolation-embedding-permissions.md/sec-04
          - link "B16" [ref=f1e99] [cursor=pointer]:
            - /url: /knowledge/materials/ts-05-conditional-infer-distribution.md/ts-05
          - link "B17" [ref=f1e100] [cursor=pointer]:
            - /url: /knowledge/materials/identity-01-session-cookie-token-browser-boundaries.md/identity-01
          - link "B18" [ref=f1e101] [cursor=pointer]:
            - /url: /knowledge/materials/node-01-runtime-event-loop-nonblocking-io.md/node-01
          - link "B19" [ref=f1e102] [cursor=pointer]:
            - /url: /knowledge/materials/aidev-02-context-engineering-repository-instructions.md/aidev-02
          - link "B20" [ref=f1e103] [cursor=pointer]:
            - /url: /knowledge/materials/biz-03-rbac-abac-data-permissions.md/biz-03
          - link "B21" [ref=f1e104] [cursor=pointer]:
            - /url: /knowledge/materials/biz-08-requirement-acceptance-traceability.md/biz-08
          - link "B22" [ref=f1e105] [cursor=pointer]:
            - /url: /knowledge/materials/data-01-server-state-cache-keys-invalidation-deduplication.md/data-01
          - link "B23" [ref=f1e106] [cursor=pointer]:
            - /url: /knowledge/materials/comp-02-controlled-uncontrolled-state-imperative.md/comp-02
          - link "B24" [ref=f1e107] [cursor=pointer]:
            - /url: /knowledge/materials/linux-02-process-port-log-network-diagnostics.md/linux-02
          - link "B25" [ref=f1e108] [cursor=pointer]:
            - /url: /knowledge/materials/eng-06-ci-cd-artifact-promotion-release-rollback.md/eng-06
          - link "B26" [ref=f1e109] [cursor=pointer]:
            - /url: /knowledge/materials/perf-02-network-resource-loading-cache-optimization.md/perf-02
          - link "B27" [ref=f1e110] [cursor=pointer]:
            - /url: /knowledge/materials/h5-02-scroll-soft-keyboard-pointer-gestures.md/h5-02
          - link "B28" [ref=f1e111] [cursor=pointer]:
            - /url: /knowledge/materials/aisafe-01-output-validation-content-safety-guardrails.md/aisafe-01
          - link "B29" [ref=f1e112] [cursor=pointer]:
            - /url: /knowledge/materials/aiapp-03-structured-output-schema-validation.md/aiapp-03
          - link "B30" [ref=f1e113] [cursor=pointer]:
            - /url: /knowledge/materials/aiapp-06-rag-citations-source-trust.md/aiapp-06
          - link "B31" [ref=f1e114] [cursor=pointer]:
            - /url: /knowledge/materials/aiapp-10-ai-interaction-trust-recovery.md/aiapp-10
          - link "B32" [ref=f1e115] [cursor=pointer]:
            - /url: /knowledge/materials/agent-03-mcp-transport-stateless-state-versioning.md/agent-03
          - link "B33" [ref=f1e116] [cursor=pointer]:
            - /url: /knowledge/materials/agent-08-tool-contract-schema-discoverability.md/agent-08
          - link "B34" [ref=f1e117] [cursor=pointer]:
            - /url: /knowledge/materials/aidev-07-dependency-source-security.md/aidev-07
          - link "B35" [ref=f1e118] [cursor=pointer]:
            - /url: /knowledge/materials/arch-02-technical-proposal-adr-review.md/arch-02
        - navigation "B05 旧分组浏览" [ref=f1e119]:
          - generic [ref=f1e120]:
            - generic [ref=f1e121]: B05 · 兼容阅读分组
            - strong [ref=f1e122]: 让组件协作与状态变化有据可循
          - list [ref=f1e123]:
            - listitem [ref=f1e124]:
              - link "01 REACT-02 React 组件协作" [ref=f1e125] [cursor=pointer]:
                - /url: /knowledge/materials/react-02-component-boundaries-data-flow-composition.md/react-02
                - generic [ref=f1e126]: "01"
                - generic [ref=f1e127]:
                  - generic [ref=f1e128]: REACT-02
                  - strong [ref=f1e129]: React 组件协作
            - listitem [ref=f1e130]:
              - link "02 VUE-03 Vue 模板与表单" [ref=f1e131] [cursor=pointer]:
                - /url: /knowledge/materials/vue-03-template-directives-events-forms.md/vue-03
                - generic [ref=f1e132]: "02"
                - generic [ref=f1e133]:
                  - generic [ref=f1e134]: VUE-03
                  - strong [ref=f1e135]: Vue 模板与表单
            - listitem [ref=f1e136]:
              - link "03 VUE-04 Vue 组件接口与组合" [ref=f1e137] [cursor=pointer]:
                - /url: /knowledge/materials/vue-04-typed-components-slots-model-teleport.md/vue-04
                - generic [ref=f1e138]: "03"
                - generic [ref=f1e139]:
                  - generic [ref=f1e140]: VUE-04
                  - strong [ref=f1e141]: Vue 组件接口与组合
            - listitem [ref=f1e142]:
              - link "04 REACT-03 React 状态建模" [ref=f1e143] [cursor=pointer]:
                - /url: /knowledge/materials/react-03-state-model-derived-controlled.md/react-03
                - generic [ref=f1e144]: "04"
                - generic [ref=f1e145]:
                  - generic [ref=f1e146]: REACT-03
                  - strong [ref=f1e147]: React 状态建模
        - generic [ref=f1e148]:
          - generic [ref=f1e149]:
            - paragraph [ref=f1e150]: B05 · 第 1 / 4 篇 · REACT-02
            - heading "REACT-02 组件边界、数据流与组合" [level=1] [ref=f1e151]
            - generic [ref=f1e152]: 从完整资料工作台理解 props、意图回调、共同状态与组合。
          - generic [ref=f1e153]:
            - generic [ref=f1e154]:
              - term [ref=f1e155]: 预计阅读
              - definition [ref=f1e156]: 41 分钟
            - generic [ref=f1e157]:
              - term [ref=f1e158]: 阅读状态
              - definition [ref=f1e159]: 未读
        - button "打开本页目录" [ref=f1e160]
        - generic [ref=f1e161]:
          - article [ref=f1e162]:
            - generic [ref=f1e163]:
              - text: 这一篇，读懂一个问题
              - heading "拆开页面之后，每份数据和每个动作由谁负责？" [level=2] [ref=f1e164]
              - list [ref=f1e165]:
                - listitem [ref=f1e166]: 沿父子组件追踪数据和修改意图
                - listitem [ref=f1e167]: 用 children 与 render prop 留出明确内容位置
                - listitem [ref=f1e168]: 处理列表身份和异步回调的完成边界
            - article "Markdown 内容" [ref=f1e170]:
              - paragraph [ref=f1e171]: 资料列表左边有搜索框，中间有条目，右边有详情。把它们拆成三个文件很容易，难的是回答：搜索词放在哪里？点击条目后谁改变选择？详情里的草稿应不应该跟列表同时更新？
              - paragraph [ref=f1e172]: 这一篇先把一个小型资料工作台完整写出来，再沿数据的来去理解组件边界。目标不是尽量增加组件数量，而是让每份数据、每个用户动作和每块可替换内容都有清楚的去处。
              - heading "学习前先确认" [level=3] [ref=f1e173]
              - list [ref=f1e174]:
                - listitem [ref=f1e175]:
                  - text: 直接前置：
                  - link "REACT-01 渲染、组件纯度与状态快照" [ref=f1e176] [cursor=pointer]:
                    - /url: /knowledge/materials/react-01-render-purity-state-snapshot.md/react-01
                  - text: 。其中的快照、更新队列与组件身份会继续用到。
              - paragraph [ref=f1e177]: 必读范围包括工作台、props 与意图回调、状态提升、children、稳定身份，以及下文订单首考与双面板复测。render prop 和异步保存是延伸阅读，不计入首考，也不要求先学 REACT-03/04 或 JS-05。新增订单章节不撤销已有阅读进度，可按目录补读。
              - paragraph [ref=f1e178]:
                - text: 除明确标为替换补丁的代码外，每段 TSX 都是独立示例，可替换已有 React + TypeScript 项目的
                - code [ref=f1e179]: App.tsx
                - text: ；所需组件、数据和导入均在同一段中。实际工程可以再按名字拆文件。先读完整的数据流，再拆文件，更容易看懂边界。
              - heading "先为工作台里的数据找主人" [level=3] [ref=f1e180]
              - paragraph [ref=f1e181]: 先约定产品行为：搜索只改变列表范围，不清空已经选中的资料；选中项即使暂时被筛掉，右侧仍能查看。这个决定要写在设计里，不能让某个 Effect 偶然决定。
              - table [ref=f1e182]:
                - rowgroup [ref=f1e183]:
                  - row [ref=f1e184]:
                    - columnheader "数据或动作" [ref=f1e185]
                    - columnheader "谁拥有" [ref=f1e186]
                    - columnheader "为什么" [ref=f1e187]
                - rowgroup [ref=f1e188]:
                  - row [ref=f1e189]:
                    - cell "关键词" [ref=f1e190]
                    - cell "工作台" [ref=f1e191]
                    - cell "搜索框要修改，列表要读取" [ref=f1e192]
                  - row [ref=f1e193]:
                    - cell "选中资料 ID" [ref=f1e194]
                    - cell "工作台" [ref=f1e195]
                    - cell "列表发起选择，详情显示同一选择" [ref=f1e196]
                  - row [ref=f1e197]:
                    - cell "筛选后的列表" [ref=f1e198]
                    - cell "不另存 state" [ref=f1e199]
                    - cell "根据原列表和关键词计算" [ref=f1e200]
                  - row [ref=f1e201]:
                    - cell "详情里的临时草稿" [ref=f1e202]
                    - cell "编辑器，或需要保留草稿的上层" [ref=f1e203]
                    - cell "看是否要跨资料切换保留" [ref=f1e204]
                  - row [ref=f1e205]:
                    - cell "每行按钮的 DOM 事件" [ref=f1e206]
                    - cell "行组件内部" [ref=f1e207]
                    - cell "父层只需要知道用户选了哪个 ID" [ref=f1e208]
              - paragraph [ref=f1e209]: 这张表先回答所有权，再决定组件。页面上有几个矩形，不能直接告诉你状态应放在哪一层。两个相距很远的区域可能共享同一事实；紧挨着的两个按钮也可能属于不同任务。
              - heading "用完整组件追踪数据下行与意图上行" [level=3] [ref=f1e210]
              - paragraph [ref=f1e211]: 运行这个工作台，选择“状态快照”，再搜索“表单”。列表只留下表单，详情仍显示状态快照；清空搜索后，原选择重新出现在列表中。
              - generic [ref=f1e212]:
                - generic [ref=f1e213]:
                  - generic [ref=f1e214]: tsx
                  - button "复制代码" [ref=f1e215] [cursor=pointer]
                - code [ref=f1e217]:
                  - text: "import { useId, useState } from 'react'; type Lesson = Readonly<{ id: string; title: string; minutes: number }>; const lessons: readonly Lesson[] = [ { id: 'form', title: 'HTML 表单', minutes: 25 }, { id: 'snapshot', title: '状态快照', minutes: 30 }, ]; function SearchBox("
                  - generic [ref=f1e218]: "{ value, onChange }: { value: string; onChange: (next: string) => void; }"
                  - text: ") { const id = useId(); return ("
                  - generic [ref=f1e219]:
                    - generic [ref=f1e220]: <div>
                    - generic [ref=f1e221]: "<label htmlFor={id}>"
                    - text: 关键词
                    - generic [ref=f1e222]: </label>
                    - generic [ref=f1e223]: "<input id={id} value={value} onChange={event =>"
                    - text: "onChange(event.target.value)} />"
                    - generic [ref=f1e224]: </div>
                  - text: "); } function LessonList("
                  - generic [ref=f1e225]: "{ items, selectedId, onSelect }: { items: readonly Lesson[]; selectedId: string | null; onSelect: (id: string) => void; }"
                  - text: ") { if (items.length === 0) return"
                  - generic [ref=f1e226]:
                    - generic [ref=f1e227]: <p>
                    - text: 没有匹配的资料。
                    - generic [ref=f1e228]: </p>
                  - text: ; return
                  - generic [ref=f1e229]:
                    - generic [ref=f1e230]: <ul>
                    - text: "{items.map(item => ("
                    - generic [ref=f1e231]: "<li key={item.id}>"
                    - generic [ref=f1e232]: "<button type=\"button\" aria-pressed={selectedId === item.id} onClick={() =>"
                    - text: "onSelect(item.id)}> {item.title}"
                    - generic [ref=f1e233]: </button>
                    - generic [ref=f1e234]: </li>
                    - text: "))}"
                    - generic [ref=f1e235]: </ul>
                  - text: "; } function LessonDetails("
                  - generic [ref=f1e236]: "{ lesson }: { lesson: Lesson | null }"
                  - text: ") { return lesson ?"
                  - generic [ref=f1e237]:
                    - generic [ref=f1e238]: <section>
                    - generic [ref=f1e239]: <h2>
                    - text: "{lesson.title}"
                    - generic [ref=f1e240]: </h2>
                    - generic [ref=f1e241]: <p>
                    - text: "预计 {lesson.minutes} 分钟"
                    - generic [ref=f1e242]: </p>
                    - generic [ref=f1e243]: </section>
                  - text: ":"
                  - generic [ref=f1e244]:
                    - generic [ref=f1e245]: <p>
                    - text: 请先选择一份资料。
                    - generic [ref=f1e246]: </p>
                  - text: "; } export default function App() { const [query, setQuery] = useState(''); const [selectedId, setSelectedId] = useState<string | null>(null); const visible = lessons.filter("
                  - generic [ref=f1e247]: item =>
                  - text: item.title.includes(query.trim())); const selected = lessons.find(
                  - generic [ref=f1e248]: item =>
                  - text: item.id === selectedId) ?? null; return (
                  - generic [ref=f1e249]:
                    - generic [ref=f1e250]: <main>
                    - generic [ref=f1e251]: <h1>
                    - text: 资料工作台
                    - generic [ref=f1e252]: </h1>
                    - generic [ref=f1e253]: "<SearchBox value={query} onChange={setQuery} />"
                    - generic [ref=f1e254]: "<LessonList items={visible} selectedId={selectedId} onSelect={setSelectedId} />"
                    - generic [ref=f1e255]: "<LessonDetails lesson={selected} />"
                    - generic [ref=f1e256]: </main>
                  - text: "); }"
              - paragraph [ref=f1e257]: 先沿搜索走一遍：父层把 query 传给 SearchBox；输入时子层读取文本，调用 onChange；父层更新 query；下一次 render 重新算 visible，再把结果传给列表。
              - paragraph [ref=f1e258]: 再沿选择走一遍：行按钮调用 onSelect 并传 ID；父层更新 selectedId；详情从完整集合查找该 ID。注意查找的不是 visible，所以筛选不会让当前详情凭空消失。换成从 visible 查找，产品行为就变了，不是无关紧要的实现细节。
              - paragraph [ref=f1e259]:
                - text: 这种“父层给数据，子层报告意图”的组织方式叫
                - strong [ref=f1e260]:
                  - text: 单向数据流（one-way data flow
                  - button "播放“one-way data flow”的美式发音" [ref=f1e261] [cursor=pointer]:
                    - generic [aria-hidden] [ref=f1e262]: 🔊
                  - text: ）
                - text: 。回调向上调用并没有把数据流变成混乱的双向修改：改变权威状态的地方仍是父层，新的结果再以 props 向下传递。
              - heading "props 表达组件需要什么而不是允许改什么" [level=3] [ref=f1e263]
              - paragraph [ref=f1e264]:
                - code [ref=f1e265]: LessonList
                - text: 只需要条目、当前选择和选择回调，不需要知道路由、请求地址、用户的全部偏好。
                - code [ref=f1e266]: LessonDetails
                - text: 只需要一份可显示的数据，不必通过全局单例偷偷找当前选择。
              - paragraph [ref=f1e267]:
                - strong [ref=f1e268]: props
                - button "播放“props”的美式发音" [ref=f1e269] [cursor=pointer]:
                  - generic [aria-hidden] [ref=f1e270]: 🔊
                - text: 可以是对象、数组、函数或 JSX，不限于字符串。它们是子组件当前收到的输入，不能靠修改
                - code [ref=f1e271]: items[0].title
                - text: 来通知父组件。TypeScript 的 readonly 能发现部分不当写法，但不会在运行时冻结数据，嵌套对象也需要相应约定。
              - paragraph [ref=f1e272]: 如果子层确实需要编辑，传出“新标题”或“待保存草稿”，由拥有者决定如何更新。这样父层还能检查标题长度、记录修改或拒绝操作，而不是在事后才发现自己的对象已经变了。
              - paragraph [ref=f1e273]:
                - text: 也不必把对象每个字段都拆成单独 prop。需要一个完整的资料摘要时，
                - code [ref=f1e274]: "lesson: LessonSummary"
                - text: 往往更清楚；只负责标题排版的组件，用
                - code [ref=f1e275]: "title: string"
                - text: 就够了。最小输入指的是符合职责的稳定形状，不是字符数量最少。
              - heading "用事件名称说明业务意图" [level=3] [ref=f1e276]
              - paragraph [ref=f1e277]:
                - code [ref=f1e278]: onClick
                - text: 说明一个底层事件，
                - code [ref=f1e279]: onSelect
                - text: 说明用户想选中资料。父层不必知道这个意图来自鼠标、Enter 还是某个菜单。同样，
                - code [ref=f1e280]: onCancel
                - text: 、
                - code [ref=f1e281]: onRename
                - text: 、
                - code [ref=f1e282]: onSubmitDraft
                - text: 通常比
                - code [ref=f1e283]: onButtonTwoClick
                - text: 更稳定。
              - paragraph [ref=f1e284]: 回调参数应足够完成任务，但不携带无关内部信息。选择只需 ID；提交需要经过明确约定的草稿。没有必要把整个 DOM Event 存入父层 state，更不应把子组件内部可写状态对象直接暴露出去。
              - paragraph [ref=f1e285]:
                - text: 需要注意“命名”与“浏览器协议”是两层事情。组件的
                - code [ref=f1e286]: onSubmitDraft
                - text: 只是你定义的函数 prop；真正的 HTML form 仍需要处理 submit、原生校验和默认导航。参见
                - link "WEB-01 的标签与提交" [ref=f1e287] [cursor=pointer]:
                  - /url: /knowledge/materials/web-01-html-semantics-forms-accessibility.md/web-01#%E7%94%A8%E4%B8%80%E4%B8%AA%E5%AE%8C%E6%95%B4%E8%A1%A8%E5%8D%95%E7%9C%8B%E6%B8%85%E6%A0%87%E7%AD%BE%E4%B8%8E%E6%8F%90%E4%BA%A4
                - text: 。
              - heading "多个消费者共享状态时才向上提升" [level=3] [ref=f1e288]
              - paragraph [ref=f1e289]: 若两个折叠面板要求“同时只能展开一个”，每个面板各存一个 open 布尔值就难以协调。共同父层保存 activeId，面板只接收当前是否展开，就能让这个要求直接成立：
              - generic [ref=f1e290]:
                - generic [ref=f1e291]:
                  - generic [ref=f1e292]: tsx
                  - button "复制代码" [ref=f1e293] [cursor=pointer]
                - code [ref=f1e295]:
                  - text: "import { useId, useState, type ReactNode } from 'react'; function Section("
                  - generic [ref=f1e296]: "{ title, open, onToggle, children }: { title: string; open: boolean; onToggle: () => void; children: ReactNode; }"
                  - text: ") { const contentId = useId(); return ("
                  - generic [ref=f1e297]:
                    - generic [ref=f1e298]: <section>
                    - generic [ref=f1e299]: <h2>
                    - generic [ref=f1e300]: "<button type=\"button\" aria-expanded={open} aria-controls={contentId} onClick={onToggle}>"
                    - text: "{title}"
                    - generic [ref=f1e301]: </button>
                    - generic [ref=f1e302]: </h2>
                    - generic [ref=f1e303]: "<div id={contentId} hidden={!open}>"
                    - text: "{children}"
                    - generic [ref=f1e304]: </div>
                    - generic [ref=f1e305]: </section>
                  - text: "); } export default function App() { const [activeId, setActiveId] = useState<string | null>('goals'); function toggle("
                  - generic [ref=f1e306]: "id: string"
                  - text: ") { setActiveId("
                  - generic [ref=f1e307]: previous =>
                  - text: "previous === id ? null : id); } return ("
                  - generic [ref=f1e308]:
                    - generic [ref=f1e309]: <main>
                    - generic [ref=f1e310]: <h1>
                    - text: 阅读提示
                    - generic [ref=f1e311]: </h1>
                    - generic [ref=f1e312]: "<Section title=\"学习目标\" open={activeId === 'goals'} onToggle={() =>"
                    - text: "toggle('goals')}>解释数据由谁修改。"
                    - generic [ref=f1e313]: </Section>
                    - generic [ref=f1e314]: "<Section title=\"阅读建议\" open={activeId === 'tips'} onToggle={() =>"
                    - text: "toggle('tips')}>先运行例子，再看规则。"
                    - generic [ref=f1e315]: </Section>
                    - generic [ref=f1e316]: </main>
                  - text: "); }"
              - paragraph [ref=f1e317]: 先点“阅读建议”，目标内容隐藏；再点一次，两个都关闭。没有“同时 true”的组合需要额外补救。这里的 hidden 保留内容节点；如果内容有局部状态，也会继续存在。
              - paragraph [ref=f1e318]:
                - text: 把需要共享的状态移到最近共同父层，叫
                - strong [ref=f1e319]:
                  - text: 状态提升（lifting state up
                  - button "播放“lifting state up”的美式发音" [ref=f1e320] [cursor=pointer]:
                    - generic [aria-hidden] [ref=f1e321]: 🔊
                  - text: ）
                - text: 。它不要求把所有输入都搬到应用根部。仅某个编辑器使用的草稿，可以仍留在编辑器；只有需要跨编辑器协调或跨页面保留时，再提升到能承担这项责任的位置。
              - heading "children 让容器不必了解所有业务字段" [level=3] [ref=f1e322]
              - paragraph [ref=f1e323]: 资料面板可能放正文、统计或帮助信息。容器只负责标题、边框和操作区，不应该为了每种内容都新增一个布尔开关。
              - generic [ref=f1e324]:
                - generic [ref=f1e325]:
                  - generic [ref=f1e326]: tsx
                  - button "复制代码" [ref=f1e327] [cursor=pointer]
                - code [ref=f1e329]:
                  - text: "import { useId, useState, type ReactNode } from 'react'; function Panel("
                  - generic [ref=f1e330]: "{ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode; }"
                  - text: ") { const titleId = useId(); return ("
                  - generic [ref=f1e331]:
                    - generic [ref=f1e332]: "<section aria-labelledby={titleId}>"
                    - generic [ref=f1e333]: <header>
                    - generic [ref=f1e334]: "<h2 id={titleId}>"
                    - text: "{title}"
                    - generic [ref=f1e335]: </h2>
                    - text: "{actions}"
                    - generic [ref=f1e336]: </header>
                    - generic [ref=f1e337]: <div>
                    - text: "{children}"
                    - generic [ref=f1e338]: </div>
                    - generic [ref=f1e339]: </section>
                  - text: "); } export default function App() { const [completed, setCompleted] = useState(false); return ("
                  - generic [ref=f1e340]:
                    - generic [ref=f1e341]: <main>
                    - generic [ref=f1e342]: <h1>
                    - text: 我的阅读区
                    - generic [ref=f1e343]: </h1>
                    - generic [ref=f1e344]: "<Panel title=\"当前资料\" actions={<button type=\"button\" onClick={() =>"
                    - text: "setCompleted(value => !value)}>切换完成状态"
                    - generic [ref=f1e345]: </button>
                    - text: "}>"
                    - generic [ref=f1e346]: <p>
                    - text: "组件边界：{completed ? '已完成' : '学习中'}"
                    - generic [ref=f1e347]: </p>
                    - generic [ref=f1e348]: </Panel>
                    - generic [ref=f1e349]: <Panel title="阅读建议">
                    - generic [ref=f1e350]: <p>
                    - text: 每次追踪一份数据的来去。
                    - generic [ref=f1e351]: </p>
                    - generic [ref=f1e352]: </Panel>
                    - generic [ref=f1e353]: </main>
                  - text: "); }"
              - paragraph [ref=f1e354]: Panel 不需要知道 completed，它只显示传入内容。状态属于 App，创建 children 和 actions 的表达式也位于 App。点按钮时，两种不同用途的 Panel 可以共用同一种结构。
              - paragraph [ref=f1e355]:
                - text: 这叫
                - strong [ref=f1e356]:
                  - text: 组合（composition
                  - button "播放“composition”的美式发音" [ref=f1e357] [cursor=pointer]:
                    - generic [aria-hidden] [ref=f1e358]: 🔊
                  - text: ）
                - text: ：通过明确的内容位置拼装组件，而不是让容器猜内容属于哪种业务。普通 children 是默认内容，actions 这样的 ReactNode prop 是一个命名位置。
              - paragraph [ref=f1e359]:
                - text: 示例用 useId 给每个面板建立独立的标题关联，避免重复
                - code [ref=f1e360]: id="panel-title"
                - text: 。useId 适合可访问性关联，不应用作列表数据的 key。列表 key 应来自记录自身的稳定 ID。
              - paragraph [ref=f1e361]: 组合也能减少无意义转发。例如布局层只需接收一个已经配置好的编辑器节点，就不用了解编辑器的每个字段。但真正负责决策的父组件仍需要知道它传入了什么，不能用组合隐藏本来应该清楚的业务关系。
              - heading "内容需要子层数据时再用 render prop" [level=3] [ref=f1e362]
              - paragraph [ref=f1e363]: 本节为延伸阅读，不计入本点考核。
              - paragraph [ref=f1e364]: 如果容器内部算出了阅读进度，调用者想决定显示百分比还是文字，可以让 children 成为函数：
              - generic [ref=f1e365]:
                - generic [ref=f1e366]:
                  - generic [ref=f1e367]: tsx
                  - button "复制代码" [ref=f1e368] [cursor=pointer]
                - code [ref=f1e370]:
                  - text: "import { useState, type ReactNode } from 'react'; function Progress("
                  - generic [ref=f1e371]: "{ total, children }: { total: number; children: (progress: { completed: number; remaining: number }) => ReactNode; }"
                  - text: ") { const [completed, setCompleted] = useState(0); const current = Math.min(completed, total); return ("
                  - generic [ref=f1e372]:
                    - generic [ref=f1e373]: <section>
                    - text: "{children({ completed: current, remaining: total - current })}"
                    - generic [ref=f1e374]: "<button type=\"button\" disabled={current >"
                    - text: "= total} onClick={() => setCompleted(value => Math.min(value + 1, total))}>完成一篇"
                    - generic [ref=f1e375]: </button>
                    - generic [ref=f1e376]: </section>
                  - text: "); } export default function App() { return ("
                  - generic [ref=f1e377]:
                    - generic [ref=f1e378]: <main>
                    - generic [ref=f1e379]: <h1>
                    - text: 阅读进度
                    - generic [ref=f1e380]: </h1>
                    - generic [ref=f1e381]: "<Progress total={3}>"
                    - text: "{({ completed, remaining }) =>"
                    - generic [ref=f1e382]: <p>
                    - text: "已完成 {completed} 篇，还剩 {remaining} 篇"
                    - generic [ref=f1e383]: </p>
                    - text: "}"
                    - generic [ref=f1e384]: </Progress>
                    - generic [ref=f1e385]: </main>
                  - text: "); }"
              - paragraph [ref=f1e386]: 这个例子约定 total 是非负整数。连续完成三篇，文本依次变化，最后按钮禁用。Progress 拥有计数和推进规则，App 决定怎样描述这些数字。
              - paragraph [ref=f1e387]:
                - text: 函数形式的内容入口常叫
                - strong [ref=f1e388]: render prop
                - button "播放“render prop”的美式发音" [ref=f1e389] [cursor=pointer]:
                  - generic [aria-hidden] [ref=f1e390]: 🔊
                - text: 。它在渲染期间调用，函数内同样应该保持纯计算，也不要在里面调用 Hook。需要更多状态时，把内容提取为真正的组件；需要复用不带 UI 的有状态逻辑，后续再学习自定义 Hook。
              - paragraph [ref=f1e391]:
                - text: 这与
                - link "Vue 的作用域插槽" [ref=f1e392] [cursor=pointer]:
                  - /url: /knowledge/materials/vue-04-typed-components-slots-model-teleport.md/vue-04#%E4%BD%9C%E7%94%A8%E5%9F%9F%E6%8F%92%E6%A7%BD%E6%8A%8A%E5%AD%90%E5%B1%82%E6%95%B0%E6%8D%AE%E4%BA%A4%E7%BB%99%E7%88%B6%E5%B1%82%E6%8E%92%E7%89%88
                - text: 可以对照：容器提供数据，调用者提供展示。先明确谁拥有哪部分，再选择语法。
              - heading "列表重排时让草稿跟着资料走" [level=3] [ref=f1e393]
              - paragraph [ref=f1e394]: 列表 key 的意义最好通过一个会交换位置的例子观察。这里每行 DOM 自己保存尚未提交的输入文本，用来突出身份问题：
              - generic [ref=f1e395]:
                - generic [ref=f1e396]:
                  - generic [ref=f1e397]: tsx
                  - button "复制代码" [ref=f1e398] [cursor=pointer]
                - code [ref=f1e400]:
                  - text: "import { useState } from 'react'; type Lesson = { id: string; title: string }; const initial: Lesson[] = [ { id: 'form', title: 'HTML 表单' }, { id: 'snapshot', title: '状态快照' }, ]; function Row({ lesson }: { lesson: Lesson }) { return"
                  - generic [ref=f1e401]:
                    - generic [ref=f1e402]: <li>
                    - generic [ref=f1e403]: <label>
                    - text: "{lesson.title} 的备注"
                    - generic [ref=f1e404]: <input defaultValue="" />
                    - generic [ref=f1e405]: </label>
                    - generic [ref=f1e406]: </li>
                  - text: "; } export default function App() { const [items, setItems] = useState(initial); return ("
                  - generic [ref=f1e407]:
                    - generic [ref=f1e408]: <main>
                    - generic [ref=f1e409]: <h1>
                    - text: 资料备注
                    - generic [ref=f1e410]: </h1>
                    - generic [ref=f1e411]: "<button type=\"button\" onClick={() =>"
                    - text: "setItems(previous => [...previous].reverse())}>反转顺序"
                    - generic [ref=f1e412]: </button>
                    - generic [ref=f1e413]: <ul>
                    - text: "{items.map(item =>"
                    - generic [ref=f1e414]: "<Row key={item.id} lesson={item} />"
                    - text: ")}"
                    - generic [ref=f1e415]: </ul>
                    - generic [ref=f1e416]: </main>
                  - text: "); }"
              - paragraph [ref=f1e417]: 在 HTML 表单那一行输入“周末复习”，反转后，它应仍属于 HTML 表单。key 让 React 把已有节点和状态匹配到同一记录，而不是把“第一行的位置”当成身份。
              - paragraph [ref=f1e418]: 可以对照改成索引 key：资料顺序变了，原位置保留的输入却可能被贴到另一条资料旁。这不是 input 的 bug，而是你告诉 React 按另一种身份复用节点。随机 key 又会在每次渲染时制造新身份，使草稿和焦点更容易丢失。
              - paragraph [ref=f1e419]:
                - text: key 只在同一组兄弟中区分身份，也不会自动作为普通 prop 交给 Row。若 Row 需要 ID，仍应显式传 lesson.id。更完整的状态保留规则参见
                - link "REACT-01 的组件身份" [ref=f1e420] [cursor=pointer]:
                  - /url: /knowledge/materials/react-01-render-purity-state-snapshot.md/react-01#%E7%BB%84%E4%BB%B6%E8%BA%AB%E4%BB%BD%E5%86%B3%E5%AE%9A%E8%8D%89%E7%A8%BF%E4%BF%9D%E7%95%99%E8%BF%98%E6%98%AF%E9%87%8D%E7%BD%AE
                - text: 。
              - heading "订单筛选采用另一项业务约定" [active] [level=3] [ref=f1e421]
              - paragraph [ref=f1e422]: 资料工作台适合“浏览列表和查看详情互不打断”；下面的订单任务要求“只能编辑当前可见的订单”。两者都是产品决定，React 不替你选择。不能把工作台从全集查详情的写法直接搬进订单编辑器。
              - paragraph [ref=f1e423]:
                - text: 固定夹具版本为
                - code [ref=f1e424]: react02-orders-v1
                - text: ，考核合同为
                - code [ref=f1e425]: framework-foundation-v1
                - text: 。复用 REACT-01 的固定工程，替换
                - code [ref=f1e426]: src/App.tsx
                - text: ，运行
                - code [ref=f1e427]: npm run typecheck
                - text: 、
                - code [ref=f1e428]: npm run build
                - text: 、
                - code [ref=f1e429]: npm run dev
                - text: 。无网络请求或额外依赖。
              - table [ref=f1e430]:
                - rowgroup [ref=f1e431]:
                  - row [ref=f1e432]:
                    - columnheader "输入或动作" [ref=f1e433]
                    - columnheader "固定合同" [ref=f1e434]
                - rowgroup [ref=f1e435]:
                  - row [ref=f1e436]:
                    - cell "全集与初始选择" [ref=f1e437]
                    - 'cell "A={id:1,title:‘A 订单’}，B={id:2,title:‘B 订单’}，selectedId=1" [ref=f1e438]'
                  - row [ref=f1e439]:
                    - cell "筛选" [ref=f1e440]
                    - cell "title.includes(query.trim())；输入 B 只显示 B" [ref=f1e441]
                  - row [ref=f1e442]:
                    - cell "初始草稿" [ref=f1e443]
                    - cell "drafts[1]=‘A 草稿’，drafts[2]=‘B 草稿’，按 ID 归父层保存" [ref=f1e444]
                  - row [ref=f1e445]:
                    - cell "筛掉 A" [ref=f1e446]
                    - cell "关闭 A 编辑器，选择变成 null，不自动选 B" [ref=f1e447]
                  - row [ref=f1e448]:
                    - cell "清空筛选" [ref=f1e449]
                    - cell "不恢复已关闭的选择；显式重选 A 才显示 A，仍保留 A 的草稿" [ref=f1e450]
                  - row [ref=f1e451]:
                    - cell "保存" [ref=f1e452]
                    - 'cell "同步追加 {id,title} 到 saved；不修改原订单标题或筛选依据" [ref=f1e453]'
                  - row [ref=f1e454]:
                    - cell "无效提交" [ref=f1e455]
                    - cell "ID 必须同时属于当前选择和当前可见集合，否则 saved 不变" [ref=f1e456]
              - paragraph [ref=f1e457]: 父层 App 同时拥有 query、selectedId、drafts 和 saved，因为筛选、编辑和保存需要协调同一事实。visible 不另存 state，每次计算。这里保留草稿是明确业务要求，不是 key 偶然留下的局部值。
              - heading "运行单选订单的完整工程" [level=3] [ref=f1e458]
              - generic [ref=f1e459]:
                - generic [ref=f1e460]:
                  - generic [ref=f1e461]: tsx
                  - button "复制代码" [ref=f1e462] [cursor=pointer]
                - code [ref=f1e464]:
                  - text: "import { useState, type ReactNode } from 'react'; type Order = { id: number; title: string }; type Payload = { id: number; title: string }; type State = { query: string; selectedId: number | null; drafts: Record<number, string>; saved: Payload[]; }; const orders: Order[] = [{ id: 1, title: 'A 订单' }, { id: 2, title: 'B 订单' }]; const initial: State = { query: '', selectedId: 1, drafts: { 1: 'A 草稿', 2: 'B 草稿' }, saved: [] }; function visibleOrders("
                  - generic [ref=f1e465]: "query: string"
                  - text: ") { return orders.filter("
                  - generic [ref=f1e466]: order =>
                  - text: "order.title.includes(query.trim())); } function editableOrders("
                  - generic [ref=f1e467]: "state: State"
                  - text: ") { return visibleOrders(state.query); } function filterOrders("
                  - generic [ref=f1e468]: "previous: State, query: string"
                  - text: "): State { const next = { ...previous, query }; return { ...next, selectedId: editableOrders(next).some("
                  - generic [ref=f1e469]: order =>
                  - text: "order.id === next.selectedId) ? next.selectedId : null }; } function saveOrder("
                  - generic [ref=f1e470]: "previous: State, payload: Payload"
                  - text: "): State { if (previous.selectedId !== payload.id || !editableOrders(previous).some("
                  - generic [ref=f1e471]: order =>
                  - text: "order.id === payload.id)) return previous; return { ...previous, saved: [...previous.saved, { ...payload }] }; } function Panel("
                  - generic [ref=f1e472]: "{ title, children }: { title: string; children: ReactNode }"
                  - text: ") { return"
                  - generic [ref=f1e473]:
                    - generic [ref=f1e474]: "<section aria-label={title}>"
                    - generic [ref=f1e475]: <h2>
                    - text: "{title}"
                    - generic [ref=f1e476]: </h2>
                    - text: "{children}"
                    - generic [ref=f1e477]: </section>
                  - text: "; } function OrderList("
                  - generic [ref=f1e478]: "{ items, onSelect }: { items: Order[]; onSelect: (id: number) => void }"
                  - text: ") { return"
                  - generic [ref=f1e479]:
                    - generic [ref=f1e480]: <ul>
                    - text: "{items.map(order =>"
                    - generic [ref=f1e481]: "<li key={order.id}>"
                    - generic [ref=f1e482]: "<button onClick={() =>"
                    - text: "onSelect(order.id)}>选择 {order.title}"
                    - generic [ref=f1e483]: </button>
                    - generic [ref=f1e484]: </li>
                    - text: ")}"
                    - generic [ref=f1e485]: </ul>
                  - text: "; } function Editor("
                  - generic [ref=f1e486]: "{ order, draft, onDraft, onSave, onCapture }: { order: Order; draft: string; onDraft: (id: number, value: string) => void; onSave: (payload: Payload) => void; onCapture: (submit: () => void) => void; }"
                  - text: ") { const submit = () => onSave({ id: order.id, title: draft }); return"
                  - generic [ref=f1e487]:
                    - generic [ref=f1e488]: "<form onSubmit={event =>"
                    - text: "{ event.preventDefault(); submit(); }}>"
                    - generic [ref=f1e489]: <label>
                    - text: "{order.title} 草稿"
                    - generic [ref=f1e490]: "<input value={draft} onChange={event =>"
                    - text: "onDraft(order.id, event.target.value)} />"
                    - generic [ref=f1e491]: </label>
                    - generic [ref=f1e492]: <button type="submit">
                    - text: "保存 {order.title}"
                    - generic [ref=f1e493]: </button>
                    - generic [ref=f1e494]: "<button type=\"button\" onClick={() =>"
                    - text: "onCapture(submit)}>保留 {order.title} 提交入口"
                    - generic [ref=f1e495]: </button>
                    - generic [ref=f1e496]: </form>
                  - text: "; } export default function App() { const [state, setState] = useState<State>(initial); const [held, setHeld] = useState<(() => void) | null>(null); const selected = editableOrders(state).find("
                  - generic [ref=f1e497]: order =>
                  - text: order.id === state.selectedId); function select(
                  - generic [ref=f1e498]: "id: number"
                  - text: ") { setState("
                  - generic [ref=f1e499]: previous =>
                  - text: visibleOrders(previous.query).some(
                  - generic [ref=f1e500]: order =>
                  - text: "order.id === id) ? { ...previous, selectedId: id } : previous); } function changeDraft("
                  - generic [ref=f1e501]: "id: number, value: string"
                  - text: ") { setState("
                  - generic [ref=f1e502]: previous =>
                  - text: "({ ...previous, drafts: { ...previous.drafts, [id]: value } })); } function save("
                  - generic [ref=f1e503]: "payload: Payload"
                  - text: ") { setState("
                  - generic [ref=f1e504]: previous =>
                  - text: "saveOrder(previous, payload)); } return"
                  - generic [ref=f1e505]:
                    - generic [ref=f1e506]: <main>
                    - generic [ref=f1e507]: <h1>
                    - text: 可见订单编辑器
                    - generic [ref=f1e508]: </h1>
                    - generic [ref=f1e509]: <label>
                    - text: 筛选订单
                    - generic [ref=f1e510]: "<input value={state.query} onChange={event =>"
                    - text: "{ const query = event.target.value; setState(previous => filterOrders(previous, query)); }} />"
                    - generic [ref=f1e511]: </label>
                    - generic [ref=f1e512]: "<OrderList items={visibleOrders(state.query)} onSelect={select} />"
                    - generic [ref=f1e513]: <Panel title="编辑区">
                    - text: "{selected ?"
                    - generic [ref=f1e514]: "<Editor key={selected.id} order={selected} draft={state.drafts[selected.id]} onDraft={changeDraft} onSave={save} onCapture={submit =>"
                    - text: "setHeld(() => submit)} /> :"
                    - generic [ref=f1e515]: <p>
                    - text: 未选择订单
                    - generic [ref=f1e516]: </p>
                    - text: "}"
                    - generic [ref=f1e517]: </Panel>
                    - generic [ref=f1e518]: "<button disabled={!held} onClick={() =>"
                    - text: "held?.()}>调用保留的提交入口"
                    - generic [ref=f1e519]: </button>
                    - generic [ref=f1e520]: <pre aria-label="保存日志">
                    - text: "{JSON.stringify(state.saved)}"
                    - generic [ref=f1e521]: </pre>
                    - generic [ref=f1e522]: </main>
                  - text: "; }"
              - paragraph [ref=f1e523]: "组件树是 App → OrderList，以及 App → Panel → Editor。筛选框和日志属于 App。Panel 仅接收 title 与 children，不知道订单 ID；Editor 接收 order、draft 和三个意图回调。onDraft(id,value) 报告输入，onSave({id,title}) 请求保存，onCapture(submit) 仅供本例保留提交入口。OrderList 只接收 items 和 onSelect(id)，不能修改父层数组。"
              - paragraph [ref=f1e524]: "从输入走一遍：输入 B → 父层的 filterOrders 用新 query 计算可见集合 → 清除失效 selectedId → 列表只含 B、编辑区为空。再显式选择 B → Editor 收到 B 及其草稿 → 输入“B 已改” → 保存载荷为 {id:2,title:‘B 已改’} → 日志为 [{“id”:2,“title”:“B 已改”}]。Panel 的 children 只是插入已经配置的 Editor，不接管状态。"
              - paragraph [ref=f1e525]:
                - text: Record<number,string> 表示按数字 ID 查字符串；
                - code [ref=f1e526]: "[id]: value"
                - text: 在对象副本中替换指定键。两个展开运算分别复制父状态和草稿表，避免修改前一次输入。可选调用
                - code [ref=f1e527]: held?.()
                - text: 只在有函数时执行。这里的类型只描述形状，运行时有效性仍靠 saveOrder 检查。
              - heading "旧提交入口也必须经过当前状态" [level=3] [ref=f1e528]
              - paragraph [ref=f1e529]: 初始输入“A 未保存”，点“保留 A 订单 提交入口”，再输入筛选 B。等页面显示“未选择订单”后，点“调用保留的提交入口”。预期日志仍为 []。这确实执行了筛选前创建的 submit，不是因为按钮消失而没有调用。再清空筛选，仍不恢复选择；显式选择 A 后应看到“A 未保存”。
              - paragraph [ref=f1e530]:
                - text: REACT-01 已说明回调保留创建时快照。这里 submit 保留旧 order、draft 和 save；如果 save 直接拿外层 state 判定，就仍可能保存 A。
                - code [ref=f1e531]: setState(previous => saveOrder(previous,payload))
                - text: 把判定推迟到更新队列处理该意图时，previous 是此前更新产生的状态。过滤和保存共享一个父层状态，避免检查一份选择却写入另一份记录。
              - paragraph [ref=f1e532]: saveOrder 是纯函数：只返回新状态，不发请求、不写外部日志、不修改参数。saved 只是页面中的本地数据，不能把网络保存放进更新函数；React 开发模式可能再次调用更新函数检查纯度。函数返回 previous 表示拒绝这次操作。这个示例不处理远端权限、请求竞争或持久化，不能替代服务端授权。
              - paragraph [ref=f1e533]:
                - text: held 是测试操作夹具：将函数存入 state 时用
                - code [ref=f1e534]: setHeld(() => submit)
                - text: ，外层更新函数返回待存的函数；直接传 submit 会被当成更新函数执行。调用后不删除它，方便验证重复失效调用也不追加日志。捕获入口不计入业务组件必须提供的生产 API。
              - heading "固定错误版本与三项候选证伪" [level=3] [ref=f1e535]
              - paragraph [ref=f1e536]:
                - text: 错误版
                - code [ref=f1e537]: react02-orders-broken-v1
                - text: 从单选完整工程生成，只把 editableOrders 替换成下面这一个函数，其他行全部保留。这是可直接应用的唯一补丁，不要同时改 key 或移动 state。
              - generic [ref=f1e538]:
                - generic [ref=f1e539]:
                  - generic [ref=f1e540]: tsx
                  - button "复制代码" [ref=f1e541] [cursor=pointer]
                - code [ref=f1e543]:
                  - text: function editableOrders(
                  - generic [ref=f1e544]: "_state: State"
                  - text: ") { return orders; }"
              - paragraph [ref=f1e545]: "刷新错误版，输入“A 未保存”，保留 A 提交入口，输入 B。列表只有 B，编辑区仍是 A；调用保留入口后日志变成 [{“id”:1,“title”:“A 未保存”}]。故障是父层从全集计算可编辑对象，过滤、显示和保存因此都未按可见集合约束。修复只需恢复 editableOrders 的可见集合计算。"
              - table [ref=f1e546]:
                - rowgroup [ref=f1e547]:
                  - row [ref=f1e548]:
                    - columnheader "候选" [ref=f1e549]
                    - columnheader "源码与操作证据" [ref=f1e550]
                    - columnheader "判定" [ref=f1e551]
                - rowgroup [ref=f1e552]:
                  - row [ref=f1e553]:
                    - cell "selectedId 放在编辑器内部" [ref=f1e554]
                    - cell "唯一 selectedId 在 App 的 state；Editor 没有选择 state，输入 B 后父层仍保留 1" [ref=f1e555]
                    - cell "证伪；移动不存在的局部选择无法修复" [ref=f1e556]
                  - row [ref=f1e557]:
                    - cell "列表 key 复用" [ref=f1e558]
                    - cell "OrderList 和 Editor 均用记录 ID；不重排，仅筛选 B 就复现错误；恢复 editableOrders 且不改 key 后通过" [ref=f1e559]
                    - cell "证伪；稳定 key 不能替代业务有效性检查" [ref=f1e560]
                  - row [ref=f1e561]:
                    - cell "父层未按可见集合约束可编辑对象" [ref=f1e562]
                    - cell "列表用 visibleOrders，而 editableOrders 返回全集；同一查询下二者不一致" [ref=f1e563]
                    - cell "指定根因；把“未向下传递筛选结果”具体化为此函数" [ref=f1e564]
              - paragraph [ref=f1e565]: 另做前文“列表重排时让草稿跟着资料走”：给 HTML 表单写备注，反转后仍归该 ID；仅把 key 改为索引后备注转到另一行。这是独立身份反例，不是订单失败的根因。交付报告分别记录两个实验。
              - heading "双面板复测只改变打开数量" [level=3] [ref=f1e566]
              - paragraph [ref=f1e567]:
                - text: 复测
                - code [ref=f1e568]: react02-orders-multi-v1
                - text: 在正确单选工程上应用以下四处替换；共享订单、过滤谓词、草稿表、子组件、保存载荷和捕获协议全部不变。不要在错误版上应用。这个补丁完整列出所有受影响代码，没有省略额外依赖。
              - list [ref=f1e569]:
                - listitem [ref=f1e570]:
                  - text: State 中
                  - code [ref=f1e571]: "selectedId: number | null;"
                  - text: 改为
                  - code [ref=f1e572]: "openIds: number[];"
                  - text: ，initial 中
                  - code [ref=f1e573]: "selectedId: 1"
                  - text: 改为
                  - code [ref=f1e574]: "openIds: [1, 2]"
                  - text: 。
                - listitem [ref=f1e575]: 完整替换 filterOrders 与 saveOrder：
              - generic [ref=f1e576]:
                - generic [ref=f1e577]:
                  - generic [ref=f1e578]: tsx
                  - button "复制代码" [ref=f1e579] [cursor=pointer]
                - code [ref=f1e581]:
                  - text: function filterOrders(
                  - generic [ref=f1e582]: "previous: State, query: string"
                  - text: "): State { const next = { ...previous, query }; return { ...next, openIds: next.openIds.filter("
                  - generic [ref=f1e583]: id =>
                  - text: editableOrders(next).some(
                  - generic [ref=f1e584]: order =>
                  - text: "order.id === id)) }; } function saveOrder("
                  - generic [ref=f1e585]: "previous: State, payload: Payload"
                  - text: "): State { if (!previous.openIds.includes(payload.id) || !editableOrders(previous).some("
                  - generic [ref=f1e586]: order =>
                  - text: "order.id === payload.id)) return previous; return { ...previous, saved: [...previous.saved, { ...payload }] }; }"
              - list [ref=f1e587]:
                - listitem [ref=f1e588]: App 中 selected 定义及 select 函数完整替换为：
              - generic [ref=f1e589]:
                - generic [ref=f1e590]:
                  - generic [ref=f1e591]: tsx
                  - button "复制代码" [ref=f1e592] [cursor=pointer]
                - code [ref=f1e594]:
                  - text: const selected = editableOrders(state).filter(
                  - generic [ref=f1e595]: order =>
                  - text: state.openIds.includes(order.id)); function select(
                  - generic [ref=f1e596]: "id: number"
                  - text: ") { setState("
                  - generic [ref=f1e597]: previous =>
                  - text: visibleOrders(previous.query).some(
                  - generic [ref=f1e598]: order =>
                  - text: "order.id === id) ? { ...previous, openIds: previous.openIds.includes(id) ? previous.openIds : [...previous.openIds, id] } : previous); }"
              - list [ref=f1e599]:
                - listitem [ref=f1e600]: 完整替换 App 中的 Panel 元素，其余 JSX 不变：
              - generic [ref=f1e601]:
                - generic [ref=f1e602]:
                  - generic [ref=f1e603]: tsx
                  - button "复制代码" [ref=f1e604] [cursor=pointer]
                - code [ref=f1e606]:
                  - text: "<Panel title=\"编辑区\">{selected.length ? selected.map("
                  - generic [ref=f1e607]: order =>
                  - generic [ref=f1e608]:
                    - generic [ref=f1e609]: "<Editor key={order.id} order={order} draft={state.drafts[order.id]} onDraft={changeDraft} onSave={save} onCapture={submit =>"
                    - text: "setHeld(() => submit)} />"
                  - text: ") :"
                  - generic [ref=f1e610]:
                    - generic [ref=f1e611]: <p>
                    - text: 未选择订单
                    - generic [ref=f1e612]: </p>
                  - text: "}</Panel>"
              - paragraph [ref=f1e613]: "初始同时出现 A/B，先把 B 改为“B 未保存”，保留 A 提交入口，再筛选 B。A 关闭而 B 草稿仍为“B 未保存”；调用旧 A 入口不追加日志；保存 B 得到 [{“id”:2,“title”:“B 未保存”}]。清空筛选后仍只打开 B，显式选择 A 才重新打开 A，两个草稿按 ID 保留。组件树只是 Panel 下由一个 Editor 变成两个，不需要新全局状态或 Effect。"
              - heading "订单合同的交付与回归清单" [level=3] [ref=f1e614]
              - paragraph [ref=f1e615]: 首考交付组件树、每个 props/回调的数据形状、children 组合实现和以下操作记录。记录固定输入、预期、实际、断言及截图或日志，不以关键字出现、文件数或固定 render 次数判正确。
              - list [ref=f1e616]:
                - listitem [ref=f1e617]: 筛选：A 初选，输入 B 后只有 B 行且无编辑器；清空不会自动恢复 A。
                - listitem [ref=f1e618]: 切换：重新开始，显式选 B，不带入 A 草稿；重选 A 保留按 ID 存储的草稿。
                - listitem [ref=f1e619]: 保存：选 B、改标题、保存，日志载荷与 ID 精确相等；保存不改变筛选依据。
                - listitem [ref=f1e620]: 失效提交：按上述保留协议，在筛选提交完成后调用旧 A 入口，日志不变。额外用仅隐藏编辑器却删除 saveOrder 有效性检查的错误实现对照，必须被同一日志断言拒绝。
                - listitem [ref=f1e621]: 受限排错：错误版稳定复现 A 被保存；提供两个候选的证伪与单函数修复，重跑筛选、切换、保存及旧入口操作。
                - listitem [ref=f1e622]: 稳定身份：备注重排的正确 key 与索引 key 对照，不与可见订单规则混为一谈。
                - listitem [ref=f1e623]: 复测：仅应用双面板补丁，验证 A 关闭、B 草稿保留、B 可保存、旧 A 不可保存，给出新树和 props 流向。
              - heading "异步回调要说明何时才算完成" [level=3] [ref=f1e624]
              - paragraph [ref=f1e625]: 本节为异步延伸阅读，建议在 JS-05 后再做，不计入本点考核。订单必考只做同步的本地状态更新。
              - paragraph [ref=f1e626]: 子组件需要显示保存中和失败原因时，父层必须给它一个可以等待的结果。下面约定：Promise 完成代表保存成功，拒绝代表失败；失败时保留输入。示例只模拟本地保存。
              - generic [ref=f1e627]:
                - generic [ref=f1e628]:
                  - generic [ref=f1e629]: tsx
                  - button "复制代码" [ref=f1e630] [cursor=pointer]
                - code [ref=f1e632]:
                  - text: "import { useId, useState, type FormEvent } from 'react'; function RenameForm("
                  - generic [ref=f1e633]: "{ onSave }: { onSave: (title: string) => Promise<void> }"
                  - text: ") { const id = useId(); const [title, setTitle] = useState('组件边界'); const [status, setStatus] = useState<'editing' | 'saving' | 'error' | 'saved'>('editing'); const [message, setMessage] = useState(''); async function submit("
                  - generic [ref=f1e634]: "event: FormEvent<HTMLFormElement>"
                  - text: ") { event.preventDefault(); if (status === 'saving') return; setStatus('saving'); setMessage(''); try { await onSave(title.trim()); setStatus('saved'); setMessage('已保存'); } catch (error) { setStatus('error'); setMessage(error instanceof Error ? error.message : '保存失败，请重试'); } } return ("
                  - generic [ref=f1e635]:
                    - generic [ref=f1e636]: "<form onSubmit={submit}>"
                    - generic [ref=f1e637]: "<label htmlFor={id}>"
                    - text: 资料标题
                    - generic [ref=f1e638]: </label>
                    - generic [ref=f1e639]: "<input id={id} required value={title} disabled={status === 'saving'} onChange={event =>"
                    - text: "{ setTitle(event.target.value); setStatus('editing'); setMessage(''); }} />"
                    - generic [ref=f1e640]: "<button type=\"submit\" disabled={status === 'saving'}>"
                    - text: "{status === 'saving' ? '保存中' : '保存标题'}"
                    - generic [ref=f1e641]: </button>
                    - generic [ref=f1e642]: <p role="status">
                    - text: "{message}"
                    - generic [ref=f1e643]: </p>
                    - generic [ref=f1e644]: </form>
                  - text: "); } export default function App() { const [saved, setSaved] = useState('尚未保存'); async function save("
                  - generic [ref=f1e645]: "title: string"
                  - text: ") { await new Promise<void>("
                  - generic [ref=f1e646]: resolve =>
                  - text: "setTimeout(resolve, 200)); if (title.length < 2) throw new Error('标题至少需要两个字符'); setSaved(title); } return"
                  - generic [ref=f1e647]:
                    - generic [ref=f1e648]: <main>
                    - generic [ref=f1e649]: <h1>
                    - text: 修改资料标题
                    - generic [ref=f1e650]: </h1>
                    - generic [ref=f1e651]: "<RenameForm onSave={save} />"
                    - generic [ref=f1e652]: <p>
                    - text: "已保存标题：{saved}"
                    - generic [ref=f1e653]: </p>
                    - generic [ref=f1e654]: </main>
                  - text: "; }"
              - paragraph [ref=f1e655]: 输入一个字符再保存，会得到错误且文本仍在；改成“组件协作”再保存，父层的已保存标题改变。等待期间禁用输入和按钮，避免这个简化场景里草稿在提交途中又发生变化。
              - paragraph [ref=f1e656]:
                - text: 父层若启动异步请求却忘了 return 或 await，子层就会过早以为完成。类型写成 Promise 有助于发现签名问题，实际实现也要遵守等待关系。这个基础来自
                - link "JS-05 的异步等待边界" [ref=f1e657] [cursor=pointer]:
                  - /url: /knowledge/materials/js-05-promise-errors-async-control-flow.md/js-05#%E8%B0%83%E7%94%A8%E6%96%B9%E7%AD%89%E5%BE%85%E7%9A%84%E7%A9%B6%E7%AB%9F%E6%98%AF%E5%93%AA%E4%B8%80%E4%BB%B6%E4%BA%8B
                - text: 。跨实体切换、取消与并发保存则需要额外身份判断，不能仅凭 saving 就推断所有异步都安全。
              - heading "空态错误和只读模式也属于组件的输入" [level=3] [ref=f1e658]
              - paragraph [ref=f1e659]: 只有成功数据时才知道怎样渲染的组件，通常会让调用者在每个角落补条件。先确定加载中、无结果、失败、只读时分别由谁提供内容和动作，再决定 API。
              - paragraph [ref=f1e660]:
                - text: 互斥模式可以用判别联合表达，参见
                - link "TS-02 的判别联合" [ref=f1e661] [cursor=pointer]:
                  - /url: /knowledge/materials/ts-02-unions-narrowing-never-exhaustiveness.md/ts-02#%E5%88%A4%E5%88%AB%E8%81%94%E5%90%88%E6%8A%8A%E4%B8%80%E4%B8%AA%E7%8A%B6%E6%80%81%E5%92%8C%E5%AE%83%E9%9C%80%E8%A6%81%E7%9A%84%E6%95%B0%E6%8D%AE%E6%94%BE%E5%9C%A8%E4%B8%80%E8%B5%B7
                - text: 。例如编辑模式要求 onSave，只读模式不提供保存操作，比 editable、hideActions、disabled 等一组可能互相冲突的布尔值更容易理解。
              - paragraph [ref=f1e662]: 但也不必把请求状态全部塞进最底层行组件。父层可以负责加载或错误分支，列表专心显示已经可用的数据；也可以用前面的组合容器统一状态区域。区别在于调用者是否仍能明确控制恢复路径。
              - paragraph [ref=f1e663]: 隐藏按钮只是呈现层的权限体验，实际写入仍由可信服务端授权。组件不能因为没有显示“删除”就声称数据无法被删除。
              - heading "拆分的价值是减少隐含关系" [level=3] [ref=f1e664]
              - paragraph [ref=f1e665]: 判断边界是否合适，可以尝试只拿组件公开的 props、回调和内容位置，解释它的行为。如果还必须知道某个路由全局变量、某个兄弟组件的私有 ref 或某段隐藏 Effect，说明依赖尚未表达完整。
              - paragraph [ref=f1e666]: 组件拆小不保证不再渲染。父层变化仍可能让子组件重新计算；不要为避免一次便宜的 render 把每个标签单独包装。把临时输入放在合理的拥有者，减少冗余数据，再在确有成本时研究性能，比一开始到处 memo 更有效。
              - paragraph [ref=f1e667]: 错误边界和 Suspense 也应服务于可独立恢复的用户任务，而不是每个小块都套一个 fallback。普通 Error Boundary 不会自动捕获事件处理器里的所有异步失败，保存错误仍要在相应流程处理。后续异步边界资料会展开这一点。
              - paragraph [ref=f1e668]: 当公共组件被多个页面使用时，事件参数、回调完成时机、默认值、属性落点和可访问名称都是调用者依赖的行为。改了它们，应同步修改代表性用法与说明。这里的必要核对是“输入什么、操作什么、得到什么”，不是固定内部 Hook 次数或文件层级。
              - heading "参考与延伸阅读" [level=3] [ref=f1e669]
              - list [ref=f1e670]:
                - listitem [ref=f1e671]:
                  - link "React：Passing Props to a Component ↗" [ref=f1e672] [cursor=pointer]:
                    - /url: https://react.dev/learn/passing-props-to-a-component
                  - text: ：查 props、默认值与 children。
                - listitem [ref=f1e673]:
                  - link "React：Sharing State Between Components ↗" [ref=f1e674] [cursor=pointer]:
                    - /url: https://react.dev/learn/sharing-state-between-components
                  - text: ：查共同拥有者和受控组件。
                - listitem [ref=f1e675]:
                  - link "React：Rendering Lists ↗" [ref=f1e676] [cursor=pointer]:
                    - /url: https://react.dev/learn/rendering-lists
                  - text: ：查列表 key 与稳定身份。
                - listitem [ref=f1e677]:
                  - link "React：useId ↗" [ref=f1e678] [cursor=pointer]:
                    - /url: https://react.dev/reference/react/useId
                  - text: ：查可访问性 ID 与列表 key 的不同用途。
                - listitem [ref=f1e679]:
                  - link "React：Thinking in React ↗" [ref=f1e680] [cursor=pointer]:
                    - /url: https://react.dev/learn/thinking-in-react
                  - text: ：继续练习从数据、状态与组件关系构建页面。
            - navigation "继续学习" [ref=f1e681]:
              - link "同组下一篇 → Vue 模板与表单" [ref=f1e682] [cursor=pointer]:
                - /url: /knowledge/materials/vue-03-template-directives-events-forms.md/vue-03
                - generic [ref=f1e683]: 同组下一篇 →
                - strong [ref=f1e684]: Vue 模板与表单
            - generic [ref=f1e685]:
              - generic [ref=f1e686]: 本次查阅小节，不改变整篇阅读进度
              - button "返回上一页 →" [ref=f1e687] [cursor=pointer]
          - complementary [ref=f1e690]:
            - generic [ref=f1e691]:
              - generic [ref=f1e692]: 知识连接
              - paragraph [ref=f1e693]: 遇到疑惑时，跳到相关小节。返回后继续刚才的阅读。
              - link "REACT-01 快照属于一次渲染而不是整个组件 ↗ 每次传入的 props 和处理器都属于对应渲染，先理解快照来源。" [ref=f1e694] [cursor=pointer]:
                - /url: /knowledge/materials/react-01-render-purity-state-snapshot.md/react-01#%E5%BF%AB%E7%85%A7%E5%B1%9E%E4%BA%8E%E4%B8%80%E6%AC%A1%E6%B8%B2%E6%9F%93%E8%80%8C%E4%B8%8D%E6%98%AF%E6%95%B4%E4%B8%AA%E7%BB%84%E4%BB%B6
                - generic [ref=f1e695]: REACT-01
                - strong [ref=f1e696]: 快照属于一次渲染而不是整个组件 ↗
                - generic [ref=f1e697]: 每次传入的 props 和处理器都属于对应渲染，先理解快照来源。
              - link "VUE-04 emit 不会沿组件树自动冒泡也不能用来等待保存 ↗ 对照 Vue 事件与 React 函数回调，区分通知和可等待的结果。" [ref=f1e698] [cursor=pointer]:
                - /url: /knowledge/materials/vue-04-typed-components-slots-model-teleport.md/vue-04#emit-%E4%B8%8D%E4%BC%9A%E6%B2%BF%E7%BB%84%E4%BB%B6%E6%A0%91%E8%87%AA%E5%8A%A8%E5%86%92%E6%B3%A1%E4%B9%9F%E4%B8%8D%E8%83%BD%E7%94%A8%E6%9D%A5%E7%AD%89%E5%BE%85%E4%BF%9D%E5%AD%98
                - generic [ref=f1e699]: VUE-04
                - strong [ref=f1e700]: emit 不会沿组件树自动冒泡也不能用来等待保存 ↗
                - generic [ref=f1e701]: 对照 Vue 事件与 React 函数回调，区分通知和可等待的结果。
              - link "VUE-04 作用域插槽把子层数据交给父层排版 ↗ 比较容器提供数据、调用者决定展示的两种组合方式。" [ref=f1e702] [cursor=pointer]:
                - /url: /knowledge/materials/vue-04-typed-components-slots-model-teleport.md/vue-04#%E4%BD%9C%E7%94%A8%E5%9F%9F%E6%8F%92%E6%A7%BD%E6%8A%8A%E5%AD%90%E5%B1%82%E6%95%B0%E6%8D%AE%E4%BA%A4%E7%BB%99%E7%88%B6%E5%B1%82%E6%8E%92%E7%89%88
                - generic [ref=f1e703]: VUE-04
                - strong [ref=f1e704]: 作用域插槽把子层数据交给父层排版 ↗
                - generic [ref=f1e705]: 比较容器提供数据、调用者决定展示的两种组合方式。
              - link "REACT-03 草稿可以不同但保存前要核对基线 ↗ 组件拆分以后，用版本明确编辑草稿与已保存数据的关系。" [ref=f1e706] [cursor=pointer]:
                - /url: /knowledge/materials/react-03-state-model-derived-controlled.md/react-03#%E8%8D%89%E7%A8%BF%E5%8F%AF%E4%BB%A5%E4%B8%8D%E5%90%8C%E4%BD%86%E4%BF%9D%E5%AD%98%E5%89%8D%E8%A6%81%E6%A0%B8%E5%AF%B9%E5%9F%BA%E7%BA%BF
                - generic [ref=f1e707]: REACT-03
                - strong [ref=f1e708]: 草稿可以不同但保存前要核对基线 ↗
                - generic [ref=f1e709]: 组件拆分以后，用版本明确编辑草稿与已保存数据的关系。
  - button "打开 Atlas AI 助手" [ref=f1e710] [cursor=pointer]:
    - generic [aria-hidden] [ref=f1e711]: ✦
```

# Test source

```ts
  1  | import { expect, test, type Page } from '@playwright/test';
  2  | import { mkdir, writeFile } from 'node:fs/promises';
  3  | import { join } from 'node:path';
  4  | import { createRequire } from 'node:module';
  5  | const guide='react-02-component-boundaries-data-flow-composition.md';
  6  | const href=`/knowledge/materials/${guide}/react-02`;
  7  | async function point(page:Page) {return (await (await page.request.get('/api/v1/knowledge/points/REACT-02')).json()).data;}
  8  | async function progress(page:Page) {return (await (await page.request.get('/api/v1/knowledge/material-progress')).json()).data.find((r:{guide:string})=>r.guide===guide)?.progressPercent ?? 0;}
  9  | test('REACT-02 从入口承接到新增正文、独立草稿、挑战入口与历史记录',async({page,browser},testInfo)=>{
  10 |   const evidence=testInfo.outputPath('evidence');await mkdir(evidence,{recursive:true});
  11 |   await page.request.post('/api/v1/import/reset-learning-progress',{data:{}});
  12 |   const pref=(await(await page.request.get('/api/v1/learning/preferences')).json()).data;
  13 |   await page.request.put('/api/v1/learning/preferences',{data:{frameworkChoice:'REACT',expectedRevision:pref.revision}});
  14 |   for(const code of ['JS-01','JS-03','WEB-01','REACT-01']) await page.request.post(`/api/v1/learning/points/${code}/complete`);
  15 |   await page.setViewportSize({width:1440,height:1000});
  16 |   await page.goto('/knowledge/REACT-01');
  17 |   await page.getByRole('region',{name:'我的下一步',exact:true}).getByRole('link',{name:/REACT-02/}).click();
  18 |   await expect(page.locator('.point-hero h1 code')).toHaveText('REACT-02');
  19 |   await expect(page.getByLabel('练习合同状态')).toContainText('已发布考核合同');
  20 |   await page.getByLabel('练习合同状态').screenshot({path:join(evidence,'published-desktop.png')});
  21 |   const before=await point(page);
  22 |   await page.goto(href);await expect(page.locator('[data-reader-ready="true"]')).toBeVisible();
  23 |   await page.getByRole('button',{name:'订单筛选采用另一项业务约定',exact:true}).click();
  24 |   await expect(page.locator('.markdown-body h3').filter({hasText:/^订单筛选采用另一项业务约定$/})).toBeFocused();
  25 |   await page.screenshot({path:join(evidence,'contract-desktop.png'),animations:'disabled'});
  26 |   const initial=await progress(page);
  27 |   await page.goto(`${href}#${encodeURIComponent('运行单选订单的完整工程')}`);
  28 |   await expect(page.locator('[data-reader-ready="true"]')).toBeVisible();
  29 |   await expect(page.locator('.section-visit-note')).toBeVisible();await page.waitForTimeout(750);
  30 |   expect(await progress(page)).toBe(initial);
  31 |   await page.setViewportSize({width:390,height:844});
  32 |   await page.getByRole('button',{name:'打开本页目录'}).click();
  33 |   const toc=page.locator('.toc-rail').getByRole('button',{name:'运行单选订单的完整工程',exact:true});
  34 |   await toc.focus();await page.keyboard.press('Enter');
  35 |   await expect(page.locator('.markdown-body h3').filter({hasText:/^运行单选订单的完整工程$/})).toBeFocused();
  36 |   const block=page.locator('.code-block').filter({hasText:'type Payload ='});
  37 |   await page.context().grantPermissions(['clipboard-read','clipboard-write']);
  38 |   await block.getByRole('button',{name:'复制代码'}).click();await expect(block.getByRole('button',{name:'已复制'})).toBeVisible();
  39 |   expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(await block.locator('pre').textContent());
  40 |   const pre=block.locator('pre');await pre.scrollIntoViewIfNeeded();
  41 |   expect(await pre.evaluate(el=>el.scrollWidth>el.clientWidth)).toBe(true);
  42 |   await pre.evaluate(el=>{el.scrollLeft=el.scrollWidth;});expect(await pre.evaluate(el=>el.scrollLeft)).toBeGreaterThan(0);
  43 |   await pre.evaluate(el=>{el.scrollLeft=0;});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  44 |   await page.screenshot({path:join(evidence,'code-narrow.png'),animations:'disabled'});
  45 |   for(const link of await page.locator('.markdown-body a[href^="https://"]').all()) {await expect(link).toHaveAttribute('target','_blank');await expect(link).toHaveAttribute('rel',/noopener/);}
  46 |   await page.goto(`${href}#${encodeURIComponent('订单筛选采用另一项业务约定')}`);await expect(page.locator('[data-reader-ready="true"]')).toBeVisible();
> 47 |   await page.locator('.markdown-body').getByRole('link',{name:'REACT-01 的固定工程',exact:true}).click();await expect(page).toHaveURL(/react-01-render/);
     |                                                                                             ^ Error: locator.click: Test timeout of 30000ms exceeded.
  48 |   await page.goto('/knowledge/REACT-02');await page.getByRole('button',{name:'在系统中开始并完成 →'}).click();
  49 |   await page.getByLabel('在系统中完成练习',{exact:true}).fill('# 固定输入\nA/B 同步订单，独立版本页面草稿。');
  50 |   await page.getByRole('button',{name:'保存草稿',exact:true}).click();await expect(page.getByText('练习草稿、代码和执行输出已经保存。')).toBeVisible();
  51 |   await page.screenshot({path:join(evidence,'practice-narrow.png'),animations:'disabled'});
  52 |   const after=await point(page);expect({state:after.learningState,focus:after.currentFocus,mastery:after.masteryLevel}).toEqual({state:before.learningState,focus:before.currentFocus,mastery:before.masteryLevel});
  53 |   await page.request.post('/api/v1/learning/points/REACT-02/complete');await page.reload();
  54 |   await page.getByRole('button',{name:'检查并开始这一级挑战 →'}).click();
  55 |   await expect(page.getByRole('dialog')).toContainText('尚未配置 AI 密钥');
  56 |   await page.screenshot({path:join(evidence,'preflight-narrow.png'),animations:'disabled'});
  57 |   // API 创建只保存题目，不触达模型；页面预检保持原有保护。
  58 |   const creation=await page.request.post('/api/v1/assessments',{data:{knowledgePointCode:'REACT-02',type:'FIRST',durationMinutes:30,masteryStage:1,challengeMode:'PRACTICE',challengeProfile:'AUTO'}});
  59 |   expect(creation.ok()).toBe(true);const id=(await creation.json()).data.id;
  60 |   await page.goto(`/assessment/${id}`);await expect(page.getByRole('heading',{name:'REACT-02 掌握挑战',exact:true})).toBeVisible();
  61 |   await page.screenshot({path:join(evidence,'new-challenge-narrow.png'),animations:'disabled'});
  62 |   const require=createRequire(new URL('../../server/package.json',import.meta.url));const Database=require('better-sqlite3');
  63 |   const db=new Database(join(process.env.CAREER_ATLAS_E2E_DATA_DIR!,'career-atlas.db'));
  64 |   try {
  65 |     for(const [activity,id] of [['strict-practice','react02-ui-legacy'],['foundation-structure-draft','react02-ui-draft']]) db.prepare("INSERT INTO learning_practice_attempts (id,knowledge_point_code,activity_id,submission_md,code,execution_output,status,created_at,updated_at) VALUES (?,'REACT-02',?,'历史页面答卷','原代码','原输出','DRAFT','old','old')").run(id,activity);
  66 |     db.prepare("INSERT INTO assessment_sessions (id,knowledge_point_code,assessment_type,status,duration_minutes,created_at,updated_at) VALUES ('38107d0d-8a15-4f08-95ef-19144cdd8f11','REACT-02','FIRST','GRADED',30,'old','old')").run();
  67 |     db.prepare("INSERT INTO assessment_questions (id,session_id,question_type,dimension,question_content,max_score,order_index,created_at) VALUES ('react02-ui-q','38107d0d-8a15-4f08-95ef-19144cdd8f11','ESSAY','practice',?,20,0,'old')").run(JSON.stringify({question:'旧订单题目原文',sourceBasis:['旧依据']}));
  68 |   }finally{db.close();}
  69 |   await page.goto('/knowledge/REACT-02');await page.getByRole('button',{name:'在系统中开始并完成 →'}).click();
  70 |   for(const version of ['framework-foundation-legacy','framework-foundation-draft']) {
  71 |     await page.getByText(`历史练习 · ${version} · 只读证据`,{exact:true}).click();
  72 |     await expect(page.getByText('历史页面答卷',{exact:true}).last()).toBeVisible();
  73 |   }
  74 |   await page.screenshot({path:join(evidence,'history-practice-narrow.png'),animations:'disabled'});
  75 |   await page.goto('/assessment/38107d0d-8a15-4f08-95ef-19144cdd8f11');
  76 |   await expect(page.getByText(/历史依据限制：此挑战/)).toBeVisible();await expect(page.getByText('旧订单题目原文',{exact:true})).toBeVisible();
  77 |   await page.screenshot({path:join(evidence,'history-challenge-narrow.png'),animations:'disabled'});
  78 |   await writeFile(join(evidence,'pages.json'),JSON.stringify({time:new Date().toISOString(),browser:browser.version(),viewports:[{width:1440,height:1000},{width:390,height:844}],baseURL:'http://127.0.0.1:42731',paths:['/knowledge/REACT-01','/knowledge/REACT-02',href,`/assessment/${id}`,'/assessment/38107d0d-8a15-4f08-95ef-19144cdd8f11'],before,after,readingBefore:initial,checks:['承接链接','小节不增加进度','目录键盘焦点','代码复制和横滚','无页面溢出','链接跳转','独立草稿保存','学习状态不变','真实无配置预检','API无模型创建','历史两版草稿与旧挑战']},null,2));
  79 | });
  80 | 
```