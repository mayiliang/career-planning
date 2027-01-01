import { JS07_ASSESSMENT_VERSION, JS02_ASSESSMENT_VERSION, JS06_ASSESSMENT_VERSION, JS03_ASSESSMENT_VERSION, JS01_ASSESSMENT_VERSION, WEB01_ASSESSMENT_VERSION, VUE05_ASSESSMENT_VERSION, VUE04_ASSESSMENT_VERSION, VUE03_ASSESSMENT_VERSION, VUE02_ASSESSMENT_VERSION, pilotNode, frameworkEntry, assessmentContractVersion, REACT04_ASSESSMENT_VERSION, REACT03_ASSESSMENT_VERSION } from '@career-atlas/shared';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { projectRoot } from '../config/index.js';
import { extractMaterialHeadings } from './knowledge-material.service.js';
import { moduleDebugHeadings, moduleRetestHeading } from './assessment/module-project.js';

// 按已审读的任务—机制关系选择完整小节（JS-07 也选独立的四级实验），不按词频猜测，不切开示例。
const mechanisms: Record<string, string[]> = {
  'JS-07': ['可迭代对象和迭代器分工不同', '生成器把暂停位置保存在函数里', '向暂停位置传值和抛错', '先查漏掉的归还', '再查多读的一页', '先数交付的页，再数使用的项', '谁发出关闭请求，谁等到归还', '等第二页确实开始再离开', '每次只改一处再恢复', 'Reflect 保留原本的读取关系', '代理必须尊重目标已经固定的事实', '在同一次运行中分开核对三个故障', '逐项撤销分页故障'],
  'JS-06': [
    '学习前先确认', '用两个文件建立公开入口', '先找到模块再连接导入导出',
    '模块图不是把代码按文字顺序粘起来', '实时绑定让读取跟着导出方变化', '循环依赖为什么会读到尚未初始化的变量',
    '拆开循环先重新划分谁依赖谁', '动态导入让可选功能有自己的失败入口', '顶层 await 把初始化等待传给依赖者',
    '导入时发生的副作用需要有人负责结束', '公共导出应该小于内部实现', '浏览器和 Node 共享语法但采用不同解析规则',
    '组合实验修好资料卡的模块边界', '核对完整修复后的结构', ...moduleDebugHeadings, moduleRetestHeading,
  ],
  'JS-02': ['学习前先确认', '对象自己没有的属性从哪里来', '共享方法不等于共享所有状态', '先找到函数再看怎样调用', 'call 和 bind 怎样明确调用对象', '箭头函数从外层取得 this', 'getter 为什么也要关心接收对象', 'new 怎样把实例接到原型上', 'class 把构造和共享方法放在一起', '进一步理解绑定函数与构造调用', '追踪五次调用和一次派发', '分别修复三处调用故障', '只替换登记的监听函数', '在页面上对照真实按钮'],
  'JS-03': ['学习前先确认', '先区分原始值和对象', '赋值之后谁和谁共用对象', '先预测十五次比较', '核对十五次比较', '相等比较先决定你想比较什么', 'typeof 和真假判断各自能告诉你什么', '转换类型时把意图写出来', '浅拷贝只复制一层', 'structuredClone 能解决什么不能解决什么', '不可变更新沿修改路径创建新对象', 'freeze 是保护措施不是更新策略', '从共享对象到独立快照', '分开排查串改和克隆异常', '只改已有键的值'],
  'JS-01': ['从一次函数调用看起', '名字沿源码的位置查找', '声明之前为什么有时能读有时会报错', '闭包让函数继续访问创建处的变量', '闭包保存的是变量还是快照', '两次创建会得到两份独立状态', '循环中的回调为什么会读到同一个数', '回调结束使用后要解除谁的引用', '等三个回调到齐再核对', '画出回调找到的变量', '分开修复三处故障', '从原版只改循环声明'],
  'JS-04': ['先区分现在调用和以后回调', 'Promise 的执行器现在就会运行', '状态已决定和结果已到手不是同一件事', '链上的返回值决定下一步收到什么', '用调用栈任务和微任务推演顺序', 'await 暂停的是当前异步函数', '微任务执行完不等于浏览器已经绘制', '并发从启动动作开始', '组合 Promise 不会自动取消工作', '限制并发需要推迟启动'],
  'JS-05': ['调用方等待的究竟是哪一件事', 'return 和 return await 的区别出现在错误边界内', 'catch 的位置决定它能处理哪些失败', '错误要保留原因也要补上当前语境', 'HTTP 失败和 Promise 拒绝需要分别判断', '两种 finally 的返回值不要混在一起', '一组工作需要先约定怎样算完成', '可取消的等待需要处理开始前和结束后的情况', '把领取取消和结果槽位放进同一个协议', '取消之后仍要判断结果是否过期', '新请求开始后旧请求的清理也可能过期', '区分取消与需要告知用户的失败', '重试前先问上一次可能已经做成了吗', '超时结束等待并不代表远端撤销'],
};
// 同一个阶段范围用于题面链接、模型正文和夹具摘要。
export function excludedStageHeadings(code: string, stage?: 'FIRST' | 'RETEST'): string[] {
  if (!stage) return [];
  if (code === 'JS-07') return stage === 'FIRST' ? ['再查多读的一页']
    : ['MDN Proxy', 'MDN Reflect', '异步迭代把等待也纳入协议', '取消请求和停止消费需要合作',
      ...mechanisms[code]!.filter(title => !['向暂停位置传值和抛错', '生成器把暂停位置保存在函数里', '再查多读的一页', '在同一次运行中分开核对三个故障'].includes(title))];
  if (code === 'JS-06') return stage === 'FIRST' ? [moduleRetestHeading] : moduleDebugHeadings;
  if (code === 'JS-02') return [stage === 'FIRST' ? '只替换登记的监听函数' : '分别修复三处调用故障'];
  if (code === 'JS-03') return [stage === 'FIRST' ? '只改已有键的值' : '分开排查串改和克隆异常'];
  if (code === 'JS-01') return [stage === 'FIRST' ? '从原版只改循环声明' : '分开修复三处故障'];
  if (code === 'WEB-01') return [stage === 'FIRST' ? '只把首次提示提前到失焦' : '分别破坏名称归焦和描述'];
  if (code === 'VUE-05') return [stage === 'FIRST' ? '只改变首次交付的结果' : '逐项复现工作区故障'];
  if (code === 'VUE-04') return [stage === 'FIRST' ? '只延迟查询确认' : '六个独立反例'];
  if (code === 'VUE-03') return [stage === 'FIRST' ? '只启用反转排序' : '四份独立的表单故障'];
  if (code === 'VUE-02') return stage === 'FIRST' ? ['只替换筛选容器'] : ['十项预测表', '逐个复现四种筛选故障'];
  if (code === 'REACT-03') return [stage === 'FIRST' ? '空数量复测' : '独立排错与空数量复测'];
  if (code === 'REACT-04') return [stage === 'FIRST' ? '独立交付立即失败时间线' : '从同一轮日志排除故障'];
  return [];
}
const frameworkMechanisms: Record<string, string[]> = {
  'WEB-01': ['先让页面结构能被说清楚', '链接负责去哪里按钮负责做什么', '用一个完整表单看清标签与提交', '名称描述与状态分别回答一个问题', 'FormData 收集的是可提交的字段', '先把原生校验用对再定制错误提示', '焦点表示键盘接下来会操作哪里', '用原生 dialog 完成一次进出弹窗', '动态提示要出现也要适度', '在同一页填写姓名和调整设置', '留下别人能复核的记录', '分别破坏名称归焦和描述', '只把首次提示提前到失焦'],
  'VUE-05': ['生命周期说明实例阶段不是所有变化的触发器', 'DOM 观察器必须与组件一起释放', 'watch 和 watchEffect 对依赖的认识不同', '清理属于每一轮工作必须尽早登记', 'DOM 更新前后可以通过一个小例子分清', '深度观察不是自动保存旧快照', 'KeepAlive 保留实例时需要暂停仍在运行的工作', '异步组件加载失败要重新建立可恢复入口', 'Suspense 协调等待错误边界负责恢复', '手动推进资料工作区', '沿日志核对六个时刻', '按实例查监听和草稿', '用键盘恢复报表', '比较五千项的观察范围', '逐项复现工作区故障', '只改变首次交付的结果'],
  'VUE-04': ['类型能说明允许的调用不能代替运行时解析', 'emit 不会沿组件树自动冒泡也不能用来等待保存', 'Teleport 移动 DOM 不改变组件的归属', '草稿保存与弹窗开关需要各自定义', '选通信方式之前先说明责任', '谁决定筛选结果', '日期组件附件', '六个独立反例', '只延迟查询确认'],
  'VUE-03': ['文本插值与属性绑定各有入口', 'v-if 与 v-show 决定的是两种保留方式', '列表 key 让输入跟随稳定身份', '事件处理器先提取当前任务需要的值', 'prevent 和 stop 处理不同的问题', 'v-model 根据原生控件选择值与事件', '输入过程允许暂时不是合法业务值', '中文输入先完成选词再提交意图', '三份同名资料的编辑页', '先看草稿再看焦点', '逐次核对提交记录', '四份独立的表单故障', '只启用反转排序', '自定义指令只承担清楚的 DOM 操作'],
  'VUE-02': ['十项预测表', '从一份会变化的资料数量认识 ref', 'reactive 让对象属性访问经过代理', '原对象变了不代表依赖收到通知', '整体替换时要保留被订阅的入口', '解构基本类型会取走当时的值', '自动解包取决于 ref 放在哪里', 'computed 让筛选结果跟着源状态变化', '筛选实验', 'computed 的 getter 只计算结果', '可写 computed 把编辑转换回源状态', '浅层响应式要求配套的更新方式', '外部实例和对象身份需要明确保留', '数据立即变化与 DOM 稍后更新可以同时成立', '逐个复现四种筛选故障', '只替换筛选容器'],
  'REACT-04': ['先判断是在计算展示还是连接外部系统', '依赖变化时先结束旧同步再开始新同步', '依赖数组说明读取关系不能充当运行次数开关',
    '请求能否取消和结果能否提交是两个问题', 'Strict Mode 帮你发现开始和结束不对称', '从组件的一轮连接抽出同步 Hook',
    '手动推进房间连接', '八个候选各自由谁触发', '让 B 在切换时失败', '从同一轮日志排除故障', '独立交付立即失败时间线'],
  "REACT-02": ["学习前先确认", "先为工作台里的数据找主人", "用完整组件追踪数据下行与意图上行", "props 表达组件需要什么而不是允许改什么", "用事件名称说明业务意图", "多个消费者共享状态时才向上提升", "children 让容器不必了解所有业务字段", "列表重排时让草稿跟着资料走", "订单筛选采用另一项业务约定", "运行单选订单的完整工程", "旧提交入口也必须经过当前状态", "固定错误版本与三项候选证伪", "双面板复测只改变打开数量", "订单合同的交付与回归清单"],
  'REACT-03': [
    '学习前先确认',
    '先列事实再决定哪些需要 state',
    '编辑文本和有效数量是两种不同的信息',
    '删除一份冗余数据比补一条同步更直接',
    '一份状态放在能协调使用者的地方',
    '受控值由外层决定非受控输入由 DOM 保存',
    '重置应跟随身份或明确动作',
    '同步价格与数量表单',
    '独立排错与空数量复测',
    '空数量复测',
  ],
  "REACT-01": [
    "学习前先确认",
    "建立可复现的练习工程",
    "组件先返回一份界面描述",
    "一次更新分成触发计算和提交",
    "三次加一先看它们实际提交了什么",
    "快照属于一次渲染而不是整个组件",
    "替换值与更新函数可以按顺序混合",
    "批处理不会把不同用户操作变成一次事务",
    "用手动释放回调固定观察顺序",
    "纯渲染允许 React 重新计算",
    "用相同输入复现纯度错误",
    "Strict Mode 的额外调用不是额外点击"
  ],
  "VUE-01": [
    "学习前先确认",
    "建立可复现的练习工程",
    "沿三个文件找到页面入口",
    "SFC 把同一组件的代码放在一起",
    "模块执行一次与每个实例执行不是一回事",
    "Vite 开发与生产使用同一份源码但处理方式不同",
    "目录随职责增长不必一开始就铺满层级",
    "别名需要让构建工具和类型工具指向同一处",
    "环境变量进入客户端以后就是公开配置",
    "Scoped CSS 限制选择器不隔离整个世界",
    "固定入口练习与单变量排错",
    "类型检查和构建各自回答不同问题"
  ]
};
const foundationGuides: Record<string, { guide: string; anchor: string }> = {
  'JS-07': { guide: 'js-07-iteration-metaprogramming-resources.md', anchor: 'js-07' },
  'JS-06': { guide: 'js-06-es-modules-module-boundaries.md', anchor: 'js-06' },
  'JS-02': { guide: 'js-02-prototype-object-model-this.md', anchor: 'js-02' },
  'JS-03': { guide: 'js-03-types-equality-copy-immutability.md', anchor: 'js-03' },
  'WEB-01': { guide: 'web-01-html-semantics-forms-accessibility.md', anchor: 'web-01' },
  'VUE-05': { guide: 'vue-05-lifecycle-effects-async-recovery.md', anchor: 'vue-05' },
  'VUE-04': { guide: 'vue-04-typed-components-slots-model-teleport.md', anchor: 'vue-04' },
  'VUE-03': { guide: 'vue-03-template-directives-events-forms.md', anchor: 'vue-03' },
  'VUE-02': { guide: 'vue-02-ref-reactive-computed-boundaries.md', anchor: 'vue-02' },
  'REACT-04': { guide: 'react-04-effects-external-sync-cleanup.md', anchor: 'react-04' },
  'REACT-02': { guide: 'react-02-component-boundaries-data-flow-composition.md', anchor: 'react-02' },
  'REACT-03': { guide: 'react-03-state-model-derived-controlled.md', anchor: 'react-03' },
};

