<script setup lang="ts">
import { computed, ref, watch, nextTick } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useQuery } from '@tanstack/vue-query';
import { MarkerType, VueFlow, useVueFlow, type Edge } from '@vue-flow/core';
import { apiClient, type GraphNode } from '@/api/client';
import { tracks, goals, capability } from '../calendar/capabilities';
import { announceLearningContentReady } from '@/utils/material-navigation';
import DomainNode from './DomainNode.vue';
import KnowledgeGraphNode from './KnowledgeGraphNode.vue';
import '@vue-flow/core/dist/style.css';
import '@vue-flow/core/dist/theme-default.css';

const route = useRoute();
const router = useRouter();
const domain = computed(() => String(route.query.domain || ''));
const code = computed(() => String(route.query.point || ''));
const filter = computed(() => String(route.query.status || 'ALL'));
const keyword = ref('');
const inspector = ref<HTMLElement>();
const statusFilter = ref<HTMLSelectElement>();
const { fitView, getViewport, setViewport, setCenter, zoomIn, zoomOut, onNodeClick, onNodeDoubleClick } = useVueFlow();
const domains = useQuery({ queryKey: ['domain-stats'], queryFn: () => apiClient.getDomainStats() });
const catalog = useQuery({ queryKey: ['knowledge-points', 'graph-search'], queryFn: () => apiClient.getKnowledgePoints() });
const graph = useQuery({
  queryKey: ['graph-data', domain] as const,
  queryFn: ({ queryKey }) => apiClient.getGraphData({ domainCode: queryKey[1] || undefined }),
  retry: false,
});
const data = computed(() => graph.isError.value ? undefined : graph.data.value);
const points = computed(() => catalog.data.value?.items ?? []);
const results = computed(() => points.value.filter(p =>
  `${p.code} ${p.title} ${p.domainTitle}`.toLowerCase().includes(keyword.value.trim().toLowerCase())).slice(0, 8));
const active = computed(() => domains.data.value?.find(d => d.code === domain.value));
const statuses: Record<string, string> = {
  NOT_STARTED: '未开始', LEARNING: '学习中', SELF_MASTERED: '自评掌握',
  FIRST_PASS_PENDING_RETEST: '待复测', MASTERED: '已掌握', NEEDS_RELEARNING: '需重学',
};
function matches(node: GraphNode) {
  const status = node.data.status;
  if (node.type === 'domain' || filter.value === 'ALL') return true;
  return filter.value === 'ACTIVE'
    ? ['LEARNING', 'SELF_MASTERED', 'FIRST_PASS_PENDING_RETEST', 'NEEDS_RELEARNING'].includes(status ?? '')
    : status === filter.value;
}
const nodes = computed(() => (data.value?.nodes ?? []).filter(matches).map(node => ({
  ...node, type: node.type + 'Node',
})));
const local = computed(() => nodes.value.filter(n => n.type === 'knowledgeNode'));
const selected = computed(() => data.value?.nodes.find(n => n.type === 'knowledge' && n.data.code === code.value));
const styles: Record<string, [string, string, string]> = {
  AUDITED: ['已审前置', '#2361b5', 'none'], SUGGESTED: ['建议顺序', '#a75c15', '10 4'],
  CONTAINS: ['领域归属', '#aab7c7', '2 5'], UNREVIEWED: ['未审前置', '#825791', '7 3 2 3'],
  RELATED: ['关联', '#287458', '4 4'],
};
const edges = computed<Edge[]>(() => {
  const ids = new Set(nodes.value.map(n => n.id));
  return (data.value?.edges ?? []).filter(e => ids.has(e.source) && ids.has(e.target)).map(e => {
    const kind = e.data.edgeType;
    const [label, stroke, strokeDasharray] = styles[kind] ?? styles.RELATED!;
    return { ...e, animated: false, data: { label }, style: { stroke, strokeDasharray, strokeWidth: kind === 'CONTAINS' ? 1 : 2 },
      markerEnd: ['AUDITED', 'SUGGESTED', 'UNREVIEWED'].includes(kind) ? { type: MarkerType.ArrowClosed, color: stroke } : undefined };
  });
});
const legend = computed(() => Object.values(styles).filter(([label]) => edges.value.some(e => e.data.label === label)));
const groups = computed(() => {
  const rows = (data.value?.relations ?? []).filter(r => r.source.code === code.value || r.target.code === code.value).map(r => {
    const incoming = r.target.code === code.value;
    const other = incoming ? r.source : r.target;
    const audited = r.kind === 'AUDITED';
    const reason = audited ? capability(r.target.code).prerequisites.find(p => p.id === r.source.code)?.reason : r.description;
    const group = audited ? (incoming ? 0 : 1) : ['RELATED', 'SUGGESTED'].includes(r.kind) ? 2 : 3;
    const label = { SUGGESTED: '建议顺序', RELATED: '相关阅读', UNREVIEWED: '既有前置，未经审定',
      APPLIED_WITH: '共同应用', COMPARES_WITH: '对照', AUDITED: '已审' }[r.kind];
    return { ...r, group, label, reason, other, visible: edges.value.some(e => e.id === r.id) };
  });
  return ['已审直接前置', '已审直接后继', '推荐阅读（可选）', '其他关联（不计入前置）'].map((title, index) => {
    const items = rows.filter(r => r.group === index);
    return { title, items, visible: items.filter(r => r.visible).length };
  });
});

