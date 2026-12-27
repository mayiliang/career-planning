import type { FrameworkChoice } from '@career-atlas/shared';
import { tracks } from '../calendar/capabilities';

// 阅读位置决定同链后续。只有共同基础才额外解释所选框架中的直接用途。
export function readingCourse(code: string, choice?: FrameworkChoice) {
  const track = tracks.find(t => t.nodes.some(node => node.code === code));
  if (!track) return;
  const next = track.nodes[track.nodes.findIndex(node => node.code === code) + 1];
  const direction = track.id === 'foundation' && tracks.find(t => t.id === choice?.toLowerCase());
  const uses = direction ? direction.nodes.filter(node => node.prerequisites.some(p => p.id === code)) : [];
  return { title: track.title, next, targets: next ? [next, ...uses] : uses };
}
