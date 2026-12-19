# Vue 知识点讲义

## VUE-04 类型化组件接口、Slots、v-model 与 Teleport

一个标题输入框从页面里提取成组件后，问题会突然变多：当前值由谁保存？修改后怎么通知父层？id 和错误描述应该落到外层 div，还是实际 input？如果把弹窗传送到 body，原来的组件关系还在吗？

本篇用资料行、带标签的输入框、可定制列表和原生弹窗，逐步建立组件的公开接口。每一步都从调用者怎样使用开始，让类型、事件和最终 DOM 对应起来。

### 学习前先确认

- 直接前置：[VUE-03 模板语法、指令、事件与表单](../chinese-guides/vue-03-template-directives-events-forms.md#vue-03)。它继续链接响应式、HTML 与 TypeScript 基础。

示例使用 Vue 3.5 及之后的组合式 API；defineModel 自 Vue 3.4 起可用，useId 和响应式 props 解构涉及 Vue 3.5。每组文件独立：把同组命名组件放在 src，配套 App.vue 负责调用；不要把不同组的 App.vue 合并成一份。

### 先把输入和修改意图写成一对

资料行接收资料与当前是否选中，点击后只报告选择 ID。先创建 `src/LessonRow.vue`：

```vue example=vue04-props-row runtime=project file=src/LessonRow.vue
<script setup lang="ts">
type Lesson = Readonly<{ id: string; title: string }>;
withDefaults(defineProps<{ lesson: Lesson; selected?: boolean }>(), { selected: false });
const emit = defineEmits<{ select: [id: string] }>();
</script>
<template>
  <button type="button" :aria-pressed="selected" @click="emit('select', lesson.id)">
    {{ lesson.title }}{{ selected ? '（已选择）' : '' }}
  </button>
</template>
```

配套 `src/App.vue`：

```vue example=vue04-props-app runtime=project file=src/App.vue
<script setup lang="ts">
import { ref } from 'vue';
import LessonRow from './LessonRow.vue';
const lessons = [
  { id: 'form', title: 'HTML 表单' },
  { id: 'component', title: '组件协作' },
];
const selectedId = ref<string | null>(null);
function select(id: string) { selectedId.value = id; }
</script>
<template>
  <main>
    <h1>选择阅读资料</h1>
    <ul>
      <li v-for="lesson in lessons" :key="lesson.id">
        <LessonRow :lesson="lesson" :selected="selectedId === lesson.id" @select="select" />
      </li>
    </ul>
    <p>当前 ID：{{ selectedId ?? '未选择' }}</p>
  </main>
</template>
```

点击组件协作，父层 selectedId 变成 component，再把新的 selected 下传。子组件没有修改 lesson，也不偷偷保存第二份全局选择。

**属性输入（property input）**通常直接称 props，说明子组件当前需要什么；**组件事件（component event）**说明子层提出什么意图。defineProps、defineEmits 和 withDefaults 是编译器理解的写法，不需要从 Vue 导入这些宏。

默认 selected=false 表示调用者省略该值时如何显示，不是“子层永久拥有 selected”。以后父层传入 true，子层仍应按新输入渲染。

### 类型能说明允许的调用不能代替运行时解析

事件类型 `select: [id: string]` 可以让编辑器检查事件名、参数数量和类型。错写事件名或传数字，会在合适的 Vue 类型检查中暴露。组件调用处漏掉必填 prop，也应得到诊断。

但来自网络或未参与类型检查的 JavaScript 仍可能传入错误值。类型宏生成的部分运行时 prop 信息，不能替代完整业务校验；开发警告也不等于自动拒绝操作。外部资料应先经过 [TS-01 的解析边界](../chinese-guides/ts-01-type-system-structural-strict-mode.md#外部数据经过检查后再进入业务代码)，再成为可信组件输入。

props 的只读约定也不是深度冻结。对于对象和数组，子层仍可能沿嵌套引用修改父层数据，因此要约定从 emit 或模型更新进入拥有者。TypeScript 的 Readonly 同样主要约束对应层级的静态写法，复杂嵌套需要更明确的类型或接口。

为数组或对象 prop 提供 withDefaults 默认值时，通常使用工厂函数，让每个实例得到自己的默认对象。Vue 3.5 的响应式解构默认值又有编译器支持，不应把两种语法的规则混用。第一次设计组件，优先选择团队能一致理解的写法。

### emit 不会沿组件树自动冒泡也不能用来等待保存

如果页面包含 Panel，Panel 再包含 LessonRow，LessonRow 的 select 事件不会自动传给页面。Panel 需要显式监听并转发，或由更合适的父层直接协调。组件事件与原生 DOM 冒泡是两件事。

emits 声明还能帮助区分哪些监听器是组件公开事件，哪些属于可能透传到根元素的原生监听器。尤其把 click 声明为组件事件后，调用者的监听会面向你发出的组件事件；不要同时手动 emit 和无意透传同一监听，造成重复。

更容易忽略的是异步：`emit('save', draft)` 发送事件，并不会把父层异步处理器的 Promise 交回子层。因此 `await emit(...)` 不能代表等到了保存成功，父层稍后拒绝的 Promise 也不会因此自动进入子层 catch。

需要保存进度时，可由父层管理 saving/error 再传入；如果子层必须等待完成，则显式声明一个返回 Promise 的函数 prop，并明确约定成功与失败。下文用手动推进的保存演示父层如何通知结果。完整异步流程选读 [JS-05](../chinese-guides/js-05-promise-errors-async-control-flow.md#js-05)，跨框架选读 [React 的异步回调接口](../chinese-guides/react-02-component-boundaries-data-flow-composition.md#异步回调要说明何时才算完成)。

### 组件 v-model 让值与更新意图配对

原生 input 的 v-model 处理 DOM 值和事件；组件上的默认 v-model 通常对应 modelValue prop 与 update:modelValue 事件。defineModel 把这一对关系声明在一起。

创建 `src/TitleField.vue`：

```vue example=vue04-model-field runtime=project file=src/TitleField.vue
<script setup lang="ts">
import { useId } from 'vue';
defineProps<{ label: string }>();
const model = defineModel<string>({ required: true });
const id = useId();
</script>
<template>
  <div>
    <label :for="id">{{ label }}</label>
    <input :id="id" v-model="model">
  </div>
</template>
```

配套 `src/App.vue`：

```vue example=vue04-model-app runtime=project file=src/App.vue
<script setup lang="ts">
import { ref } from 'vue';
import TitleField from './TitleField.vue';
const title = ref('组件协作');
</script>
<template>
  <main>
    <h1>修改资料标题</h1>
    <TitleField v-model="title" label="资料标题" />
    <button type="button" @click="title = '恢复后的标题'">从父层重置</button>
    <p>父层当前值：{{ title }}</p>
  </main>
</template>
```

输入时父层文字同步变化；点击重置，输入框也显示新值。父层拥有权威 title，子层通过模型提出更新。**双向绑定协议（two-way binding protocol）**是这里的便利表达，不意味着父子各自可以保存一份互不相干的最终值。

不要在 TitleField 里另建 localTitle，再写两个 watch 相互复制。只有“尚未提交的草稿”和“已确认值”确实允许不同时，才应保存两份并明确命名。

也要注意默认值：若子层 defineModel 默认 1，而父层绑定的 ref 仍是 undefined，可能出现子层显示 1、父层仍未获得值的不同步。默认值不是一次自动向父层提交。像例子一样由父层初始化，并声明模型必填，通常更清楚。

### 多个模型适合真正独立的连续值

标题和备注允许分别编辑时，可以用具名模型。创建 `src/NoteFields.vue`：

```vue example=vue04-named-fields runtime=project file=src/NoteFields.vue
<script setup lang="ts">
import { useId } from 'vue';
const title = defineModel<string>('title', { required: true });
const note = defineModel<string>('note', { required: true });
const id = useId();
</script>
<template>
  <div>
    <label :for="`${id}-title`">标题</label>
    <input :id="`${id}-title`" v-model="title">
    <label :for="`${id}-note`">备注</label>
    <textarea :id="`${id}-note`" v-model="note"></textarea>
  </div>
</template>
```

配套 `src/App.vue`：

```vue example=vue04-named-app runtime=project file=src/App.vue
<script setup lang="ts">
import { ref } from 'vue';
import NoteFields from './NoteFields.vue';
const title = ref('表单');
const note = ref('周末复习');
</script>
<template>
  <main>
    <h1>资料备忘</h1>
    <NoteFields v-model:title="title" v-model:note="note" />
    <p>{{ title }} / {{ note }}</p>
  </main>
</template>
```

修改备注不会改标题。title 模型对应 title 与 update:title，note 模型有自己的一对关系。如果字段必须一起确认，例如日期范围的开始和结束，应在拥有者中校验整体，或提交一份完整草稿，不能靠两个模型默认获得原子业务操作。

自定义模型修饰符可通过 defineModel 返回的 modifiers 与 get/set 转换处理。但子组件收到 `.trim` 不表示它已经替你实现所有自定义转换；需要说明转换时机、空值与输入法行为。逐字符改写文本可能影响编辑体验，提交时归一化往往更适合保留草稿的表单。

### 普通插槽的内容仍属于父层作用域

容器只负责结构，调用者提供标题、正文和操作区。先创建 `src/ReadingPanel.vue`：

```vue example=vue04-slots-panel runtime=project file=src/ReadingPanel.vue
<script setup lang="ts">
import { useId } from 'vue';
const titleId = useId();
defineSlots<{
  title?: () => unknown;
  default?: () => unknown;
  actions?: () => unknown;
}>();
</script>
<template>
  <section :aria-labelledby="titleId">
    <header>
      <h2 :id="titleId"><slot name="title">资料面板</slot></h2>
      <slot name="actions"></slot>
    </header>
    <slot><p>暂无内容。</p></slot>
  </section>
</template>
```

配套 `src/App.vue`：

```vue example=vue04-slots-app runtime=project file=src/App.vue
<script setup lang="ts">
import { ref } from 'vue';
import ReadingPanel from './ReadingPanel.vue';
const completed = ref(false);
</script>
<template>
  <main>
    <h1>组合阅读面板</h1>
    <ReadingPanel>
      <template #title>组件接口</template>
      <template #actions><button type="button" @click="completed = !completed">切换完成状态</button></template>
      <p>{{ completed ? '已完成' : '学习中' }}</p>
    </ReadingPanel>
    <ReadingPanel />
  </main>
</template>
```

第一块由父层提供全部内容，第二块显示默认标题与占位文字。**插槽（slot）**为容器留下内容位置，`#actions` 是具名插槽的缩写。

插槽里的 completed 来自 App，不是 ReadingPanel。内容在父层作用域编写，并不会因为显示在子组件里就能直接读取子层私有变量。defineSlots 描述名称和参数形状，主要帮助类型工具理解调用关系；它不会在运行时强制所有调用者提供每一个插槽。

actions 按用途命名，比 right 更能容纳未来布局调整。容器仍负责标题关联和 DOM 顺序，插槽也不能自动保证调用者放入的内容有正确层级。选读 [React 的 children 组合](../chinese-guides/react-02-component-boundaries-data-flow-composition.md#children-让容器不必了解所有业务字段)，对照两种写法中的职责划分。

### 作用域插槽把子层数据交给父层排版

如果列表负责遍历、提供索引，父层负责每行怎样显示，需要从子层传出 slot props。创建 `src/LessonList.vue`：

```vue example=vue04-scoped-list runtime=project file=src/LessonList.vue
<script setup lang="ts">
type Lesson = Readonly<{ id: string; title: string; minutes: number }>;
defineProps<{ items: readonly Lesson[] }>();
defineSlots<{ default?: (props: { item: Lesson; index: number }) => unknown }>();
</script>
<template>
  <ul v-if="items.length">
    <li v-for="(item, index) in items" :key="item.id">
      <slot :item="item" :index="index">{{ item.title }}</slot>
    </li>
  </ul>
  <p v-else>暂无资料。</p>
</template>
```

配套 `src/App.vue`：

```vue example=vue04-scoped-app runtime=project file=src/App.vue
<script setup lang="ts">
import LessonList from './LessonList.vue';
const lessons = [
  { id: 'form', title: 'HTML 表单', minutes: 25 },
  { id: 'slots', title: '插槽', minutes: 30 },
];
</script>
<template>
  <main>
    <h1>按自己的方式显示资料</h1>
    <LessonList :items="lessons" v-slot="{ item, index }">
      <strong>{{ index + 1 }}. {{ item.title }}</strong> · {{ item.minutes }} 分钟
    </LessonList>
  </main>
</template>
```

列表显示两行带序号和用时的内容。子层通过 slot 的绑定提供 item 与 index，父层在 v-slot 中接收它们，再选择展示方式，这就是**作用域插槽（scoped slot）**。

slot props 是公开接口的一部分，不宜把整个内部 store、DOM 实例和可写响应式对象全部传出。这里只需要资料摘要与索引。若父层要修改条目，应经过明确动作；看到一个对象引用，不代表获得随意改它的所有权。

类型化 slot 可以帮助发现读取不存在字段等问题，但不能替你判断格式化是否符合产品要求。这个例子保留 fallback，所以调用者不提供默认插槽时仍能显示标题。

### 透传属性必须落到真正的控件

把 input 包在一个 div 里以后，调用者传入的 id、disabled、aria-describedby 不应全部落到 div。创建 `src/AccessibleField.vue`：

```vue example=vue04-attrs-field runtime=project file=src/AccessibleField.vue
<script setup lang="ts">
import type { InputHTMLAttributes } from 'vue';
defineOptions({ inheritAttrs: false });
interface FieldProps extends /* @vue-ignore */ Omit<InputHTMLAttributes, 'value'> {
  id: string;
  label: string;
}
defineProps<FieldProps>();
const model = defineModel<string>({ required: true });
</script>
<template>
  <div class="field">
    <label :for="id">{{ label }}</label>
    <input v-bind="$attrs" :id="id" v-model="model">
  </div>
</template>
```

配套 `src/App.vue`：

```vue example=vue04-attrs-app runtime=project file=src/App.vue
<script setup lang="ts">
import { ref } from 'vue';
import AccessibleField from './AccessibleField.vue';
const email = ref('');
const disabled = ref(false);
</script>
<template>
  <main>
    <h1>封装后仍能使用的表单控件</h1>
    <AccessibleField id="reader-email" v-model="email" label="提醒邮箱"
      type="email" name="email" autocomplete="email" aria-describedby="email-help" :disabled="disabled" />
    <p id="email-help">用于接收已订阅的提醒。</p>
    <label><input v-model="disabled" type="checkbox"> 暂停编辑</label>
  </main>
</template>
```

点击提醒邮箱的标签，焦点应落在真实 input；勾选暂停编辑，该 input 被禁用；描述关联也在 input 上。id 和 label 已声明为 props，其他透传属性经 `$attrs` 放到明确位置。

这里的类型接口继承原生 input 属性，让调用者能获得 type、name 等提示，并排除另一个 value 来源。`/* @vue-ignore */` 告诉 Vue 宏不要把继承来的整组原生属性生成运行时 props；TypeScript 仍能看到这些类型，它们在运行时仍按透传属性处理。这是编译器对接口继承的特定标记，不是用来忽略任意类型错误的注释。

单根组件默认会透传未声明的属性与监听器，class 和 style 还有相应合并规则。多根组件无法自动判断目标，更需要显式安排。不要把同一份 `$attrs` 同时展开到多个控件，否则可能出现重复 ID、重复事件或错误名称。

`$attrs` 总能反映最新透传值，但它不是供 watch 按普通响应式对象自动追踪的状态来源。需要依赖某个值进行计算时，通常应声明相应 prop。组件 API 要表达你真正关心的输入，不能全部藏进自由透传对象。

### Teleport 移动 DOM 不改变组件的归属

有的浮层放在带 overflow 的容器里会被裁切。**Teleport** 可以把一段内容渲染到另一个 DOM 位置，逻辑上仍属于原组件。理解它时，需要同时画出两种关系：

```text
组件关系：App → ReadingDialog → 插槽内容
DOM 关系：body → app 容器
             → dialog 元素
```

props、组件事件与 provide/inject 仍按 Vue 组件关系工作；CSS 祖先选择器、原生事件传播路径、焦点和 DOM 查询则受真实 DOM 位置影响。不要把原生点击冒泡和组件 emit 混在一起理解。

Teleport 目标通常需要在挂载时存在。Vue 3.5 的 defer 可以推迟到同一轮挂载更新中解析目标，但不是等待一个任意时间以后才出现的元素。多处内容传送到同一目标也需要各自稳定的身份和合理顺序。

### 用原生 dialog 补齐弹窗的进入和退出

下面把 Teleport、有限的实例方法与原生弹窗放在同一组完整例子里。创建 `src/ReadingDialog.vue`：

```vue example=vue04-dialog-panel runtime=project file=src/ReadingDialog.vue
<script setup lang="ts">
import { onBeforeUnmount, ref, useId } from 'vue';
defineProps<{ title: string }>();
const emit = defineEmits<{ closed: [reason: 'confirm' | 'cancel'] }>();
const element = ref<HTMLDialogElement | null>(null);
const titleId = useId();
let opener: HTMLElement | null = null;
function open() {
  if (!element.value || element.value.open) return;
  opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  element.value.returnValue = '';
  element.value.showModal();
}
function restoreFocus() {
  if (opener?.isConnected) opener.focus();
  opener = null;
}
function closed() {
  const reason = element.value?.returnValue === 'confirm' ? 'confirm' : 'cancel';
  restoreFocus();
  emit('closed', reason);
}
onBeforeUnmount(() => {
  if (element.value?.open) element.value.close();
  restoreFocus();
});
defineExpose({ open });
</script>
<template>
  <Teleport to="body">
    <dialog ref="element" :aria-labelledby="titleId" @close="closed">
      <h2 :id="titleId">{{ title }}</h2>
      <slot></slot>
      <form method="dialog">
        <button value="cancel" autofocus>取消</button>
        <button value="confirm">确认</button>
      </form>
    </dialog>
  </Teleport>
</template>
```

配套 `src/App.vue`：

```vue example=vue04-dialog-app runtime=project file=src/App.vue
<script setup lang="ts">
import { ref } from 'vue';
import ReadingDialog from './ReadingDialog.vue';
const dialog = ref<InstanceType<typeof ReadingDialog> | null>(null);
const result = ref('尚未操作');
function closed(reason: 'confirm' | 'cancel') {
  result.value = reason === 'confirm' ? '已确认' : '已取消';
}
</script>
<template>
  <main>
    <h1>阅读安排</h1>
    <button type="button" @click="dialog?.open()">确认安排</button>
    <ReadingDialog ref="dialog" title="确认本周学习安排" @closed="closed">
      <p>计划阅读组件接口和状态建模两篇资料。</p>
    </ReadingDialog>
    <p role="status">{{ result }}</p>
  </main>
</template>
```

打开后焦点先到取消；确认会显示已确认；再次打开并按 Escape，结果应变成已取消，焦点返回触发按钮。每次打开重置 returnValue，避免上次确认结果被下一次 Escape 误用。DOM 中 dialog 在 body 下，仍能向 App 发 closed 事件。

模板 ref 在挂载前可能为空，defineExpose 只公开 open，不允许父层任意操作全部内部状态。这里的命令式方法是对浏览器 dialog API 的有限封装，适合“现在打开”这件事。不要把所有组件数据流都改成从父层调用十几个私有方法。

原生 showModal 本来就会进入浏览器顶层，很多 dialog 场景并不必须使用 Teleport。本例将二者组合，是为了区分“放到哪里”和“怎样作为模态对话框工作”：Teleport 不提供模态、Escape 或焦点协议，原生 dialog 提供基础，组件补上名称、返回结果和焦点归还。

### 草稿保存与弹窗开关需要各自定义

如果在这个弹窗里加入可编辑设置，要先约定：打开时复制已保存值形成草稿，确认后提交，取消后丢弃。不要在输入过程中直接改父层已保存值，再期待关闭动作自动撤销。

复杂对象尤其要小心共享引用。例如复制一个 Date 引用后调用 setDate，可能连原值一起改变；对象草稿也不能只改嵌套属性而认为顶层 ref 已经隔离。可以采用独立的表单文本结构，或明确复制需要修改的路径。版本冲突选读 [React 的草稿与已保存数据](../chinese-guides/react-03-state-model-derived-controlled.md#草稿可以不同但保存前要核对基线)。

Teleport 也不隔离 CSS、脚本或权限。全局样式可以影响内容，祖先选择器可能因 DOM 位置变化失效；SSR 时还需要匹配的目标和注水结构。动态或异步组件同样要保持 prop、模型和插槽的接口，未知类型用允许的组件映射和明确占位，不能把任意外部字符串当组件实现。

### 选通信方式之前先说明责任

| 需要表达的事情 | 常用入口 | 谁仍然负责决策 |
| --- | --- | --- |
| 当前资料、只读状态 | props | 数据拥有者 |
| 选择、取消、确认 | emits | 监听并处理意图的父层 |
| 连续编辑一个父层值 | v-model | 父层保持权威值 |
| 把内容放入容器 | slot | 父层决定内容，容器决定结构 |
| 用子层数据定制内容 | scoped slot | 子层说明数据，父层负责排版 |
| 聚焦、打开原生弹窗 | 有限的 expose 方法 | 组件封装好 DOM 协议 |

如果接口需要解释大量隐藏前提，先缩小职责或明确所有权，再考虑更远层级的状态管理。后续 provide/inject、store 是解决特定共享范围的工具，不是缺少父子接口时的默认补丁。

核对组件时，从调用者角度检查真实结果：错误参数能否被类型工具发现，事件是否只发生一次，模型能否由父层重置，插槽数据是否符合声明，标签和焦点是否落在真实控件上。类型和实际交互相互补充，不能把宏写齐就当成公开接口已经可靠。

### 谁决定筛选结果

把 [VUE-01 的练习工程](../chinese-guides/vue-01-vite-sfc-project-structure.md#建立可复现的练习工程)复制一份。保留入口 main.ts 和配置，替换根目录 index.html 和 src/App.vue，在 src 新增 FilterBox.vue、ConfirmNote.vue 和下一节的 DateField.vue。五个文件齐全后运行 `npm run typecheck`、`npm run build` 和 `npm run dev`。每轮刷新从头开始。

先预测一次操作。初始 query 是“书”，page 为 1。按标题包含的原文筛选，保留源顺序，每页一项，所以先看到 a，再点下一页看到 b。再点一次请求第 3 页，父层拒绝，仍是 b。清空搜索允许查看全部三项，输入“图”只剩 c。每次接受查询都回到第一页，输入“!”则拒绝。无匹配时保留页码 1 并显示空提示。

```mermaid
flowchart LR
  A[输入框文本] -->|更新请求| B{父层校验}
  B -->|通过| C[写入 query 并重置页码]
  B -->|拒绝| D[保留上次确认值]
  C --> E[下传属性并计算结果]
  D --> E
  E --> F[显示与提交]
```

```html example=vue04-html runtime=project file=index.html
<!doctype html>
<html lang="zh-CN">
  <head><meta charset="UTF-8"><title>资料筛选</title></head>
  <body>
    <div id="app"></div>
    <div id="overlays"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

**先读 src/FilterBox.vue 的接口。** 写成 `v-model:query="query" v-model:page="page"` 时，相当于分别写 `:query="query" @update:query="query = $event"` 和 `:page="page" @update:page="page = $event"`。这里将两处赋值换成 request 和 turn，留出拒绝的机会。属性给出当前值，事件名里的 update 表示请求，发送时还不知道是否通过。

`{ id: string; minutes: number }` 描述一个对象的两个字段。`[value: number]` 是只有一个位置的元组，用在事件声明里表示恰好接收一个数字。`Readonly<T>` 中尖括号装入具体类型 T，得到字段只读的类型，`readonly Row[]` 还限制改动数组。它们都不会在浏览器里冻结数据。result 接收的对象中，item 是整条记录，index 是筛选后的全局零基索引。App 在插槽里还能读到自己定义的 prefix。

```vue example=vue04-filter runtime=project file=src/FilterBox.vue
<script setup lang="ts">
import type { InputHTMLAttributes } from 'vue';
defineOptions({ inheritAttrs: false });
type Row = Readonly<{ id: string; title: string; minutes: number }>;
interface Props extends /* @vue-ignore */ Pick<InputHTMLAttributes, 'disabled' | 'aria-describedby' | 'onInput'> {
  query: string;
  page: number;
  rows: readonly Row[];
  loading: boolean;
  error: string;
}
const props = defineProps<Props>();
const emit = defineEmits<{ 'update:query': [value: string]; 'update:page': [value: number] }>();
defineSlots<{ result?: (data: { item: Row; index: number }) => unknown }>();
function input(event: Event) {
  const field = event.target as HTMLInputElement;
  emit('update:query', field.value);
  field.value = props.query;
}
</script>
<template>
  <section>
    <label for="query">搜索资料</label>
    <input id="query" v-bind="$attrs" :value="query" @input="input">
    <output id="props">{{ JSON.stringify([query, page]) }}</output>
    <p v-if="loading">保存中</p>
    <p v-else-if="error" role="alert">{{ error }}</p>
    <div id="results">
      <span v-for="item in rows" :key="item.id">
        <slot name="result" :item="item" :index="page - 1">{{ item.title }}</slot>
      </span>
      <span v-if="!rows.length">没有匹配</span>
    </div>
    <button @click="emit('update:page', page - 1)">上一页</button>
    <button @click="emit('update:page', page + 1)">下一页</button>
  </section>
</template>
```

`Pick` 从输入属性类型中只挑出 disabled、aria-describedby 和 onInput。这里沿用前文的 `@vue-ignore`，让这三项在运行时留给 `$attrs`。如果把 onInput 也注册为组件事件的监听器，原生输入就不能再通过这条透传路径通知父层。

这里的搜索框用于一次替换整个关键词，实验请粘贴或全选替换。原生 input 先改文本，父层如果拒绝，query 根本没有变化，不能指望一次新的渲染来复原。于是发送后立即写回当前 prop，接受时由下一次渲染显示新值。连续组合输入应另行设计编辑草稿，沿用上一讲的选词守卫。

点击标签应聚焦输入框，描述来自 hint。App 的 input 监听经 `$attrs` 只落到这里，每次粘贴计数加一，模型事件另计。

**在 src/ConfirmNote.vue 编辑备注。** 上一组用 body 便于独立试验。这里由 HTML 预留稳定的兄弟容器，便于检查归属。ConfirmNote 仍向 App 报告结果。打开时只复制字符串，取消或 Escape 时丢掉草稿。每次重置 returnValue，避免上次确认被误用。卸载前关闭并归焦，触发器留在父层。F8 是模拟父层移除弹窗的实验入口。

```vue example=vue04-confirm runtime=project file=src/ConfirmNote.vue
<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue';
const props = defineProps<{ saved: Readonly<{ note: string }> }>();
const emit = defineEmits<{ save: [note: string]; cancel: []; remove: [] }>();
const box = ref<HTMLDialogElement | null>(null);
const draft = ref('');
let opener: HTMLElement | null = null;
function open(button: HTMLElement) {
  if (!box.value || box.value.open) return;
  opener = button;
  draft.value = props.saved.note;
  box.value.returnValue = '';
  box.value.showModal();
}
function restore() {
  if (opener?.isConnected) opener.focus();
  opener = null;
}
function finish() {
  restore();
  if (box.value?.returnValue === 'ok') emit('save', draft.value);
  else emit('cancel');
  draft.value = '';
}
onBeforeUnmount(() => {
  if (box.value?.open) box.value.close();
  restore();
});
defineExpose({ open });
</script>
<template>
  <Teleport to="#overlays">
    <dialog ref="box" aria-label="修改备注" @close="finish" @keydown.f8.prevent="emit('remove')">
      <form method="dialog">
        <button autofocus value="cancel">取消</button>
        <label>备注<input v-model="draft"></label>
        <button value="ok">确认</button>
      </form>
    </dialog>
  </Teleport>
</template>
```

**再读父层 src/App.vue。** 点击“提交筛选”才追加一条当时的查询、页码和日期快照。事件数组按收到的顺序记录，JSON 中数字没有引号，null 是空值。用“切换排版”互换两种结果，两处都应通过类型检查。将鼠标放在 item 上检查三个字段，切换后第 2 页应读到“资料 b · 2 · 30 分钟”。

```vue example=vue04-contract-v1 runtime=project file=src/App.vue
<script setup lang="ts">
import { computed, ref } from 'vue';
import FilterBox from './FilterBox.vue';
import ConfirmNote from './ConfirmNote.vue';
import DateField from './DateField.vue';
const records = [
  { id: 'a', title: '书单', minutes: 15 },
  { id: 'b', title: '读书', minutes: 30 },
  { id: 'c', title: '地图', minutes: 20 },
];
const prefix = '资料';
const query = ref('书');
const page = ref(1);
const date = ref<string | null>(null);
const matches = computed(() => records.filter(row => row.title.includes(query.value)));
const rows = computed(() => matches.value.slice(page.value - 1, page.value));
const events = ref<unknown[][]>([]);
const submissions = ref<{ query: string; page: number; date: string | null }[]>([]);
const count = ref(0);
const alternate = ref(false);
const delayed = false;
const pending = ref<string | null>(null);
function decide(value: string) {
  if (value.includes('!')) return events.value.push(['拒绝', value]);
  query.value = value;
  page.value = 1;
  events.value.push(['接受', value]);
}
function request(value: string) {
  events.value.push(['update:query', value]);
  if (delayed) pending.value = value;
  else decide(value);
}
function release() {
  if (pending.value === null) return;
  decide(pending.value);
  pending.value = null;
}
function turn(value: number) {
  const ok = Number.isInteger(value) && value >= 1 && value <= Math.max(1, matches.value.length);
  events.value.push(['update:page', value, ok]);
  if (ok) page.value = value;
}
function receive(value: unknown) {
  const probe = document.createElement('input');
  probe.type = 'date';
  if (typeof value === 'string') probe.value = value;
  const ok = value === null || (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && probe.value === value);
  events.value.push(['update:modelValue', value, value === null ? 'null' : typeof value, ok]);
  if (ok) date.value = value;
}
function submit() {
  submissions.value.push({ query: query.value, page: page.value, date: date.value });
}
const dialog = ref<InstanceType<typeof ConfirmNote> | null>(null);
const mounted = ref(true);
const saved = ref({ note: '原稿' });
const saving = ref<string | null>(null);
const error = ref('');
function save(note: string) {
  events.value.push(['save', note]);
  saving.value = note;
  error.value = '';
}
function complete(ok: boolean) {
  if (saving.value === null) return;
  if (ok) saved.value = { note: saving.value };
  else error.value = '保存失败';
  events.value.push(['完成', ok]);
  saving.value = null;
}
</script>
<template>
  <main>
    <h1>资料筛选</h1>
    <p id="hint">输入 ! 会被拒绝</p>
    <FilterBox :query="query" :page="page" :rows="rows" :loading="saving !== null" :error="error"
      aria-describedby="hint" :disabled="pending !== null || saving !== null"
      @input="count++" @update:query="request" @update:page="turn">
      <template #result="{ item, index }">
        <strong v-if="alternate">{{ prefix }} {{ item.id }} · {{ index + 1 }} · {{ item.minutes }} 分钟</strong>
        <span v-else>{{ item.id }} {{ item.title }}</span>
      </template>
    </FilterBox>
    <button @click="alternate = !alternate">切换排版</button>
    <button v-if="delayed" :disabled="pending === null" @click="release">推进 200 ms</button>
    <DateField :model-value="date" @update:model-value="receive" />
    <button @click="submit">提交筛选</button>
    <button id="open" :aria-disabled="saving !== null" @click="saving !== null ? undefined : mounted ? dialog?.open($event.currentTarget as HTMLElement) : mounted = true">{{ mounted ? '编辑备注' : '重新挂载' }}</button>
    <ConfirmNote v-if="mounted" ref="dialog" :saved="saved" @save="save" @cancel="events.push(['cancel'])" @remove="mounted = false" />
    <template v-if="saving !== null">
      <button @click="complete(true)">成功</button>
      <button @click="complete(false)">失败</button>
    </template>
    <pre>{{ JSON.stringify({ query, page, date, count, pending, saved, saving, error, events, submissions }, null, 2) }}</pre>
  </main>
</template>
```

按下面的顺序检查。原生 close 事件到来后再读取日志。浏览器可能已经将焦点还给按钮，父层的 cancel 记录此时还没追加。

1. 用 Enter 打开，先看取消按钮是否聚焦。尝试点击背景的提交按钮并对 query 调用 focus，提交数不变且焦点不能进入背景。
2. Tab 到备注，改为“周五”，分别试取消和 Escape，检查焦点回到编辑按钮、只有 cancel、再打开仍为原稿。
3. 第三次改完用 Tab 和 Enter 确认，焦点先回触发器，父层收到 save 后显示保存中，搜索禁用，原稿仍在。按失败，出现错误，重开仍为原稿。再确认并按成功，才得到周五。save 只提出请求，父层通过 loading 和 error 通知进度。
4. 最后打开按 F8，检查目标清空、按钮归焦且没有新增保存。

### 日期组件附件

新增 `src/DateField.vue`，沿用上一讲的日期协议。原生控件的 value 是字符串，清空后是空串。组件只听 change，在一次提交选择时把空串改为 null。父层可以用 `v-model="date"` 直接接收，本例展开为 modelValue 和 update:modelValue，并在赋值前用一个独立的原生日期框检查往返值。正则限制四位年份和两位月日，浏览器再排除 2 月 30 日。不要用时区转换替代日历日期。

```vue example=vue04-date runtime=project file=src/DateField.vue
<script setup lang="ts">
defineProps<{ modelValue: string | null }>();
const emit = defineEmits<{ 'update:modelValue': [value: string | null] }>();
function change(event: Event) {
  const value = (event.target as HTMLInputElement).value;
  emit('update:modelValue', value || null);
}
</script>
<template>
  <label>截止日期<input type="date" :value="modelValue ?? ''" @change="change"></label>
  <button @click="emit('update:modelValue', '2026-02-30')">注入非法日期</button>
</template>
```

| 操作后立即点提交筛选 | 本次新增事件 | 父层是否接受 | 输入框与新提交的 date |
| --- | --- | --- | --- |
| 选择 2026-12-19 | update:modelValue 一次，字符串 2026-12-19 | 是 | 同一日期字符串 |
| 点注入非法日期 | update:modelValue 一次，字符串 2026-02-30 | 否 | 两处仍为 2026-12-19 |
| 清空日期 | update:modelValue 一次，null | 是 | 输入框空串，提交 null |

第二行直接调用组件事件，模拟一个类型正确却不合法的调用者。不能通过向日期框填入不存在的日期来重现它。检查三个提交对象仍分别保留当时的值，不要只看最后一行。

### 六个独立反例

每次从未改动的工程开始。将一个 diff 保存到工程根目录的 fault.patch，执行 `git apply --check fault.patch`、`git apply fault.patch`，再做对应检查。用 `git apply -R fault.patch` 恢复，重跑同一操作。补丁名见各段，涉及两个文件时一起应用。先运行类型检查，再区分编译诊断和浏览器观察。

**1. 取消后原稿变了。** 把备注改成“周五”再取消，本应仍为原稿。怀疑取消误发 save，但日志只有 cancel，输入时 saved 已改变。补丁故意放宽只读类型并写入共享对象。去掉写入并恢复 Readonly，再试 Escape 和取消。

```diff example=vue04-nested runtime=project
--- a/src/ConfirmNote.vue
+++ b/src/ConfirmNote.vue
@@ -1,5 +1,5 @@
 <script setup lang="ts">
 import { onBeforeUnmount, ref } from 'vue';
-const props = defineProps<{ saved: Readonly<{ note: string }> }>();
+const props = defineProps<{ saved: { note: string } }>();
 const emit = defineEmits<{ save: [note: string]; cancel: []; remove: [] }>();
 const box = ref<HTMLDialogElement | null>(null);
@@ -34,5 +34,5 @@
       <form method="dialog">
         <button autofocus value="cancel">取消</button>
-        <label>备注<input v-model="draft"></label>
+        <label>备注<input v-model="draft" @input="saved.note = ($event.target as HTMLInputElement).value"></label>
         <button value="ok">确认</button>
       </form>

```

**2. 非法日期进入提交。** 先选有效日期，再注入 2 月 30 日并提交。应保留旧值，实际新记录含非法字符串。怀疑原生框放行，但按钮绕过了原生输入，事件仍是字符串，类型检查通过。恢复父层往返校验，复跑日期表。另把 DateField 中的非法字符串换成数字 42，类型检查应在调用处拒绝，不能把这条诊断当作日历校验。

```diff example=vue04-payload runtime=project
--- a/src/App.vue
+++ b/src/App.vue
@@ -48,5 +48,5 @@
   const ok = value === null || (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && probe.value === value);
   events.value.push(['update:modelValue', value, value === null ? 'null' : typeof value, ok]);
-  if (ok) date.value = value;
+  if (typeof value === 'string' || value === null) date.value = value;
 }
 function submit() {

```

**3. 排版缺了分钟。** 先只应用 App 的变化，正确接口应报告 duration 不存在。再应用整份补丁，类型检查反而通过，切换排版看到分钟前为空。怀疑记录缺值，但源记录有 minutes，错误来自放宽插槽参数。恢复类型和字段，再看 b 的 30 分钟。

```diff example=vue04-slot runtime=project
--- a/src/FilterBox.vue
+++ b/src/FilterBox.vue
@@ -12,5 +12,5 @@
 const props = defineProps<Props>();
 const emit = defineEmits<{ 'update:query': [value: string]; 'update:page': [value: number] }>();
-defineSlots<{ result?: (data: { item: Row; index: number }) => unknown }>();
+defineSlots<{ result?: (data: any) => unknown }>();
 function input(event: Event) {
   const field = event.target as HTMLInputElement;
--- a/src/App.vue
+++ b/src/App.vue
@@ -79,5 +79,5 @@
       @input="count++" @update:query="request" @update:page="turn">
       <template #result="{ item, index }">
-        <strong v-if="alternate">{{ prefix }} {{ item.id }} · {{ index + 1 }} · {{ item.minutes }} 分钟</strong>
+        <strong v-if="alternate">{{ prefix }} {{ item.id }} · {{ index + 1 }} · {{ item.duration }} 分钟</strong>
         <span v-else>{{ item.id }} {{ item.title }}</span>
       </template>

```

**4. 框里留下被拒的值。** 粘贴 ! 再提交，应全部为书，实际输入框为 !。日志有拒绝且结果仍为 a，排除父层已接受。删除私有权威副本，恢复显式回写，再试合法“图”和非法“!”。

```diff example=vue04-copy runtime=project
--- a/src/FilterBox.vue
+++ b/src/FilterBox.vue
@@ -1,3 +1,4 @@
 <script setup lang="ts">
+import { ref } from 'vue';
 import type { InputHTMLAttributes } from 'vue';
 defineOptions({ inheritAttrs: false });
@@ -13,8 +14,9 @@
 const emit = defineEmits<{ 'update:query': [value: string]; 'update:page': [value: number] }>();
 defineSlots<{ result?: (data: { item: Row; index: number }) => unknown }>();
+const own = ref(props.query);
 function input(event: Event) {
   const field = event.target as HTMLInputElement;
   emit('update:query', field.value);
-  field.value = props.query;
+  own.value = field.value;
 }
 </script>
@@ -22,5 +24,5 @@
   <section>
     <label for="query">搜索资料</label>
-    <input id="query" v-bind="$attrs" :value="query" @input="input">
+    <input id="query" v-bind="$attrs" :value="own" @input="input">
     <output id="props">{{ JSON.stringify([query, page]) }}</output>
     <p v-if="loading">保存中</p>

```

**5. 一次输入被处理两次。** 一次粘贴“图”应使 count 从 0 到 1，实际到 2。只有一条 update:query，排除两个模型请求。显式调用又执行了透传的 onInput，删除第二次调用，再核对计数和事件。

```diff example=vue04-duplicate runtime=project
--- a/src/FilterBox.vue
+++ b/src/FilterBox.vue
@@ -1,3 +1,4 @@
 <script setup lang="ts">
+import { useAttrs } from 'vue';
 import type { InputHTMLAttributes } from 'vue';
 defineOptions({ inheritAttrs: false });
@@ -13,5 +14,7 @@
 const emit = defineEmits<{ 'update:query': [value: string]; 'update:page': [value: number] }>();
 defineSlots<{ result?: (data: { item: Row; index: number }) => unknown }>();
+const attrs = useAttrs();
 function input(event: Event) {
+  if (typeof attrs.onInput === 'function') attrs.onInput(event);
   const field = event.target as HTMLInputElement;
   emit('update:query', field.value);

```

**6. 弹窗背后还能提交。** 打开后背景应不可操作，实际能点击并聚焦。元素仍匹配 #overlays > dialog，排除目标丢失。show 仅打开普通窗口，恢复 showModal，再验背景点击、焦点、Escape 和归焦。单独把目标改成 body 仍用 showModal，背景继续受限，但归属断言失败。

```diff example=vue04-modal runtime=project
--- a/src/ConfirmNote.vue
+++ b/src/ConfirmNote.vue
@@ -11,5 +11,5 @@
   draft.value = props.saved.note;
   box.value.returnValue = '';
-  box.value.showModal();
+  box.value.show();
 }
 function restore() {

```

**受限排错。** 同时应用第 2 和第 6 份补丁。只改组件合同和浮层边界。对照四个候选，取消后原稿未变，排除直接改 prop。错误字段仍被类型检查拒绝，排除 slot 被 any 绕过。逐条查 emit/model 的实际载荷与约定，检查 Teleport 目标和焦点，分别定位日期校验缺口和普通浮层。只撤销第 2 份，非法值被拒而背景仍能点。重新应用第 2 份并撤销第 6 份，背景被限制但错误日期仍提交。最后全部撤销，重跑两条断言。

评审时说明共享范围。只有 App 协调这些兄弟组件，提升到全局 store 会扩大写入范围。关闭是一次动作，应用 save 或 cancel 表明意图，把它叫 update:modelValue 会让人猜究竟改了哪个值。Teleport 没有创建新的安全上下文，移到另一个节点依然共享文档与脚本权限。

### 只延迟查询确认

保存为 delay.patch，在工程根目录执行 `git apply delay.patch`，结束后用 `git apply -R delay.patch`。唯一开关使父层把请求留在 pending，点击推进才算经过 200 ms。没有真实计时器。等待期间禁止再次编辑查询，仍可提交已确认值。

```diff example=vue04-retest runtime=project
--- a/src/App.vue
+++ b/src/App.vue
@@ -19,5 +19,5 @@
 const count = ref(0);
 const alternate = ref(false);
-const delayed = false;
+const delayed = true;
 const pending = ref<string | null>(null);
 function decide(value: string) {

```

分两轮刷新，各从书、第 1 页开始。先点下一页到 b，再全选粘贴一次。事件行记录请求瞬间的原始文本，处理器结束后查看实际 input.value 和旁边的子层属性。每次推进前后都点一次提交筛选。

| 时刻 | 框内文本 | 子层 query 和父层 query | 结果 | 提交依据 |
| --- | --- | --- | --- | --- |
| 发出请求 | 图或 ! | 都是书 | b | 书，第 2 页 |
| 尚未推进 | 书 | 都是书 | b | 书，第 2 页 |
| 第一轮推进后接受图 | 图 | 都是图 | c | 图，第 1 页 |
| 第二轮推进后拒绝 ! | 书 | 都是书 | b | 书，第 2 页 |

若输入框停在 !，先核对发送后的回写，再看 pending 是否被当成已确认值。若提交早于接受就变成图，追踪 submit 读的是哪个字段。重新验证翻页越界、切换排版、日期三条路径与弹窗进出。不要改变任何其他条件。

### 参考与延伸阅读

- [Vue：Props](https://cn.vuejs.org/guide/components/props.html)：查只读输入、默认值与运行时提示。
- [Vue：组件事件](https://cn.vuejs.org/guide/components/events.html)：查事件声明、参数与非冒泡行为。
- [Vue：组件 v-model](https://cn.vuejs.org/guide/components/v-model.html)：查 defineModel、具名模型、修饰符与默认值不同步。
- [Vue：Slots](https://cn.vuejs.org/guide/components/slots.html)：查父层作用域、fallback 和 slot props。
- [Vue：透传 Attributes](https://cn.vuejs.org/guide/components/attrs.html)：查多根节点、监听器与属性落点。
- [Vue：Teleport](https://cn.vuejs.org/guide/built-ins/teleport.html)：查目标、逻辑归属和 defer 的时机。
- [MDN：dialog](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dialog)：查原生模态、关闭与焦点行为。
