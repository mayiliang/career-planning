<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { AUDITED_PREREQUISITES, JS04_READINGS, ASYNC_PILOT_CHAIN, pilotNode, pilotMaterialHref, planAsyncPilot, type PilotState } from '@career-atlas/shared';
import { asyncReadingRevision } from '@/utils/async-reading';
import { apiClient } from '@/api/client';

const props = defineProps<{ currentCode?: string; refreshKey?: string }>();
const emit = defineEmits<{ records: [records: Awaited<ReturnType<typeof apiClient.getMaterialReadingProgress>> | undefined] }>();
const course = ASYNC_PILOT_CHAIN.map(code => pilotNode(code)!);
const progress = ref<{ states: Map<string, PilotState>; read: Set<string> }>();
const failed = ref(false);
let generation = 0;
const plan = computed(() => progress.value && planAsyncPilot(progress.value.states, progress.value.read, props.currentCode));
const foundations = computed(() => {
  const direct = AUDITED_PREREQUISITES[props.currentCode === 'JS-05' ? 'JS-05' : 'JS-04']!;
  const codes = new Set([...(plan.value?.unknown ?? []), ...(plan.value?.foundations ?? []), ...direct]);
  codes.delete(plan.value?.target ?? '');
  return [...codes].map(code => pilotNode(code)!);
});
function stateLabel(code: string) {
  const state = progress.value?.states.get(code);
  return state ? ({ LEARNED: '已学完', LEARNING: '学习中', DEFERRED: '已暂缓', NOT_STARTED: '未开始' })[state] : '状态未知';
}
async function load() {
  const own = ++generation;
  progress.value = undefined;
  emit('records', undefined);
  failed.value = false;
  try {
    const [points, records] = await Promise.all([apiClient.getKnowledgePoints(), apiClient.getMaterialReadingProgress()]);
    if (own !== generation) return;
    emit('records', records);
    progress.value = {
      states: new Map(points.items.map(point => [point.code, point.learningState])),
      read: new Set(JS04_READINGS.filter(node => records.some(record => record.guide === node.guide && record.anchor === node.anchor && record.completed)).map(node => node.code)),
    };
  } catch { if (own === generation) failed.value = true; }
}
watch(() => [props.currentCode, props.refreshKey, asyncReadingRevision.value], load, { immediate: true });
onBeforeUnmount(() => generation++);
</script>

<template>
  <section class="async-pilot" aria-label="异步学习链试点">
    <h2>异步学习链</h2>
    <p>这里展示课程顺序。熟悉回调和等待结果的用法，可以跳过两篇短文直接学 JS-04。查阅资料不会切换当前学习点。</p>
    <ol aria-label="课程顺序">
      <li v-for="node in course" :key="node.code" :aria-current="currentCode === node.code ? 'step' : undefined">
        <strong>{{ node.code }} · {{ node.title }}</strong>
        <template v-if="node.kind === 'READING'">
          <small>可选短文 · {{ !progress ? '状态未知' : progress.read.has(node.code) ? '已看完' : '尚未看完' }}</small>
          <RouterLink :to="pilotMaterialHref(node)">{{ progress?.read.has(node.code) ? '复习短文' : '阅读短文' }}</RouterLink>
        </template>
        <template v-else>
          <small>{{ stateLabel(node.code) }}</small>
          <RouterLink :to="pilotMaterialHref(node)">阅读讲义</RouterLink>
          <RouterLink :to="'/knowledge/' + node.code">{{ progress?.states.get(node.code) === 'DEFERRED' ? '查看详情与恢复学习' : '查看详情与练习' }}</RouterLink>
        </template>
      </li>
    </ol>
    <p v-if="failed || plan?.unknown.length" role="alert">部分学习状态未知，可继续查阅。<button type="button" @click="load">重试</button></p>
    <p v-else-if="!progress" role="status">正在读取学习记录…</p>
    <h3>{{ currentCode === 'JS-05' ? 'JS-05' : 'JS-04' }} 的知识点基础</h3>
    <p v-for="node in foundations" :key="node.code">
      <RouterLink :to="pilotMaterialHref(node)">{{ node.code }} · {{ node.title }}</RouterLink>
      （{{ stateLabel(node.code) }}）{{ node.reason }}
      <RouterLink v-if="progress?.states.get(node.code) === 'DEFERRED'" :to="'/knowledge/' + node.code">查看详情与恢复学习</RouterLink>
    </p>
    <template v-if="plan?.readings.length && currentCode?.startsWith('JS-')">
      <h3>按需补读</h3>
      <ul aria-label="按需补读">
        <li v-for="node in plan.readings" :key="node.code">
          <RouterLink :to="pilotMaterialHref(node)">{{ node.title }}</RouterLink> · {{ node.reason }}
        </li>
      </ul>
    </template>
  </section>
</template>

<style scoped>
.async-pilot{margin:18px 0;padding:22px;border:1px solid #c8ddd2;border-radius:16px;background:#f5faf7;color:#284c3d;line-height:1.7;font-size:.9rem}
h2,h3,p,ul{margin:8px 0}h2{font-size:1.2rem}h3{font-size:1rem}
ol{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(190px,100%),1fr));gap:10px;list-style:none;padding:0}
ol li{display:flex;flex-wrap:wrap;align-content:start;gap:4px 10px;padding:12px;background:white;border:1px solid #d7e4dc;border-radius:10px}
strong,small{width:100%}small{color:#536c60;font-size:.8rem}
a{color:#155d47;text-decoration:underline;text-underline-offset:3px}
:focus-visible{outline:2px solid #155d47;outline-offset:3px}
ul{padding-left:20px}[aria-current=step]{border-color:#26745b}
</style>
