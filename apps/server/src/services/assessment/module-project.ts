/** 这里只检查是否有源码文本。模块行为和多文件证据仍由逐题评分核对。 */
export function hasModuleProjectSource(submission: string) {
  const withoutComments = submission
    .replace(/<!--[\s\S]*?-->|\/\*[\s\S]*?\*\//g, '')
    .replace(/^[ \t]*\/\/.*$/gm, '');
  const declaration = /^(?:[ \t]*)(?:export[ \t]+)?(?:const|let|var)[ \t]+[\p{L}_$][\p{L}\p{N}_$]*[ \t]*=[ \t]*\S/imu;
  const callable = /^[ \t]*(?:export[ \t]+)?(?:(?:async[ \t]+)?function[ \t]+[\w$]+[ \t]*\(|class[ \t]+[\w$]+[ \t]*\{)/m;
  const importStatement = /^[ \t]*(?:import|export)[ \t]+(?:[^\n;]+?\bfrom[ \t]+)?['"][^'"\n]+['"]/m;
  const statement = /^[ \t]*(?:(?:await[ \t]+)?import|document\.\w+|addEventListener)[ \t]*\(/m;
  return [declaration, callable, importStatement, statement].some(pattern => pattern.test(withoutComments));
}

export const moduleDebugHeadings = ['逐项修复并复测组合故障', '单独对照吞错与成功'];
export const moduleRetestHeading = '只删除图表目标模块';
