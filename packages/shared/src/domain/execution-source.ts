/** 只用来发现编辑前的旧记录，不能认证客户端或证明代码执行过。 */
export function executionSourceKey(source: string) {
  let key = 0;
  for (let i = 0; i < source.length; i++) key = Math.imul(key, 31) + source.charCodeAt(i) | 0;
  return source.length + ':' + key;
}
