/**
 * Vue Router 配置
 *
 * Phase 0 实现：
 * - 基础路由表
 * - 懒加载页面组件
 *
 * Phase 4 新增：
 * - 知识图谱路由
 *
 * Phase 6 新增：
 * - 岗位详情路由
 */
import { createRouter, createWebHistory } from 'vue-router';
import { waitForLearningContentReady } from '@/utils/material-navigation';

// 路由表定义
const routes = [
  {
    path: '/',
    name: 'Today',
    component: () => import('@/features/today/TodayPage.vue'),
    meta: { title: '学习台' },
  },
  {
    path: '/knowledge',
    name: 'Knowledge',
    component: () => import('@/features/knowledge/KnowledgePage.vue'),
    meta: { title: '知识' },
  },
  {
    path: '/knowledge/map',
    name: 'KnowledgeMindMap',
    component: () => import('@/features/knowledge/KnowledgeMindMapPage.vue'),
    meta: { title: '知识脑图' },
  },
  {
    path: '/knowledge/graph',
    name: 'KnowledgeGraph',
    component: () => import('@/features/knowledge/KnowledgeGraphPage.vue'),
    meta: { title: '知识图谱' },
  },
  {
    path: '/knowledge/materials/:guide/:anchor',
    name: 'KnowledgeMaterial',
    component: () => import('@/features/knowledge/KnowledgeMaterialPage.vue'),
    meta: { title: '中文学习资料' },
  },
  {
    path: '/knowledge/:code',
    name: 'KnowledgeDetail',
    component: () => import('@/features/knowledge/KnowledgeDetailPage.vue'),
    meta: { title: '知识点详情' },
  },
  {
    path: '/assessment/:id',
    name: 'Assessment',
    component: () => import('@/features/assessment/AssessmentPage.vue'),
    meta: { title: '掌握挑战' },
  },
  {
    path: '/plan',
    name: 'Plan',
    component: () => import('@/features/calendar/CalendarPage.vue'),
    meta: { title: '核心学习路线' },
  },
  {
    path: '/notes',
    name: 'Notes',
    component: () => import('@/features/notes/NotesPage.vue'),
    meta: { title: '笔记中心' },
  },
  {
    path: '/jobs',
    name: 'Jobs',
    component: () => import('@/features/jobs/JobsPage.vue'),
    meta: { title: '求职' },
  },
  {
    path: '/jobs/:id',
    name: 'JobDetail',
    component: () => import('@/features/jobs/JobDetailPage.vue'),
    meta: { title: '岗位详情' },
  },
  {
    path: '/settings',
    name: 'Settings',
    component: () => import('@/features/settings/SettingsPage.vue'),
    meta: { title: '设置' },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/features/not-found/NotFoundPage.vue'),
    meta: { title: '页面未找到' },
  },
];

// 创建路由实例
const router = createRouter({
  history: createWebHistory(),
  routes,
  async scrollBehavior(to, from, savedPosition) {
    if (to.name === 'KnowledgeMaterial') {
      await waitForLearningContentReady(to.path);
      if (savedPosition) {
        const index = history.state?.readingLink;
        if (Number.isInteger(index) && to.path === location.pathname) {
          const link = document.querySelectorAll<HTMLAnchorElement>('[data-reader-ready] .reader-content a')[index];
          if (link) {
            link.focus({ preventScroll: true });
            // 从文末按钮返回再前进时，路由记住的是按钮位置。让视口与原链接一起恢复。
            const top = history.state.readingTop;
            if (Number.isFinite(top)) return { ...savedPosition, top };
          }
        }
        return savedPosition;
      }
      if (to.hash) {
        let id: string;
        try { id = decodeURIComponent(to.hash.slice(1)); } catch { return { top: 0 }; }
        const element = document.getElementById(id);
        if (element) {
          element.setAttribute('tabindex', '-1');
          element.focus({ preventScroll: true });
          return { el: element, top: 96, behavior: 'instant' };
        }
      }
      return { left: 0, top: 0 };
    }
    if (savedPosition) {
      if (to.name === 'KnowledgeGraph' || to.name === 'Plan' || (to.name === 'KnowledgeDetail' && from.name === 'KnowledgeMaterial')) await waitForLearningContentReady(to.path);
      return savedPosition;
    }
    if (to.hash) return { el: to.hash, behavior: 'smooth' };
    if (to.path === from.path) return false;
    return { left: 0, top: 0 };
  },
});

router.beforeEach(async (to) => {
  if (to.name !== 'KnowledgeMaterial') return;
  // 资料目录随阅读路线加载，避免每增加一批讲义都扩大应用首屏。
  const { canonicalMaterialHref } = await import('@/content/learning-material-catalog');
  const canonical = canonicalMaterialHref(String(to.params.guide), String(to.params.anchor));
  if (canonical) return { path: canonical.split('#')[0], hash: `#${decodeURIComponent(canonical.split('#')[1]!)}`, query: to.query, replace: true };
});

// 路由守卫：更新页面标题
router.beforeEach((to) => {
  const title = to.meta.title as string | undefined;
  if (title) {
    document.title = `${title} - Career Atlas`;
  }
});

export default router;
