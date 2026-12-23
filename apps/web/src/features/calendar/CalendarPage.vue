<script setup lang="ts">
import PersonalLearningRoute from '@/components/PersonalLearningRoute.vue';
import CapabilityList from './CapabilityList.vue';
import { stateLabel, prerequisiteUse } from './capabilities';
import { announceLearningContentReady } from '@/utils/material-navigation';
import { computed, nextTick, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { apiClient, type KnowledgePointListItem } from '@/api/client';

const router = useRouter();
const points = ref<KnowledgePointListItem[]>([]);
const loading = ref(true);
const error = ref('');
const saved = history.state?.planView;
const search = ref<string>(saved?.term ?? '');
const expandedWeeks = ref(new Set<number>(saved?.weeks));
const byCode = computed(() => new Map(points.value.map(point => [point.code, point])));
const activeBatch = computed(() => points.value.find(point => point.currentFocus)?.planWeek);
const root = ref<HTMLElement>();

// 只在本条历史记录上保留浏览位置，不写学习记录或偏好。
function remember(event: MouseEvent) {
  const trigger = (event.target as Element).closest('a[href^="/"], .week-points button');
  if (!trigger || !root.value) return;
  const open = Array.from(root.value.querySelectorAll('details[open]'), el => el.closest('article')?.dataset.capability);
  const capability = trigger.closest('article')?.dataset.capability;
  const href = trigger.getAttribute('href');
  const legacy = trigger.querySelector('code')?.textContent;
  history.replaceState({ ...history.state, planView: { term: search.value, weeks: [...expandedWeeks.value], open, capability, href, legacy } }, '');
}

const routePoints = computed(() => points.value.filter((point) => point.planWeek !== null));
const weeks = computed(() => {
  const term = search.value.trim().toLowerCase();
  const filtered = routePoints.value.filter((point) => !term || `B${String(point.planWeek).padStart(2, '0')} ${point.code} ${point.title} ${point.domainTitle}`.toLowerCase().includes(term));
  const map = new Map<number, KnowledgePointListItem[]>();
  for (const point of filtered) {
    const week = point.planWeek!;
    map.set(week, [...(map.get(week) ?? []), point]);
  }
  return [...map.entries()].sort((a, b) => a[0] - b[0]);
});
const allExpanded = computed(() => weeks.value.every(([week]) => expandedWeeks.value.has(week)));
const visiblePointCount = computed(() => weeks.value.reduce((sum, [, items]) => sum + items.length, 0));

async function load() {
  loading.value = true;
  error.value = '';
  try {
    points.value = (await apiClient.getKnowledgePoints()).items.map(point => ({
      ...point, title: point.title.replace(/`([^`]+)`/g, '$1'),
    }));
    if (!points.value.length) error.value = '目录为空，暂时无法显示学习状态。';
    if (!saved && activeBatch.value) expandedWeeks.value.add(activeBatch.value);
  } catch { error.value = '目录加载失败，学习状态未知。仍可按编号查看详情。'; }
  finally { loading.value = false; }
  await nextTick();
  announceLearningContentReady('/plan');
}

function toggleWeek(week: number) {
  const next = new Set(expandedWeeks.value);
  next.has(week) ? next.delete(week) : next.add(week);
  expandedWeeks.value = next;
}
function toggleAll() {
  if (allExpanded.value) expandedWeeks.value = new Set();
  else expandedWeeks.value = new Set(weeks.value.map(([week]) => week));
}
function weekTheme(items: KnowledgePointListItem[]) {
  const domains = [...new Set(items.map((item) => item.domainTitle))];
  return domains.join(' · ');
}
onMounted(async () => {
  await load();
  if (saved && root.value) {
    for (const item of root.value.querySelectorAll('article[data-capability] details')) {
      if (saved.open.includes(item.closest('article')?.dataset.capability)) item.setAttribute('open', '');
    }
    const target = Array.from(root.value.querySelectorAll<HTMLElement>(saved.href ? 'a' : '.week-points button')).find(el =>
      saved.href ? el.getAttribute('href') === saved.href && el.closest('article')?.dataset.capability === saved.capability
        : el.querySelector('code')?.textContent === saved.legacy);
    target?.focus({ preventScroll: true });
  }
});
</script>

<template>
  <div ref="root" class="route-reference" :data-detail-ready="loading ? undefined : '/plan'" @click.capture="remember">
    <header>
      <h1>核心学习路线</h1>
      <nav aria-label="路线分区"><a href="#structure">核心能力结构</a><a href="#next">我的下一步</a><a href="#legacy">旧分组浏览</a></nav>
    </header>
    <p v-if="error" role="alert">{{ error }} <button type="button" @click="load">重试目录</button></p>
    <div class="overview">
      <PersonalLearningRoute id="next" tabindex="-1" plan>
        <template #point="{ code }">{{ byCode.get(code)?.title }} · {{ stateLabel(byCode.get(code)?.learningState) }} </template>
        <template #reason="{ route }">
          <p v-if="route.next?.kind === 'CONTINUE'">当前学习点优先，切换方向后仍可接着学。</p>
          <p v-else-if="route.next?.kind === 'PREREQUISITE'">{{ prerequisiteUse(route.next.code, route.frameworkChoice) }}</p>
          <p v-else>按所选方向的建议顺序，这是第一项尚未学完的内容。</p>
        </template>
      </PersonalLearningRoute>
      <CapabilityList :points="byCode" />
    </div>
    <section id="legacy" tabindex="-1">
      <h2>旧分组浏览</h2>
      <p>原编号仅供查找，不决定下一步。每组显示匹配项中已学完的数量与总数。学完看学习状态，阅读进度在讲义中记录，掌握等级达到 M3 或以上才计为 M3+。</p>
    </section>
    <section class="route-toolbar"><label class="route-search"><span>在旧分组中查找</span><div><i aria-hidden="true">⌕</i><input v-model="search" type="search" placeholder="旧分组知识点、编号或领域"></div></label><div><span>当前显示 {{ visiblePointCount }} 个知识点</span><button type="button" :disabled="!weeks.length" @click="toggleAll">{{ allExpanded ? '全部收起' : '全部展开' }}</button></div></section>
    <div v-if="loading" class="state">正在整理路线参考…</div><div v-else-if="error" class="state">旧分组暂不可用</div>
    <section v-else class="week-list">
      <article v-for="[week, items] in weeks" :key="week" :class="{ open: expandedWeeks.has(week) }">
        <button class="week-summary" type="button" :aria-expanded="expandedWeeks.has(week)" @click="toggleWeek(week)"><span :class="{ current: week === activeBatch }">B{{ String(week).padStart(2, '0') }}<i v-if="week === activeBatch">焦点所在组</i></span><div><strong>{{ weekTheme(items) }}</strong><small>{{ items.length }} 项 · 已学完 {{ items.filter(item => item.learningState === 'LEARNED').length }} 项 · 合计约 {{ Math.round(items.reduce((sum, item) => sum + item.estimatedTotalMinutes, 0) / 60) }} 小时</small><em><i :style="{ width: `${items.filter(item => item.learningState === 'LEARNED').length / items.length * 100}%` }"></i></em></div><div class="week-progress"><b>{{ items.filter(item => item.learningState === 'LEARNED').length }}/{{ items.length }}</b><i>{{ expandedWeeks.has(week) ? '收起 ↑' : '展开 ↓' }}</i></div></button>
        <div v-if="expandedWeeks.has(week)" class="week-points">
          <button v-for="item in items" :key="item.code" type="button" @click="router.push(`/knowledge/${item.code}`)"><code>{{ item.code }}</code><span><strong>{{ item.title }}</strong><small>{{ item.domainTitle }} · {{ item.challengeProfile }}</small></span><b :data-state="item.learningState">{{ stateLabel(item.learningState) }} · M{{ item.masteryLevel }}</b><i aria-hidden="true">→</i></button>
        </div>
      </article>
      <div v-if="!weeks.length" class="state">没有匹配的知识点。</div>
    </section>
  </div>
</template>

<style scoped>
.route-reference{--route-ink:#19312a;display:grid;gap:14px;width:100%;max-width:1600px;margin:0 auto}.route-reference button{font:inherit}
.route-reference{grid-template-columns:minmax(0,1fr);color:var(--route-ink);line-height:1.7;overflow-wrap:anywhere}
header,nav{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px 20px}
h1,h2,p{margin:0}h1{font-size:1.6rem}h2{font-size:1.3rem}
nav a{color:#155d47;text-underline-offset:4px}
.overview{display:grid;grid-template-columns:minmax(0,1fr) minmax(300px,32%);gap:18px;align-items:start}
#next{grid-column:2;grid-row:1}#structure{grid-column:1;grid-row:1}
#legacy{margin-top:18px}
.route-reference :deep([id]){scroll-margin-top:90px}
.route-reference :deep(:focus-visible){outline:3px solid #b95d33;outline-offset:2px}
.week-list button:focus-visible{outline-offset:-4px}
@media(min-width:1001px) and (min-height:800px){#next{position:sticky;top:86px}}
@media(max-width:1000px){.overview{display:flex;flex-direction:column;align-items:stretch}}
.route-toolbar{display:flex;align-items:end;justify-content:space-between;gap:16px;padding:3px 1px}.route-search{display:grid;gap:5px;width:min(560px,100%)}.route-search>span{color:#65786f;font-size:.8rem}.route-search>div{position:relative}.route-search i{position:absolute;top:50%;left:12px;color:#768a81;font-style:normal;transform:translateY(-50%)}.route-search input{width:100%;padding:11px 12px 11px 35px;color:var(--route-ink);background:#fff;border:1px solid #ccd9d2;border-radius:10px;outline:0;box-shadow:0 5px 17px rgba(25,48,78,.04)}.route-search input:focus{border-color:#6ba28e;box-shadow:0 0 0 3px rgba(23,106,85,.1)}.route-toolbar>div{display:flex;align-items:center;gap:12px}.route-toolbar>div>span{color:#53695e;font-size:.75rem}.route-toolbar button{padding:8px 11px;color:#315e4f;font-weight:720;background:#f3f8f5;border:1px solid #d1ded7;border-radius:9px;cursor:pointer}
.week-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;align-items:stretch}.week-list article{height:100%;overflow:hidden;background:#fff;border:1px solid #d9e2dd;border-radius:15px;box-shadow:0 8px 28px rgba(25,48,78,.05)}.week-list article:not(.open){display:flex}.week-list article:not(.open) .week-summary{height:100%}.week-list article.open{grid-column:1/-1;height:auto;border-color:#a8c6ba;box-shadow:0 14px 38px rgba(31,84,65,.09)}.week-summary{display:grid;grid-template-columns:78px minmax(0,1fr) auto;gap:15px;align-items:center;width:100%;min-height:104px;padding:16px;text-align:left;color:var(--route-ink);background:linear-gradient(145deg,#fff,#fbfdfc);border:0;cursor:pointer}.week-summary>span{display:flex;align-items:flex-start;flex-direction:column;color:#26725b;font:800 1.02rem var(--font-mono)}.week-summary>span>i{margin-top:4px;padding:2px 5px;color:#a35236;font:.72rem var(--font-body);font-style:normal;background:#fff0e9;border-radius:5px}.week-summary>span.current{color:#a24e33}.week-summary>div:nth-child(2){min-width:0}.week-summary div strong,.week-summary div small{display:block}.week-summary div strong{display:-webkit-box;overflow:hidden;font-size:.81rem;-webkit-box-orient:vertical;-webkit-line-clamp:2}.week-summary div small{margin-top:3px;color:#53695e;font-size:.75rem}.week-summary em{display:block;height:3px;margin-top:10px;overflow:hidden;background:#e5ece8;border-radius:3px}.week-summary em i{display:block;height:100%;background:linear-gradient(90deg,#2c8067,#d27856)}.week-progress{text-align:right}.week-progress b,.week-progress i{display:block}.week-progress b{font:700 .72rem var(--font-mono)}.week-progress i{margin-top:4px;color:#53695e;font-size:.75rem;font-style:normal}.week-points{padding:0 16px;background:#fdfefc;border-top:1px solid #e1e8e4}.week-points button{display:grid;grid-template-columns:82px minmax(0,1fr) auto 20px;gap:10px;align-items:center;width:100%;padding:13px 4px;text-align:left;color:var(--route-ink);background:transparent;border-width:0 0 1px;border-style:solid;border-color:#e6ebe8;cursor:pointer}.week-points button:hover{background:linear-gradient(90deg,rgba(23,106,85,.045),transparent)}.week-points button:last-child{border-bottom:0}.week-points code{color:#24715a;font:700 .75rem var(--font-mono)}.week-points span strong,.week-points span small{display:block}.week-points span strong{font-size:.85rem}.week-points span small{margin-top:3px;color:#53695e;font-size:.75rem}.week-points>button>b{padding:3px 7px;color:#687b72;font-size:.75rem;background:#f0f4f2;border-radius:6px}.week-points>button>b[data-state=LEARNED]{color:#176b4c;background:#e8f6ef}.week-points>button>b[data-state=LEARNING]{color:#35619a;background:#edf4ff}.week-points>button>b[data-state=DEFERRED]{color:#956427;background:#fff5df}.week-points>button>i{color:#8a9891;font-style:normal}.state{padding:28px;color:#687b72;background:#fff;border:1px solid #dae3de;border-radius:13px}.state.error{color:#9b3128;background:#fff0ee}
@media(max-width:950px){.week-list{grid-template-columns:1fr}.week-list article.open{grid-column:auto}}
@media(max-width:760px){.route-toolbar{align-items:stretch;flex-direction:column}.route-toolbar>div{justify-content:space-between}.week-summary{grid-template-columns:58px 1fr}.week-progress{grid-column:2;display:flex;gap:8px;text-align:left}.week-points button{grid-template-columns:70px 1fr 18px}.week-points>button>b{grid-column:2}.week-points>button>i{grid-row:1/-1;grid-column:3}}
</style>