const verifiedFixtures: Record<string, { version: string; blocks: string[]; multiFile?: boolean }> = {
  'JS-07': { version: JS07_ASSESSMENT_VERSION, blocks: ['js07-generator', 'js07-once', 'js07-next-value', 'js07-throw', 'js07-next-error', 'js07-pages', 'js07-iterator', 'js07-one-page', 'js07-page-close', 'js07-pending', 'js07-receiver', 'js07-invariant', 'js07-audit'] },
  'JS-06': { version: JS06_ASSESSMENT_VERSION, multiFile: true, blocks: [
    'js06-exports:money.mjs', 'js06-exports:main.mjs', 'js06-evaluation:settings.mjs', 'js06-evaluation:main.mjs',
    'js06-live-binding:counter.mjs', 'js06-live-binding:main.mjs', 'js06-cycle:a.mjs', 'js06-cycle:b.mjs', 'js06-cycle:main.mjs',
    'js06-directed-dependencies:base.mjs', 'js06-directed-dependencies:score.mjs', 'js06-directed-dependencies:main.mjs',
    'js06-dynamic-failure:chart.mjs', 'js06-dynamic-failure:main.mjs', 'js06-top-level-await:config.mjs', 'js06-top-level-await:main.mjs',
    'js06-lifecycle:observer.mjs', 'js06-lifecycle:main.mjs',
    'js06-study-package:node_modules/@example/study/package.json', 'js06-study-package:node_modules/@example/study/dist/index.js',
    'js06-study-package:node_modules/@example/study/dist/format.js', 'js06-study-package:node_modules/@example/study/dist/private.js',
    'js06-study-package:consumer.mjs',
    ...['index.html', 'main.mjs', 'boot.mjs', 'progress.mjs', 'rules.mjs', 'config.mjs', 'observer.mjs', 'chart.mjs'].map(file => 'js06-study-card:' + file),
    ...['base.mjs', 'rules.mjs', 'progress.mjs', 'main.mjs', 'observer.mjs'].map(file => 'js06-study-card-repair:' + file),
  ] },
  'JS-02': { version: JS02_ASSESSMENT_VERSION, blocks: ['js02-prototype', 'js02-shadow', 'js02-shared-array', 'js02-this', 'js02-bind', 'js02-arrow', 'js02-getter', 'js02-new', 'js02-new-return', 'js02-class', 'js02-bound-new', 'js02-receiver-v1', 'js02-direct', 'js02-arrow-fault', 'js02-return-fault', 'js02-button', 'js02-retest'] },
  'JS-03': { version: JS03_ASSESSMENT_VERSION, blocks: ['js03-primitives', 'js03-alias', 'js03-parameter', 'js03-predict', 'js03-equality', 'js03-samevalue', 'js03-typeof', 'js03-default', 'js03-conversion', 'js03-shallow', 'js03-getter-copy', 'js03-clone', 'js03-clone-error', 'js03-json', 'js03-update', 'js03-freeze', 'js03-graph-v1', 'js03-array', 'js03-shallow-b', 'js03-json-cycle', 'js03-json-control', 'js03-retest'] },
  'JS-01': { version: JS01_ASSESSMENT_VERSION, blocks: ['js01-call', 'js01-stack', 'js01-scope', 'js01-shadow', 'js01-initialization', 'js01-tdz-shadow', 'js01-counter', 'js01-live-binding', 'js01-independent', 'js01-loop', 'js01-cleanup', 'js01-binding-v1', 'js01-parameter', 'js01-shared', 'js01-wrong', 'js01-retest'] },
  'WEB-01': { version: WEB01_ASSESSMENT_VERSION, blocks: ['web01-landmarks', 'web01-native-form', 'web01-form-data', 'web01-custom-validation', 'web01-dialog', 'web01-name-v1', 'web01-button', 'web01-focus', 'web01-description', 'web01-retest'] },
  'VUE-05': { version: VUE05_ASSESSMENT_VERSION,
    blocks: ['vue05-resize', 'vue05-watch-sources', 'vue05-flush', 'vue05-keepalive-timer', 'vue05-keepalive-app', 'vue05-async-report', 'vue05-async-app', 'vue05-lab', 'vue05-reader', 'vue05-draft', 'vue05-recovery-v1', 'vue05-stale', 'vue05-leak', 'vue05-fatal', 'vue05-retest'] },
  'VUE-04': { version: VUE04_ASSESSMENT_VERSION,
    blocks: ['vue04-html', 'vue04-filter', 'vue04-confirm', 'vue04-contract-v1', 'vue04-date', 'vue04-nested', 'vue04-payload', 'vue04-slot', 'vue04-copy', 'vue04-duplicate', 'vue04-modal', 'vue04-retest'] },
  'VUE-03': { version: VUE03_ASSESSMENT_VERSION,
    blocks: ['vue03-bindings', 'vue03-visibility', 'vue03-list-key', 'vue03-events', 'vue03-model-controls', 'vue03-editing-number', 'vue03-ime-search', 'vue03-editor-v1', 'vue03-index', 'vue03-scope', 'vue03-zero', 'vue03-sequence', 'vue03-ime', 'vue03-retest', 'vue03-focus-directive'] },
  'VUE-02': { version: VUE02_ASSESSMENT_VERSION,
    blocks: ['vue02-ref', 'vue02-proxy', 'vue02-raw-write', 'vue02-ref-replace', 'vue02-reactive-replace', 'vue02-destructure', 'vue02-unwrapping', 'vue02-filter', 'vue02-writable-computed', 'vue02-shallow-ref', 'vue02-mark-raw', 'vue02-next-tick', 'vue02-append', 'vue02-sort', 'vue02-engine', 'vue02-copy', 'vue02-retest'] },
  'REACT-04': { version: REACT04_ASSESSMENT_VERSION,
    blocks: ['react04-room-v1', 'react04-room-failure-v1', 'react04-room-broken-v1', 'react04-total-v1'] },
  'REACT-02': {
    version: 'react02-orders-v1',
    blocks: ['react02-list-identity', 'react02-orders-single', 'react02-orders-broken',
      'react02-orders-multi-functions', 'react02-orders-multi-selection', 'react02-orders-multi-panel'],
  },
  'REACT-03': {
    version: REACT03_ASSESSMENT_VERSION,
    blocks: ['react03-form-v1', 'react03-form-broken-v1', 'react03-form-empty-v1'],
  },
};

