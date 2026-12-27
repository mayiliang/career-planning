import { expect, it } from 'vitest';
import { AUDITED_PREREQUISITES, FOUNDATION_CODES, FRAMEWORK_CHAINS, planLearningRoute } from '@career-atlas/shared';
import { learningMaterialCatalogs } from '@/content/learning-material-catalog';
import { readingCourse } from './reading-course';

it('已审课程逐项覆盖直接前置，后续不随材料目录或跨方向焦点变化', () => {
  const catalog = learningMaterialCatalogs.flatMap(b => b.chapters);
  const chains = [FOUNDATION_CODES, ...Object.values(FRAMEWORK_CHAINS)];
  expect(chains.flat().sort()).toEqual(Object.keys(AUDITED_PREREQUISITES).sort());
  for (const chain of chains) for (const [index, code] of chain.entries()) {
    expect(catalog.filter(c => c.id === code)).toHaveLength(1);
    for (const choice of ['UNDECIDED', 'NONE', 'REACT', 'VUE'] as const) {
      const course = readingCourse(code, choice)!;
      expect(course.next?.code).toBe(chain[index + 1]);
      const uses = chain === FOUNDATION_CODES && (choice === 'REACT' || choice === 'VUE')
        ? FRAMEWORK_CHAINS[choice].filter(id => AUDITED_PREREQUISITES[id]!.includes(code)) : [];
      expect(course.targets.map(t => t.code)).toEqual([...chain.slice(index + 1, index + 2), ...uses]);
      for (const node of course.targets) expect(node.prerequisites.map(edge => edge.id)).toEqual(AUDITED_PREREQUISITES[node.code]);
    }
  }
  expect(readingCourse('JS-07')).toBeUndefined();
});

it('更换目录顺序不改变个人下一步或课程后续', () => {
  const chapters = learningMaterialCatalogs.flatMap(batch => batch.chapters);
  const learned = new Set([...AUDITED_PREREQUISITES['REACT-01']!, 'REACT-01']);
  for (const order of [chapters, [...chapters].reverse()]) {
    const states = new Map(order.map(({ id }) => [id, learned.has(id) ? 'LEARNED' : 'NOT_STARTED'] as const));
    const route = planLearningRoute({ frameworkChoice: 'REACT', preferenceRevision: 3, states });
    expect(route.next?.code).toBe('REACT-02');
    expect(readingCourse('REACT-01', route.frameworkChoice)?.next?.code).toBe('REACT-02');
    expect(order[order.findIndex(c => c.id === 'REACT-01') + 1]?.id).not.toBe(route.next?.code);
  }
});