function select(domainCode = '', point?: string, relation?: string) {
  keyword.value = '';
  const status = !point || domainCode !== domain.value || !local.value.some(n => n.data.code === point) ? undefined : route.query.status;
  rememberView(undefined, relation);
  router.push({ path: '/knowledge/graph', query: { domain: domainCode || undefined, point, status } });
}
function locate(point: string) {
  const item = points.value.find(p => p.code === point);
  if (item) select(item.domainCode, point);
}
function changeFilter(status: string) {
  router.replace({ state: { graphView: null, graphReading: null }, query: { ...route.query, status: status === 'ALL' ? undefined : status } });
}
// 关系 ID 包含种类和有向端点。缓存切换或目录更新后不能按列表序号归焦。
function rememberView(detail?: string, relation?: string) {
  const panel = inspector.value;
  const expanded = Array.from(panel?.querySelectorAll('details[open]') ?? [], el => el.parentElement?.dataset.relation);
  history.replaceState({
    ...history.state, graphView: { ...getViewport() },
    graphReading: { code: code.value, detail, relation, expanded, top: panel?.scrollTop, page: window.scrollY },
  }, '');
}

function resumeReading(panel: HTMLElement) {
  const saved = history.state?.graphReading;
  let target: HTMLElement | undefined;
  if (saved?.code === code.value && selected.value) {
    for (const row of panel.querySelectorAll<HTMLElement>('article')) {
      const record = row.querySelector('details');
      if (record) record.open = saved.expanded.includes(row.dataset.relation);
      if (row.dataset.relation === saved.relation) target = row.querySelector('button') ?? undefined;
    }
    if (saved.detail === code.value) target = panel.querySelector<HTMLButtonElement>('.open-point-button') ?? undefined;
  }
  panel.scrollTop = target ? saved.top : 0;
  if (target) window.scrollTo(0, saved.page);
  const focus = target ?? panel;
  focus.focus({ preventScroll: true });
  // 窄屏下整个检查器可能跨越视口两端，首次选择仍需从标题开始。
  focus.scrollIntoView({ block: !target && panel.clientHeight > window.innerHeight ? 'start' : 'nearest' });
}

function openPoint(point: string) {
  rememberView(point);
  router.push('/knowledge/' + point);
}
onNodeClick(({ node }) => node.type === 'domainNode' ? select(node.data.code) : select(domain.value, node.data.code));
onNodeDoubleClick(({ node }) => { if (node.type === 'knowledgeNode') openPoint(node.data.code); });

function positionCanvas() {
  if (!nodes.value.length || route.name !== 'KnowledgeGraph') return;
  const target = local.value.find(n => n.data.code === code.value);
  if (history.state?.graphView) void setViewport(history.state.graphView);
  else if (target) void setCenter(target.position.x + 110, target.position.y + 56, { zoom: 1 });
  else void fitView({ padding: 0.16 });
}

// 缓存命中时数据可能先于模板引用就绪。等待检查器挂载，避免返回时漏掉焦点。
watch([code, filter, inspector, nodes, graph.isError], async (_, [previousCode, previousFilter], cleanup) => {
  let cancelled = false;
  cleanup(() => { cancelled = true; });
  await nextTick();
  if (cancelled || route.name !== 'KnowledgeGraph' || !inspector.value || (!data.value && !graph.isError.value)) return;
  announceLearningContentReady(route.path);
  const frame = requestAnimationFrame(() => {
    if (cancelled || !inspector.value) return;
    positionCanvas();
    if (!code.value) return;
    // 主动筛选会清空当前条目的阅读记录。后退时即使筛选框仍有焦点，也应恢复目标条目。
    const filtering = previousCode === code.value && previousFilter !== filter.value;
    // 等待画布更新期间，键盘用户可能已从筛选框移到搜索框或结果按钮。
    const focused = document.activeElement;
    if (filtering && !history.state?.graphReading &&
        (focused === statusFilter.value || focused?.closest('.graph-search'))) return;
    resumeReading(inspector.value);
  });
  cleanup(() => cancelAnimationFrame(frame));
}, { flush: 'post' });

