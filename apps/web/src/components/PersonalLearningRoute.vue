<script setup lang="ts">
import { asyncReadingRevision } from '@/utils/async-reading';
import { computed, ref, watch, onBeforeUnmount } from 'vue';
import { useRoute } from 'vue-router';
import { pilotNode, ROUTE_OUTCOME_TEXT, FOUNDATION_CODES, FRAMEWORK_CHAINS, type FrameworkChoice } from '@career-atlas/shared';
import { apiClient } from '@/api/client';
const props = defineProps<{ refreshKey?: string; plan?: boolean; readingCode?: string }>();
const emit = defineEmits<{ changed: []; routeChoice: [choice?: FrameworkChoice] }>();
const location = useRoute();
const panel = ref<HTMLElement>();
const returnHint = history.state?.readingHint;
function rememberHint(code: string) {
  history.replaceState({ ...history.state, readingHint: code }, '');
}
const route = ref<Awaited<ReturnType<typeof apiClient.getLearningRoute>> | null>(null);
const preference = ref<Awaited<ReturnType<typeof apiClient.getLearningPreferences>> | null>(null);
const choice = ref<FrameworkChoice>('UNDECIDED');
const error = ref('');
const saving = ref(false);
const points = computed(() => route.value?.blockers.filter(item => item.kind === 'POINT') ?? []);
const readings = computed(() => route.value?.blockers.filter(item => item.kind === 'READING') ?? []);
let generation = 0;
async function load() {
  const own = ++generation;
  error.value = '';
  route.value = null;
  preference.value = null;
  try {
    const [next, saved] = await Promise.all([apiClient.getLearningRoute(), apiClient.getLearningPreferences()]);
    if (own !== generation) return;
    route.value = next; preference.value = saved; choice.value = saved.frameworkChoice;
  } catch (reason) { if (own === generation) error.value = reason instanceof Error ? reason.message : '路线加载失败'; }
}
async function save() {
  if (!preference.value) return;
  saving.value = true; error.value = '';
  try {
    await apiClient.saveLearningPreferences(choice.value, preference.value.revision);
    await load(); emit('changed');
  } catch (reason) { await load(); if (!error.value) error.value = `${reason instanceof Error ? reason.message : '保存失败'} 已重新读取偏好，请确认后再保存。`; }
  finally { saving.value = false; }
}
async function refreshReadings() {
  if (!preference.value) return load();
  if (route.value && !readings.value.length) return;
  route.value = null;
  error.value = '';
  const own = ++generation;
  try {
    const next = await apiClient.getLearningRoute();
    if (own === generation) route.value = next;
  } catch {
    if (own === generation) error.value = '补读建议刷新失败';
  }
}
watch(asyncReadingRevision, refreshReadings);
// 已看完的链接会消失，键盘用户可从另一篇或知识点入口继续。
watch(route, value => {
  if (!value || !returnHint || document.activeElement !== document.body) return;
  const links = panel.value?.querySelectorAll<HTMLAnchorElement>('[data-reading]');
  const target = Array.from(links ?? []).find(link => link.dataset.reading === returnHint)
    ?? links?.[0] ?? panel.value?.querySelector<HTMLAnchorElement>('.next');
  target?.focus({ preventScroll: true });
}, { flush: 'post' });
watch(route, value => emit('routeChoice', value?.frameworkChoice));
watch(() => [props.refreshKey, props.readingCode ?? location.path], load, { immediate: true });
onBeforeUnmount(() => generation++);
</script>
<template>
  <section ref="panel" class="personal-route" aria-label="我的下一步">
    <header><h2>我的下一步</h2><RouterLink v-if="!plan" to="/plan">查看学习路线</RouterLink></header>
    <form @submit.prevent="save">
      <label>框架方向 <select v-model="choice" :disabled="saving || !preference"><option value="UNDECIDED">尚未选择</option><option value="REACT">React</option><option value="VUE">Vue</option><option value="NONE">暂不进入框架</option></select></label>
      <button type="submit" :disabled="saving || !preference">{{ saving ? '保存中…' : '保存方向' }}</button>
    </form>
    <p class="muted">选择只影响推荐，不改变当前学习点、暂缓状态或阅读进度。</p>
    <p v-if="plan && route?.frameworkChoice === 'UNDECIDED'">暂不进入框架也能沿共同基础学习。未选择时仍可浏览所有方向。</p>
    <p v-if="!route && !error" role="status">正在读取个人建议…</p>
    <p v-if="error" role="alert">{{ error }} <button type="button" @click="preference && !route ? refreshReadings() : load()">重试</button></p>
    <template v-if="route">
      <p v-if="!plan || !route.next" role="status">{{ ROUTE_OUTCOME_TEXT[route.outcome] }}</p>
      <RouterLink v-if="route.next" class="next" :to="`/knowledge/${route.next.code}`">{{ route.next.code === readingCode ? '继续本篇练习' : route.next.kind === 'CONTINUE' ? '继续学习' : route.next.kind === 'PREREQUISITE' ? '补齐基础' : '查看下一步' }} · {{ route.next.code }} <slot name="point" :code="route.next.code" />→</RouterLink>
      <slot v-if="route.next" name="reason" :route="route" />
      <p v-if="route.current?.outsideSelectedTrack">保留当前学习点 {{ route.current.code }}，它位于其他方向。</p>
      <p v-if="route.current && !route.current.audited">当前点可以继续学习，其依赖尚未纳入本次审定。</p>
      <template v-if="points.length">
        <strong>知识点基础</strong>
        <ul><li v-for="item in points" :key="item.code">
          <span v-if="item.state === 'MISSING'">{{ item.code }}</span>
          <RouterLink v-else :to="item.href">{{ item.code }} <slot name="point" :code="item.code" /></RouterLink> · {{ item.reason }}
        </li></ul>
      </template>
      <template v-if="readings.length">
        <p><strong>按需补读</strong> · 也可以直接学 JS-04</p>
        <ul aria-label="可选阅读"><li v-for="item in readings" :key="item.code">
          <RouterLink :to="item.href" :data-reading="item.code" @click="rememberHint(item.code)">{{ pilotNode(item.code)?.title ?? item.code }}</RouterLink>
          <div class="muted">{{ item.reason }}</div>
        </li></ul>
      </template>
      <p v-for="diagnostic in route.diagnostics" :key="diagnostic">{{ diagnostic }}</p>
      <RouterLink v-if="route.outcome === 'DATA_GAP'" to="/settings">检查资料导入</RouterLink>
      <details v-if="!plan"><summary>本次已审范围：共同基础与一个可选框架方向</summary>
        <p>共同基础：<RouterLink v-for="code in FOUNDATION_CODES" :key="code" :to="`/knowledge/${code}`">{{ code }} </RouterLink></p>
        <p v-for="(codes, track) in FRAMEWORK_CHAINS" :key="track">{{ track }}：<RouterLink v-for="code in codes" :key="code" :to="`/knowledge/${code}`">{{ code }} </RouterLink></p>
        <p>已审 {{ route.reviewScope.auditedCodes.length }} 项，其中 {{ route.reviewScope.assessmentReadyCodes.length }} 项已发布考核。另有 {{ route.reviewScope.unreviewedCodes.length }} 项尚未纳入推荐。</p>
        <p>两条框架链可独立选择。已审链完成后不会自动进入另一框架或后续未审内容。学习完成与考核掌握分别记录。</p>
      </details>
    </template>
    <RouterLink to="/knowledge">浏览全部资料</RouterLink>
  </section>
</template>
<style scoped>
.personal-route{min-width:0;padding:22px;border:1px solid #c8ddd2;border-radius:16px;background:#f5faf7;color:#284c3d;line-height:1.75}.personal-route header,.personal-route form{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.personal-route header{justify-content:space-between}.personal-route h2{margin:0 0 10px;font-size:1.2rem}.personal-route p{margin:10px 0}.personal-route a{color:#155d47;text-decoration:underline;text-underline-offset:3px}.personal-route details a{display:inline-block;margin-right:9px}.personal-route select,.personal-route button{font:inherit;padding:8px;border:1px solid #a3b9ac;border-radius:8px;background:white;color:#284c3d}.personal-route button,.personal-route summary{cursor:pointer}.personal-route :focus-visible{outline:3px solid #b95d33;outline-offset:3px}.muted{font-size:.86rem}.next{font-weight:700}.personal-route details{margin:14px 0}.personal-route ul{padding-left:22px}
</style>
