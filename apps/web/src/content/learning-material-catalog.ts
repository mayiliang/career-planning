import catalog from '../../../../docs/knowledge/materials/b01.json';
import b02 from '../../../../docs/knowledge/materials/b02.json';
import b03 from '../../../../docs/knowledge/materials/b03.json';
import b04 from '../../../../docs/knowledge/materials/b04.json';
import b05 from '../../../../docs/knowledge/materials/b05.json';
import b06 from '../../../../docs/knowledge/materials/b06.json';
import b07 from '../../../../docs/knowledge/materials/b07.json';
import b08 from '../../../../docs/knowledge/materials/b08.json';
import b09 from '../../../../docs/knowledge/materials/b09.json';
import b10 from '../../../../docs/knowledge/materials/b10.json';
import b11 from '../../../../docs/knowledge/materials/b11.json';
import b12 from '../../../../docs/knowledge/materials/b12.json';
import b13 from '../../../../docs/knowledge/materials/b13.json';
import b14 from '../../../../docs/knowledge/materials/b14.json';
import b15 from '../../../../docs/knowledge/materials/b15.json';
import b16 from '../../../../docs/knowledge/materials/b16.json';
import b17 from '../../../../docs/knowledge/materials/b17.json';
import b18 from '../../../../docs/knowledge/materials/b18.json';
import b19 from '../../../../docs/knowledge/materials/b19.json';
import b20 from '../../../../docs/knowledge/materials/b20.json';
import b21 from '../../../../docs/knowledge/materials/b21.json';
import b22 from '../../../../docs/knowledge/materials/b22.json';
import b23 from '../../../../docs/knowledge/materials/b23.json';
import b24 from '../../../../docs/knowledge/materials/b24.json';
import b25 from '../../../../docs/knowledge/materials/b25.json';
import b26 from '../../../../docs/knowledge/materials/b26.json';
import b27 from '../../../../docs/knowledge/materials/b27.json';
import b28 from '../../../../docs/knowledge/materials/b28.json';
import b29 from '../../../../docs/knowledge/materials/b29.json';
import b30 from '../../../../docs/knowledge/materials/b30.json';
import b31 from '../../../../docs/knowledge/materials/b31.json';
import b32 from '../../../../docs/knowledge/materials/b32.json';
import b33 from '../../../../docs/knowledge/materials/b33.json';
import b34 from '../../../../docs/knowledge/materials/b34.json';
import b35 from '../../../../docs/knowledge/materials/b35.json';

export const learningMaterialCatalog = catalog;
export const learningMaterialCatalogs = [catalog, b02, b03, b04, b05, b06, b07, b08, b09, b10, b11, b12, b13, b14, b15, b16, b17, b18, b19, b20, b21, b22, b23, b24, b25, b26, b27, b28, b29, b30, b31, b32, b33, b34, b35];
export type LearningChapter = (typeof catalog.chapters)[number];
const chapters = learningMaterialCatalogs.flatMap((batch) => batch.chapters);

function sectionAnchor(heading: string) {
  return heading.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/\s+/g, '-');
}

export function chapterHref(chapter: LearningChapter, heading?: string) {
  const path = `/knowledge/materials/${chapter.guide}/${chapter.anchor}`;
  return heading ? `${path}#${encodeURIComponent(sectionAnchor(heading))}` : path;
}

export function findLearningChapter(guide: string) {
  return chapters.find((chapter) => chapter.guide === guide);
}

export function findLearningBatch(guide: string) {
  return learningMaterialCatalogs.find((batch) => batch.chapters.some((chapter) => chapter.guide === guide));
}

export function canonicalMaterialHref(guide: string, anchor: string) {
  const chapter = findLearningChapter(guide);
  // 各主讲义共用这个前置说明标题。返回入口时保留整篇和小节查阅语义。
  if (chapter && anchor === '学习前先确认') return chapterHref(chapter, anchor);
  const concept = chapter?.concepts.find((item) => sectionAnchor(item.heading) === anchor);
  return chapter && concept ? chapterHref(chapter, concept.heading) : null;
}

export function chapterConnections(chapter: LearningChapter) {
  return chapter.connections.flatMap((connection) => {
    for (const owner of chapters) {
      const concept = owner.concepts.find((item) => item.id === connection.concept);
      if (concept) return [{ ...connection, title: concept.heading, chapterId: owner.id, href: chapterHref(owner, concept.heading) }];
    }
    return [];
  });
}
