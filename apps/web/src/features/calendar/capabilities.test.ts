import { describe, expect, it } from 'vitest';
import { ASSESSMENT_READY_CODES, AUDITED_PREREQUISITES, FRAMEWORK_ENTRY_NODES } from '@career-atlas/shared';
import { goals, prerequisiteUse, stateLabel, tracks } from './capabilities';

describe('能力结构展示', () => {
  const nodes = tracks.flatMap(track => track.nodes);
  it('每个已审编号只出现一次，考核和用途可追溯', () => {
    const codes = Object.keys(AUDITED_PREREQUISITES).sort();
    expect(nodes.map(node => node.code).sort()).toEqual(codes);
    expect(Object.keys(goals).sort()).toEqual(codes);
    expect(nodes.filter(node => node.ready).map(node => node.code).sort()).toEqual([...ASSESSMENT_READY_CODES].sort());
    for (const node of nodes) {
      expect(node.goal?.trim()).toBeTruthy();
      expect(node.prerequisites.map(item => item.id)).toEqual(AUDITED_PREREQUISITES[node.code]);
      for (const item of node.prerequisites) {
        expect(codes).toContain(item.id);
        expect(item.reason?.trim()).toBeTruthy();
      }
    }
    for (const entry of FRAMEWORK_ENTRY_NODES) expect(AUDITED_PREREQUISITES[entry.code]).toEqual(entry.prerequisites);
    expect(stateLabel()).toBe('状态未知');
    expect(prerequisiteUse('WEB-01', 'VUE')).toContain('VUE-01');
    expect(prerequisiteUse('JS-05', 'VUE')).toContain('VUE-05');
    expect(prerequisiteUse('JS-05', 'REACT')).toContain('REACT-04');
  });
});
