# JS-07 代理选读约定

2026-12-28（Asia/Shanghai），基线 `d20e7d0`。沿用[框架路线裁决](framework-foundation-route-contract.md)和 B01 现有概念映射。入口和停止位置属于本站教学安排。

| 从哪里来 | 最少读到哪里 | 返回前能解释什么 |
| --- | --- | --- |
| [VUE-02](../knowledge/chinese-guides/vue-02-ref-reactive-computed-boundaries.md#reactive-让对象属性访问经过代理) | [Proxy](../knowledge/chinese-guides/js-07-iteration-metaprogramming-resources.md#proxy-让普通操作经过一个入口) 的页码对照 | 原对象写入后，重新读取得到新值，但没有写入日志。回原课用 Vue 验证缓存 |
| [JS-03](../knowledge/chinese-guides/js-03-types-equality-copy-immutability.md#js-03) | 同一张访问路径表 | 页码相同，两个引用仍能作不同的 Map 键 |
| [JS-02](../knowledge/chinese-guides/js-02-prototype-object-model-this.md#getter-为什么也要关心接收对象) | [Reflect](../knowledge/chinese-guides/js-07-iteration-metaprogramming-resources.md#reflect-保留原本的读取关系) 的恢复行 | 查到 getter 的位置不变，重新从目标读取会改变 this |

Proxy 下方提供两条正文链接。除了接收对象，还可直接查[不变量](../knowledge/chinese-guides/js-07-iteration-metaprogramming-resources.md#代理必须尊重目标已经固定的事实)，按需回看 [PREJS-08](../knowledge/chinese-guides/javascript-property-descriptors.md#prejs-08)。无需先读迭代、资源清理或取消。每段重建自己的对象，先猜输出再运行。三个概念仍为 `proxy-identity`、`reflect-receiver`、`proxy-invariant`，实验仍为 `js07-proxy`、`js07-receiver`、`js07-invariant`。

## 阅读与考核边界

正文链接增加历史项，目录切换替换当前小节。返回时以真实来源链接为准。直接打开带片段的地址仍属查阅，没有来源就使用详情入口。只有主动从头阅读后才按整篇进度规则保存。沿用四篇的文件名、知识编码和整篇记录键，无迁移。

保留 `framework-foundation-v3` 的共同基础、方向和已审范围。JS-07 到 VUE-02 为 RELATED，直接前置只有 VUE-01。三门来源课程保留既有考核。正文中的参考链接可以随选节进入上下文，不递归展开 JS-07，也不添加作答项。旧挑战以保存的题面和评分依据为准。

## 一手资料核验

2026-12-28（Asia/Shanghai）查阅下列正文。MDN 为当日英文在线版，Vue 为当日中文 Vue 3 指南，两者均未按站点文档推断本地依赖版本。规范固定为 ECMA-262 第 16 版（2025）。

- [MDN handler.get 的不变量](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Proxy/Proxy/get#invariants)和[规范 10.5.8](https://tc39.es/ecma262/2025/multipage/ordinary-and-exotic-objects-behaviours.html#sec-proxy-object-internal-methods-and-internal-slots-get-p-receiver)说明不可写且不可配置的自有数据属性按 SameValue 核对。不可配置且没有 getter 的自有访问器只允许返回 undefined。第三次实验只改变 writable。
- [MDN Reflect.get](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Reflect/get#parameters)、[规范 28.1.5](https://tc39.es/ecma262/2025/multipage/reflection.html#sec-reflect.get)和[10.1.8.1 OrdinaryGet](https://tc39.es/ecma262/2025/multipage/ordinary-and-exotic-objects-behaviours.html#sec-ordinaryget)解释默认接收对象、沿原型查找及调用 getter 时传入的 this。
- [MDN handler.set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Proxy/Proxy/set#return_value)、[Reflect.set](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Reflect/set)、[规范 10.5.9](https://tc39.es/ecma262/2025/multipage/ordinary-and-exotic-objects-behaviours.html#sec-proxy-object-internal-methods-and-internal-slots-set-p-v-receiver)及[28.1.12](https://tc39.es/ecma262/2025/multipage/reflection.html#sec-reflect.set)支持完整转发参数并传回布尔结果。严格模式赋值失败会抛错。
- [MDN Proxy 私有字段与内部槽](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Proxy#no_private_field_forwarding)解释空处理器也可能导致方法调用失败。[Vue 响应式代理与原始对象](https://cn.vuejs.org/guide/essentials/reactivity-fundamentals#reactive-proxy-vs-original)解释身份差异和原对象写入不会触发更新。具体数值见[实测记录](js-07-proxy-reading-validation.md)。
