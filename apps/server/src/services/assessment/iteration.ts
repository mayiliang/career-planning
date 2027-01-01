/** 仅排除空壳、预写日志与无条件断言。服务端不执行学习者代码。 */
export function hasIterationSource(source: string) {
  if (/console\.(?:log|warn|info)\s*\(\s*['"`][^\n]*\[ASSERT PASS\]/i.test(source)) return false;
  const body = source.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|(["'`])(?:\\[\s\S]|(?!\1)[^\\])*\1/g, ' ');
  return /\byield\b/.test(body) && /\bfinally\b/.test(body)
    && /\bconsole\s*\.\s*assert\s*\(\s*(?!true\b|false\b)[^\s,)]/.test(body);
}
