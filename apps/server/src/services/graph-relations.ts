import { AUDITED_PREREQUISITES } from '@career-atlas/shared';
import type { knowledgeEdges } from '../db/schema.js';

type RecordEdge = typeof knowledgeEdges.$inferSelect;
type Endpoint = { id: string; code: string; title: string; domainCode: string };
type Kind = 'AUDITED' | 'SUGGESTED' | 'UNREVIEWED' | 'RELATED' | 'APPLIED_WITH' | 'COMPARES_WITH';
interface Relation {
  id: string;
  source: Endpoint;
  target: Endpoint;
  kind: Kind;
  description: string;
  records: RecordEdge[];
}

// 合同决定审定范围。原记录仅作证据，不能根据来源、权重或两端的审定状态推断。
export function graphRelations(points: Endpoint[], stored: RecordEdge[], visible: Set<string>) {
  const byCode = new Map(points.map(point => [point.code, point]));
  const byId = new Map(points.map(point => [point.id, point]));
  const relations = new Map<string, Relation>();
  const missing: string[] = [];
  function add(source: Endpoint, target: Endpoint, kind: Kind, description: string, record?: RecordEdge) {
    if (!visible.has(source.id) && !visible.has(target.id)) return;
    const id = [kind, source.code, target.code].join(':');
    const relation = relations.get(id) ?? { id, source, target, kind, description, records: [] as RecordEdge[] };
    if (record) relation.records.push(record);
    relations.set(id, relation);
  }
  for (const [code, prerequisites] of Object.entries(AUDITED_PREREQUISITES)) {
    const target = byCode.get(code);
    if (!target) missing.push(code);
    for (const prerequisite of prerequisites) {
      const source = byCode.get(prerequisite);
      if (source && target) add(source, target, 'AUDITED', '');
    }
  }
  const binding = byCode.get('JS-01');
  const value = byCode.get('JS-03');
  if (binding && value) add(binding, value, 'SUGGESTED', '先分清变量绑定，更容易追踪多个变量共享的对象。');
  const receiver = byCode.get('JS-02');
  const form = byCode.get('WEB-01');
  if (value && receiver) add(value, receiver, 'SUGGESTED', '先辨认对象身份，再区分属性归属与调用接收对象。');
  if (receiver && form) add(receiver, form, 'SUGGESTED', '在表单事件中观察监听器的接收对象。');
  for (const record of stored) {
    const source = byId.get(record.sourcePointId);
    const target = byId.get(record.targetPointId);
    if (!source || !target) continue;
    const kind = record.type === 'PREREQUISITE'
      ? AUDITED_PREREQUISITES[target.code]?.includes(source.code) ? 'AUDITED' : 'UNREVIEWED'
      : record.type;
    // 仅合并自动生成、说明完全相同的镜像关联。人工方向始终可追溯。
    if (kind === 'RELATED' && record.origin === 'AUTO_CONTRACT') {
      const inverse = relations.get([kind, target.code, source.code].join(':'));
      if (inverse?.records.some(row => row.origin === record.origin && row.description === record.description)) {
        inverse.records.push(record);
        continue;
      }
    }
    add(source, target, kind, record.description ?? '', record);
  }
  return { relations: [...relations.values()], missing };
}