function title(value?: string) {
  return value?.replaceAll('`', '');
}
</script>

<template>
  <div class="knowledge-graph-page" :data-detail-ready="data || graph.isError.value ? route.path : undefined">
    <header class="graph-header">
      <div>
        <h1>沿着关系理解知识</h1>
        <p>选择知识点，查看它用到的基础和后续应用。跨领域依赖只涉及列出的知识点。</p>
      </div>
      <nav class="header-actions">
        <RouterLink to="/knowledge/map">脑图</RouterLink><RouterLink to="/knowledge">知识清单</RouterLink>
        <RouterLink to="/plan#structure">核心路线</RouterLink><RouterLink to="/plan#next">我的下一步</RouterLink>
      </nav>
    </header>
    <p v-if="domains.isError.value" role="alert">领域加载失败 <button @click="domains.refetch()">重试领域</button></p>
    <p v-if="catalog.isError.value" role="alert">搜索目录加载失败 <button @click="catalog.refetch()">重试目录</button></p>
    <p v-if="data?.missing.length" role="alert">已审目录缺失，关系可能不完整：{{ data.missing.join('、') }}</p>
    <div class="graph-workbench">
      <aside class="graph-navigator">
        <div class="graph-search">
          <label for="graph-search">定位知识点</label>
          <div class="search-shell"><input id="graph-search" v-model="keyword" placeholder="输入编号或名称" autocomplete="off" @keydown.esc="keyword = ''" /></div>
          <div v-if="keyword.trim()" class="search-results">
            <button v-for="p in results" :key="p.id" @click="locate(p.code)"><code>{{ p.code }}</code><span>{{ title(p.title) }}</span><small>{{ p.domainCode }}</small></button>
            <p v-if="!results.length">{{ catalog.isLoading.value ? '正在加载目录' : catalog.isError.value ? '目录不可用' : '没有匹配的知识点' }}</p>
          </div>
        </div>
        <button class="overview-button" :class="{ active: !domain }" @click="select()">全部领域 · {{ domains.data.value?.length ?? '—' }}</button>
        <div class="domain-list">
          <button v-for="d in domains.data.value" :key="d.id" :class="{ active: domain === d.code }" @click="select(d.code)">
            <code>{{ d.code }}</code><span><strong>{{ d.title }}</strong></span><small>{{ d.masteredCount }}/{{ d.pointCount }}</small>
          </button>
        </div>
        <small>已掌握 / 领域知识点</small>
      </aside>
      <section class="graph-stage-card">
        <header class="stage-toolbar">
          <div class="stage-breadcrumb"><strong>{{ domain ? active?.title || domain : '全部领域' }}</strong></div>
          <div class="stage-actions">
            <select v-if="domain" ref="statusFilter" :value="filter" aria-label="筛选知识状态" @change="changeFilter(($event.target as HTMLSelectElement).value)">
              <option value="ALL">全部状态</option><option value="ACTIVE">正在推进</option><option value="MASTERED">已经掌握</option><option value="NOT_STARTED">尚未开始</option>
            </select>
            <button aria-label="缩小" @click="zoomOut()">−</button><button aria-label="放大" @click="zoomIn()">＋</button>
            <button @click="fitView({ padding: 0.16 })">适应画布</button>
          </div>
        </header>
        <p v-if="domain && data" class="scope">领域归属 · 画布 {{ local.length }} / 全部 {{ data.nodes.filter(n => n.type === 'knowledge').length }}
          <button v-if="filter !== 'ALL'" @click="changeFilter('ALL')">显示全部状态</button>
        </p>
        <div v-if="nodes.length" class="graph-canvas">
          <VueFlow @nodes-initialized="positionCanvas" :nodes="nodes" :edges="edges" :min-zoom="0.25" :max-zoom="1.8" :nodes-draggable="false" :nodes-connectable="false" :select-nodes-on-drag="false">
            <template #node-domainNode="props"><DomainNode :data="props.data" :expanded="domain === props.data.code" /></template>
            <template #node-knowledgeNode="props"><KnowledgeGraphNode :data="props.data" :selected="code === props.data.code" /></template>
          </VueFlow>
          <div class="canvas-guide">{{ domain ? '单击选择 · 双击打开知识点' : '选择领域查看局部关系' }}</div>
          <div v-if="legend.length" class="edge-legend">
            <span v-for="[label, color, dash] in legend" :key="label"><svg width="24" height="4"><path d="M0 2H24" :stroke="color" :stroke-dasharray="dash" stroke-width="2" /></svg>{{ label }}</span>
          </div>
        </div>
        <details v-if="local.length" class="point-list">
          <summary>按名称选择知识点（{{ local.length }}）</summary>
          <button v-for="n in local" :key="n.id" @click="select(domain, n.data.code)">{{ n.data.code }} {{ title(n.data.title) }}</button>
        </details>
      </section>
      <aside ref="inspector" class="graph-inspector" tabindex="-1" aria-label="节点检查器">
        <div v-if="graph.isError.value" role="alert">关系加载失败，暂时无法判断前置。<button @click="graph.refetch()">重试关系</button></div>
        <p v-else-if="!data">正在加载关系…</p>
        <p v-else-if="!nodes.length || (code && !selected)" role="alert">未找到{{ code || domain || '领域数据' }}，请检查目录或重新搜索。</p>
        <template v-else-if="selected">
          <strong>{{ code }} · {{ statuses[selected.data.status ?? ''] ?? '状态未知' }}</strong>
          <h2>{{ title(selected.data.title) }}</h2>
          <p>{{ goals[code] || '此知识点尚未纳入已审学习路线。' }}</p>
          <p v-if="['VUE-01','REACT-01'].includes(code)">TypeScript 和模块知识可按需补读，无需先学完整个领域。</p>
          <p v-if="!matches(selected)">当前筛选已隐藏此节点。</p>
          <button class="open-point-button" @click="openPoint(code)">打开学习与考核</button>
          <small>各组列出全部关系。画布只显示两端都可见的域内连线。</small>
          <section v-for="group in groups" :key="code + group.title">
            <h3>{{ group.title }} · {{ group.items.length }} <small>画布 {{ group.visible }}</small></h3>
            <p v-if="!group.items.length">{{ data.missing.length ? '目录不完整' : '暂无' }}</p>
            <article v-for="r in group.items" :key="r.id" :data-relation="r.id">
              <button @click="select(r.other.domainCode, r.other.code, r.id)">{{ r.other.code }} {{ title(r.other.title) }}</button>
              <small>{{ r.other.domainCode !== domain ? '跨领域 · ' : '' }}{{ r.label }} · {{ r.source.code }} {{ r.records.some(row => row.sourcePointId !== r.source.id) ? '↔' : '→' }} {{ r.target.code }}</small>
              <p>{{ r.reason || '原记录未提供说明' }}</p>
              <details v-if="r.records.length"><summary>原记录与来源</summary>
                <p v-for="row in r.records" :key="row.id">{{ row.origin }} · {{ row.type }} · 权重 {{ row.weight }}<br />
                  {{ row.sourcePointId === r.source.id ? r.source.code : r.target.code }} → {{ row.targetPointId === r.target.id ? r.target.code : r.source.code }} · {{ row.description || '无说明' }}</p>
              </details>
            </article>
          </section>
        </template>
        <template v-else-if="domain">
          <h2>{{ active?.title }}</h2>
          <p>{{ local.length ? '选择画布节点或展开名称列表，查看直接关系和跨领域用途。' : filter === 'ALL' ? '此领域暂无知识点。' : '当前筛选下没有知识点。' }}</p>
          <p v-if="!data.relations.some(r => r.kind === 'AUDITED')">本领域暂无已审关系。</p>
        </template>
        <template v-else>
          <h2>已审能力结构</h2>
          <p>React 和 Vue 可独立学习。按需补基础，浏览不会改变个人方向。</p>
          <section v-for="track in tracks" :key="track.id">
            <h3>{{ track.title }}</h3>
            <button v-for="item in track.nodes" :key="item.code" :disabled="!points.some(p => p.code === item.code)" :title="item.goal" @click="locate(item.code)">
              {{ item.code }} {{ title(points.find(p => p.code === item.code)?.title) }}
            </button>
          </section>
        </template>
      </aside>
    </div>
  </div>
</template>

<style scoped src="./KnowledgeGraphPage.styles.css"></style>
