import {
  ASSESSMENT_READY_CODES, AUDITED_PREREQUISITES, FOUNDATION_CODES, FRAMEWORK_CHAINS,
  FRAMEWORK_PREREQUISITE_REASONS, frameworkEntry, type FrameworkChoice, type RouteState,
} from '@career-atlas/shared';

// 这里仅给已有边补充用途。节点顺序、边和发布状态由共享合同决定。
export const goals: Record<string, string> = {
  'JS-01': '画出回调读取的变量，预测三个回调依次运行时的输出，修复它们误用同一份状态的问题。',
  'JS-03': '更新嵌套对象后，比较新旧引用并检查旧值，验证改动已隔离、未改的部分仍可共享。',
  'JS-02': '沿原型找到方法，再对比独立调用、事件监听和构造调用，判断接收对象与返回值。',
  'WEB-01': '只用键盘填写姓名、纠正错误并提交，检查控件名称、错误提示和焦点落点。',
  'JS-04': '推演同步代码、Promise 回调和定时器的执行顺序，判断哪些任务已启动、调用方在等什么。',
  'JS-05': '区分发出取消通知和撤销旧结果的提交资格，验证迟到的成功、失败和清理都不会覆盖新请求。',
  'JS-06': '沿依赖图定位循环中的首次读取，拆出共享规则，让图表加载失败时正文仍可阅读。',
  'REACT-01': '手动放行延迟回调，解释它读到哪次渲染的值，并找出渲染时改写输入的代码。',
  'REACT-02': '为订单列表和编辑器分配状态，筛掉选中订单后，验证旧的提交函数不会保存错误的草稿。',
  'REACT-03': '保留数量输入的空白状态，按最新价格计算总额，切换商品时检查草稿是否正确重置。',
  'REACT-04': '切换房间和卸载组件时清理连接，用迟到的消息验证旧房间不能再更新界面。',
  'VUE-01': '从页面挂载点追到单文件组件，让两张资料卡独立工作，定位挂载或导入错误。',
  'VUE-02': '追踪筛选条件到计算结果的更新过程，找出替换对象后列表不再刷新的原因。',
  'VUE-03': '实现可排序的编辑表单，反转列表后分别核对草稿、键盘焦点和提交内容。',
  'VUE-04': '设计父子组件的输入和事件，验证父层延迟采纳修改时，输入框和筛选结果各显示什么。',
  'VUE-05': '连续切换查询并模拟最后一次失败，验证旧响应不能抹掉错误，卸载后观察器已释放。',
};
const uses: Record<string, Record<string, string>> = {
  'JS-04': { 'JS-01': '回调稍后执行，先沿作用域找到它读取的变量，才能预测输出。' },
  'JS-05': { 'JS-04': '先追踪返回的 Promise 和等待位置，才能判断哪一层能接住失败。' },
  'JS-06': { 'JS-05': '动态导入返回 Promise，需要在图表区域处理拒绝，并在停止时清理回调。' },
  'REACT-02': { 'REACT-01': '根据每次渲染的输入和回调快照，判断选择与草稿应由谁持有。' },
  'REACT-03': { 'REACT-02': '先找到共同管理价格和数量的组件，再决定哪些值由输入派生。' },
  'REACT-04': {
    'REACT-03': '先把可直接计算的值留在渲染中，找出真正需要连接的外部系统。',
    'JS-05': '退订后可能还有排队的消息，提交前要核对它是否属于当前连接。',
  },
  'VUE-02': { 'VUE-01': '找到组件实例和模板入口，才能追踪每张卡片读取了哪份数据。' },
  'VUE-03': { 'VUE-02': '区分可编辑的源数据和计算出的列表，避免把输入写到错误的位置。' },
  'VUE-04': { 'VUE-03': '从原生输入的值和事件出发，约定子组件怎样请求父层更新。' },
  'VUE-05': {
    'VUE-04': '分清子组件发出的请求和父层采纳的值，才能确定何时启动新查询。',
    'JS-05': '取消旧请求后仍要检查结果归属，避免迟到的成功覆盖最新错误。',
  },
};
export function capability(code: string) {
  const entry = frameworkEntry(code);
  return {
    code, goal: goals[code], entry, ready: ASSESSMENT_READY_CODES.includes(code),
    prerequisites: AUDITED_PREREQUISITES[code]!.map(id => ({
      id, reason: entry ? FRAMEWORK_PREREQUISITE_REASONS[id] : uses[code]?.[id],
    })),
  };
}
export const tracks = [
  { id: 'foundation', title: '共同基础', nodes: FOUNDATION_CODES.map(capability) },
  { id: 'react', title: 'React', nodes: FRAMEWORK_CHAINS.REACT.map(capability) },
  { id: 'vue', title: 'Vue', nodes: FRAMEWORK_CHAINS.VUE.map(capability) },
];
export function stateLabel(state?: RouteState) {
  return state ? { LEARNED: '已学完', LEARNING: '学习中', DEFERRED: '已暂缓', NOT_STARTED: '未开始' }[state] : '状态未知';
}

// 只解释服务端已选中的补学项，不从目录状态推算下一步。
export function prerequisiteUse(code: string, choice: FrameworkChoice) {
  const chain = choice === 'REACT' || choice === 'VUE' ? FRAMEWORK_CHAINS[choice] : [];
  for (const target of [...chain, ...FOUNDATION_CODES]) {
    const edge = capability(target).prerequisites.find(item => item.id === code);
    if (edge) return `学习 ${target} 时会用到这项基础。${edge.reason}`;
  }
  return '所选方向需要这项基础。';
}
