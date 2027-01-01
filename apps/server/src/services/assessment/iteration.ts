import { parse, type AnyNode } from 'acorn';
import { executionSourceKey } from '@career-atlas/shared';

const cases = ['contract-normal', 'contract-boundary'];

function* descendants(root: AnyNode): Generator<AnyNode> {
  const stack = [root];
  while (stack.length) {
    const node = stack.pop()!;
    yield node;
    for (const value of Object.values(node)) {
      for (const child of Array.isArray(value) ? value : [value]) {
        if (child && typeof child.type === 'string') stack.push(child);
      }
    }
  }
}

function member(node: AnyNode) {
  if (node.type === 'Identifier') return node.name;
  if (node.type !== 'MemberExpression') return;
  if (!node.computed && node.property.type === 'Identifier') return node.property.name;
  if (node.property.type === 'Literal') return node.property.value;
}

function stopError(node: AnyNode) {
  return (node.type === 'NewExpression' || node.type === 'CallExpression') && member(node.callee) === 'Error'
    && node.arguments[0]?.type === 'Literal' && node.arguments[0].value === 'stop';
}

/** 只检查可见结构。解析站内异步脚本，不执行提交内容，也不推断任意控制流。 */
export function hasIterationSource(source: string, retest = false) {
  try {
    const nodes = [...descendants(parse(source, { ecmaVersion: 'latest', allowAwaitOutsideFunction: true, allowReturnOutsideFunction: true }))];
    const calls = nodes.filter(node => node.type === 'CallExpression');
    const names = new Set(calls.map(call => member(call.callee)));
    const constants = new Set<string>();
    const errors = new Set<string>();
    let generator = false;
    for (const node of nodes) {
      if (node.type === 'VariableDeclarator' && node.id.type === 'Identifier' && node.init) {
        if (node.init.type === 'Literal') constants.add(node.id.name);
        if (stopError(node.init)) errors.add(node.id.name);
      }
      if ((node.type === 'FunctionDeclaration' || node.type === 'FunctionExpression') && node.generator
        && (!node.id || names.has(node.id.name))) {
        const body = [...descendants(node.body)];
        generator ||= body.some(n => n.type === 'YieldExpression') && body.some(n => n.type === 'TryStatement'
          && n.finalizer?.body.some(statement => statement.type !== 'EmptyStatement'));
      }
      if (node.type === 'Literal' && typeof node.value === 'string' && node.value.includes('[ASSERT PASS]')) return false;
      if (node.type === 'TemplateElement' && node.value.raw.includes('[ASSERT PASS]')) return false;
    }
    for (const node of nodes) {
      if (node.type === 'UpdateExpression' && node.argument.type === 'Identifier') constants.delete(node.argument.name);
      if (node.type === 'AssignmentExpression' && node.left.type === 'Identifier') constants.delete(node.left.name);
    }
    if (!generator || !(names.has('next') || nodes.some(n => n.type === 'ForOfStatement'))) return false;
    // 包装器中的 source.throw(error) 在首考也存在，不能充当主动注入的证据。
    if (retest && !(names.has('next') && nodes.some(n => n.type === 'CatchClause') && calls.some(call => {
      const error = call.arguments[0];
      return member(call.callee) === 'throw' && error && (stopError(error) || (error.type === 'Identifier' && errors.has(error.name)));
    }))) return false;
    return cases.every(id => calls.some(({ callee, arguments: [condition, label] }) => {
      if (callee.type !== 'MemberExpression' || callee.object.type !== 'Identifier' || callee.object.name !== 'console'
        || member(callee) !== 'assert' || label?.type !== 'Literal' || label.value !== id || !condition) return false;
      if (condition.type === 'BinaryExpression' && source.slice(condition.left.start, condition.left.end)
        === source.slice(condition.right.start, condition.right.end)) return false;
      return [...descendants(condition)].some(n => n.type === 'Identifier' && !constants.has(n.name));
    }));
  } catch { return false; }
}

export function hasIterationRun(source: string, record: string | null) {
  if (!record) return false;
  try {
    const result = JSON.parse(record);
    const lines = typeof result.output === 'string' ? result.output.split(/\r?\n/) : [];
    return result.kind === 'LOCAL_WORKER_SELF_CHECK_UNTRUSTED' && result.status === 'SUCCESS' && result.passed === true
      && result.sourceKey === executionSourceKey(source)
      && cases.every(id => lines.includes('[ASSERT PASS] ' + id));
  } catch { return false; }
}

/** 没有绑定运行记录的已保存试卷沿用发布时的源码检查。 */
export function hasUnboundIterationSource(source: string) {
  if (/console\.(?:log|warn|info)\s*\(\s*['"`][^\n]*\[ASSERT PASS\]/i.test(source)) return false;
  const body = source.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|(["'`])(?:\\[\s\S]|(?!\1)[^\\])*\1/g, ' ');
  return /\byield\b/.test(body) && /\bfinally\b/.test(body)
    && /\bconsole\s*\.\s*assert\s*\(\s*(?!true\b|false\b)[^\s,)]/.test(body);
}
