import { expect, it } from 'vitest';
import { AUDITED_PREREQUISITES } from '@career-atlas/shared';
import { rawDb } from '../db/index.js';
import { executeImport } from './import.service.js';
import { syncKnowledgeRelations } from './knowledge-relations.service.js';
import { getGraphData, getDomainStats } from './graph.service.js';
import { graphRelations } from './graph-relations.js';

it('相邻编号、无边与单条相关阅读不会产生学习边', () => {
  const points = ['X-01', 'X-02', 'X-03'].map(code => ({ id: code, code, title: code, domainCode: 'X' }));
  const ids = new Set(points.map(p => p.id));
  expect(graphRelations(points, [], ids).relations).toEqual([]);
  const related = { id: 'r', sourcePointId: 'X-01', targetPointId: 'X-02', type: 'RELATED' as const,
    weight: 10, origin: 'UNKNOWN', description: '补读', contractVersion: null, createdAt: '' };
  expect(graphRelations(points, [related], ids).relations.map(r => r.kind)).toEqual(['RELATED']);
  expect(graphRelations(points.slice(1), [related], ids).relations).toEqual([]);
});

it('逐域核对合同两端与归属，重复导入和查询保留重合、冲突及来源未知的记录', async () => {
  await executeImport();
  syncKnowledgeRelations();
  const insert = rawDb.prepare(`INSERT INTO knowledge_edges
    (id,source_point_id,target_point_id,type,description,origin,weight,created_at)
    SELECT ?,a.id,b.id,'PREREQUISITE',?,?,10,'2026-12-23'
    FROM knowledge_points a, knowledge_points b WHERE a.code=? AND b.code=?`);
  insert.run('manual-same', '人工重合', 'MANUAL', 'WEB-01', 'VUE-01');
  insert.run('manual-extra', '人工冲突', 'MANUAL', 'JS-01', 'VUE-01');
  insert.run('unknown', '未知反向', 'UNKNOWN', 'VUE-01', 'WEB-01');
  const snapshot = () => ['SELECT * FROM knowledge_edges', 'SELECT id,code,domain_id FROM knowledge_points',
    'SELECT id,code FROM knowledge_domains'].map(sql => rawDb.prepare(sql + ' ORDER BY id').all());
  const before = snapshot();
  await executeImport();
  syncKnowledgeRelations();
  expect(snapshot()).toEqual(before);
  const domains = await getDomainStats();
  const overview = await getGraphData();
  expect(overview.nodes.map(n => n.data.code)).toEqual(domains.map(d => d.code));
  expect(overview.edges).toEqual([]);
  const audited = Object.entries(AUDITED_PREREQUISITES).flatMap(([target, sources]) => sources.map(source => [source, target]));
  const seen = new Set<string>();
  for (const domain of domains) {
    const graph = await getGraphData({ domainCode: domain.code });
    expect(graph.missing).toEqual([]);
    const ids = new Set(graph.nodes.map(n => n.id));
    expect(graph.edges.filter(e => e.data.edgeType === 'CONTAINS')).toHaveLength(domain.pointCount);
    for (const edge of graph.edges) expect(ids.has(edge.source) && ids.has(edge.target)).toBe(true);
    for (const { data: { code } } of graph.nodes.filter(n => n.type === 'knowledge')) {
      seen.add(code);
      const incident = graph.relations.filter(r => r.kind === 'AUDITED' && [r.source.code, r.target.code].includes(code));
      expect(incident.map(r => [r.source.code, r.target.code]).sort()).toEqual(audited.filter(pair => pair.includes(code)).sort());
      if (code === 'VUE-01') {
        expect(incident.find(r => r.source.code === 'WEB-01')?.records.map(r => r.id)).toContain('manual-same');
        expect(graph.relations.filter(r => r.kind === 'UNREVIEWED').flatMap(r => r.records.map(row => row.id)))
          .toEqual(expect.arrayContaining(['manual-extra', 'unknown']));
      }
      if (code === 'JS-01') {
        expect(graph.relations.find(r => r.source.code === code && r.target.code === 'JS-03')?.kind).toBe('SUGGESTED');
        for (const [source, target] of [['JS-03','JS-02'], ['JS-02','WEB-01']]) {
          expect(graph.relations.some(r => r.kind === 'SUGGESTED' && r.source.code === source && r.target.code === target)).toBe(true);
        }
        for (const [source, target] of [['JS-02','JS-03'], ['JS-06','VUE-01'], ['JS-06','REACT-01'], ['JS-07','VUE-02']]) {
          expect(graph.relations.some(r => r.kind === 'RELATED' && r.source.code === source && r.target.code === target)).toBe(true);
        }
      }
    }
  }
  expect([...seen]).toEqual(expect.arrayContaining(Object.keys(AUDITED_PREREQUISITES)));
  expect(snapshot()).toEqual(before);
});
