# JavaScript 知识点讲义

## JS-03 类型、相等、拷贝与不可变更新

你复制了一份表单数据，在副本里改地址，原表单也跟着变了；两个字段完全一样的对象，比较结果却是 `false`。这不是两个独立的怪现象，而是同一个基础问题的不同表现：变量保存了什么，两个位置拿到的是否为同一个对象？

本文先区分值与对象身份，再解释相等、类型转换和复制。最后用一次真实的嵌套状态更新，把这些知识连成可以直接用于日常开发的判断方法。

### 学习前先确认

- 直接前置：[对象、属性与方法](../chinese-guides/javascript-objects-properties-methods.md#prejs-03)是按需查阅的短文。本站没有必修知识点，读懂下面的例子即可继续。

每次写下 `{ id: 7 }` 都会创建一个有独立身份的对象。`first.id` 读取属性，直接定义在 first 上的 id 叫自有属性。找不到时还可能沿原型继续查找。`{ ...first }` 把可枚举的自有属性逐个读出，放进新对象。若属性写成 `get price() { return 20 }`，读取会调用这段函数，这就是 getter。

共同基础下一篇是 JS-02。读到展开操作时，也可以先查阅其中的[原型查找](../chinese-guides/js-02-prototype-object-model-this.md#对象自己没有的属性从哪里来)、[访问器](../chinese-guides/js-02-prototype-object-model-this.md#getter-为什么也要关心接收对象)，也可以单独补读[属性描述符](../chinese-guides/javascript-property-descriptors.md#prejs-08)。

普通示例可以单独运行。标有加减号的补丁要按说明应用到原代码。涉及结构化克隆的示例使用 `structuredClone`；这是运行环境提供的 API，不是某个框架的功能。`// =>` 标出应看到的输出。

### 先区分原始值和对象

JavaScript 的原始类型包括 Undefined、Null、Boolean、Number、BigInt、String 和 Symbol。**原始值（primitive）**本身不可被原地修改。你可以给变量重新赋值，但那是让变量关联另一个值。

```js example=js03-primitives
let title = '草稿';
const savedTitle = title;
title = '已发布';
console.log(title); // => 已发布
console.log(savedTitle); // => 草稿
console.log('hello'.toUpperCase()); // => HELLO
```

调用字符串方法不会修改原字符串，而是产生结果值。字符串能调用方法，也不意味着字符串原始值已经成为一个普通的可变对象；语言会提供相应的属性访问行为。业务代码通常不需要 `new String()`、`new Number()` 这样的包装对象，它们会引入额外身份和真假判断差异。

对象则有身份，通常也允许修改属性。数组、函数、日期和 Map 都属于对象这一大类，但它们有各自的内部行为，不应该看到 `typeof value === 'object'` 就采用同一种复制方式。

### 赋值之后谁和谁共用对象

先让两个变量保存同一个对象，再分别观察“改属性”和“重新赋值”。

```js example=js03-alias
let original = { name: '小林' };
const alias = original;
alias.name = '小周';
console.log(original.name); // => 小周

original = { name: '小陈' };
console.log(original.name); // => 小陈
console.log(alias.name); // => 小周
```

`alias = original` 没有复制姓名，也没有复制整个对象。两个变量都能找到同一个对象，改动属性当然能从另一处看见。随后给 `original` 重新赋值，只改变这个变量关联的对象；`alias` 仍指向之前那个对象。

这可以称为按值传递对象引用：传递的是能找到对象的引用值，不是让两个变量名永远绑在一起。函数参数也一样。给参数重新赋值，不会替调用者重新赋值；通过参数修改共享对象的属性，则会被调用者观察到。

```js example=js03-parameter
const profile = { score: 0 };
function update(value) {
  value.score = 1;
  value = { score: 99 };
  return value;
}
const returned = update(profile);
console.log(profile.score); // => 1
console.log(returned.score); // => 99
```

`const profile` 限制的是不能让 `profile` 重新关联另一个值，并没有锁住对象属性。这也解释了为什么 [JS-01 的闭包](../chinese-guides/js-01-execution-context-scope-closure.md#闭包保存的是变量还是快照)可以不断修改 `const` 引用的对象：变量绑定与对象内容处在不同层面。

### 先预测十五次比较

给定 `const first = { id: 7 }, alias = first, second = { id: 7 };`。先按序写下预测，T 表示 true，F 表示 false。保留原稿，在练习代码或挑战第 3 题的注释中单独写一行「原始预测：」后紧接 15 个大写字母。例如前三题都猜真就以 `// 原始预测：TTT` 起头，再补齐后十二项。运行后另记实际值，写出每个错项的原因。至少答对 13 项，后面的实验还要单独通过。

| 序号 | 表达式 | 预测 | 实测 | 原因 |
| --- | --- | --- | --- | --- |
| 1 | `7 === '7'` | □ | □ | □ |
| 2 | `7 == '7'` | □ | □ | □ |
| 3 | `null == undefined` | □ | □ | □ |
| 4 | `null === undefined` | □ | □ | □ |
| 5 | `NaN === NaN` | □ | □ | □ |
| 6 | `Object.is(NaN, NaN)` | □ | □ | □ |
| 7 | `0 === -0` | □ | □ | □ |
| 8 | `Object.is(0, -0)` | □ | □ | □ |
| 9 | `[NaN].includes(NaN)` | □ | □ | □ |
| 10 | `[NaN].indexOf(NaN) === -1` | □ | □ | □ |
| 11 | `new Set([0, -0]).size === 1` | □ | □ | □ |
| 12 | `new Map([[NaN, 1]]).has(NaN)` | □ | □ | □ |
| 13 | `first === alias` | □ | □ | □ |
| 14 | `first === second` | □ | □ | □ |
| 15 | `Object.is(first, second)` | □ | □ | □ |

### 核对十五次比较

```js example=js03-predict
const first = { id: 7 }, alias = first, second = { id: 7 };
const results = [
  7 === '7',
  7 == '7',
  null == undefined,
  null === undefined,
  NaN === NaN,
  Object.is(NaN, NaN),
  0 === -0,
  Object.is(0, -0),
  [NaN].includes(NaN),
  [NaN].indexOf(NaN) === -1,
  new Set([0, -0]).size === 1,
  new Map([[NaN, 1]]).has(NaN),
  first === alias,
  first === second,
  Object.is(first, second),
];
console.log(results.join(' ')); // => false true true false false true true false true true true true true false false
```

| 序号 | 实际 | 原因 |
| --- | --- | --- |
| 1 | false | 类型不同，严格相等不转换 |
| 2 | true | 宽松相等将字符串转成数字 7 |
| 3 | true | 宽松相等对这两个空值有专门规则 |
| 4 | false | 两种空值类型不同 |
| 5 | false | 严格相等下 NaN 与自己也不等 |
| 6 | true | 同值比较认同两个 NaN |
| 7 | true | 严格相等合并正负零 |
| 8 | false | 同值比较区分正负零 |
| 9 | true | includes 用 SameValueZero，能找到 NaN |
| 10 | true | indexOf 用严格相等，找不到才返回 -1 |
| 11 | true | Set 用 SameValueZero，两个零只占一项 |
| 12 | true | Map 的键也按 SameValueZero 匹配 NaN |
| 13 | true | 赋值后仍指向同一对象 |
| 14 | false | 两次创建得到不同对象 |
| 15 | false | 同值比较也只看对象身份 |

同一系统中，id 相同回答“是否同一位用户”，身份相同回答“写入是否会被另一处看见”，字段内容相同回答“选定的资料有没有变化”。例如同一位用户的两份快照可以有不同昵称。比较昵称时要读字段，比较是否共享对象才直接比较对象。

### 相等比较先决定你想比较什么

日常业务通常优先用严格相等 `===`，它不会先把两侧转换成同一种类型。原始值按各自类型的规则比较；对象则看身份，不递归比较字段。

```js example=js03-equality
const first = { id: 7 };
const second = { id: 7 };
const alias = first;
console.log(first === second); // => false
console.log(first === alias); // => true
console.log(7 === '7'); // => false
console.log(7 == '7'); // => true
```

两个对象拥有同样的 `id`，可能代表业务上的同一个用户，却仍然是两个 JavaScript 对象。要判断用户是否相同，就明确比较稳定的用户标识；要判断对象是否共享，就比较引用。用深比较代替所有身份判断，不仅可能昂贵，也可能掩盖业务定义不清的问题。

宽松相等 `==` 会遵循类型转换规则。它并不是把所有东西都转成字符串，也不能仅靠直觉预测。一处常见的刻意用法是 `value == null` 同时匹配 `null` 与 `undefined`；团队若使用这种写法，应明确约定。其余业务判断通常先在输入边界完成类型转换，再用 `===`，更容易解释。

`===`、**同值比较（SameValue）**与 **SameValueZero** 在两个数字边界上不同。`Object.is` 实现 SameValue；Map 的键、Set 的元素，以及数组 `includes` 使用 SameValueZero。

| 比较情形 | `===` | `Object.is` | SameValueZero |
| --- | --- | --- | --- |
| `NaN` 与 `NaN` | 不相等 | 相等 | 相等 |
| `+0` 与 `-0` | 相等 | 不相等 | 相等 |
| 两个不同的普通对象 | 不相等 | 不相等 | 不相等 |

```js example=js03-samevalue
console.log(NaN === NaN); // => false
console.log(Object.is(NaN, NaN)); // => true
console.log(Object.is(0, -0)); // => false
console.log([NaN].includes(NaN)); // => true
console.log([NaN].indexOf(NaN)); // => -1
console.log(new Set([0, -0, NaN, NaN]).size); // => 2
```

这张表适合查阅，不必当作每日编码的记忆负担。遇到去重、缓存键和数值边界时，再确认具体 API 使用哪套规则。`Object.is` 不是“更严格的深比较”，它同样不会递归比较对象内容。

### typeof 和真假判断各自能告诉你什么

`typeof` 很适合做初步分支，但它不会给所有对象返回具体类别。`typeof null` 的结果是 `'object'`，这是历史行为；数组也返回 `'object'`，函数则返回 `'function'`。

```js example=js03-typeof
console.log(typeof null); // => object
console.log(typeof []); // => object
console.log(typeof (() => {})); // => function
console.log(Array.isArray([])); // => true
console.log(Number.isNaN('不是数字')); // => false
console.log(Number.isNaN(Number('不是数字'))); // => true
```

因此，“非 null 的对象”至少要写成 `value !== null && typeof value === 'object'`；这仍然没有确认它是否为你期待的普通记录、日期或数组。外部 JSON、表单与接口数据还需要按字段验证，单个 `typeof` 无法证明完整结构正确。

**真假值（truthy / falsy）**解决的是条件分支的问题，与相等比较不同。`false`、`0`、`-0`、`0n`、空字符串、`null`、`undefined` 和 `NaN` 都是假值。普通对象即使没有任何字段也是真值，空数组同样是真值。浏览器遗留的 `document.all` 是特殊例外，普通业务对象不应按它的行为推断。

所以不能用 `if (items)` 判断数组是否有元素，也不能用 `count || 10` 保留合法的 `0`。如果只想在 `null` 或 `undefined` 时补默认值，使用 `??`；如果空字符串也算“未填写”，则应另外明确这一条业务规则。

```js example=js03-default
const count = 0;
console.log(count || 10); // => 10
console.log(count ?? 10); // => 0
console.log(Boolean([])); // => true
console.log(Boolean('false')); // => true
```

字符串 `'false'` 有内容，因此是真值，不会因为单词拼成 false 就变成布尔值。接口若把布尔状态编码成字符串，应在读取边界做明确解析，不要用 `Boolean(value)` 代替业务转换。

### 转换类型时把意图写出来

加号既能做数值加法，也能做字符串拼接，这使表单输入中的隐式转换格外容易出错。

```js example=js03-conversion
const input = '12';
console.log(input + 3); // => 123
console.log(Number(input) + 3); // => 15
console.log(Number('')); // => 0
console.log(Number('12px')); // => NaN
console.log(Number.parseInt('12px', 10)); // => 12
```

`Number('12px')` 不能把整个字符串解释为数字，而 `parseInt` 会读取可识别的整数前缀。两者回答的问题不同。`Number('')` 得到 `0` 也说明：如果空输入应该报“必填”，就要先检查是否为空，不能先转换再期待数字 API 替你识别业务含义。

对象参与转换时，可能通过 `Symbol.toPrimitive`、`valueOf` 或 `toString` 执行自定义代码。大多数业务不需要主动设计这种隐式行为；看到对象参与 `+` 或 `==`，应意识到那里可能发生方法调用，而不是简单地比较一块内存。

Number 使用浮点表示，某些十进制小数无法精确表示。相等比较不会自动为金额或测量值提供容差；需要根据业务单位、舍入规则或误差范围处理。BigInt 用于任意精度整数，不是“小数更精确的 Number”，也不能在常见算术中与 Number 随意混用。这些都是数值模型问题，不应归咎于 `===` 太严格。

### 浅拷贝只复制一层

对象展开可以新建一个外层对象，但嵌套对象仍然共享。先同时观察身份与内容，差别会非常清楚。

```js example=js03-shallow
const original = {
  name: '小林',
  address: { city: '杭州' },
};
const copy = { ...original };
copy.name = '小周';
copy.address.city = '成都';

console.log(copy === original); // => false
console.log(copy.address === original.address); // => true
console.log(original.name); // => 小林
console.log(original.address.city); // => 成都
```

**浅拷贝（shallow copy）**只创建了新的外层容器。`name` 保存的是字符串值，给副本的 `name` 重新赋值不会影响原对象；`address` 保存的是同一个对象引用，通过它改 `city` 就会影响两边。

数组的 `slice()`、`[...items]` 也只复制外层数组。复制后 `push` 新元素不会让原数组变长，但修改 `copy[0].name` 仍可能影响原数组中的那个对象。判断复制是否足够，要沿着将要修改的路径逐层检查，不要只看到最外层 `copy !== original` 就停止。

对象展开复制自有的可枚举属性，包括符合条件的 Symbol 属性。它不复制原型，也不原样保留 getter、setter 和属性描述符；读取源 getter 时会执行它，结果以普通数据属性进入新对象。`Object.assign` 同样会读取源属性，但它还会向已有目标赋值，因此可能触发目标 setter。

```js example=js03-getter-copy
let reads = 0;
const source = {
  get price() {
    reads += 1;
    return 20;
  },
};
const copy = { ...source };
console.log(reads); // => 1
console.log(copy.price); // => 20
console.log(reads); // => 1
console.log(Object.getOwnPropertyDescriptor(copy, 'price').get); // => undefined
```

复制因此不一定是无副作用的“搬数据”。需要保留属性规则时，要单独考虑描述符；需要复制实例时，还要考虑内部状态。普通记录数据、具有访问器的对象、浏览器节点和类实例，不应共享一个含糊的“万能深拷贝”约定。

### structuredClone 能解决什么不能解决什么

**结构化克隆（structured clone）**适合复制受支持的数据图。它支持普通对象、数组以及 Date、Map、Set 等多种类型，能处理循环引用，也会保留副本内部原有的共享关系。

```js example=js03-clone
const address = { city: '杭州' };
const source = {
  primary: address,
  backup: address,
  createdAt: new Date('2026-01-01T00:00:00Z'),
};
source.self = source;
const copy = structuredClone(source);

console.log(copy !== source); // => true
console.log(copy.primary !== address); // => true
console.log(copy.primary === copy.backup); // => true
console.log(copy.self === copy); // => true
console.log(copy.createdAt instanceof Date); // => true
```

“副本独立”不等于“副本中的所有引用都必须互不相同”。源对象的两个字段原本指向同一个地址对象，副本也应该保留这种关系，只是共同指向克隆出来的新地址。这是数据图中的关系保真，与逐层随意递归创建对象不同。

`structuredClone` 不能复制函数或 DOM 节点，也不能当作保留自定义类行为的工具。自定义原型链、属性描述符和私有字段等不会按原样重建。对于带方法、代理或宿主资源的复杂对象，应先提取明确的数据结构，再根据业务需要重新构造行为。

```js example=js03-clone-error
try {
  structuredClone({ run() {} });
} catch (error) {
  console.log(error.name); // => DataCloneError
}
```

它还提供某些可转移对象的 `transfer` 选项。转移 ArrayBuffer 等资源会让源端失去对应数据的使用能力，这已经不是无影响地“多复制一份”。没有明确的所有权交接需求时，不要为了看起来更快就添加 transfer。

JSON 序列化适合交换符合约定的 JSON 数据，不适合作为通用对象复制工具。它会改变或丢弃部分值，循环引用会报错，BigInt 默认也无法直接序列化。

```js example=js03-json
const source = {
  missing: undefined,
  amount: NaN,
  date: new Date('2026-01-01T00:00:00Z'),
};
const copy = JSON.parse(JSON.stringify(source));
console.log(Object.hasOwn(copy, 'missing')); // => false
console.log(copy.amount); // => null
console.log(typeof copy.date); // => string
```

如果数据本来就来自严格约定的 JSON，来回序列化可能足够；但“当前例子能跑”不等于“将来加一个 Date、函数或循环关系仍保持原语义”。先写清要保留什么，再选复制方法。

### 不可变更新沿修改路径创建新对象

**不可变更新（immutable update）**的重点是保留旧状态，让更新产生新的结果。它通常不要求把整棵数据全部深拷贝。只沿着变化的路径创建新容器，未变化的分支继续共享，就能同时表达变化和减少无谓复制。

```js example=js03-update
const previous = {
  profile: {
    name: '小林',
    address: { city: '杭州', street: '湖滨路' },
  },
  preferences: { theme: '浅色' },
};

const next = {
  ...previous,
  profile: {
    ...previous.profile,
    address: { ...previous.profile.address, city: '成都' },
  },
};

console.log(previous.profile.address.city); // => 杭州
console.log(next.profile.address.city); // => 成都
console.log(next !== previous); // => true
console.log(next.profile !== previous.profile); // => true
console.log(next.preferences === previous.preferences); // => true
```

变化发生在 `profile.address.city`，所以新建根对象、`profile` 和 `address`。`preferences` 没有变化，因此与旧状态共享。这叫**结构共享（structural sharing）**。

但共享有前提：之后也不能绕过更新规则，直接修改 `next.preferences.theme`，否则旧状态看到的同一对象仍然会变。不可变更新是一套持续遵守的使用方式，不是写过一次展开语法就自动获得的保护。

数组中的单项更新通常也遵循同一原则：用 `map` 新建数组，只为目标项创建新对象，其他项原样返回。不要先改旧项再把它放进新数组，那样只是换了外层容器，旧数据已经被修改了。若业务关系较复杂，还应先决定是否用实体 ID 统一管理，避免同一实体被散落复制后出现互相矛盾的版本。

### freeze 是保护措施不是更新策略

`Object.freeze` 会限制对象自有属性的新增、删除和某些修改，但它是浅层操作，不递归冻结嵌套对象。严格模式下，对冻结对象的普通只读属性赋值会抛错；非严格代码可能静默失败。

```js example=js03-freeze
function inspectFreeze() {
  'use strict';
  const settings = Object.freeze({ theme: '浅色', nested: { size: 1 } });
  try {
    settings.theme = '深色';
  } catch (error) {
    console.log(error.name); // => TypeError
  }
  settings.nested.size = 2;
  console.log(settings.nested.size); // => 2
}
inspectFreeze();
```

冻结 Map 对象也不等于禁止 `map.set()` 改变内部条目，因为这些条目不是普通自有数据属性。通用的深冻结还要处理循环引用、各种内置对象及性能成本；业务中更常见的是对自己明确掌控的数据结构使用开发期保护，而不是随意递归整个对象世界。

### 从共享对象到独立快照

编辑表单时，A 和 B 是两张卡片，提交给后台的 fixture 另有日期、集合和指向自己的字段。卡片只借用了它的 child。想保留整个数据图的快照，用结构化克隆。想让 A 显示新数字，只换 A 到数字沿途的容器。若直接展开 fixture，新根的 self 仍指向旧根。

```text
初始
fixture.child → C1
A.child → C1 (n=1)
B.child → C1
fixture.self → fixture

更新 A 后
旧三条路径 → C1 (n=1)
nextA.child → C2 (n=2)
A.keep → K
nextA.keep → K
```

把下面一整块复制到站内 JavaScript 练习区。每次运行都从头建图，重置时恢复原代码再运行。先猜旧值和箭头指向，再看输出。第一组断言检查克隆、更新和数组，第二组检查从 B 出发的操作及函数输入。先打印全部观察，再断言，便于同时看见多处故障。

```js example=js03-graph-v1 runtime=project
function experiment() {
  const fixture = { date: new Date(0), map: new Map([['x', 1]]), set: new Set([1]), child: { n: 1 } };
  fixture.self = fixture;
  const A = { child: fixture.child, keep: { label: 'A' } };
  const B = { child: fixture.child, keep: { label: 'B' } };
  const address = { city: '杭州' };
  const copy = structuredClone({ primary: address, backup: address });
  const alias = copy.primary === copy.backup && copy.primary !== address;
  const back = fixture.map.get('x') === fixture;
  const fixedInput = { x: back ? 'fixture' : 1, n: fixture.child.n, ids: [7, 8] };
  const expected = { x: back ? 'clone' : 1, old: [1, 1, 1], next: 2, rows: [2, 4], error: 'DataCloneError' };
  const old = () => [A.child.n, B.child.n, fixture.child.n];
  const shared = A !== B && A.child === B.child && A.child === fixture.child;
  let clone, error = '';
  try {
    clone = structuredClone(fixture);
  } catch (e) { error = e.name; }
  const x = clone?.map instanceof Map ? clone.map.get('x') : undefined;
  const graph = {
    root: !!clone && clone !== fixture,
    date: clone?.date instanceof Date && clone.date !== fixture.date && clone.date.getTime() === 0,
    map: clone?.map instanceof Map && clone.map !== fixture.map && clone.map.size === 1 &&
      (back ? x === clone && x !== fixture : x === 1),
    set: clone?.set instanceof Set && clone.set !== fixture.set && clone.set.size === 1 && clone.set.has(1),
    child: clone?.child !== fixture.child && clone?.child?.n === 1,
    self: !!clone && clone.self === clone && clone.self !== fixture,
  };
  let rejected = '';
  try { structuredClone({ run() {} }); } catch (e) { rejected = e.name; }

  const nextA = { ...A, child: { ...A.child, n: 2 } };
  const afterA = old();
  const path = shared && nextA !== A && nextA.child !== A.child &&
    nextA.keep === A.keep && nextA.child.n === 2 && afterA.every(n => n === 1);

  const rows = [{ id: 7, n: 1 }, { id: 8, n: 4 }];
  const next = rows.map(row => row.id === 7 ? { ...row, n: 2 } : row);
  const array = next !== rows && next.length === 2 && next[0] !== rows[0] &&
    next[0].id === 7 && next[0].n === 2 && next[1] === rows[1] &&
    rows.length === 2 && rows[0].id === 7 && rows[0].n === 1 && rows[1].id === 8 && rows[1].n === 4;

  // 仍用旧 B 和旧 A，绝不把 nextA 当成 A。
  const beforeB = old();
  const nextB = { ...B, child: { ...B.child, n: 2 } };
  const afterB = old();
  const same = nextB.child === A.child;
  const isolated = !same && nextB !== B && nextB.child !== B.child &&
    nextB.keep === B.keep && nextB.child.n === 2 && afterB.every(n => n === 1);
  const actual = {
    graph, alias, error, rejected, time: clone?.date?.getTime?.(), shared,
    x: x === fixture ? 'fixture' : x === clone && clone ? 'clone' : x === 1 ? 1 : 'missing',
    afterA, a: nextA.child.n, path, beforeB, afterB, b: nextB.child.n, same, isolated,
    rows: next.map(r => r.n), original: rows.map(r => r.n), array,
  };
  console.log(JSON.stringify({ fixedInput, expected, actual }));
  console.assert(Object.values(graph).every(Boolean) && alias && path && array, 'contract-normal');
  console.assert(isolated && rejected === expected.error, 'contract-boundary');
}
experiment();
```

挑战第 3 题只有代码框。请把原始预测、错项原因、实测和对照记录写成注释，避免执行时出现语法错误。

首轮 alias 应为 true，x 应为数字 1，time 为 0，graph 各项为 true。函数带有行为，克隆算法无法重建它的执行环境，所以单独拒绝并记录 DataCloneError。不能据此拒绝上面的普通数据。再回看地址示例，两个字段仍应共享同一份新地址。

afterA、beforeB 和 afterB 按 A、B、fixture 的顺序都应为 [1,1,1]。两个新值都是 2，shared 为 true，same 为 false。数组应从 [1,4] 得到 [2,4]，8 号项原样返回。把生成 next 的一行换成下面两行再跑，original 也变成 [2,4]，array 为 false。撤掉这两行，恢复 map 那行再继续。

```diff example=js03-array
-  const next = rows.map(row => row.id === 7 ? { ...row, n: 2 } : row);
+  rows[0].n = 2;
+  const next = [...rows];
```

### 分开排查串改和克隆异常

每次重新复制原版。补丁中减号行换成加号行，去掉行首符号，反向交换即可撤销。先只改 B 的更新。

```diff example=js03-shallow-b
-  const nextB = { ...B, child: { ...B.child, n: 2 } };
+  const nextB = { ...B };
+  nextB.child.n = 2;
```

预期只改新 B，实际 beforeB 为 [1,1,1]，afterB 为 [2,2,2]。shared 和 same 都为真。**引用路径**说明谁能看到写入，**浅拷贝层级**说明为什么换了根仍写到 C1。两者共同解释串改。此时克隆各项都通过，循环处理解释不了这次写入。撤销补丁，为 child 单独建对象，确认旧 A、旧 B 和 fixture 都回到 1。

只改克隆这一行，再运行。

```diff example=js03-json-cycle
-    clone = structuredClone(fixture);
+    clone = JSON.parse(JSON.stringify(fixture));
```

预期得到新根，实际 error 为 TypeError，连副本都没建成。B 的隔离仍通过，说明修改路径不能解释这个异常。单独运行无环对照，删去 self 后异常消失，但日期变成字符串，两个集合变成没有条目的普通对象。JSON 只表示约定的数据，不能充当通用深拷贝。恢复结构化克隆，逐个核对类型、成员和自引用。

```js example=js03-json-control
const plain = { date: new Date(0), map: new Map([['x', 1]]), set: new Set([1]), child: { n: 1 } };
const result = JSON.parse(JSON.stringify(plain));
console.log(result.date); // => 1970-01-01T00:00:00.000Z
console.log(result.map instanceof Map, Object.keys(result.map).length); // => false 0
console.log(result.set instanceof Set, Object.keys(result.set).length); // => false 0
```

组合版在原版同时应用两块补丁。异常被捕获，所以第一条日志里能同时看到 TypeError 和 isolated 为 false。先撤销 JSON 补丁，串改仍在；再撤销 B 补丁，两项都通过。交换修复顺序复核一次。逐项记下输入、预期、实际、候选、反证、最小修复和每步回归。

### 只改已有键的值

复测从原版开始，只在 self 赋值后增加一行。运行后删去新增行，就能恢复数字 1。不要把故障补丁带进来。

```diff example=js03-retest
   fixture.self = fixture;
+  fixture.map.set('x', fixture);
```

```text
原图
self → fixture
map[x] → fixture
副本
self → clone
map[x] → clone
clone.child → C3 (n=1)
```

克隆时，同一个原对象只对应一个副本。第二次遇到根时沿用已建立的对应关系，所以现在 x 显示 clone。分别验证 `clone.map.get('x') === clone` 和 `clone.self === clone`，两条路径都不能回到 fixture。若把克隆结果的 x 错设为原根，self 仍为真，但 map 为假。撤销错误写入，再核对日期、Set、A/B、数组和原始预测。最后反向撤销补丁，验证 x 回到数字 1。

### 按需要选择比较和复制方式

| 你的实际需求 | 通常从哪里开始 | 需要确认的边界 |
| --- | --- | --- |
| 判断是否为同一对象 | `===` | 字段相同不代表身份相同 |
| 判断是否为同一个业务实体 | 比较稳定 ID | ID 的类型和所属范围 |
| 新建普通记录的外层容器 | 对象展开 | 嵌套引用与 getter |
| 更新嵌套状态并保留旧版本 | 沿路径复制，其他分支共享 | 后续不能直接修改共享分支 |
| 克隆可支持的数据图 | `structuredClone` | 支持的类型及转移副作用 |
| 与接口交换数据 | 明确 JSON 结构 | 丢失的类型是否符合约定 |

值、身份、复制和更新并不是四套孤立知识。判断一次修改会影响谁，先找共享引用；判断两份数据是否相同，先定义你要比较的是身份还是业务内容；需要副本时，再决定应该保留哪些类型与关系。

理解对象身份和属性读取后，可以选读 JS-07。想知道循环怎样逐个取值，看看[可迭代对象和迭代器的分工](../chinese-guides/js-07-iteration-metaprogramming-resources.md#可迭代对象和迭代器分工不同)。能预测两个游标交替读出的页码，就可以返回。想追踪一次属性读取经过了谁，可以看 [Proxy 怎样拦截操作](../chinese-guides/js-07-iteration-metaprogramming-resources.md#proxy-让普通操作经过一个入口)。

### 参考与延伸阅读

- [MDN：Data types and data structures](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Data_structures)——查阅原始类型、对象与类型转换的基础。
- [MDN：Equality comparisons and sameness](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Equality_comparisons_and_sameness)——需要确认某个 API 的相等规则时查表。
- [MDN：The structured clone algorithm](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Structured_clone_algorithm)——核对支持的数据类型及不会保留的对象特征。
- [MDN：Object.assign](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/assign)——进一步理解属性复制、getter 与 setter。
- [MDN：Object.freeze](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/freeze)——查阅冻结的范围与浅层限制。