export function buildAsyncPilotContext(code: string, studyMaterialMd: string, budget = 24_000, stage?: 'FIRST' | 'RETEST') {
  const node = pilotNode(code) ?? frameworkEntry(code) ?? foundationGuides[code];
  const required = mechanisms[code] ?? frameworkMechanisms[code];
  if (!node || !required) return null;
  const sections: Array<{ title: string; source: string; content: string; truncated: boolean }> = [];
  const omitted: Array<{ title: string; reason: string }> = [];
  let used = 0;
  let lines: string[] = [];
  if (!studyMaterialMd.includes(`../chinese-guides/${node.guide}#${node.anchor}`)) {
    omitted.push({ title: code, reason: '任务没有链接已审读的主讲义' });
  } else {
    try { lines = readFileSync(resolve(projectRoot, 'docs/knowledge/chinese-guides', node.guide), 'utf8').split(/\r?\n/); }
    catch { omitted.push({ title: code, reason: '主讲义不可读取' }); }
  }
  const headings = extractMaterialHeadings(lines);
  for (const title of required) {
    const index = headings.findIndex(heading => (heading.level === 3 || (code === 'JS-07' && heading.level === 4)) && heading.title === title);
    const heading = headings[index];
    if (!heading) { omitted.push({ title, reason: '必需机制小节缺失' }); continue; }
    const end = headings.slice(index + 1).find(next => next.level <= heading.level)?.line ?? lines.length;
    const content = lines.slice(heading.line, end).join('\n').trim();
    if (code === 'JS-07' && (!content.includes('\n') || headings.filter(h => h.title === title).length !== 1)) {
      omitted.push({ title, reason: '必需机制正文为空或标题重复' });
      continue;
    }
    const anchor = title.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s+/g, '-');
    const source = `${node.guide}#${anchor}`;
    const cost = content.length + title.length + source.length;
    if (used + cost > budget) { omitted.push({ title, reason: '完整小节超过剩余预算，未发送片段' }); continue; }
    used += cost;
    sections.push({ title, source, content, truncated: false });
  }
  let fixtureManifest: { version: string; blocks: Record<string, string> } | undefined;
  const fixture = verifiedFixtures[code];
  if (fixture) {
    try {
      fixtureManifest = JSON.parse(readFileSync(resolve(projectRoot, `docs/knowledge/assessment-contracts/${fixture.version}.json`), 'utf8'));
      if (fixtureManifest?.version !== fixture.version || !fixtureManifest.blocks ||
          fixture.blocks.some(id => !/^[a-f0-9]{64}$/.test(fixtureManifest!.blocks[id] ?? ''))) {
        throw new Error('夹具清单版本或必需代码块不完整');
      }
      const body = sections.map(section => section.content).join('\n');
      const blocks = readFixtureBlocks(body, fixture.multiFile);
      if (code === 'JS-07') {
        const all = readFixtureBlocks(lines.join('\n'));
        if (fixture.blocks.some(id => all.filter(block => block.id === id).length !== 1)) {
          omitted.push({ title: code, reason: '必需示例 ID 缺失或重复' });
        }
      }
      for (const [id, digest] of Object.entries(fixtureManifest!.blocks)) {
        const matches = blocks.filter(block => block.id === id);
        if (matches.length !== 1 || createHash('sha256').update(matches[0]!.body).digest('hex') !== digest) {
          omitted.push({ title: id, reason: '已验证夹具缺失或内容摘要不匹配，需重新验证后发布' });
        }
      }
      if (fixture.multiFile && blocks.some(block => !Object.hasOwn(fixtureManifest!.blocks, block.id))) {
        omitted.push({ title: fixture.version, reason: '多文件夹具没有完整摘要' });
      }
    } catch { omitted.push({ title: fixture.version, reason: '已验证夹具清单不可读取' }); }
  }
  // 发布门禁校验全部夹具；评分上下文只发送适用阶段的完整小节。
  const excluded = excludedStageHeadings(code, stage);
  const stageSections = sections.filter(section => !excluded.includes(section.title));
  const stageUsed = stageSections.reduce((sum, { title, source, content }) => sum + title.length + source.length + content.length, 0);
  const stageBlocks = new Set(stageSections.flatMap(section =>
    readFixtureBlocks(section.content, fixture?.multiFile).map(block => block.id)));
  const stageFixtureManifest = excluded.length && fixtureManifest?.blocks
    ? { ...fixtureManifest, blocks: Object.fromEntries(Object.entries(fixtureManifest.blocks).filter(([id]) => stageBlocks.has(id))) }
    : fixtureManifest;
  return { fixtureManifest: stageFixtureManifest, contentDigest: createHash('sha256').update(JSON.stringify(stageSections)).digest('hex'), contractVersion: assessmentContractVersion(code),
    budget, used: stageUsed, releaseUsed: excluded.length ? used : undefined, sections: stageSections, omitted, complete: omitted.length === 0,
    scope: '仅覆盖当前版本已审读的任务机制；外链为参考元数据，未作为已发送正文。' };
}

function readFixtureBlocks(markdown: string, multiFile = false) {
  return [...markdown.matchAll(/^```\w+ example=(\S+)([^\n]*)\n([\s\S]*?)\n```/gm)].map(match => {
    const [, id, attributes, body] = match;
    const file = /(?:^|\s)file=(\S+)/.exec(attributes!)?.[1];
    return { id: multiFile && file ? `${id}:${file}` : id!, body: body! };
  });
}
