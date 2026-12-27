<script setup lang="ts">
import { computed, ref } from 'vue';
import type { FrameworkChoice, RouteState } from '@career-atlas/shared';
import { apiClient } from '@/api/client';
import { learningMaterialCatalogs, chapterHref } from '@/content/learning-material-catalog';
import { stateLabel } from '../calendar/capabilities';
import { readingCourse } from './reading-course';

const props = defineProps<{ code: string; choice?: FrameworkChoice }>();
const course = computed(() => readingCourse(props.code, props.choice));
const chapters = new Map(learningMaterialCatalogs.flatMap(b => b.chapters.map(c => [c.id, c] as const)));
const states = ref<Map<string, RouteState>>();
const failed = ref(false);
async function load() {
  failed.value = false;
  try {
    const { items } = await apiClient.getKnowledgePoints();
    states.value = new Map(items.map(p => [p.code, p.learningState]));
  } catch { failed.value = true; }
}
if (course.value) void load();
</script>

<template>
  <nav v-if="course" class="course" aria-label="课程后续">
    <strong>{{ course.title }} · 课程后续</strong>
    <p v-if="!course.next">本篇是{{ course.title }}已审范围的最后一篇。可回到核心路线，或自行选读其他资料。</p>
    <p v-else>以下是课程中的衔接关系。个人建议请看“我的下一步”。</p>
    <p v-if="!states && !failed" role="status">正在核对前置学习状态…</p>
    <p v-if="failed">暂时无法核对学习状态。<button type="button" @click="load">重试</button></p>
    <div v-for="target in course.targets" :key="target.code">
      {{ target === course.next ? '接着读' : '所选框架中的用途' }} ·
      <RouterLink v-if="chapters.has(target.code) && (!states || states.has(target.code))"
        :to="chapterHref(chapters.get(target.code)!)">{{ target.code }} {{ chapters.get(target.code)?.title }} →</RouterLink>
      <span v-else>{{ target.code }} 目录缺失，请检查资料导入。</span>
      <p>{{ target.goal }}</p>
      <template v-for="edge in target.prerequisites" :key="edge.id">
        <p v-if="edge.id !== code && (states || failed) && states?.get(edge.id) !== 'LEARNED'">
          <RouterLink v-if="!states || states.has(edge.id)" :to="'/knowledge/' + edge.id">补学 {{ edge.id }}</RouterLink>
          <span v-else>{{ edge.id }} 记录缺失</span>
          · {{ stateLabel(states?.get(edge.id)) }}。{{ edge.reason }}
        </p>
      </template>
    </div>
  </nav>
</template>
<style scoped>
.course{padding:20px clamp(18px,4vw,30px);line-height:1.7;color:#375448;font-size:.92rem}
.course div{margin-top:14px}.course p{margin:5px 0}.course a{color:#155d47;font-weight:650;text-underline-offset:3px}
</style>
