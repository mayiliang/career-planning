import { ref } from 'vue';
import { JS04_READINGS } from '@career-atlas/shared';

// 只通知当前页面重新取数。阅读器卸载后，进行中的保存仍可能成功。
export const asyncReadingRevision = ref(0);
export function notifyReadingSaved(saved: { guide: string; anchor: string; completed: boolean }) {
  if (saved.completed && JS04_READINGS.some(node => node.guide === saved.guide && node.anchor === saved.anchor)) {
    asyncReadingRevision.value++;
  }
}
