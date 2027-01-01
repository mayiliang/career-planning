import type { Plugin } from 'vite';

/** 在最终分块上检查实际模块与两条导入边，锁文件仍保留各包自己的依赖。 */
export function checkFormulaBundle(): Plugin {
  return {
    name: 'check-formula-bundle',
    apply: 'build',
    generateBundle(_, bundle) {
      const parsers = Object.values(bundle).flatMap(chunk => chunk.type === 'chunk'
        ? chunk.moduleIds.filter(id => /\/katex\/dist\/katex(?:\.min)?\.m?js$/.test(id))
        : []);
      if (parsers.length !== 1) {
        this.error(`生产包应包含一个 KaTeX 解析器，实际为 ${parsers.length} 个：${parsers.join(', ')}`);
      }
      const parser = this.getModuleInfo(parsers[0]!);
      if (!parser?.importers.some(id => id.includes('/@mdit/plugin-katex/'))
        || !parser.dynamicImporters.some(id => id.includes('/mermaid/'))) {
        this.error('请复核正文的静态导入和 Mermaid 的动态导入是否仍共享 KaTeX。');
      }
    },
  };
}
