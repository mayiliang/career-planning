# React 知识点讲义

## REACT-02 组件边界、数据流与组合

资料列表左边有搜索框，中间有条目，右边有详情。把它们拆成三个文件很容易，难的是回答：搜索词放在哪里？点击条目后谁改变选择？详情里的草稿应不应该跟列表同时更新？

这一篇先把一个小型资料工作台完整写出来，再沿数据的来去理解组件边界。目标不是尽量增加组件数量，而是让每份数据、每个用户动作和每块可替换内容都有清楚的去处。

### 学习前先确认

- 直接前置：[REACT-01 渲染、组件纯度与状态快照](../chinese-guides/react-01-render-purity-state-snapshot.md#react-01)。其中的快照、更新队列与组件身份会继续用到。

必读范围包括工作台、props 与意图回调、状态提升、children、稳定身份，以及下文订单首考与双面板复测。render prop 和异步保存是延伸阅读，不计入首考，也不要求先学 REACT-03/04 或 JS-05。新增订单章节不撤销已有阅读进度，可按目录补读。

除明确标为替换补丁的代码外，每段 TSX 都是独立示例，可替换已有 React + TypeScript 项目的 `App.tsx`；所需组件、数据和导入均在同一段中。实际工程可以再按名字拆文件。先读完整的数据流，再拆文件，更容易看懂边界。

### 先为工作台里的数据找主人

先约定产品行为：搜索只改变列表范围，不清空已经选中的资料；选中项即使暂时被筛掉，右侧仍能查看。这个决定要写在设计里，不能让某个 Effect 偶然决定。

| 数据或动作 | 谁拥有 | 为什么 |
| --- | --- | --- |
| 关键词 | 工作台 | 搜索框要修改，列表要读取 |
| 选中资料 ID | 工作台 | 列表发起选择，详情显示同一选择 |
| 筛选后的列表 | 不另存 state | 根据原列表和关键词计算 |
| 详情里的临时草稿 | 编辑器，或需要保留草稿的上层 | 看是否要跨资料切换保留 |
| 每行按钮的 DOM 事件 | 行组件内部 | 父层只需要知道用户选了哪个 ID |

这张表先回答所有权，再决定组件。页面上有几个矩形，不能直接告诉你状态应放在哪一层。两个相距很远的区域可能共享同一事实；紧挨着的两个按钮也可能属于不同任务。

### 用完整组件追踪数据下行与意图上行

运行这个工作台，选择“状态快照”，再搜索“表单”。列表只留下表单，详情仍显示状态快照；清空搜索后，原选择重新出现在列表中。

```tsx example=react02-workspace
import { useId, useState } from 'react';

type Lesson = Readonly<{ id: string; title: string; minutes: number }>;
const lessons: readonly Lesson[] = [
  { id: 'form', title: 'HTML 表单', minutes: 25 },
  { id: 'snapshot', title: '状态快照', minutes: 30 },
];
function SearchBox({ value, onChange }: {
  value: string;
  onChange: (next: string) => void;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id}>关键词</label>
      <input id={id} value={value} onChange={event => onChange(event.target.value)} />
    </div>
  );
}
function LessonList({ items, selectedId, onSelect }: {
  items: readonly Lesson[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  if (items.length === 0) return <p>没有匹配的资料。</p>;
  return <ul>{items.map(item => (
    <li key={item.id}>
      <button type="button" aria-pressed={selectedId === item.id} onClick={() => onSelect(item.id)}>
        {item.title}
      </button>
    </li>
  ))}</ul>;
}
function LessonDetails({ lesson }: { lesson: Lesson | null }) {
  return lesson
    ? <section><h2>{lesson.title}</h2><p>预计 {lesson.minutes} 分钟</p></section>
    : <p>请先选择一份资料。</p>;
}
export default function App() {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const visible = lessons.filter(item => item.title.includes(query.trim()));
  const selected = lessons.find(item => item.id === selectedId) ?? null;
  return (
    <main>
      <h1>资料工作台</h1>
      <SearchBox value={query} onChange={setQuery} />
      <LessonList items={visible} selectedId={selectedId} onSelect={setSelectedId} />
      <LessonDetails lesson={selected} />
    </main>
  );
}
```

先沿搜索走一遍：父层把 query 传给 SearchBox；输入时子层读取文本，调用 onChange；父层更新 query；下一次 render 重新算 visible，再把结果传给列表。

再沿选择走一遍：行按钮调用 onSelect 并传 ID；父层更新 selectedId；详情从完整集合查找该 ID。注意查找的不是 visible，所以筛选不会让当前详情凭空消失。换成从 visible 查找，产品行为就变了，不是无关紧要的实现细节。

这种“父层给数据，子层报告意图”的组织方式叫**单向数据流（one-way data flow）**。回调向上调用并没有把数据流变成混乱的双向修改：改变权威状态的地方仍是父层，新的结果再以 props 向下传递。

### props 表达组件需要什么而不是允许改什么

`LessonList` 只需要条目、当前选择和选择回调，不需要知道路由、请求地址、用户的全部偏好。`LessonDetails` 只需要一份可显示的数据，不必通过全局单例偷偷找当前选择。

**props** 可以是对象、数组、函数或 JSX，不限于字符串。它们是子组件当前收到的输入，不能靠修改 `items[0].title` 来通知父组件。TypeScript 的 readonly 能发现部分不当写法，但不会在运行时冻结数据，嵌套对象也需要相应约定。

如果子层确实需要编辑，传出“新标题”或“待保存草稿”，由拥有者决定如何更新。这样父层还能检查标题长度、记录修改或拒绝操作，而不是在事后才发现自己的对象已经变了。

也不必把对象每个字段都拆成单独 prop。需要一个完整的资料摘要时，`lesson: LessonSummary` 往往更清楚；只负责标题排版的组件，用 `title: string` 就够了。最小输入指的是符合职责的稳定形状，不是字符数量最少。

### 用事件名称说明业务意图

`onClick` 说明一个底层事件，`onSelect` 说明用户想选中资料。父层不必知道这个意图来自鼠标、Enter 还是某个菜单。同样，`onCancel`、`onRename`、`onSubmitDraft` 通常比 `onButtonTwoClick` 更稳定。

回调参数应足够完成任务，但不携带无关内部信息。选择只需 ID；提交需要经过明确约定的草稿。没有必要把整个 DOM Event 存入父层 state，更不应把子组件内部可写状态对象直接暴露出去。

需要注意“命名”与“浏览器协议”是两层事情。组件的 `onSubmitDraft` 只是你定义的函数 prop；真正的 HTML form 仍需要处理 submit、原生校验和默认导航。参见 [WEB-01 的标签与提交](../chinese-guides/web-01-html-semantics-forms-accessibility.md#用一个完整表单看清标签与提交)。

### 多个消费者共享状态时才向上提升

若两个折叠面板要求“同时只能展开一个”，每个面板各存一个 open 布尔值就难以协调。共同父层保存 activeId，面板只接收当前是否展开，就能让这个要求直接成立：

```tsx example=react02-accordion
import { useId, useState, type ReactNode } from 'react';

function Section({ title, open, onToggle, children }: {
  title: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const contentId = useId();
  return (
    <section>
      <h2><button type="button" aria-expanded={open} aria-controls={contentId} onClick={onToggle}>{title}</button></h2>
      <div id={contentId} hidden={!open}>{children}</div>
    </section>
  );
}
export default function App() {
  const [activeId, setActiveId] = useState<string | null>('goals');
  function toggle(id: string) {
    setActiveId(previous => previous === id ? null : id);
  }
  return (
    <main>
      <h1>阅读提示</h1>
      <Section title="学习目标" open={activeId === 'goals'} onToggle={() => toggle('goals')}>解释数据由谁修改。</Section>
      <Section title="阅读建议" open={activeId === 'tips'} onToggle={() => toggle('tips')}>先运行例子，再看规则。</Section>
    </main>
  );
}
```

先点“阅读建议”，目标内容隐藏；再点一次，两个都关闭。没有“同时 true”的组合需要额外补救。这里的 hidden 保留内容节点；如果内容有局部状态，也会继续存在。

把需要共享的状态移到最近共同父层，叫**状态提升（lifting state up）**。它不要求把所有输入都搬到应用根部。仅某个编辑器使用的草稿，可以仍留在编辑器；只有需要跨编辑器协调或跨页面保留时，再提升到能承担这项责任的位置。

### children 让容器不必了解所有业务字段

资料面板可能放正文、统计或帮助信息。容器只负责标题、边框和操作区，不应该为了每种内容都新增一个布尔开关。

```tsx example=react02-composition
import { useId, useState, type ReactNode } from 'react';

function Panel({ title, actions, children }: {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId}>
      <header><h2 id={titleId}>{title}</h2>{actions}</header>
      <div>{children}</div>
    </section>
  );
}
export default function App() {
  const [completed, setCompleted] = useState(false);
  return (
    <main>
      <h1>我的阅读区</h1>
      <Panel title="当前资料" actions={<button type="button" onClick={() => setCompleted(value => !value)}>切换完成状态</button>}>
        <p>组件边界：{completed ? '已完成' : '学习中'}</p>
      </Panel>
      <Panel title="阅读建议"><p>每次追踪一份数据的来去。</p></Panel>
    </main>
  );
}
```

Panel 不需要知道 completed，它只显示传入内容。状态属于 App，创建 children 和 actions 的表达式也位于 App。点按钮时，两种不同用途的 Panel 可以共用同一种结构。

这叫**组合（composition）**：通过明确的内容位置拼装组件，而不是让容器猜内容属于哪种业务。普通 children 是默认内容，actions 这样的 ReactNode prop 是一个命名位置。

示例用 useId 给每个面板建立独立的标题关联，避免重复 `id="panel-title"`。useId 适合可访问性关联，不应用作列表数据的 key。列表 key 应来自记录自身的稳定 ID。

组合也能减少无意义转发。例如布局层只需接收一个已经配置好的编辑器节点，就不用了解编辑器的每个字段。但真正负责决策的父组件仍需要知道它传入了什么，不能用组合隐藏本来应该清楚的业务关系。

### 内容需要子层数据时再用 render prop

本节为延伸阅读，不计入本点考核。

如果容器内部算出了阅读进度，调用者想决定显示百分比还是文字，可以让 children 成为函数：

```tsx example=react02-render-prop
import { useState, type ReactNode } from 'react';

function Progress({ total, children }: {
  total: number;
  children: (progress: { completed: number; remaining: number }) => ReactNode;
}) {
  const [completed, setCompleted] = useState(0);
  const current = Math.min(completed, total);
  return (
    <section>
      {children({ completed: current, remaining: total - current })}
      <button type="button" disabled={current >= total} onClick={() => setCompleted(value => Math.min(value + 1, total))}>完成一篇</button>
    </section>
  );
}
export default function App() {
  return (
    <main>
      <h1>阅读进度</h1>
      <Progress total={3}>
        {({ completed, remaining }) => <p>已完成 {completed} 篇，还剩 {remaining} 篇</p>}
      </Progress>
    </main>
  );
}
```

这个例子约定 total 是非负整数。连续完成三篇，文本依次变化，最后按钮禁用。Progress 拥有计数和推进规则，App 决定怎样描述这些数字。

函数形式的内容入口常叫 **render prop**。它在渲染期间调用，函数内同样应该保持纯计算，也不要在里面调用 Hook。需要更多状态时，把内容提取为真正的组件；需要复用不带 UI 的有状态逻辑，后续再学习自定义 Hook。

这与 [Vue 的作用域插槽](../chinese-guides/vue-04-typed-components-slots-model-teleport.md#作用域插槽把子层数据交给父层排版)可以对照：容器提供数据，调用者提供展示。先明确谁拥有哪部分，再选择语法。

### 列表重排时让草稿跟着资料走

列表 key 的意义最好通过一个会交换位置的例子观察。这里每行 DOM 自己保存尚未提交的输入文本，用来突出身份问题：

```tsx example=react02-list-identity
import { useState } from 'react';

type Lesson = { id: string; title: string };
const initial: Lesson[] = [
  { id: 'form', title: 'HTML 表单' },
  { id: 'snapshot', title: '状态快照' },
];
function Row({ lesson }: { lesson: Lesson }) {
  return <li><label>{lesson.title} 的备注 <input defaultValue="" /></label></li>;
}
export default function App() {
  const [items, setItems] = useState(initial);
  return (
    <main>
      <h1>资料备注</h1>
      <button type="button" onClick={() => setItems(previous => [...previous].reverse())}>反转顺序</button>
      <ul>{items.map(item => <Row key={item.id} lesson={item} />)}</ul>
    </main>
  );
}
```

在 HTML 表单那一行输入“周末复习”，反转后，它应仍属于 HTML 表单。key 让 React 把已有节点和状态匹配到同一记录，而不是把“第一行的位置”当成身份。

可以对照改成索引 key：资料顺序变了，原位置保留的输入却可能被贴到另一条资料旁。这不是 input 的 bug，而是你告诉 React 按另一种身份复用节点。随机 key 又会在每次渲染时制造新身份，使草稿和焦点更容易丢失。

key 只在同一组兄弟中区分身份，也不会自动作为普通 prop 交给 Row。若 Row 需要 ID，仍应显式传 lesson.id。更完整的状态保留规则参见 [REACT-01 的组件身份](../chinese-guides/react-01-render-purity-state-snapshot.md#组件身份决定草稿保留还是重置)。

### 订单筛选采用另一项业务约定

资料工作台适合“浏览列表和查看详情互不打断”；下面的订单任务要求“只能编辑当前可见的订单”。两者都是产品决定，React 不替你选择。不能把工作台从全集查详情的写法直接搬进订单编辑器。

固定夹具版本为 `react02-orders-v1`，考核合同为 `framework-foundation-v1`。复用 [REACT-01 的固定工程](../chinese-guides/react-01-render-purity-state-snapshot.md#建立可复现的练习工程)，替换 `src/App.tsx`，运行 `npm run typecheck`、`npm run build`、`npm run dev`。无网络请求或额外依赖。

| 输入或动作 | 固定合同 |
| --- | --- |
| 全集与初始选择 | A={id:1,title:'A 订单'}，B={id:2,title:'B 订单'}，selectedId=1 |
| 筛选 | title.includes(query.trim())；输入 B 只显示 B |
| 初始草稿 | drafts[1]='A 草稿'，drafts[2]='B 草稿'，按 ID 归父层保存 |
| 筛掉 A | 关闭 A 编辑器，选择变成 null，不自动选 B |
| 清空筛选 | 不恢复已关闭的选择；显式重选 A 才显示 A，仍保留 A 的草稿 |
| 保存 | 同步追加 {id,title} 到 saved；不修改原订单标题或筛选依据 |
| 无效提交 | ID 必须同时属于当前选择和当前可见集合，否则 saved 不变 |

父层 App 同时拥有 query、selectedId、drafts 和 saved，因为筛选、编辑和保存需要协调同一事实。visible 不另存 state，每次计算。这里保留草稿是明确业务要求，不是 key 偶然留下的局部值。

### 运行单选订单的完整工程

```tsx example=react02-orders-single file=src/App.tsx
import { useState, type ReactNode } from 'react';

type Order = { id: number; title: string };
type Payload = { id: number; title: string };
type State = {
  query: string;
  selectedId: number | null;
  drafts: Record<number, string>;
  saved: Payload[];
};
const orders: Order[] = [{ id: 1, title: 'A 订单' }, { id: 2, title: 'B 订单' }];
const initial: State = { query: '', selectedId: 1,
  drafts: { 1: 'A 草稿', 2: 'B 草稿' }, saved: [] };
function visibleOrders(query: string) {
  return orders.filter(order => order.title.includes(query.trim()));
}
function editableOrders(state: State) {
  return visibleOrders(state.query);
}
function filterOrders(previous: State, query: string): State {
  const next = { ...previous, query };
  return { ...next, selectedId: editableOrders(next).some(order => order.id === next.selectedId)
    ? next.selectedId : null };
}
function saveOrder(previous: State, payload: Payload): State {
  if (previous.selectedId !== payload.id ||
      !editableOrders(previous).some(order => order.id === payload.id)) return previous;
  return { ...previous, saved: [...previous.saved, { ...payload }] };
}
function Panel({ title, children }: { title: string; children: ReactNode }) {
  return <section aria-label={title}><h2>{title}</h2>{children}</section>;
}
function OrderList({ items, onSelect }: { items: Order[]; onSelect: (id: number) => void }) {
  return <ul>{items.map(order => <li key={order.id}>
    <button onClick={() => onSelect(order.id)}>选择 {order.title}</button>
  </li>)}</ul>;
}
function Editor({ order, draft, onDraft, onSave, onCapture }: {
  order: Order; draft: string;
  onDraft: (id: number, value: string) => void;
  onSave: (payload: Payload) => void;
  onCapture: (submit: () => void) => void;
}) {
  const submit = () => onSave({ id: order.id, title: draft });
  return <form onSubmit={event => { event.preventDefault(); submit(); }}>
    <label>{order.title} 草稿<input value={draft}
      onChange={event => onDraft(order.id, event.target.value)} /></label>
    <button type="submit">保存 {order.title}</button>
    <button type="button" onClick={() => onCapture(submit)}>保留 {order.title} 提交入口</button>
  </form>;
}
export default function App() {
  const [state, setState] = useState<State>(initial);
  const [held, setHeld] = useState<(() => void) | null>(null);
  const selected = editableOrders(state).find(order => order.id === state.selectedId);
  function select(id: number) {
    setState(previous => visibleOrders(previous.query).some(order => order.id === id)
      ? { ...previous, selectedId: id } : previous);
  }
  function changeDraft(id: number, value: string) {
    setState(previous => ({ ...previous, drafts: { ...previous.drafts, [id]: value } }));
  }
  function save(payload: Payload) {
    setState(previous => saveOrder(previous, payload));
  }
  return <main><h1>可见订单编辑器</h1>
    <label>筛选订单<input value={state.query}
      onChange={event => { const query = event.target.value;
        setState(previous => filterOrders(previous, query)); }} /></label>
    <OrderList items={visibleOrders(state.query)} onSelect={select} />
    <Panel title="编辑区">{selected ? <Editor key={selected.id} order={selected}
      draft={state.drafts[selected.id]} onDraft={changeDraft} onSave={save}
      onCapture={submit => setHeld(() => submit)} /> : <p>未选择订单</p>}</Panel>
    <button disabled={!held} onClick={() => held?.()}>调用保留的提交入口</button>
    <pre aria-label="保存日志">{JSON.stringify(state.saved)}</pre>
  </main>;
}
```

组件树是 App → OrderList，以及 App → Panel → Editor。筛选框和日志属于 App。Panel 仅接收 title 与 children，不知道订单 ID；Editor 接收 order、draft 和三个意图回调。onDraft(id,value) 报告输入，onSave({id,title}) 请求保存，onCapture(submit) 仅供本例保留提交入口。OrderList 只接收 items 和 onSelect(id)，不能修改父层数组。

从输入走一遍：输入 B → 父层的 filterOrders 用新 query 计算可见集合 → 清除失效 selectedId → 列表只含 B、编辑区为空。再显式选择 B → Editor 收到 B 及其草稿 → 输入“B 已改” → 保存载荷为 {id:2,title:'B 已改'} → 日志为 [{"id":2,"title":"B 已改"}]。Panel 的 children 只是插入已经配置的 Editor，不接管状态。

Record<number,string> 表示按数字 ID 查字符串；`[id]: value` 在对象副本中替换指定键。两个展开运算分别复制父状态和草稿表，避免修改前一次输入。可选调用 `held?.()` 只在有函数时执行。这里的类型只描述形状，运行时有效性仍靠 saveOrder 检查。

### 旧提交入口也必须经过当前状态

初始输入“A 未保存”，点“保留 A 订单 提交入口”，再输入筛选 B。等页面显示“未选择订单”后，点“调用保留的提交入口”。预期日志仍为 []。这确实执行了筛选前创建的 submit，不是因为按钮消失而没有调用。再清空筛选，仍不恢复选择；显式选择 A 后应看到“A 未保存”。

REACT-01 已说明回调保留创建时快照。这里 submit 保留旧 order、draft 和 save；如果 save 直接拿外层 state 判定，就仍可能保存 A。`setState(previous => saveOrder(previous,payload))` 把判定推迟到更新队列处理该意图时，previous 是此前更新产生的状态。过滤和保存共享一个父层状态，避免检查一份选择却写入另一份记录。

saveOrder 是纯函数：只返回新状态，不发请求、不写外部日志、不修改参数。saved 只是页面中的本地数据，不能把网络保存放进更新函数；React 开发模式可能再次调用更新函数检查纯度。函数返回 previous 表示拒绝这次操作。这个示例不处理远端权限、请求竞争或持久化，不能替代服务端授权。

held 是测试操作夹具：将函数存入 state 时用 `setHeld(() => submit)`，外层更新函数返回待存的函数；直接传 submit 会被当成更新函数执行。调用后不删除它，方便验证重复失效调用也不追加日志。捕获入口不计入业务组件必须提供的生产 API。

### 固定错误版本与三项候选证伪

错误版 `react02-orders-broken-v1` 从单选完整工程生成，只把 editableOrders 替换成下面这一个函数，其他行全部保留。这是可直接应用的唯一补丁，不要同时改 key 或移动 state。

```tsx example=react02-orders-broken
function editableOrders(_state: State) {
  return orders;
}
```

刷新错误版，输入“A 未保存”，保留 A 提交入口，输入 B。列表只有 B，编辑区仍是 A；调用保留入口后日志变成 [{"id":1,"title":"A 未保存"}]。故障是父层从全集计算可编辑对象，过滤、显示和保存因此都未按可见集合约束。修复只需恢复 editableOrders 的可见集合计算。

| 候选 | 源码与操作证据 | 判定 |
| --- | --- | --- |
| selectedId 放在编辑器内部 | 唯一 selectedId 在 App 的 state；Editor 没有选择 state，输入 B 后父层仍保留 1 | 证伪；移动不存在的局部选择无法修复 |
| 列表 key 复用 | OrderList 和 Editor 均用记录 ID；不重排，仅筛选 B 就复现错误；恢复 editableOrders 且不改 key 后通过 | 证伪；稳定 key 不能替代业务有效性检查 |
| 父层未按可见集合约束可编辑对象 | 列表用 visibleOrders，而 editableOrders 返回全集；同一查询下二者不一致 | 指定根因；把“未向下传递筛选结果”具体化为此函数 |

另做前文“列表重排时让草稿跟着资料走”：给 HTML 表单写备注，反转后仍归该 ID；仅把 key 改为索引后备注转到另一行。这是独立身份反例，不是订单失败的根因。交付报告分别记录两个实验。

### 双面板复测只改变打开数量

复测 `react02-orders-multi-v1` 在正确单选工程上应用以下四处替换；共享订单、过滤谓词、草稿表、子组件、保存载荷和捕获协议全部不变。不要在错误版上应用。这个补丁完整列出所有受影响代码，没有省略额外依赖。

1. State 中 `selectedId: number | null;` 改为 `openIds: number[];`，initial 中 `selectedId: 1` 改为 `openIds: [1, 2]`。
2. 完整替换 filterOrders 与 saveOrder：

```tsx example=react02-orders-multi-functions
function filterOrders(previous: State, query: string): State {
  const next = { ...previous, query };
  return { ...next, openIds: next.openIds.filter(id =>
    editableOrders(next).some(order => order.id === id)) };
}
function saveOrder(previous: State, payload: Payload): State {
  if (!previous.openIds.includes(payload.id) ||
      !editableOrders(previous).some(order => order.id === payload.id)) return previous;
  return { ...previous, saved: [...previous.saved, { ...payload }] };
}
```

3. App 中 selected 定义及 select 函数完整替换为：

```tsx example=react02-orders-multi-selection
  const selected = editableOrders(state).filter(order => state.openIds.includes(order.id));
  function select(id: number) {
    setState(previous => visibleOrders(previous.query).some(order => order.id === id)
      ? { ...previous, openIds: previous.openIds.includes(id)
        ? previous.openIds : [...previous.openIds, id] } : previous);
  }
```

4. 完整替换 App 中的 Panel 元素，其余 JSX 不变：

```tsx example=react02-orders-multi-panel
    <Panel title="编辑区">{selected.length ? selected.map(order => <Editor key={order.id} order={order}
      draft={state.drafts[order.id]} onDraft={changeDraft} onSave={save}
      onCapture={submit => setHeld(() => submit)} />) : <p>未选择订单</p>}</Panel>
```

初始同时出现 A/B，先把 B 改为“B 未保存”，保留 A 提交入口，再筛选 B。A 关闭而 B 草稿仍为“B 未保存”；调用旧 A 入口不追加日志；保存 B 得到 [{"id":2,"title":"B 未保存"}]。清空筛选后仍只打开 B，显式选择 A 才重新打开 A，两个草稿按 ID 保留。组件树只是 Panel 下由一个 Editor 变成两个，不需要新全局状态或 Effect。

### 订单合同的交付与回归清单

首考交付组件树、每个 props/回调的数据形状、children 组合实现和以下操作记录。记录固定输入、预期、实际、断言及截图或日志，不以关键字出现、文件数或固定 render 次数判正确。

- 筛选：A 初选，输入 B 后只有 B 行且无编辑器；清空不会自动恢复 A。
- 切换：重新开始，显式选 B，不带入 A 草稿；重选 A 保留按 ID 存储的草稿。
- 保存：选 B、改标题、保存，日志载荷与 ID 精确相等；保存不改变筛选依据。
- 失效提交：按上述保留协议，在筛选提交完成后调用旧 A 入口，日志不变。额外用仅隐藏编辑器却删除 saveOrder 有效性检查的错误实现对照，必须被同一日志断言拒绝。
- 受限排错：错误版稳定复现 A 被保存；提供两个候选的证伪与单函数修复，重跑筛选、切换、保存及旧入口操作。
- 稳定身份：备注重排的正确 key 与索引 key 对照，不与可见订单规则混为一谈。
- 复测：仅应用双面板补丁，验证 A 关闭、B 草稿保留、B 可保存、旧 A 不可保存，给出新树和 props 流向。

### 异步回调要说明何时才算完成

本节为异步延伸阅读，建议在 JS-05 后再做，不计入本点考核。订单必考只做同步的本地状态更新。

子组件需要显示保存中和失败原因时，父层必须给它一个可以等待的结果。下面约定：Promise 完成代表保存成功，拒绝代表失败；失败时保留输入。示例只模拟本地保存。

```tsx example=react02-async-contract
import { useId, useState, type FormEvent } from 'react';

function RenameForm({ onSave }: { onSave: (title: string) => Promise<void> }) {
  const id = useId();
  const [title, setTitle] = useState('组件边界');
  const [status, setStatus] = useState<'editing' | 'saving' | 'error' | 'saved'>('editing');
  const [message, setMessage] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === 'saving') return;
    setStatus('saving');
    setMessage('');
    try {
      await onSave(title.trim());
      setStatus('saved');
      setMessage('已保存');
    } catch (error) {
      setStatus('error');
      setMessage(error instanceof Error ? error.message : '保存失败，请重试');
    }
  }
  return (
    <form onSubmit={submit}>
      <label htmlFor={id}>资料标题</label>
      <input id={id} required value={title} disabled={status === 'saving'} onChange={event => {
        setTitle(event.target.value); setStatus('editing'); setMessage('');
      }} />
      <button type="submit" disabled={status === 'saving'}>{status === 'saving' ? '保存中' : '保存标题'}</button>
      <p role="status">{message}</p>
    </form>
  );
}
export default function App() {
  const [saved, setSaved] = useState('尚未保存');
  async function save(title: string) {
    await new Promise<void>(resolve => setTimeout(resolve, 200));
    if (title.length < 2) throw new Error('标题至少需要两个字符');
    setSaved(title);
  }
  return <main><h1>修改资料标题</h1><RenameForm onSave={save} /><p>已保存标题：{saved}</p></main>;
}
```

输入一个字符再保存，会得到错误且文本仍在；改成“组件协作”再保存，父层的已保存标题改变。等待期间禁用输入和按钮，避免这个简化场景里草稿在提交途中又发生变化。

父层若启动异步请求却忘了 return 或 await，子层就会过早以为完成。类型写成 Promise 有助于发现签名问题，实际实现也要遵守等待关系。这个基础来自 [JS-05 的异步等待边界](../chinese-guides/js-05-promise-errors-async-control-flow.md#调用方等待的究竟是哪一件事)。跨实体切换、取消与并发保存则需要额外身份判断，不能仅凭 saving 就推断所有异步都安全。

### 空态错误和只读模式也属于组件的输入

只有成功数据时才知道怎样渲染的组件，通常会让调用者在每个角落补条件。先确定加载中、无结果、失败、只读时分别由谁提供内容和动作，再决定 API。

互斥模式可以用判别联合表达，参见 [TS-02 的判别联合](../chinese-guides/ts-02-unions-narrowing-never-exhaustiveness.md#判别联合把一个状态和它需要的数据放在一起)。例如编辑模式要求 onSave，只读模式不提供保存操作，比 editable、hideActions、disabled 等一组可能互相冲突的布尔值更容易理解。

但也不必把请求状态全部塞进最底层行组件。父层可以负责加载或错误分支，列表专心显示已经可用的数据；也可以用前面的组合容器统一状态区域。区别在于调用者是否仍能明确控制恢复路径。

隐藏按钮只是呈现层的权限体验，实际写入仍由可信服务端授权。组件不能因为没有显示“删除”就声称数据无法被删除。

### 拆分的价值是减少隐含关系

判断边界是否合适，可以尝试只拿组件公开的 props、回调和内容位置，解释它的行为。如果还必须知道某个路由全局变量、某个兄弟组件的私有 ref 或某段隐藏 Effect，说明依赖尚未表达完整。

组件拆小不保证不再渲染。父层变化仍可能让子组件重新计算；不要为避免一次便宜的 render 把每个标签单独包装。把临时输入放在合理的拥有者，减少冗余数据，再在确有成本时研究性能，比一开始到处 memo 更有效。

错误边界和 Suspense 也应服务于可独立恢复的用户任务，而不是每个小块都套一个 fallback。普通 Error Boundary 不会自动捕获事件处理器里的所有异步失败，保存错误仍要在相应流程处理。后续异步边界资料会展开这一点。

当公共组件被多个页面使用时，事件参数、回调完成时机、默认值、属性落点和可访问名称都是调用者依赖的行为。改了它们，应同步修改代表性用法与说明。这里的必要核对是“输入什么、操作什么、得到什么”，不是固定内部 Hook 次数或文件层级。

### 参考与延伸阅读

- [React：Passing Props to a Component](https://react.dev/learn/passing-props-to-a-component)：查 props、默认值与 children。
- [React：Sharing State Between Components](https://react.dev/learn/sharing-state-between-components)：查共同拥有者和受控组件。
- [React：Rendering Lists](https://react.dev/learn/rendering-lists)：查列表 key 与稳定身份。
- [React：useId](https://react.dev/reference/react/useId)：查可访问性 ID 与列表 key 的不同用途。
- [React：Thinking in React](https://react.dev/learn/thinking-in-react)：继续练习从数据、状态与组件关系构建页面。
