import { readFile, readdir } from 'node:fs/promises';
import type { Plugin } from 'vite';

// JSON remains the editable source. Production omits repeated keys and concept ID prefixes.
const fields = [
  ['schemaVersion', 'batch', 'title', 'reviewedOn', 'chapters'],
  ['id', 'guide', 'anchor', 'title', 'question', 'summary', 'outcomes', 'prerequisites', 'concepts', 'connections'],
  ['id', 'heading'],
  ['concept', 'reason'],
];
const children: Record<string, number> = { chapters: 1, concepts: 2, connections: 3 };
const decoderId = 'virtual:learning-catalog-decoder';
const resolvedDecoderId = `\0${decoderId}`;

function pack(value: Record<string, unknown>, paths: string[], level = 0): unknown[] {
  const columns = fields[level]!;
  if (Object.keys(value).length !== columns.length || columns.some(key => !Object.hasOwn(value, key))) {
    throw new Error('学习目录字段发生变化，请同步构建编码规则；不能丢弃未知字段。');
  }
  return columns.map(key => {
    // 章节锚点通常是小写编号。只压缩可无损还原的值，保留自定义锚点。
    if (key === 'anchor' && value.anchor === String(value.id).toLowerCase()) return null;
    // 标准文件名可从知识点编号还原前缀。自定义文件名原样保留。
    if (key === 'guide' && typeof value.guide === 'string') {
      const prefix = String(value.id).toLowerCase() + '-';
      return value.guide.startsWith(prefix) && value.guide.endsWith('.md')
        ? value.guide.slice(prefix.length, -3) : [value.guide];
    }
    if (key === 'prerequisites') return (value[key] as string[]).map(path => {
      const index = paths.indexOf(path);
      return index < 0 ? path : index;
    });
    const childLevel = children[key];
    // 每条连接固定为概念与原因两列，省去每行的嵌套数组。
    if (key === 'connections') return (value[key] as Record<string, unknown>[]).flatMap(child => pack(child, paths, childLevel));
    if (key === 'concepts') {
      const rows = (value[key] as Record<string, unknown>[]).map(child => pack(child, paths, childLevel));
      let prefix = (rows[0]?.[0] as string | undefined) ?? '';
      for (const row of rows) {
        while (!(row[0] as string).startsWith(prefix)) prefix = prefix.slice(0, -1);
      }
      const pairs = rows.flatMap(([id, heading]) => [(id as string).slice(prefix.length), heading]);
      // 以单个分隔符替代反复出现的引号和逗号。含分隔符的标题保留原数组。
      return [prefix, pairs.length && pairs.every(item => typeof item === 'string' && !item.includes('|')) ? pairs.join('|') : pairs];
    }
    return childLevel === undefined ? value[key]
      : (value[key] as Record<string, unknown>[]).map(child => pack(child, paths, childLevel));
  });
}

const catalogDecoderSource = `
const fields = ${JSON.stringify(fields)};
const children = ${JSON.stringify(children)};
function unpackConcepts([prefix, pairs]) {
  if (typeof pairs === 'string') pairs = pairs.split('|');
  const concepts = [];
  for (let i = 0; i < pairs.length; i += 2) concepts.push({ id: prefix + pairs[i], heading: pairs[i + 1] });
  return concepts;
}
function unpackConnections(pairs) {
  const rows = [];
  for (let i = 0; i < pairs.length; i += 2) rows.push({ concept: pairs[i], reason: pairs[i + 1] });
  return rows;
}
export function unpack(row, level = 0) {
  return Object.fromEntries(fields[level].map((key, index) => [key,
    key === 'prerequisites' ? row[index].map(path => typeof path === 'number' ? paths[path] : path)
      : key === 'anchor' && row[index] === null ? row[0].toLowerCase()
      : key === 'guide' ? (Array.isArray(row[index]) ? row[index][0] : row[0].toLowerCase() + '-' + row[index] + '.md')
      : key === 'connections' ? unpackConnections(row[index])
      : key === 'concepts' ? unpackConcepts(row[index])
      : children[key] === undefined ? row[index] : row[index].map(child => unpack(child, children[key]))
  ]));
}`;

// 发音分组仍来自独立清单。只复用已打包的讲义路径，不按目录批次推断发音批次。
export function packPronunciations(batches: Record<string, string[]>, chapters: { id: string; guide: string }[]) {
  const ids = new Map(chapters.map(chapter => [chapter.guide, chapter.id]));
  const packed = Object.entries(batches).map(([batch, guides]) =>
    [batch, guides.map(guide => ids.get(guide) ?? [guide])]);
  return `import { learningMaterialCatalogs } from '@/content/learning-material-catalog';
const paths = new Map(learningMaterialCatalogs.flatMap(batch => batch.chapters.map(c => [c.id, c.guide])));
export default Object.fromEntries(${JSON.stringify(packed)}.map(([batch, ids]) =>
  [batch, ids.map(id => Array.isArray(id) ? id[0] : paths.get(id))]));`;
}

export function compactLearningCatalogs(): Plugin {
  // 仅在构建中共享重复的前置资料路径，目录之外的自定义路径保留原值。
  const catalogs = async () => {
    const root = new URL('../../../docs/knowledge/materials/', import.meta.url);
    const files = (await readdir(root)).filter(name => /^b\d{2}\.json$/.test(name)).sort();
    return Promise.all(files.map(async name => JSON.parse(await readFile(new URL(name, root), 'utf8'))));
  };
  let source: ReturnType<typeof catalogs> | undefined;
  const getCatalogs = () => source ??= catalogs();
  async function repeatedPaths() {
    const all: string[] = (await getCatalogs()).flatMap(batch => batch.chapters.flatMap((c: {prerequisites: string[]}) => c.prerequisites));
    return [...new Set(all.filter((path, index) => all.indexOf(path) !== index))];
  }
  return {
    name: 'compact-learning-catalogs',
    apply: 'build',
    enforce: 'post',
    resolveId(id) { if (id === decoderId) return resolvedDecoderId; },
    async load(id) { if (id === resolvedDecoderId) return `const paths = ${JSON.stringify(await repeatedPaths())};\n` + catalogDecoderSource; },
    async transform(_code, id) {
      if (id.replaceAll('\\', '/').endsWith('/apps/web/scripts/pronunciation-batches.json')) {
        const catalogs = await getCatalogs();
        const batches = JSON.parse(await readFile(id, 'utf8'));
        return { code: packPronunciations(batches, catalogs.flatMap(catalog => catalog.chapters)), map: null };
      }
      if (!/\/docs\/knowledge\/materials\/b\d{2}\.json$/.test(id.replaceAll('\\', '/'))) return;
      const data = JSON.parse(await readFile(id, 'utf8')) as Record<string, unknown>;
      return {
        code: `import { unpack } from '${decoderId}';
const data = unpack(${JSON.stringify(pack(data, await repeatedPaths()))});
export const { schemaVersion, batch, title, reviewedOn, chapters } = data;
export default data;`,
        map: null,
      };
    },
  };
}
