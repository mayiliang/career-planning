<script setup lang="ts">
import { ASYNC_PILOT_NODES, pilotMaterialHref } from '@career-atlas/shared';
import type { KnowledgePointListItem } from '@/api/client';
import { tracks, stateLabel } from './capabilities';
defineProps<{ points: Map<string, KnowledgePointListItem> }>();
const readings = ASYNC_PILOT_NODES.filter(node => node.kind === 'READING');
</script>

<template>
  <section id="structure" aria-labelledby="structure-title" tabindex="-1">
    <h2 id="structure-title">核心能力结构</h2>
    <p>先看能做什么，再展开查看直接前置。两个框架可以独立学习，无需先学另一个框架或学完整套共同基础。</p>
    <nav aria-label="按方向查看"><a v-for="track in tracks" :key="track.id" :href="'#' + track.id">{{ track.title }}</a></nav>
    <section v-for="track in tracks" :id="track.id" :key="track.id" tabindex="-1">
      <h3>{{ track.title }}</h3>
      <p v-if="track.id === 'foundation'">变量和对象帮助你追踪状态，原生表单让你检查交互结果。遇到延迟返回的数据，再沿 JS-01 → JS-04 → JS-05 → JS-06 学习回调、等待、错误恢复和模块拆分。</p>
      <article v-for="node in track.nodes" :key="node.code" :data-capability="node.code">
        <h4><RouterLink :to="'/knowledge/' + node.code"><code>{{ node.code }}</code> {{ points.get(node.code)?.title || '查看知识点详情' }}</RouterLink></h4>
        <p>{{ node.goal }}</p>
        <div class="meta">{{ stateLabel(points.get(node.code)?.learningState) }} · {{ node.ready ? '已发布考核' : '考核待发布' }}
          <RouterLink v-if="node.entry" :to="`/knowledge/materials/${node.entry.guide}/${node.entry.anchor}`">阅读讲义</RouterLink>
        </div>
        <p v-if="node.code === 'JS-03'">建议先学 JS-01，分清变量绑定后更容易追踪多个变量共享的对象。这个顺序不作要求。<RouterLink to="/knowledge/JS-02">对照阅读 JS-02 · 原型和访问器</RouterLink></p>
        <details v-if="node.prerequisites.length">
          <summary>直接前置与用途 · {{ node.prerequisites.map(item => item.id).join('、') }}</summary>
          <ul><li v-for="item in node.prerequisites" :key="item.id">
            <RouterLink :to="{ path: '/knowledge/' + item.id, query: node.entry ? { entryReturn: node.code } : {} }">补学 {{ item.id }} {{ points.get(item.id)?.title }}</RouterLink>
            · {{ stateLabel(points.get(item.id)?.learningState) }}<br>{{ item.reason }}
          </li></ul>
          <p v-if="node.code === 'JS-04'">辅助短文，可按需阅读，不影响学完判定。<RouterLink v-for="reading in readings" :key="reading.code" :to="pilotMaterialHref(reading)">{{ reading.title }}</RouterLink></p>
        </details>
        <small v-else>无知识点硬前置</small>
      </article>
    </section>
    <p>这里只展示已审能力。其他领域可从<RouterLink to="/knowledge">完整知识清单</RouterLink>查阅，暂不参与推荐。</p>
  </section>
</template>

<style scoped>
#structure{padding:clamp(16px,3vw,30px);background:white;border:1px solid #d6e2dc;border-radius:16px}
h2,h3,h4,p{margin:0}h2{font-size:1.3rem}h3{margin:22px 0 4px;padding-bottom:6px;border-bottom:2px solid #28755e;font-size:1.15rem}
p{margin-top:6px}nav{display:flex;gap:20px;margin-top:12px}article{padding:17px 0;border-bottom:1px solid #dae6df}
h4{font-size:1rem}code{display:inline-block;min-width:5.5rem;font:700 .9rem var(--font-mono)}
a{color:#155d47;text-decoration:underline;text-underline-offset:3px}a+a,.meta a{margin-left:12px}
.meta,small{font-size:.85rem;color:#51675d}.meta{margin:6px 0}
summary{cursor:pointer;color:#225b4b;font-weight:600}details[open]{background:#f1f8f5;padding:10px 14px;border-radius:8px}
ul{padding-left:20px;margin:6px 0}li+li{margin-top:8px}
</style>
