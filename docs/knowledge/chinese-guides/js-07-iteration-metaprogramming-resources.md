# JavaScript 知识点讲义

## JS-07 迭代协议、元编程与资源生命周期

数组、Set 和生成器都能放进 `for...of`，它们并不是同一种对象，却能被同一段循环使用。Proxy 也有类似的思路：读取属性、写入属性这些普通操作，可以由对象提供不同的实现。

这一篇关注“对象如何参与语言规定的操作”。先从逐项读取数据开始，再看中途停止时谁负责关闭资源，最后理解 Proxy 和 Reflect 怎样介入属性访问。前几篇讲过的闭包、`this`、对象身份和属性规则，会在这里汇合。

### 学习前先确认

- 直接前置：[异常、try/catch 与 finally](../chinese-guides/javascript-exceptions-and-finally.md#prejs-06) 用在同步清理中。只想读游标，知道闭包能记住变量就够了。
- 想理解异步等待和取消，再补 [Promise 与取消信号](../chinese-guides/javascript-promises-and-cancellation.md#prejs-07)。查代理的固定属性规则时，再看[属性描述符与对象不变量](../chinese-guides/javascript-property-descriptors.md#prejs-08)。

只来选读时，解决原课程的问题就可以返回。想做完整选修练习，先试着回答三个问题。缺哪一项就补哪一项，不检查阅读记录。

- 两个读者有各自的[游标](../chinese-guides/js-07-iteration-metaprogramming-resources.md#可迭代对象和迭代器分工不同)吗？生成器在哪里暂停，谁消费，谁归还？见[让资源的打开和关闭待在一起](../chinese-guides/js-07-iteration-metaprogramming-resources.md#让资源的打开和关闭待在一起)。
- 等待中谁收到取消信号，结果还属于当前列表吗？见[取消请求和停止消费需要合作](../chinese-guides/js-07-iteration-metaprogramming-resources.md#取消请求和停止消费需要合作)和 [JS-05 的过期判断](../chinese-guides/js-05-promise-errors-async-control-flow.md#取消之后仍要判断结果是否过期)。
- 原对象和代理是同一个对象吗？getter 用谁做接收对象，哪些属性不能改报？见[Reflect 保留原本的读取关系](../chinese-guides/js-07-iteration-metaprogramming-resources.md#reflect-保留原本的读取关系)，可补读 [JS-02 的 getter](../chinese-guides/js-02-prototype-object-model-this.md#getter-为什么也要关心接收对象)和 [JS-03 的对象身份](../chinese-guides/js-03-types-equality-copy-immutability.md#赋值之后谁和谁共用对象)。

每个示例都可以单独运行，`// =>` 标出预期输出。

### for of 为什么能读取不同的数据结构

`for...of` 并不要求输入必须是数组。它需要对象提供一条标准入口，告诉它如何逐个取得值。这个约定叫**可迭代协议（iterable protocol）**，入口是 `[Symbol.iterator]()`。

```js example=js07-builtins
console.log([...new Set(['前端', '前端', '设计'])].join(',')); // => 前端,设计
console.log([...'你好'].join(',')); // => 你,好
console.log([...new Map([['theme', '浅色']])][0].join('=')); // => theme=浅色
```

这些对象各自决定产出什么：Set 产出元素，字符串产出按 Unicode 码点迭代的字符串片段，Map 产出键值对。字符串迭代不等于按用户感知的完整字形切分，组合字符与复杂 emoji 可能由多个码点组成；需要按字形处理时，应使用相应的文本分段 API。

数组展开、数组解构等语法也会消费可迭代对象。但对象展开 `{ ...source }` 走的是自有可枚举属性复制规则，不读取迭代协议。这两种展开长得很像，实际入口不同，属性复制规则见 [JS-03：浅拷贝只复制一层](../chinese-guides/js-03-types-equality-copy-immutability.md#浅拷贝只复制一层)。

`for...in` 也不是 `for...of` 的别名。它枚举可枚举的字符串属性名，可能包含继承属性；`for...of` 消费迭代器提供的值。遍历数组元素时，一般先考虑后者或数组方法，不要用属性枚举来猜测元素顺序和范围。

这里的 `Symbol.iterator` 是语言约定的 Symbol 属性键。普通 Symbol 可以创建彼此不同的键，即使描述字符串相同，也不会因此成为同一个键；而这些 well-known Symbol 则是语言预先约定好的入口。它们不是私有属性，也不是防止别人访问的安全机制。使用协议时应取 `Symbol.iterator` 本身，不能用字符串 `'Symbol.iterator'` 代替。

### 可迭代对象和迭代器分工不同

**迭代器（iterator）**负责记住当前读到哪里。它提供 `next()`，每次返回一个结果对象：`value` 是产出的值，`done` 表示是否结束。可迭代对象则负责通过 `[Symbol.iterator]()` 提供迭代器。

把页码范围当作一本共享的书。集合保存起止页码，每个读者有自己的书签，也就是**游标**。`next` 通过闭包记住书签，下次从那里往后读。结果对象只报告这一次读到了什么。

让甲、乙按甲乙甲乙的顺序各读两次。两人都从第 2 页开始，乙第一次会拿到 2 还是 3？先把书签放在集合上，再把它移进创建迭代器的方法里。

```js example=js07-iterator
function pageRange(start, end, shared) {
  let common = start;
  return {
    [Symbol.iterator]() {
      let own = start;
      return {
        next() {
          const page = shared ? common++ : own++;
          if (page > end) return { done: true };
          return { value: page, done: false };
        },
      };
    },
  };
}
function alternate(shared) {
  const pages = pageRange(2, 4, shared);
  const a = pages[Symbol.iterator]();
  const b = pages[Symbol.iterator]();
  return [a, b, a, b].map(it => {
    const result = it.next();
    return result.done ? '完' : result.value;
  }).join(',');
}
console.log(alternate(true)); // => 2,3,4,完
console.log(alternate(false)); // => 2,2,3,3
const pages = pageRange(2, 4, false);
console.log([...pages].join(',')); // => 2,3,4
console.log([...pages].join(',')); // => 2,3,4
```

`common` 只有一份，甲读走 2 后乙就只能拿到 3。切到 `false`，每次调用 `[Symbol.iterator]()` 都创建一份 `own`。两人共享范围，却互不推进对方的位置。每次重跑 `alternate` 都从新范围开始。还拿不准变量属于哪次调用，可以回看 [JS-01 中多次创建独立状态](../chinese-guides/js-01-execution-context-scope-closure.md#两次创建会得到两份独立状态)。

从 JS-03 来的读者能解释第四次为什么读到“完”，就可以返回。想看同一个游标用两遍会怎样，接着读[生成器与一次性消费](../chinese-guides/js-07-iteration-metaprogramming-resources.md#生成器把暂停位置保存在函数里)。想知道为什么只显示第一页却多读一页，查[分页与读取失败](../chinese-guides/js-07-iteration-metaprogramming-resources.md#next-出错和消费者退出不是一回事)。遇到暂停处传值或抛错，再看[生成器控制](../chinese-guides/js-07-iteration-metaprogramming-resources.md#向暂停位置传值和抛错)。取页需要等待时，再看[异步取页](../chinese-guides/js-07-iteration-metaprogramming-resources.md#异步迭代把等待也纳入协议)。

仅有 `next()` 的对象是迭代器，却不一定能直接交给 `for...of`；还要看它是否也提供 `[Symbol.iterator]()`。许多内置迭代器让这个方法返回自己，因此既是迭代器，也是可迭代对象。

协议也有基本形状要求。`[Symbol.iterator]` 必须可调用并返回对象，`next` 必须是函数，`next()` 必须返回对象，不能只返回一个数字。`done: true` 的结果可以携带最终返回值，但 `for...of` 不会把这个最终值当作普通元素再处理一次。

### 生成器把暂停位置保存在函数里

**生成器（generator）**让我们用普通控制流程编写迭代器，不必手动维护所有状态。函数名之前的 `*` 声明生成器函数；调用它得到生成器对象，真正的函数体要等到 `next()` 才开始执行。

```js example=js07-generator
function* steps() {
  yield '准备';
  yield '执行';
  return '结束';
}

const iterator = steps();
console.log(JSON.stringify(iterator.next())); // => {"value":"准备","done":false}
console.log(JSON.stringify(iterator.next())); // => {"value":"执行","done":false}
console.log(JSON.stringify(iterator.next())); // => {"value":"结束","done":true}
console.log([...steps()].join(',')); // => 准备,执行
```

`yield` 产出一个值，并暂停在当前位置。下一次 `next()` 从暂停处继续，局部变量和控制流程也继续保留。`return` 则结束生成器；正如上面的输出所示，展开结果包含两次 `yield`，不包含最终 `return` 的值。

一个生成器对象通常只有一条前进的轨迹，读完不会自动倒带。需要再次遍历时，应再次调用生成器函数，得到新的对象。

```js example=js07-once
function* letters() {
  yield '甲';
  yield '乙';
}
const iterator = letters();
console.log([...iterator].join(',')); // => 甲,乙
console.log([...iterator].length); // => 0
console.log([...letters()].join(',')); // => 甲,乙
```

这也是“可迭代”不等于“可重复遍历”的原因。设计 API 时应说明传入的是可重复产生迭代器的集合，还是已经开始读取的一次性游标。否则，为了计算长度先展开一次，正式处理时可能已经没有数据了。

`yield*` 可以把一段迭代委托给另一个可迭代对象。它不是普通的函数调用，也不仅仅等同于复制一段 `for` 循环，迭代控制方法也会参与委托。首次使用时先理解值从哪里产出；需要双向通信或复杂组合时，再查询完整协议。

### 向暂停位置传值和抛错

生成器不只向外产出值，调用者也可以把值传回暂停位置。第一次 `next()` 负责启动生成器，此时还没有暂停的 `yield` 可接收参数；之后传给 `next(value)` 的值，会成为上一次 `yield` 表达式的结果。

```js example=js07-next-value
function* askName() {
  const name = yield '怎么称呼你';
  return `你好，${name}`;
}
const iterator = askName();
console.log(iterator.next().value); // => 怎么称呼你
console.log(iterator.next('小林').value); // => 你好，小林
```

`iterator.throw(error)` 则像在当前暂停的 `yield` 处抛出异常。生成器内部可以捕获并继续，也可以让异常向外传播；它并不保证每次都结束生成器。需要测试失败清理时，应确认异常具体从哪里进入，以及内部有没有恢复逻辑。

```js example=js07-throw
const events = [];
function* read() {
  try {
    yield '第一项';
  } finally {
    events.push('关闭');
  }
}
const iterator = read();
iterator.next();
try {
  iterator.throw(new Error('停止'));
} catch (error) {
  events.push(error.message);
}
console.log(events.join(' → ')); // => 关闭 → 停止
```

### 让资源的打开和关闭待在一起

在 JS-01 里，订阅事件的人拿到一个撤销函数。现在把订阅换成借用一个读取位置。谁借到它，谁就要安排好归还，即使调用者只想看第一行。

先不用循环。猜一猜，`return` 已经选好了结果，调用者拿到它时，位置还在占用吗？

```js example=js07-borrow
function firstLine() {
  const slots = new Set();
  slots.add('读者');
  try {
    return '第一行';
  } finally {
    slots.delete('读者');
    console.log(slots.size); // => 0
  }
}
console.log(firstLine()); // => 第一行
```

离开 `try` 时先执行 `finally`，所以先看到 0。换成抛错也会经过这里。可回看 [PREJS-06 的异常与清理](../chinese-guides/javascript-exceptions-and-finally.md#prejs-06)。

如果下一行要等读者开口再取，就需要能暂停的函数。`function*` 声明生成器函数，调用后得到一个迭代器。循环 `for...of` 每轮调用它的 `next()`，第一次才启动函数。`yield` 交出一行并停在原地，此时还占着位置。再调 `next()` 就继续，改调 `return()` 则请求提前结束，给函数机会执行清理。

想逐步查看返回值，可以补读[生成器的暂停位置](../chinese-guides/js-07-iteration-metaprogramming-resources.md#生成器把暂停位置保存在函数里)或[迭代器的结果对象](../chinese-guides/js-07-iteration-metaprogramming-resources.md#可迭代对象和迭代器分工不同)。

下面用内存记录模拟资源，不访问真实文件或网络。一次观察正常读完、主动停止和消费者处理失败三条路径。

```js example=js07-cleanup
function inspect(mode) {
  const events = [];
  function* readRows() {
    events.push('打开');
    try {
      yield '第一行';
      yield '第二行';
    } finally {
      events.push('关闭');
    }
  }

  try {
    for (const row of readRows()) {
      events.push(row);
      if (mode === 'stop') break;
      if (mode === 'error') throw new Error('处理失败');
    }
  } catch (error) {
    events.push(error.message);
  }
  return events.join(' → ');
}

console.log(inspect('all')); // => 打开 → 第一行 → 第二行 → 关闭
console.log(inspect('stop')); // => 打开 → 第一行 → 关闭
console.log(inspect('error')); // => 打开 → 第一行 → 关闭 → 处理失败
```

正常读完时，生成器执行到函数结尾，经过 `finally`。消费者提前停止时，`for...of` 会调用迭代器提供的 `return()`，通知它结束；对于这个生成器，控制流程会进入 `finally`。消费者自己的代码抛错，也会触发相应的关闭流程，然后错误继续向外传播。

因此，清理不等于吞掉失败。调用方仍应决定错误怎样呈现或恢复；生成器负责把自己取得的资源交还。真实的关闭操作可能失败，最好设计为可重复调用且不会重复释放，并避免在 `finally` 中随意 `return` 覆盖原始结果。基础规则见[异常与 finally](../chinese-guides/javascript-exceptions-and-finally.md#prejs-06)。

从 JS-01 来的读者能指出后两次是谁通知关闭，就可以返回。想核对读取失败时谁收尾，继续看下一节。需要主动向暂停处送入错误，读[生成器的异常入口](../chinese-guides/js-07-iteration-metaprogramming-resources.md#向暂停位置传值和抛错)。只有取一页需要等待时，再读[异步迭代](../chinese-guides/js-07-iteration-metaprogramming-resources.md#异步迭代把等待也纳入协议)。

### next 出错和消费者退出不是一回事

读完第一页后，有两种错误很容易混淆。处理第 2 项失败，错误发生在循环体里，循环会找迭代器的 `return()`。请求第二页失败，错误来自 `next()`，循环不会再补调 `return()`。手写迭代器必须提供 `next`，可以另写 `return` 和 `throw`。下面只写前两个。

#### 先查漏掉的归还

读第一页时借走一个名额，第二页固定失败。如果把归还只放在 `return` 里，最后还有几个名额？把 `repair` 打开再试。再让循环提前退出，随后手动关闭一次，检查是否重复归还，保持输入和名额不变。

```js example=js07-next-error
function inspect(mode, repair) {
  const pages = [[1, 2], [3, 4]];
  const events = [];
  const failure = new Error('读取失败');
  let free = 1, returns = 0, closeCount = 0;
  let index = 0, held = false;
  function release() {
    if (repair && !held) return;
    held = false;
    free++;
    closeCount++;
    events.push('释放');
  }
  const cursor = {
    [Symbol.iterator]() { return this; },
    next() {
      if (index === 0) {
        free--;
        held = true;
        events.push('打开');
      }
      if (!held) return { done: true };
      events.push('取' + (index + 1));
      if (index === 1) {
        events.push('读错');
        if (repair) release();
        throw failure;
      }
      return { value: pages[index++], done: false };
    },
    return() {
      returns++;
      events.push('return');
      release();
      return { done: true };
    },
  };
  try {
    for (const page of cursor) {
      for (const item of page) events.push('用' + item);
      if (mode === '重复') break;
    }
    if (mode === '重复') cursor.return();
  } catch (error) {
    if (error !== failure) throw error;
    events.push(error.message);
  }
  console.log(events.join(' '), returns, closeCount, free);
}
inspect('失败', false); // => 打开 取1 用1 用2 取2 读错 读取失败 0 0 0
inspect('失败', true); // => 打开 取1 用1 用2 取2 读错 释放 读取失败 0 1 1
inspect('重复', false); // => 打开 取1 用1 用2 return 释放 return 释放 2 2 2
inspect('重复', true); // => 打开 取1 用1 用2 return 释放 return 2 1 1
```

最后三列是调用 `return` 的次数、执行归还的次数、剩余名额。前两行都收到同一个读取错误，循环一次也没通知关闭。修复时在抛错前交还名额。后两行中，`break` 已通知一次，调用者又手动通知一次。故障版凭空多出一个名额，修复版用 `held` 拦住第二次归还。两组分别切回 `false` 就能重现故障。每次调用都会重新创建输入和名额。这个游标专门模拟第二页失败，正常耗尽看下一个实验。

#### 再查多读的一页

如果还不熟悉暂停与关闭，可以先读[只取一行的例子](../chinese-guides/js-07-iteration-metaprogramming-resources.md#让资源的打开和关闭待在一起)。下面仍用 `[[1,2],[3,4]]`。一次 `next()` 交出整页，消费者才逐项使用。预测一下，停在第 2 项之后，只凭“用1 用2”能判断有没有请求第二页吗？

`take` 记录真正的取页动作，`yield` 交付一页。外面包一层游标，原样转发给生成器，顺便记下谁调用了 `return` 或 `throw`。释放时把借走的名额还到池中。每行末尾依次列出请求页码、return 次数和释放次数。

```js example=js07-pages
function run(mode, prefetch = false) {
  const pages = [[1, 2], [3, 4]];
  const pool = ['名额'];
  const events = [], requests = [];
  const failure = new Error(mode === '注入' ? 'stop' : '处理失败');
  let returns = 0, closeCount = 0;
  function take(page) {
    requests.push(page);
    events.push('取' + page);
    return pages[page - 1];
  }
  function* read() {
    const slot = pool.pop();
    events.push('打开');
    try {
      const first = take(1);
      const second = prefetch ? take(2) : null;
      events.push('交1');
      yield first;
      const rest = second ?? take(2);
      events.push('交2');
      yield rest;
    } finally {
      pool.push(slot);
      closeCount++;
      events.push('释放');
    }
  }
  const source = read();
  const iterator = {
    [Symbol.iterator]() { return this; },
    next() { return source.next(); },
    return() {
      returns++;
      events.push('return');
      return source.return();
    },
    throw(error) {
      events.push('throw');
      return source.throw(error);
    },
  };
  function consume(page) {
    for (const item of page) events.push('用' + item);
  }
  try {
    if (mode === '手动' || mode === '注入') {
      consume(iterator.next().value);
      if (mode === '注入') iterator.throw(failure);
      iterator.return();
      iterator.return();
    } else {
      for (const page of iterator) {
        consume(page);
        if (mode === '停止') break;
        if (mode === '处理') throw failure;
      }
    }
  } catch (error) {
    if (error !== failure) throw error;
    events.push(error.message);
  }
  if (closeCount !== 1 || pool.length !== 1 || pool[0] !== '名额') {
    throw new Error('归还异常');
  }
  const requested = requests.join(',');
  console.log(events.join(' '), requested, returns, closeCount);
  if (requested !== (mode === '读完' ? '1,2' : '1')) {
    throw new Error('多读或漏读');
  }
}
run('读完'); // => 打开 取1 交1 用1 用2 取2 交2 用3 用4 释放 1,2 0 1
run('停止'); // => 打开 取1 交1 用1 用2 return 释放 1 1 1
run('处理'); // => 打开 取1 交1 用1 用2 return 释放 处理失败 1 1 1
run('手动'); // => 打开 取1 交1 用1 用2 return 释放 return 1 2 1
run('注入'); // => 打开 取1 交1 用1 用2 throw 释放 stop 1 0 1
```

把第二个调用改成 `run('停止', true)`。现在输出 `打开 取1 取2 交1 用1 用2 return 释放 1,2 1 1`，随后页码断言抛出“多读或漏读”。两次屏幕上都只有 1、2，但预取发生在第一次暂停之前，退出无法撤回已经做完的工作。删掉第二个参数再运行，取第二页的动作就留在第一次暂停之后。每次调用都新建数据、资源、游标和日志。

**同一页之后，谁接手？**

| 路径 | 下一步与归还时机 |
| --- | --- |
| 读完 | 循环再取一次，生成器归还后报告结束，无关闭通知 |
| break | 循环调 return，生成器归还 |
| 处理失败 | 循环调 return，归还后原错误传出 |
| 读取失败 | 生产者在 next 内归还并抛错 |
| 手动结束 | 调用者两次调 return，只首次进入清理 |
| 注入异常 | 调用者调 throw，生成器归还后传出 stop |

这里的 `failure` 在注入分支就是 `new Error('stop')`，提前保存它是为了核对传出的错误对象。这和直接写 `iterator.throw(new Error('stop'))` 的注入方式相同。调用者第一次推进后，生成器停在 `yield first`。循环体抛错会走关闭入口，直接调用 `iterator.throw(failure)` 才会在暂停处抛错。这里生成器没有捕获它，所以第二页没有被请求。若内部捕获后又产出值，调用者就要继续处理返回结果。只归还一次是这里的资源约定，普通迭代器不会自动替你保证。

#### 最后排除重复消费

如果第二次连第一页也没显示，先检查是否复用了已经读完的游标。这里记录实际取过的页码，逐次比较同一游标和新游标。

```js example=js07-reuse
function* open() {
  const pages = [[1, 2], [3, 4]];
  for (let i = 0; i < pages.length; i++) {
    console.log('取' + (i + 1));
    yield pages[i];
  }
}
const cursor = open();
console.log([...cursor].flat().join(',')); // => 取1
// => 取2
// => 1,2,3,4
console.log([...cursor].length); // => 0
console.log([...open()].flat().join(',')); // => 取1
// => 取2
// => 1,2,3,4
```

第二次展开没有任何取页记录。重新调用 `open()` 才会从第一页开始。预取的特征恰好不同，第一次消费还没结束就出现了多余的取页记录。

另一个边界是直接调用 `next()` 的代码。如果调用者只取一个值，随后丢下迭代器，垃圾回收不会替它可靠调用 `return()`。手动读取也需要在自己的 `finally` 中主动关闭；资源释放不能寄希望于对象何时被回收。

如果生成器尚未开始执行，就对它调用 `return()`，函数体内的 `finally` 也不会被进入。因此，尽量在生成器真正开始工作时再取得资源，不要提前打开一个资源，再假设未启动的生成器总能替你关掉。

### return 请求结束但清理代码也可能暂停

通常我们希望清理一次完成，但生成器允许在 `finally` 内再次 `yield`。此时 `return()` 的结果可能是 `done: false`，还需要继续恢复执行。

```js example=js07-return-yield
function* unusual() {
  try {
    yield '正文';
  } finally {
    yield '清理中的暂停点';
  }
}
const iterator = unusual();
iterator.next();
console.log(JSON.stringify(iterator.return('结束'))); // => {"value":"清理中的暂停点","done":false}
console.log(JSON.stringify(iterator.next())); // => {"value":"结束","done":true}
```

这个例子用于理解语言边界，并不是推荐的资源管理写法。循环调用 `return()` 后不会为了等清理完成而无限替你调用 `next()`。承担资源释放责任的 `finally` 应尽量直接完成；异步清理需要等待时，可以在异步生成器的 `finally` 中 `await`，不需要借助额外产出值来表达。

### 异步迭代把等待也纳入协议

**异步迭代器（async iterator）**把“取下一个结果”变成可以等待的操作。入口是 `[Symbol.asyncIterator]()`，`next()` 返回的结果可通过 Promise 提供。`for await...of` 按次等待结果，很适合逐页、逐块消费数据。

从 JS-05 或同步清理跳到这里，可以直接做下面两组实验。每次调用 `next()` 是一次推进。等待它兑现后，`done: false` 表示有数据可交付，`done: true` 表示已经结束。下面一次交一页。停止领取后还要等清理完成，才能把借来的名额给别人用。

按需补读[同步游标](../chinese-guides/js-07-iteration-metaprogramming-resources.md#可迭代对象和迭代器分工不同)、[生成器停在哪里](../chinese-guides/js-07-iteration-metaprogramming-resources.md#生成器把暂停位置保存在函数里)或 [PREJS-07 的等待过程](../chinese-guides/javascript-promises-and-cancellation.md#暂停函数不等于暂停页面)。不用先读代理和属性描述符。

下面仍用内存模拟异步读取，避免把网络状态混入语言概念。`async function*` 同时提供异步等待和生成器的暂停能力。

```js example=js07-async
async function inspectPages() {
  const events = [];
  async function* pages() {
    events.push('打开');
    try {
      yield await Promise.resolve('第一页');
      yield await Promise.resolve('第二页');
    } finally {
      await Promise.resolve();
      events.push('关闭');
    }
  }

  for await (const page of pages()) {
    events.push(page);
    break;
  }
  events.push('循环之后');
  console.log(events.join(' → ')); // => 打开 → 第一页 → 关闭 → 循环之后
}
await inspectPages();
```

提前退出时，`for await...of` 会等待关闭方法返回的结果，再继续循环后的代码，所以关闭发生在“循环之后”之前。自然结束和生产者失败同样需要在生产者内部处理好清理，不能把所有责任只放在外部循环。

`for await...of` 也可以消费同步可迭代对象，但涉及同步生成器产出 Promise、Promise 拒绝以及不同运行时版本时，应额外核对错误关闭行为。拥有异步资源的生产者，优先使用明确的异步生成器，并在自己的 `try/finally` 中等待操作与释放，避免依赖跨协议适配的细节。本节示例就采用这种组织方式。

这种消费方式会依次等待下一项，但不意味着生产者背后必然只有一个请求。生产者可能预取或并发工作。是否预取、预取多少、停止以后如何处理已启动工作，都需要 API 自己约定，循环语法不会替业务作出决定。

#### 先数交付的页，再数使用的项

把 `Promise.resolve([5])` 单独跑。猜一猜，第一次推进拿到的是数字 5，还是一页？第二次还会拿到 5 吗？

```js example=js07-one-page
async function* single() {
  yield await Promise.resolve([5]);
}
const it = single();
const first = await it.next();
console.log(JSON.stringify(first)); // => {"value":[5],"done":false}
for (const item of first.value) console.log(item); // => 5
console.log((await it.next()).done); // => true
```

`await` 等到数组，`yield` 把整个数组交给调用者。拆开这一页的是内层循环。下面换回同步实验的两页，仍在用完 1、2 后决定是否停止，不把 5 追加为第三页。

#### 谁发出关闭请求，谁等到归还

先只看末尾五次调用。预测哪几行有“请关”，哪几行有“取2”。再运行整段，对照 `// =>`。每次调用都重新借一个名额。外层游标记录关闭通知，生成器负责归还。第二页由实验决定兑现或拒绝，清理也要跨过一次等待。

```js example=js07-page-close
async function trace(mode) {
  const data = [[1, 2], [3, 4]];
  const pool = ['名额'], log = [];
  const readError = new Error('读取失败');
  const useError = new Error('处理失败');
  let closeCount = 0;
  async function* pages() {
    const slot = pool.pop();
    log.push('借');
    try {
      for (const [i, page] of data.entries()) {
        log.push('取' + (i + 1));
        yield await new Promise((resolve, reject) => {
          if (i === 1 && mode === '读错') reject(readError);
          else resolve(page);
        });
      }
    } finally {
      log.push('清理开始');
      await Promise.resolve();
      pool.push(slot);
      closeCount++;
      log.push('清理结束');
    }
  }
  const source = pages();
  const cursor = {
    [Symbol.asyncIterator]() { return this; },
    next() { return source.next(); },
    return(value) {
      log.push('请关');
      return source.return(value);
    }
  };
  function use(page) {
    log.push('交' + page.join(','));
    for (const item of page) log.push('用' + item);
  }
  try {
    if (mode === '手动') {
      const step = await cursor.next();
      use(step.value);
      log.push('停', String(step.done));
      const end = await cursor.return('结束');
      log.push(end.value + end.done);
    } else {
      for await (const page of cursor) {
        use(page);
        if (mode === '早退') { log.push('停'); break; }
        if (mode === '用错') { log.push('停'); throw useError; }
      }
      log.push('循环后');
    }
  } catch (error) {
    if (error !== readError && error !== useError) throw error;
    log.push(error.message);
  }
  if (pool.length !== 1 || pool[0] !== '名额' || closeCount !== 1) {
    throw new Error('归还不符');
  }
  console.log(mode, log.join(' '), closeCount);
}
await trace('读完');
// => 读完 借 取1 交1,2 用1 用2 取2 交3,4 用3 用4 清理开始 清理结束 循环后 1
await trace('早退');
// => 早退 借 取1 交1,2 用1 用2 停 请关 清理开始 清理结束 循环后 1
await trace('用错');
// => 用错 借 取1 交1,2 用1 用2 停 请关 清理开始 清理结束 处理失败 1
await trace('读错');
// => 读错 借 取1 交1,2 用1 用2 取2 清理开始 清理结束 读取失败 1
await trace('手动');
// => 手动 借 取1 交1,2 用1 用2 停 false 请关 清理开始 清理结束 结束true 1
```

| 停在哪里 | 谁继续执行，还要等什么 |
| --- | --- |
| 两页用完 | 循环再推进一次，生产者归还后才报告耗尽 |
| 提前退出 | 循环请求关闭，清理结束才走到循环后 |
| 处理失败 | 循环通知关闭，清理后外层接到处理错误 |
| 读取失败 | 生产者清理，推进拒绝后外层接到读取错误 |
| 手动结束 | 调用者请求关闭，归还后才拿到结束值 |

“读错”没有“请关”。等待 `next()` 就失败了，循环体根本没拿到第二页。这里靠生成器自己的 `finally` 收尾。“手动”的 `false` 是第一页的 `done`，此时停在 `yield`，没有在读第二页。只想核对同步清理的读者现在可以返回。

如果第二次推进已经发出，还能靠同一个方法打断等待吗？继续做[第二页等待中的取消实验](../chinese-guides/js-07-iteration-metaprogramming-resources.md#取消请求和停止消费需要合作)。

### 取消请求和停止消费需要合作

直接来查取消时，先区分两个位置。下面的例子停在两项之间，后一项还没开始。下一组实验则先确认第二页已经在读，再尝试停止。想先看一次推进如何交出整页，可以回到[异步分页的关闭顺序](../chinese-guides/js-07-iteration-metaprogramming-resources.md#异步迭代把等待也纳入协议)。

Promise 没有内置的取消状态。`AbortController` 负责发出取消信号，真正执行工作的代码需要观察这个信号。调用生成器的 `return()` 也不会神奇地打断一项完全不支持取消的网络操作。

```js example=js07-cancellation
async function inspectCancellation() {
  const events = [];
  const controller = new AbortController();
  async function* records(signal) {
    events.push('打开');
    try {
      for (const value of ['甲', '乙']) {
        signal.throwIfAborted();
        yield await Promise.resolve(value);
      }
    } finally {
      events.push('关闭');
    }
  }

  try {
    for await (const value of records(controller.signal)) {
      events.push(value);
      controller.abort();
    }
  } catch (error) {
    events.push(error.name);
  }
  console.log(events.join(' → ')); // => 打开 → 甲 → 关闭 → AbortError
}
await inspectCancellation();
```

这个例子在读取每一项之前检查信号，因此第一项后发出的取消，会在下一次推进时被发现。真实 `fetch` 应接收同一个 `signal`，由它响应等待过程中的取消；如果只是发出信号，却没传给实际工作，也没有主动检查，就不能承诺立即停止。

要分清三件事：消费者不再需要结果，生产者停止尚在进行的工作，以及双方关闭已经取得的资源。它们相互关联，却不自动等价。对于流，还需区分释放 reader 的锁与取消底层流，两种操作也不一定承担相同责任。进一步的异步背景见 [Promise 与取消信号](../chinese-guides/javascript-promises-and-cancellation.md#prejs-07)。

#### 等第二页确实开始再离开

设想你看完第一页后打开了另一份列表。旧列表刚发出第二次 `next()`。现在有两个决定要做：能否让读取停下来？如果仍收到一页，能否写到屏幕上？

先看下面的 `await started`。只有登记好第二页的完成入口，读取函数才通知外面“已经开始”。`finish()` 模拟数据到达，传入错误则模拟读取失败。取消时也走同一个出口，移除监听、结束工作、拒绝等待。即使漏传信号，实验最后仍会主动放行，不靠猜测延时。

预测“漏传”“响应”“排队”三行中，停止后谁还在读，谁会交出 3、4。每行的“在读”是发出指令后、手动放行前的读数。末尾依次是屏幕内容、工作数、监听数、归还次数和可用名额。

```js example=js07-pending
async function inspect(mode) {
  const controller = new AbortController();
  const { signal } = controller;
  const reason = new Error('离开');
  const failure = new Error('读取失败');
  const data = [[1, 2], [3, 4]];
  const pool = ['名额'], screen = [], log = [];
  let active = 0, listeners = 0, closes = 0;
  let current = true;
  let markStarted, finish;
  const started = new Promise(resolve => { markStarted = resolve; });

  function readSecond(token) {
    return new Promise((resolve, reject) => {
      token?.throwIfAborted();
      active++;
      log.push('取2');
      const stop = () => finish(token.reason);
      finish = error => {
        if (!active) return;
        active--;
        if (token) {
          token.removeEventListener('abort', stop);
          listeners--;
        }
        if (error !== undefined) reject(error);
        else resolve(data[1]);
      };
      if (token) {
        token.addEventListener('abort', stop);
        listeners++;
      }
      markStarted();
    });
  }

  async function* pages() {
    signal.throwIfAborted();
    const slot = pool.pop();
    log.push('借', '取1');
    try {
      yield data[0];
      signal.throwIfAborted();
      yield await readSecond(mode === '漏传' ? undefined : signal);
    } finally {
      log.push('清理开始');
      await Promise.resolve();
      pool.push(slot);
      closes++;
      log.push('清理结束');
    }
  }

  const it = pages();
  function receive(step) {
    log.push('交' + step.value.join(',') + '/' + step.done);
    if (current) screen.push(...step.value);
  }
  if (mode === '预取消') controller.abort(reason);
  try {
    receive(await it.next());
    const pending = it.next();
    await started;
    if (mode === '正常') finish();
    else if (mode === '读错') finish(failure);
    else {
      current = false;
      log.push('停');
      if (mode === '排队') {
        log.push('请关');
        const closing = it.return('结束');
        log.push('在读' + active);
        finish();
        receive(await pending);
        const end = await closing;
        log.push(end.value + '/' + end.done);
      } else {
        controller.abort(reason);
        log.push('在读' + active);
        finish();
      }
    }
    if (mode !== '排队') receive(await pending);
  } catch (error) {
    if (error !== reason && error !== failure) throw error;
    log.push(error.message);
  }
  for (const label of ['关', '再关']) {
    const end = await it.return(label);
    log.push(end.value + '/' + end.done);
  }
  console.log(mode, log.join(' '), screen.join(',') || '空',
    active, listeners, closes, pool.length);
  if (active || listeners || pool[0] !== '名额' || pool.length !== 1 ||
      closes !== Number(mode !== '预取消')) throw new Error('资源不符');
  if (!current && screen.length !== 2) throw new Error('迟到写入');
  return { log, screen, active, listeners, closes, pool };
}
for (const mode of ['预取消', '正常', '读错', '漏传', '响应', '排队']) {
  await inspect(mode);
}
// => 预取消 离开 关/true 再关/true 空 0 0 0 1
// => 正常 借 取1 交1,2/false 取2 交3,4/false 清理开始 清理结束 关/true 再关/true 1,2,3,4 0 0 1 1
// => 读错 借 取1 交1,2/false 取2 清理开始 清理结束 读取失败 关/true 再关/true 1,2 0 0 1 1
// => 漏传 借 取1 交1,2/false 取2 停 在读1 交3,4/false 清理开始 清理结束 关/true 再关/true 1,2 0 0 1 1
// => 响应 借 取1 交1,2/false 取2 停 在读0 清理开始 清理结束 离开 关/true 再关/true 1,2 0 0 1 1
// => 排队 借 取1 交1,2/false 取2 停 请关 在读1 交3,4/false 清理开始 清理结束 结束/true 关/true 再关/true 1,2 0 0 1 1
```

从输出中找“取2”，沿着这一行往右读。

- **漏传**时，外面的信号已经取消，里面仍有一份工作。直到手动放行，推进才兑现。调用者收到整页，但列表已经过期，屏幕仍是 1、2。随后第一次“关”才让暂停的生成器清理。
- **响应**时，监听函数先把工作数降到 0。后来的 `finish()` 已经无事可做。第二次推进等生成器清理完才以原来的“离开”拒绝。对照“读错”，两者都没交付第二页，但错误对象不同。这里用两个已知的 Error 对象核对身份，陌生错误继续抛出。
- **排队**时，没有发取消信号。异步生成器按顺序处理请求，`return('结束')` 排在未完成的推进后。放行前仍在读，放行后推进给出第二页，关闭请求最终给出 `{ value: '结束', done: true }`。如果先等关闭再放行，两边都会一直等。这里记录的是调用者读到结果的顺序，生成器可以在调用者恢复前就开始收尾。

“预取消”连借用都没发生，所以归还为 0。“正常”拿完两页后主动关，和上一节再推进到耗尽的做法不同。每行最后都再次请求结束，核对可用名额仍为 1。只还一次靠这段代码把归还集中在一个出口，其他迭代器要另查实现。

#### 每次只改一处再恢复

1. 把 `readSecond(mode === '漏传' ? undefined : signal)` 改成 `readSecond()`。现在“响应”也会显示“在读1”并交付第二页。恢复参数后重跑，应重新看到“在读0”和“离开”。
2. 去掉 `if (current)`，保留写入。观察“漏传”的屏幕变成 1、2、3、4，随后报“迟到写入”。恢复判断。真实页面可用[JS-05 的版本判断](../chinese-guides/js-05-promise-errors-async-control-flow.md#新请求开始后旧请求的清理也可能过期)保护数据和加载状态。
3. 在 `closes++` 后再写一次 `pool.push(slot)`。正常行最后两数变成 1、2，计数器漏记了额外归还，名额检查仍会报错。删掉多余一行。

每次重新运行整段，信号、等待、名额和计数都会重建。如果能说出停止后还有谁在工作、谁可以更新屏幕、哪一步说明资源已经归还，就可以用“返回原文位置”逐层返回。要复习如何移除监听，回看 [JS-05 的可取消等待](../chinese-guides/js-05-promise-errors-async-control-flow.md#可取消的等待需要处理开始前和结束后的情况)。

### Proxy 让普通操作经过一个入口

从 JS-03 或 VUE-02 来的读者可以从这里开始，不用先读迭代器。先想一个问题：两次写入都能改变页码，为什么日志只记下一次？

**目标对象** `raw` 保存页码。用 **Proxy** 创建的代理对象 `proxy` 是访问它的另一个入口。`new Proxy(raw, handler)` 的第二个参数是**处理器**，里面的 `get` 和 `set` 是**拦截函数（trap）**。通过代理读或写属性时，对应的函数先记一笔，再用 **Reflect** 把操作转交给目标。

从第 1 页开始，先分别读两次，再通过代理写 2、通过原对象写 3。预测每一步会留下什么记录，最后再通过代理读一次。每次调用 `report` 都清空刚才的记录。

```js example=js07-proxy
const raw = { page: 1 };
const events = [];
const handler = {
  get(object, key, receiver) {
    events.push('get ' + key);
    return Reflect.get(object, key, receiver);
  },
  set(object, key, value, receiver) {
    events.push('set ' + key + '=' + value);
    return Reflect.set(object, key, value, receiver);
  },
};
const proxy = new Proxy(raw, handler);
function report(value) {
  console.log(value, events.splice(0).join(',') || '无');
}
console.log(proxy === raw); // => false
report(proxy.page); // => 1 get page
report(raw.page); // => 1 无
proxy.page = 2;
report(raw.page); // => 2 set page=2
raw.page = 3;
report(raw.page); // => 3 无
report(proxy.page); // => 3 get page
```

| 操作 | 路径与结果 |
| --- | --- |
| 代理写 2 | proxy → set → raw，页码变成 2 |
| 原对象写 3 | 直接写 raw，页码变成 3，没有记录 |
| 代理再读 | proxy → get → raw，读到 3，只记录读取 |

写完用 `raw.page` 核对，可以避免检查本身触发 `get`。试把第一处写入后的检查换成 `report(proxy.page)`，就会多出 `get page`。那是你为了打印结果做的读取。改回去再跑，写入行就只剩 `set page=2`。

用代码介入对象操作规则，是**元编程（metaprogramming）**的一种用法。两条路径在这里读到同一个值，但 `proxy !== raw`，用它们作 Map 的键会得到两个条目。普通代理也不会自动包装嵌套对象。这里没有实现依赖收集、缓存或通知。回到 VUE-02 的绕写实验，留意为什么直接读属性能看到新值，计算属性却还保留旧结果。

能解释哪次写入没有记录，就可以用“返回上一页”回到原文。想知道读取时谁充当 `this`，继续看 [Reflect 的接收对象](../chinese-guides/js-07-iteration-metaprogramming-resources.md#reflect-保留原本的读取关系)。想知道代理能否随意改变读到的值，可以直接看[代理的不变量](../chinese-guides/js-07-iteration-metaprogramming-resources.md#代理必须尊重目标已经固定的事实)。

### Reflect 保留原本的读取关系

读取 `child.label` 时，先找子对象自己的属性，找不到才沿原型继续找。本例把代理 `proxy` 设为子对象的原型。代理的 `get` 拦截这次读取，目标对象上的 `get label()` 则是读取属性时才执行的函数，叫 getter。两处都有 `get`，职责不同。

先猜 getter 里的 `this.name` 会取谁的名字。`Reflect.get(object, key, receiver)` 从 `object` 开始找属性，把 `receiver` 作为 getter 的 `this`。这个接收对象就是最初发起读取的 `child`。下面固定同一个子对象、原型和读取表达式，只切换转发方式。

```js example=js07-receiver
let keepReceiver = true;
let seen;
const target = {
  name: '目标对象',
  get label() {
    seen = this;
    return this.name;
  },
};
const proxy = new Proxy(target, {
  get(object, key, receiver) {
    return keepReceiver ? Reflect.get(object, key, receiver) : object[key];
  },
});
const child = Object.create(proxy);
child.name = '子对象';
function read() {
  seen = undefined;
  const name = child.label;
  console.log(seen === child, seen === target, name);
}
read(); // => true false 子对象
keepReceiver = false;
read(); // => false true 目标对象
keepReceiver = true;
read(); // => true false 子对象
```

两列布尔值直接核对 getter 中的 `this` 是否依次等于子对象、目标对象。中间那次 `object[key]` 从目标重新发起读取，等同于省略第三个参数的 `Reflect.get(object, key)`。目标自己成了接收对象。恢复第三个参数，名字也随之恢复。能解释中间一行就可以返回。若还分不清属性在哪、谁在读，可回看 [JS-02 的 getter 接收对象](../chinese-guides/js-02-prototype-object-model-this.md#getter-为什么也要关心接收对象)。

把代理自己作为 `Reflect.get` 的第一个参数会再次进入拦截函数，可能无限递归。写入也要保留接收对象，用 `return Reflect.set(object, key, value, receiver)` 传回成功与否。直接返回 `true` 并不会替你写入，返回 `false` 时严格模式下的赋值会抛出 TypeError。

### 代理必须尊重目标已经固定的事实

**不变量（invariant）**是代理必须遵守的目标对象约束。先只看目标自己的数据属性 `id`。它的值为 7，不能写入（`writable: false`），也不能重新配置（`configurable: false`）。这两个条件同时成立时，代理读取必须报告与目标相同的值。需要了解这些开关时，选读 [PREJS-08 属性描述符](../chinese-guides/javascript-property-descriptors.md#prejs-08)。

先正常转发，再让拦截函数返回 99。第三次保留 99，只把可写开关改成 `true`。预测哪次读不到结果。每次新建目标，因为已经锁定的属性不能直接改回可写。

```js example=js07-invariant
function probe(writable, fake) {
  const target = {};
  Object.defineProperty(target, 'id', {
    value: 7, writable, configurable: false,
  });
  const descriptor = Object.getOwnPropertyDescriptor(target, 'id');
  let offered;
  const proxy = new Proxy(target, {
    get(object, key, receiver) {
      offered = fake ? 99 : Reflect.get(object, key, receiver);
      return offered;
    },
  });
  let result;
  try {
    result = proxy.id;
  } catch (error) {
    if (!(error instanceof TypeError)) throw error;
    result = error.name;
  }
  console.log(descriptor.writable, descriptor.configurable,
    target.id, offered, result);
}
probe(false, false); // => false false 7 7 7
probe(false, true); // => false false 7 99 TypeError
probe(true, true); // => true false 7 99 99
```

每行依次是可写、可配置、目标实际值、拦截函数交出的值和调用者得到的结果。第二行证明函数已交出 99，但引擎检查时发现它与固定的 7 冲突，读取才抛错。第三行仍不可配置，却允许读到 99，目标也仍然是 7。要修复第二行，撤销伪造，按第一行转发即可。

其他属性要查各自的规则。例如不可配置的自有访问器属性若没有 getter，代理读取必须返回 `undefined`。枚举键、报告描述符和扩展对象也各有约束。

还有一类错误来自方法对接收对象的要求。Map、Date 的方法可能需要内部槽，类的方法也可能访问私有字段。代理自身未必拥有这些状态，即使没有拦截函数，调用也可能失败。统一用 `bind(target)` 又会改变方法身份和接收对象，应按实际方法验证。读到这里即可返回原课程。

### 用同一套问题检查协议和资源

| 需要确认的事情 | 迭代场景 | 代理场景 |
| --- | --- | --- |
| 从哪里进入 | `Symbol.iterator` / `Symbol.asyncIterator` | `get`、`set` 等 trap |
| 谁保存状态 | 集合、独立迭代器或一次性生成器 | 目标、代理及额外缓存 |
| 原本关系是否保留 | 值的顺序与每次遍历的独立性 | receiver、属性规则与对象身份 |
| 提前结束怎么办 | `return`、取消信号与清理 | 撤销代理或解除额外订阅 |
| 失败由谁负责 | 生产者失败与消费者失败分别处理 | 报告真实失败并遵守不变量 |

B01 到这里可以串成一条完整的理解路径：作用域决定函数怎样找到变量；对象与原型决定属性怎样被找到；相等和复制决定状态是否共享；协议则让这些对象参与循环、代理和资源管理。需要回看时，沿正文中的小节链接补充对应概念，再返回当前阅读位置即可，不必每次重新通读整篇。

### 在同一次运行中分开核对三个故障

从别的课程来查一个问题，解开疑问就可以返回原文。想参加 JS-07 专项选修考核，再用下面的脚本搭起同步基线。把它复制到 JS-07 详情里的练习区，先预测第一行。在这个任务中，哪怕第二页最后被丢弃，也不允许提前取它。

```js example=js07-audit runtime=project
const fixedInput = [[1, 2], [3, 4]];
const faults = [];
const pool = ['A'], events = [], loans = [], paid = [], used = [];
let starts = 0, returns = 0, closeCount = 0;
function* open() {
  const slot = pool.pop();
  loans.push(slot);
  const take = n => {
    events.push('取' + n);
    return fixedInput[n - 1];
  };
  function release() {
    pool.push(slot);
    paid.push(slot);
    closeCount++;
  }
  try {
    const first = take(1);
    const next = faults.includes('预取') ? take(2) : null;
    yield first;
    yield next ?? take(2);
  } finally {
    release();
    if (faults.includes('重复')) release();
  }
}
const source = open();
const iterator = {
  [Symbol.iterator]() { return this; },
  next() {
    events.push('推进');
    return source.next();
  },
  return() {
    returns++;
    return source.return();
  },
  throw(error) { return source.throw(error); },
};
function consume(page) {
  events.push('交' + page.join(','));
  used.push(...page);
}
starts++;
for (const page of iterator) {
  consume(page);
  break;
}
const target = Object.defineProperty({}, 'id', {
  value: 7, configurable: false, writable: false,
});
const proxy = new Proxy(target, {
  get(t, key, receiver) {
    return faults.includes('伪造') ? 99 : Reflect.get(t, key, receiver);
  },
});
let result;
try {
  result = proxy.id;
} catch (error) {
  if (!(error instanceof TypeError)) throw error;
  result = error.name;
}
const expected = ['推进 取1 交1,2', '1,2', 1, 1, 'A', 'A', 1, 'A', 7];
const actual = [events.join(' '), used.join(), starts, returns,
  loans.join(), paid.join(), closeCount, pool.join(), result];
console.log('fixedInput', JSON.stringify(fixedInput));
console.log('expected', JSON.stringify(expected));
console.log('actual', JSON.stringify(actual));
// => fixedInput [[1,2],[3,4]]
// => expected ["推进 取1 交1,2","1,2",1,1,"A","A",1,"A",7]
// => actual ["推进 取1 交1,2","1,2",1,1,"A","A",1,"A",7]
console.assert(JSON.stringify(actual) === JSON.stringify(expected), 'contract-normal');
console.assert(paid.length === 1 && paid[0] === loans[0] &&
  pool.length === 1 && pool[0] === loans[0], 'contract-boundary');
```

从左到右读实际值，依次是推进与交付顺序、使用的数字、启动次数、关闭通知次数、借到和还回的标识、实际归还次数、池中标识、代理读取结果。这里只有一个游标，循环推进它一次，生成器在第一次 yield 暂停。循环退出时通知它结束，生成器在 finally 中归还。没有借用就不用归还。显式管理资源意味着约定谁取得、何时释放、出错时如何收尾。它需要额外的清理代码，却让下一个借用者知道何时可以开始。

### 逐项撤销分页故障

每次只改上面脚本的 faults 数组，重跑整段就能重置池与游标。失败的断言是观察入口，先看 actual 各列。

- 放入 `'预取'`。第二次取页在第一次交付前，且只启动一次、只有一个推进。若记录没有顺序，再给每次启动和游标分配编号，区分另开循环和同一游标又推进了一次。
- 换成 `'重复'`。一次通知却还了两次 A。沿两处 release 调用检查，删掉多余出口。若允许重试，还要像“先查漏掉的归还”那样记录是否仍持有名额。
- 换成 `'伪造'`。读取抛出的 TypeError 留在最后一列。恢复转发，另用固定属性实验只改可写条件。getter 读错名字则查接收对象。
- 同时放入三项，按上面顺序每次删一项。第一次只恢复取页顺序，第二次池中只剩一个 A，最后读到 7。异步故障另跑“等第二页确实开始再离开”，不要用延时猜取消位置。

完整练习还要补齐异常和异步对照。把独立片段放入各自的花括号，等所有异步工作结束再汇总断言。两条自检分别核对正常与边界结果。提交时标明自己改过的行，并把失败时的原始记录放在验证栏。

### 参考与延伸阅读

- [MDN：Iteration protocols](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Iteration_protocols)——重点查询 `next`、`return` 以及生产者报错时的清理边界。
- [MDN：Generator.prototype.throw](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Generator/throw)——核对向暂停处注入异常与内部恢复。
- [MDN：Generator.prototype.return](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Generator/return)——进一步理解 `finally` 中出现暂停时的控制流程。
- [MDN：for await...of](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/for-await...of)——查询异步消费、提前关闭与同步迭代适配；边界行为还应在目标运行时实测。
- [MDN：Proxy](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Proxy)——查阅 trap、代理身份与内部槽限制。
- [MDN：Reflect.get](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Reflect/get)——确认 receiver 在 getter 读取中的作用。
- [MDN：Proxy get trap](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Proxy/Proxy/get)——查询不可配置属性对应的不变量。
