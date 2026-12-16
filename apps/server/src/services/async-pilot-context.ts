import { pilotNode, frameworkEntry, assessmentContractVersion, REACT04_ASSESSMENT_VERSION, REACT03_ASSESSMENT_VERSION } from '@career-atlas/shared';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { projectRoot } from '../config/index.js';
import { extractMaterialHeadings } from './knowledge-material.service.js';

// 按已审读的任务—机制关系选择整个三级小节，不按词频猜测，不切开示例。
const mechanisms: Record<string, string[]> = {
  'JS-04': ['先区分现在调用和以后回调', 'Promise 的执行器现在就会运行', '状态已决定和结果已到手不是同一件事', '链上的返回值决定下一步收到什么', '用调用栈任务和微任务推演顺序', 'await 暂停的是当前异步函数', '微任务执行完不等于浏览器已经绘制', '并发从启动动作开始', '组合 Promise 不会自动取消工作', '限制并发需要推迟启动'],
  'JS-05': ['调用方等待的究竟是哪一件事', 'return 和 return await 的区别出现在错误边界内', 'catch 的位置决定它能处理哪些失败', '错误要保留原因也要补上当前语境', 'HTTP 失败和 Promise 拒绝需要分别判断', '两种 finally 的返回值不要混在一起', '一组工作需要先约定怎样算完成', '可取消的等待需要处理开始前和结束后的情况', '把领取取消和结果槽位放进同一个协议', '取消之后仍要判断结果是否过期', '新请求开始后旧请求的清理也可能过期', '区分取消与需要告知用户的失败', '重试前先问上一次可能已经做成了吗', '超时结束等待并不代表远端撤销'],
};
const react03DebugHeading = '独立排错与空数量复测';
const react03RetestHeading = '空数量复测';

export function excludedReact03StageHeading(stage?: 'FIRST' | 'RETEST') {
  return stage === 'FIRST' ? react03RetestHeading : stage === 'RETEST' ? react03DebugHeading : undefined;
}
export function excludedStageHeading(code: string, stage?: 'FIRST' | 'RETEST') {
  if (code === 'REACT-03') return excludedReact03StageHeading(stage);
  if (code === 'REACT-04') return stage === 'FIRST' ? '独立交付立即失败时间线' : stage === 'RETEST' ? '从同一轮日志排除故障' : undefined;
}
const frameworkMechanisms: Record<string, string[]> = {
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
    react03DebugHeading,
    react03RetestHeading,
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
  'REACT-04': { guide: 'react-04-effects-external-sync-cleanup.md', anchor: 'react-04' },
  'REACT-02': { guide: 'react-02-component-boundaries-data-flow-composition.md', anchor: 'react-02' },
  'REACT-03': { guide: 'react-03-state-model-derived-controlled.md', anchor: 'react-03' },
};

const verifiedFixtures: Record<string, { version: string; blocks: string[] }> = {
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
    const index = headings.findIndex(heading => heading.level === 3 && heading.title === title);
    const heading = headings[index];
    if (!heading) { omitted.push({ title, reason: '必需机制小节缺失' }); continue; }
    const end = headings.slice(index + 1).find(next => next.level <= 3)?.line ?? lines.length;
    const content = lines.slice(heading.line, end).join('\n').trim();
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
      const blocks = [...body.matchAll(/```\w+ example=([^\s]+)[^\n]*\n([\s\S]*?)\n```/g)];
      for (const [id, digest] of Object.entries(fixtureManifest!.blocks)) {
        const matches = blocks.filter(block => block[1] === id);
        if (matches.length !== 1 || createHash('sha256').update(matches[0]![2]!).digest('hex') !== digest) {
          omitted.push({ title: id, reason: '已验证夹具缺失或内容摘要不匹配，需重新验证后发布' });
        }
      }
    } catch { omitted.push({ title: fixture.version, reason: '已验证夹具清单不可读取' }); }
  }
  // 发布门禁校验全部夹具；评分上下文只发送适用阶段的完整小节。
  const excludedHeading = excludedStageHeading(code, stage);
  const stageSections = sections.filter(section => section.title !== excludedHeading);
  const stageUsed = stageSections.reduce((sum, { title, source, content }) => sum + title.length + source.length + content.length, 0);
  const stageFixtureManifest = excludedHeading && fixtureManifest?.blocks
    ? { ...fixtureManifest, blocks: Object.fromEntries(Object.entries(fixtureManifest.blocks)
        .filter(([id]) => stageSections.some(section => section.content.includes(` example=${id}\n`)))) }
    : fixtureManifest;
  return { fixtureManifest: stageFixtureManifest, contentDigest: createHash('sha256').update(JSON.stringify(stageSections)).digest('hex'), contractVersion: assessmentContractVersion(code),
    budget, used: stageUsed, releaseUsed: excludedHeading ? used : undefined, sections: stageSections, omitted, complete: omitted.length === 0,
    scope: '仅覆盖当前版本已审读的任务机制；外链为参考元数据，未作为已发送正文。' };
}
