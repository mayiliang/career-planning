<script setup lang="ts">
import { notifyReadingSaved } from '@/utils/async-reading';
import ReadingCourse from './ReadingCourse.vue';
import AssessmentReadiness from '@/components/AssessmentReadiness.vue';
import PersonalLearningRoute from '@/components/PersonalLearningRoute.vue';
import FrameworkEntry from '@/components/FrameworkEntry.vue';
import { AUDITED_PREREQUISITES, type FrameworkChoice, pilotNode, pilotMaterialHref, ASYNC_PILOT_CHAIN } from '@career-atlas/shared';
import AsyncPilotRoute from '@/components/AsyncPilotRoute.vue';
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { apiClient } from '@/api/client';
import MarkdownRenderer from '@/components/MarkdownRenderer.vue';
import { extractMarkdownHeadings } from '@/utils/markdown';
import { chapterConnections, chapterHref, findLearningBatch, findLearningChapter, learningMaterialCatalogs } from '@/content/learning-material-catalog';
import { scopedMainGuides, pronunciationBatchByGuide, atomicPrerequisiteGuides } from '@/content/material-metadata';
import { createLatestRequest } from '@/utils/latest-request';
import { announceLearningContentReady } from '@/utils/material-navigation';

const route = useRoute();
const router = useRouter();
// App 按 route.path 重建阅读器。离场动画中的旧实例不能以新路径报告就绪。
const materialPath = route.path;
// 同篇跳转会复用实例。路由确认后、定位标题前，点击和历史导航都按当前片段切换阅读模式。
const sectionVisit = computed(() => Boolean(route.hash));
const hasOrigin = computed(() => route.hash && history.state?.back?.startsWith('/knowledge/materials/'));
const routeChoice = ref<FrameworkChoice>();
const loading = ref(true);
const error = ref('');
const material = ref<Awaited<ReturnType<typeof apiClient.getKnowledgeMaterial>> | null>(null);
const chapter = computed(() => findLearningChapter(material.value?.guide ?? ''));
const batch = computed(() => findLearningBatch(material.value?.guide ?? ''));
const connections = computed(() => chapter.value ? chapterConnections(chapter.value) : []);
const chapterIndex = computed(() => batch.value?.chapters.findIndex((item) => item.guide === chapter.value?.guide) ?? -1);
const pilot = computed(() => pilotNode(material.value?.anchor.toUpperCase() ?? ''));
const readingChain = ASYNC_PILOT_CHAIN;
const pilotIndex = computed(() => readingChain.findIndex(code => code === pilot.value?.code));
const pilotPrevious = computed(() => pilotNode(readingChain[pilotIndex.value - 1] ?? ''));
const pilotNext = computed(() => pilotNode(readingChain[pilotIndex.value + 1] ?? ''));
const previousChapter = computed(() => batch.value?.chapters[chapterIndex.value - 1]);
const nextChapter = computed(() => batch.value?.chapters[chapterIndex.value + 1]);
const batchSwitch = ref<HTMLElement | null>(null);
const readerRoot = ref<HTMLElement | null>(null);
const activeHeading = ref('');
const readingProgress = ref(0);
const tocOpen = ref(false);
const copied = ref(false);
const pronunciationFeedback = ref('');
type MaterialReading = Awaited<ReturnType<typeof apiClient.getMaterialReadingProgress>>[number];
const materialReadingByKey = ref<Record<string, MaterialReading>>({});
const readingSaveFeedback = ref('');
const latestLoad = createLatestRequest();
let disposed = false;
let headingObserver: IntersectionObserver | null = null;
let pronunciationAudio: HTMLAudioElement | null = null;
let activePronunciationButton: HTMLButtonElement | null = null;
let readingSaveTimer: ReturnType<typeof setTimeout> | null = null;
let pendingReadingSave: { guide: string; anchor: string; progressPercent: number } | null = null;

interface PronunciationManifest {
  voice: { name: string; culture: string; rate: number };
  terms: Record<string, { file: string; text: string }>;
}

const pronunciationManifestPromises = new Map<string, Promise<PronunciationManifest>>();

const headings = computed(() => {
  const candidates = extractMarkdownHeadings(material.value?.markdown ?? '')
    .filter(({ level }, index) => index > 0 && level <= 4);
  return candidates.length > 1 ? candidates : [];
});
const characterCount = computed(() => (material.value?.markdown ?? '').replace(/\s/g, '').length);
const readingMinutes = computed(() => Math.max(1, Math.ceil(characterCount.value / 450)));
const isBeginnerGuide = computed(() => material.value?.guide === 'beginner-prerequisites-and-glossary.md');
const isScopedMainGuide = computed(() => scopedMainGuides.has(material.value?.guide ?? ''));
const isAtomicPrerequisite = computed(() => atomicPrerequisiteGuides.has(material.value?.guide ?? ''));
const usesLinkedPrerequisites = computed(() => isScopedMainGuide.value || isAtomicPrerequisite.value);
const pronunciationBatch = computed(() => pronunciationBatchByGuide.get(material.value?.guide ?? '') ?? '');
const hasPronunciations = computed(() => Boolean(pronunciationBatch.value));
const tracksReadingProgress = computed(() => pronunciationBatchByGuide.has(material.value?.guide ?? ''));
const currentReading = computed<MaterialReading>(() => {
  const guide = material.value?.guide ?? '';
  const anchor = material.value?.anchor ?? '';
  return materialReadingByKey.value[`${guide}#${anchor}`] ?? {
    guide,
    anchor,
    progressPercent: 0,
    completed: false,
    completedAt: null,
    updatedAt: null,
  };
});
const recordsReady = ref(false);
const readingUnknown = computed(() => !recordsReady.value && !currentReading.value.updatedAt);
const readingStateLabel = computed(() => readingUnknown.value ? '状态未知' : currentReading.value.completed
  ? '已看完'
  : currentReading.value.progressPercent > 0
    ? `已读 ${currentReading.value.progressPercent}%`
    : '未读');
const materialDescription = computed(() => pilot.value?.kind === 'READING' ? pilot.value.reason : chapter.value?.summary ?? (isAtomicPrerequisite.value
  ? '这是一份只解释一个前置概念的短文。读懂后可按文末链接返回相关知识点，不会把多个领域术语混在一起。'
  : isScopedMainGuide.value
    ? '这份讲义围绕知识点本身展开；所需前置在正文头部按需列出，练习与挑战不决定讲义结构。'
    : '当前页只呈现这个知识点对应的 Markdown 章节，资料、练习与掌握挑战使用同一学习边界。'));
const materialKind = computed(() => pilot.value?.kind === 'READING' ? '可选短文' : isBeginnerGuide.value ? '阅读辅助' : isAtomicPrerequisite.value ? '前置知识短文' : '知识点主讲义');

function applyReadings(readingRecords?: MaterialReading[]) {
  recordsReady.value = Boolean(readingRecords);
  if (!readingRecords) return decorateMaterialReadingStatuses();
  for (const record of readingRecords) {
    const key = `${record.guide}#${record.anchor}`;
    if ((materialReadingByKey.value[key]?.progressPercent ?? -1) <= record.progressPercent) {
      materialReadingByKey.value[key] = record;
    }
  }
  readingProgress.value = Math.max(readingProgress.value, currentReading.value.progressPercent);
  decorateMaterialReadingStatuses();
}

async function load() {
  recordsReady.value = false;
  const request = latestLoad.start();
  readerRoot.value?.removeAttribute('data-reader-ready');
  void flushReadingProgressSave();
  headingObserver?.disconnect();
  pronunciationAudio?.pause();
  loading.value = true;
  error.value = '';
  activeHeading.value = '';
  readingSaveFeedback.value = '';
  try {
    const guide = String(route.params.guide ?? '');
    const anchor = String(route.params.anchor ?? '');
    const [materialData, readingRecords] = await Promise.all([
      apiClient.getKnowledgeMaterial(guide, anchor, request.signal),
      ASYNC_PILOT_CHAIN.some(code => code === anchor.toUpperCase()) ? undefined
        : pronunciationBatchByGuide.has(guide) ? apiClient.getMaterialReadingProgress(request.signal) : [],
    ]);
    if (!request.isCurrent()) return;
    if (readingRecords) applyReadings(readingRecords);
    material.value = materialData;
    readingProgress.value = materialReadingByKey.value[`${materialData.guide}#${materialData.anchor}`]?.progressPercent ?? 0;
  } catch (reason) {
    if (!request.isCurrent()) return;
    material.value = null;
    error.value = reason instanceof Error ? reason.message : '学习资料加载失败';
  } finally {
    if (request.isCurrent()) loading.value = false;
    if (request.isCurrent() && error.value) {
      await nextTick();
      if (request.isCurrent()) announceLearningContentReady(materialPath);
    }
  }
}

function updateReadingProgress() {
  if (loading.value || route.path !== materialPath || sectionVisit.value) return;
  const root = readerRoot.value;
  const markdownRoot = root?.querySelector<HTMLElement>('.markdown-body');
  if (!root || !markdownRoot) return;
  const rect = markdownRoot.getBoundingClientRect();
  const start = rect.top + window.scrollY;
  const visibleBottom = window.scrollY + window.innerHeight;
  const viewportCoverage = Math.min(100, Math.max(0, ((visibleBottom - start) / Math.max(1, rect.height)) * 100));
  const nextProgress = Math.max(currentReading.value.progressPercent, Math.floor(viewportCoverage));
  readingProgress.value = nextProgress;
  scheduleReadingProgressSave(nextProgress);
}

function scheduleReadingProgressSave(progressPercent: number) {
  if (!tracksReadingProgress.value || !material.value || currentReading.value.completed) return;
  if (progressPercent <= currentReading.value.progressPercent) return;
  if (pendingReadingSave && (pendingReadingSave.guide !== material.value.guide || pendingReadingSave.anchor !== material.value.anchor)) {
    void flushReadingProgressSave();
  }
  pendingReadingSave = {
    guide: material.value.guide,
    anchor: material.value.anchor,
    progressPercent: Math.max(pendingReadingSave?.progressPercent ?? 0, progressPercent),
  };
  if (readingSaveTimer) clearTimeout(readingSaveTimer);
  if (pendingReadingSave.progressPercent > 80) {
    void flushReadingProgressSave();
    return;
  }
  readingSaveTimer = setTimeout(() => { void flushReadingProgressSave(); }, 650);
}

async function flushReadingProgressSave() {
  if (readingSaveTimer) clearTimeout(readingSaveTimer);
  readingSaveTimer = null;
  const pending = pendingReadingSave;
  pendingReadingSave = null;
  if (!pending) return;
  try {
    const saved = await apiClient.updateMaterialReadingProgress(pending.guide, pending.anchor, pending.progressPercent);
    notifyReadingSaved(saved);
    if (disposed) return;
    const key = `${saved.guide}#${saved.anchor}`;
    if ((materialReadingByKey.value[key]?.progressPercent ?? 0) > saved.progressPercent) return;
    materialReadingByKey.value = { ...materialReadingByKey.value, [key]: saved };
    if (material.value?.guide !== saved.guide || material.value.anchor !== saved.anchor) return;
    readingProgress.value = Math.max(readingProgress.value, saved.progressPercent);
    readingSaveFeedback.value = saved.completed ? '阅读超过 80%，已自动标记为看完' : `阅读进度已保存到 ${saved.progressPercent}%`;
    decorateMaterialReadingStatuses();
  } catch {
    if (!disposed && material.value?.guide === pending.guide && material.value.anchor === pending.anchor
      && !currentReading.value.completed && currentReading.value.progressPercent < pending.progressPercent) {
      readingSaveFeedback.value = '阅读进度暂时没有保存，继续阅读时会重试';
    }
  }
}

function materialReadingFromHref(href: string): MaterialReading | null {
  const match = href.match(/^\/knowledge\/materials\/([^/]+)\/([^/#?]+)/u);
  if (!match?.[1] || !match[2]) return null;
  try {
    const guide = decodeURIComponent(match[1]);
    const anchor = decodeURIComponent(match[2]).toLocaleLowerCase('en-US');
    return materialReadingByKey.value[`${guide}#${anchor}`] ?? {
      guide,
      anchor,
      progressPercent: 0,
      completed: false,
      completedAt: null,
      updatedAt: null,
    };
  } catch {
    return null;
  }
}

function decorateMaterialReadingStatuses() {
  if (!tracksReadingProgress.value) return;
  const markdownRoot = readerRoot.value?.querySelector<HTMLElement>('.markdown-body');
  if (!markdownRoot) return;
  for (const link of markdownRoot.querySelectorAll<HTMLAnchorElement>('a[href^="/knowledge/materials/"]')) {
    link.querySelector('.material-reading-badge')?.remove();
    if (!recordsReady.value) continue;
    const reading = materialReadingFromHref(link.getAttribute('href') ?? '');
    if (!reading) continue;
    const badge = document.createElement('span');
    badge.className = 'material-reading-badge';
    badge.dataset.state = reading.completed ? 'completed' : reading.progressPercent > 0 ? 'reading' : 'unread';
    badge.textContent = reading.completed ? '已看完' : reading.progressPercent > 0 ? `${reading.progressPercent}%` : '未读';
    link.append(badge);
  }
}

function observeHeadings() {
  headingObserver?.disconnect();
  headingObserver = new IntersectionObserver((entries) => {
    const visible = entries.filter((entry) => entry.isIntersecting)
      .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
    if (visible[0]?.target.id) activeHeading.value = visible[0].target.id;
  }, { rootMargin: '-96px 0px -68% 0px', threshold: [0, 1] });
  for (const heading of headings.value) {
    const element = readerRoot.value?.querySelector<HTMLElement>(`#${CSS.escape(heading.id)}`);
    if (element) headingObserver.observe(element);
  }
  updateReadingProgress();
}

function normalizePronunciationTerm(value: string) {
  return value.trim().replace(/\s+/g, ' ').toLocaleLowerCase('en-US');
}

function loadPronunciationManifest(batch: string) {
  const pending = pronunciationManifestPromises.get(batch) ?? fetch(`/pronunciation/${batch}/manifest.json`)
    .then(async (response) => {
      if (!response.ok) throw new Error(`发音资源加载失败（${response.status}）`);
      return response.json() as Promise<PronunciationManifest>;
    });
  pronunciationManifestPromises.set(batch, pending);
  return pending;
}

function createPronunciationButton(term: string, file: string, batch: string) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'pronunciation-button';
  button.dataset.pronunciationTerm = term;
  button.dataset.pronunciationSrc = `/pronunciation/${batch}/${file}`;
  button.setAttribute('aria-label', `播放“${term}”的美式发音`);
  button.title = `播放“${term}”的美式发音`;
  const icon = document.createElement('span');
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = '🔊';
  button.append(icon);
  return button;
}

function extractKeyPronunciationTerms(value: string) {
  const parenthetical = Array.from(value.matchAll(/[（(]([A-Za-z][A-Za-z0-9.' -]*)[）)]/g), (match) => match[1]?.trim() ?? '')
    .filter(Boolean);
  if (parenthetical.length) return parenthetical;
  const normalized = value.trim().replace(/\s+/g, ' ');
  return /^[A-Za-z][A-Za-z0-9.' -]*$/.test(normalized) ? [normalized] : [];
}

async function decoratePronunciations(guide: string, batch: string) {
  const manifest = await loadPronunciationManifest(batch);
  if (material.value?.guide !== guide || pronunciationBatch.value !== batch) return;
  const markdownRoot = readerRoot.value?.querySelector<HTMLElement>('.markdown-body');
  if (!markdownRoot || markdownRoot.dataset.pronunciations === 'ready') return;

  for (const strong of markdownRoot.querySelectorAll<HTMLElement>('strong')) {
    const strongText = strong.textContent?.trim().replace(/\s+/g, ' ') ?? '';
    const terms = extractKeyPronunciationTerms(strongText);
    for (const term of terms) {
      const entry = manifest.terms[normalizePronunciationTerm(term)];
      if (!entry) continue;
      if (normalizePronunciationTerm(strongText) === normalizePronunciationTerm(term)) {
        strong.after(createPronunciationButton(term, entry.file, batch));
        continue;
      }
      const walker = document.createTreeWalker(strong, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const textNode = walker.currentNode as Text;
        const value = textNode.nodeValue ?? '';
        const index = value.indexOf(term);
        if (index < 0) continue;
        const fragment = document.createDocumentFragment();
        fragment.append(document.createTextNode(value.slice(0, index + term.length)));
        fragment.append(createPronunciationButton(term, entry.file, batch));
        fragment.append(document.createTextNode(value.slice(index + term.length)));
        textNode.replaceWith(fragment);
        break;
      }
    }
  }
  markdownRoot.dataset.pronunciations = 'ready';
}

function resetPronunciationButton() {
  activePronunciationButton?.classList.remove('is-playing', 'has-error');
  activePronunciationButton = null;
}

async function playPronunciation(button: HTMLButtonElement) {
  pronunciationAudio?.pause();
  resetPronunciationButton();
  const term = button.dataset.pronunciationTerm ?? '';
  const source = button.dataset.pronunciationSrc;
  if (!term || !source) return;
  const audio = new Audio(source);
  pronunciationAudio = audio;
  activePronunciationButton = button;
  button.classList.add('is-playing');
  pronunciationFeedback.value = `正在播放“${term}”的美式发音`;
  const finish = () => {
    if (pronunciationAudio === audio) pronunciationAudio = null;
    if (activePronunciationButton === button) resetPronunciationButton();
  };
  audio.addEventListener('ended', finish, { once: true });
  audio.addEventListener('error', () => {
    button.classList.add('has-error');
    pronunciationFeedback.value = `暂时无法播放“${term}”`;
    window.setTimeout(finish, 1200);
  }, { once: true });
  try {
    await audio.play();
  } catch {
    button.classList.add('has-error');
    pronunciationFeedback.value = `暂时无法播放“${term}”`;
    window.setTimeout(finish, 1200);
  }
}

function handleReaderClick(event: MouseEvent) {
  const target = event.target instanceof Element ? event.target : null;
  const button = target?.closest<HTMLButtonElement>('.pronunciation-button');
  if (button && readerRoot.value?.contains(button)) {
    event.preventDefault();
    event.stopPropagation();
    void playPronunciation(button);
    return;
  }
  const link = target?.closest<HTMLAnchorElement>('a');
  if (!link || !readerRoot.value?.contains(link) || event.defaultPrevented || event.button !== 0
    || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target === '_blank' || link.hasAttribute('download')) return;
  const href = link.getAttribute('href') ?? '';
  if (!href.startsWith('/knowledge/materials/') && !href.startsWith('#')) return;
  event.preventDefault();
  void flushReadingProgressSave();
  if (link.closest('.reader-content')) {
    const links = readerRoot.value!.querySelectorAll('.reader-content a');
    history.replaceState({ ...history.state, readingLink: Array.from(links).indexOf(link), readingTop: window.scrollY }, '');
  }
  void router.push(href.startsWith('#') ? `${route.path}${href}` : href);
}

function handleRendered() {
  const guide = material.value?.guide ?? '';
  const batch = pronunciationBatch.value;
  void nextTick(async () => {
    const strip = batchSwitch.value;
    const active = strip?.querySelector<HTMLElement>('[aria-current=true]');
    if (strip && active) strip.scrollLeft = active.offsetLeft - (strip.clientWidth - active.offsetWidth) / 2;
    observeHeadings();
    decorateMaterialReadingStatuses();
    updateReadingProgress();
    if (hasPronunciations.value) {
      try {
        await decoratePronunciations(guide, batch);
      } catch (reason) {
        pronunciationFeedback.value = reason instanceof Error ? reason.message : '发音资源加载失败';
      }
    }
    if (!disposed && route.path === materialPath && readerRoot.value && material.value?.guide === guide) {
      readerRoot.value.dataset.readerReady = 'true';
      announceLearningContentReady(materialPath);
    }
  });
}

function scrollToHeading(id: string) {
  const element = readerRoot.value?.querySelector<HTMLElement>(`#${CSS.escape(id)}`);
  if (!element) return;
  activeHeading.value = id;
  tocOpen.value = false;
  if (route.hash === `#${encodeURIComponent(id)}` || route.hash === `#${id}`) {
    element.setAttribute('tabindex', '-1');
    element.focus({ preventScroll: true });
    element.scrollIntoView({ behavior: 'instant', block: 'start' });
  } else {
    void router.replace({ hash: `#${id}` });
  }
}

function returnToReading() {
  if (window.history.state?.back) router.back();
  else void router.push(chapter.value ? `/knowledge/${chapter.value.id}` : '/knowledge');
}

function readFromStart() {
  window.scrollTo({ top: 0, behavior: 'instant' });
  void router.replace({ hash: '' });
}

async function copyPageLink() {
  let didCopy = false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(window.location.href);
      didCopy = true;
    }
  } catch { /* 使用兼容路径 */ }
  if (!didCopy) {
    const textarea = document.createElement('textarea');
    textarea.value = window.location.href;
    textarea.style.cssText = 'position:fixed;left:-9999px;opacity:0';
    document.body.append(textarea);
    textarea.select();
    didCopy = document.execCommand('copy');
    textarea.remove();
  }
  copied.value = didCopy;
  window.setTimeout(() => { copied.value = false; }, 1400);
}

function openBeginnerGuide() {
  void router.push('/knowledge/materials/beginner-prerequisites-and-glossary.md/primer-00');
}

onMounted(() => {
  void load();
  window.addEventListener('scroll', updateReadingProgress, { passive: true });
  window.addEventListener('resize', updateReadingProgress);
});
onBeforeUnmount(() => {
  disposed = true;
  latestLoad.cancel();
  void flushReadingProgressSave();
  headingObserver?.disconnect();
  pronunciationAudio?.pause();
  window.removeEventListener('scroll', updateReadingProgress);
  window.removeEventListener('resize', updateReadingProgress);
});
</script>

<template>
  <main class="material-page" :class="{ 'without-toc': Boolean(material) && headings.length === 0, 'is-catalog': Boolean(chapter) }">
    <AssessmentReadiness v-if="chapter" :code="chapter.id" />
    <div class="reading-progress" aria-hidden="true"><i :style="{ width: `${readingProgress}%` }"></i></div>
    <nav class="page-actions" aria-label="讲义操作">
      <button class="back-link" type="button" @click="returnToReading">← 返回上一页</button>
      <div>
        <button v-if="sectionVisit" type="button" @click="readFromStart">从头阅读本篇</button>
        <button v-if="!isBeginnerGuide && !usesLinkedPrerequisites" type="button" @click="openBeginnerGuide">初学者术语讲义</button>
        <button type="button" @click="copyPageLink">{{ copied ? '链接已复制' : '复制本页链接' }}</button>
      </div>
    </nav>

    <div v-if="loading" class="state-panel">正在装载中文学习资料…</div>
    <div v-else-if="error" class="state-panel error" role="alert">{{ error }}</div>

    <template v-else-if="material">
      <nav v-if="chapter && batch" ref="batchSwitch" class="batch-switch" aria-label="切换资料分组">
        <RouterLink v-for="item in learningMaterialCatalogs" :key="item.batch" :to="chapterHref(item.chapters[0]!)" :aria-current="item.batch === batch.batch ? 'true' : undefined">{{ item.batch }}</RouterLink>
      </nav>
      <nav v-if="chapter && batch" class="batch-path" :aria-label="`${batch.batch} 旧分组浏览`">
        <div><span>{{ batch.batch }} · 兼容阅读分组</span><strong>{{ batch.title }}</strong></div>
        <ol :style="{ '--chapter-count': batch.chapters.length }">
          <li v-for="(item, index) in batch.chapters" :key="item.id">
            <RouterLink :to="chapterHref(item)" :aria-current="item.id === chapter.id ? 'page' : undefined">
              <span>{{ String(index + 1).padStart(2, '0') }}</span><div><small>{{ item.id }}</small><strong>{{ item.title }}</strong></div>
            </RouterLink>
          </li>
        </ol>
      </nav>
      <FrameworkEntry v-if="chapter && ['REACT-01', 'VUE-01'].includes(chapter.id)" :code="chapter.id" />
      <AsyncPilotRoute v-if="ASYNC_PILOT_CHAIN.some(code => code === pilot?.code)" :current-code="pilot?.code" @records="applyReadings" />
      <header class="material-hero">
        <div>
          <p>{{ chapter && batch ? `${batch.batch} · 第 ${chapterIndex + 1} / ${batch.chapters.length} 篇` : '站内中文讲义' }} <span>·</span> {{ material.anchor.toUpperCase() }}</p>
          <h1>{{ material.title }}</h1>
          <span>{{ materialDescription }}</span>
        </div>
        <dl>
          <div><dt>预计阅读</dt><dd>{{ readingMinutes }} 分钟</dd></div>
          <div v-if="!chapter"><dt>正文规模</dt><dd>{{ characterCount.toLocaleString('zh-CN') }} 字</dd></div>
          <div v-if="!chapter"><dt>内容定位</dt><dd>{{ materialKind }}</dd></div>
          <div v-if="tracksReadingProgress" class="reading-state" :data-state="readingUnknown ? 'unknown' : currentReading.completed ? 'completed' : currentReading.progressPercent > 0 ? 'reading' : 'unread'"><dt>阅读状态</dt><dd>{{ readingStateLabel }}</dd></div>
        </dl>
      </header>

      <button v-if="headings.length" class="mobile-toc-trigger" type="button" @click="tocOpen = !tocOpen">
        {{ tocOpen ? '收起目录' : '打开本页目录' }}
      </button>

      <div class="reading-layout" :class="{ 'toc-open': tocOpen, 'has-toc': headings.length > 0 }">
        <aside v-if="headings.length" class="toc-rail" aria-label="本页目录">
          <small>本页目录</small>
          <div v-if="sectionVisit" class="section-visit-note">
            <span>正在查阅相关小节</span>
            <button type="button" @click="readFromStart">从头阅读本篇 →</button>
          </div>
          <nav>
            <button
              v-for="heading in headings"
              :key="heading.id"
              type="button"
              :class="[`level-${heading.level}`, { active: activeHeading === heading.id }]"
              @click="scrollToHeading(heading.id)"
            >{{ heading.title }}</button>
          </nav>
        </aside>

        <article ref="readerRoot" class="material-sheet" :data-material-path="materialPath" @click="handleReaderClick">
          <div v-if="chapter" class="chapter-intro">
            <span>这一篇，读懂一个问题</span>
            <h2>{{ chapter.question }}</h2>
            <ul><li v-for="outcome in chapter.outcomes" :key="outcome">{{ outcome }}</li></ul>
          </div>
          <div v-else class="sheet-note">
            <strong>{{ isBeginnerGuide ? '这是一份阅读辅助' : isAtomicPrerequisite ? '只补当前需要的一个台阶' : '先理解，再复现' }}</strong>
            <span>{{ isBeginnerGuide ? '用于补齐陌生术语和隐含前置知识，不单独作为考核题源。' : isAtomicPrerequisite ? '读懂定义和最小示例后，沿文末链接回到原知识点；不需要继续阅读无关术语。' : '建议先读机制与边界，再运行示例，并保留日志、截图或测试结果作为学习证据。' }}</span>
          </div>
          <p v-if="pilotIndex >= 0 && pilot?.kind === 'POINT'" class="sheet-note">2026-10-29 更新：入门范围已精简；JS-04 聚焦启动与等待；JS-05 新增完整任务组协议与旧结果处理。历史阅读进度与学习状态保留，可从目录补读新增部分。</p>
          <MarkdownRenderer class="reader-content" :source="material.markdown" @rendered="handleRendered" />
          <nav v-if="chapter || pilotIndex >= 0 || (sectionVisit && hasOrigin)" class="reading-actions" :aria-label="pilotIndex >= 0 ? '异步链连续阅读' : '本篇练习'">
            <button v-if="sectionVisit && hasOrigin" type="button" @click="returnToReading">返回原文位置 ↑</button>
            <RouterLink v-if="chapter" class="practice" :to="'/knowledge/' + chapter.id">返回详情与练习 →</RouterLink>
            <RouterLink v-if="pilotPrevious" :to="pilotMaterialHref(pilotPrevious)">← 上一篇 · {{ pilotPrevious.title }}</RouterLink>
            <RouterLink v-if="pilotIndex >= 0 && pilotNext" :to="pilotMaterialHref(pilotNext)">接着读 → {{ pilotNext.title }}</RouterLink>
          </nav>
          <template v-if="chapter && AUDITED_PREREQUISITES[chapter.id]">
            <PersonalLearningRoute :reading-code="chapter.id" @route-choice="routeChoice = $event" />
            <ReadingCourse :code="chapter.id" :choice="routeChoice" />
          </template>
          <nav v-if="chapter && (previousChapter || nextChapter)" class="chapter-pagination" aria-label="同组资料浏览">
            <small>{{ batch?.batch }} · 同组浏览，仅按资料目录排列</small>
            <RouterLink v-if="previousChapter" :to="chapterHref(previousChapter)"><small>← 同组上一篇</small><strong>{{ previousChapter.title }}</strong></RouterLink>
            <RouterLink v-if="nextChapter" class="forward" :to="chapterHref(nextChapter)"><small>同组下一篇 →</small><strong>{{ nextChapter.title }}</strong></RouterLink>
          </nav>
          <footer>
            <span>{{ sectionVisit ? '本次查阅小节，不改变整篇阅读进度' : currentReading.completed ? '本资料已看完；知识点是否学完由你决定' : '正文阅读超过 80% 仅标记资料看完，不改变知识点状态' }}</span>
            <button type="button" @click="returnToReading">返回上一页 →</button>
          </footer>
          <span class="pronunciation-feedback" aria-live="polite">{{ pronunciationFeedback }}</span>
          <span class="reading-save-feedback" aria-live="polite">{{ readingSaveFeedback }}</span>
        </article>

        <aside class="support-rail">
          <section v-if="chapter" class="concept-connections">
            <small>知识连接</small>
            <p>遇到疑惑时，跳到相关小节。返回后继续刚才的阅读。</p>
            <RouterLink v-for="connection in connections" :key="connection.concept" :to="connection.href">
              <small>{{ connection.chapterId }}</small><strong>{{ connection.title }} ↗</strong><span>{{ connection.reason }}</span>
            </RouterLink>
          </section>
          <section v-else>
            <small>阅读方法</small>
            <ol>
              <li>先用自己的话解释“是什么”。</li>
              <li>运行或推演讲义中的最小示例。</li>
              <li>主动触发一个失败或反例。</li>
              <li>保存可复核的验证证据。</li>
            </ol>
          </section>
          <section v-if="!isBeginnerGuide && !usesLinkedPrerequisites" class="beginner-card">
            <small>遇到陌生词？</small>
            <strong>不要跳过隐含前置知识</strong>
            <p>术语讲义会同时保留中文译名与英文原名，并解释它在代码、练习和排错中的实际作用。</p>
            <button type="button" @click="openBeginnerGuide">打开初学者术语讲义 →</button>
          </section>
          <section v-if="!chapter">
            <small>考核边界</small>
            <p>阅读辅助不扩张知识点范围。挑战仍只依据知识点明确列出的资料、题目输入和交付物评分。</p>
          </section>
        </aside>
      </div>
    </template>
  </main>
</template>

<style scoped>
.reading-actions{display:flex;flex-wrap:wrap;align-items:center;gap:14px;padding:18px 5%;border-top:1px solid #d6e3da}
.reading-actions a{color:#245e4b}.reading-actions .practice{padding:12px 16px;border-radius:9px;background:#245f4e;color:white;text-decoration:none;font-weight:650}
.material-sheet>.personal-route{margin:0 5%;padding:16px}
.chapter-pagination>small{grid-column:1/-1}

.batch-switch{position:relative;display:flex;overflow-x:auto;gap:6px;padding:5px;margin:0 0 12px}.batch-switch a{padding:6px 13px;border:1px solid #dce5df;border-radius:8px;color:#65736d;background:#ffffffb3;text-decoration:none;font-size:.75rem}.batch-switch a[aria-current=true]{color:#165e4c;border-color:#82aa9b;background:#eaf5ef}.batch-switch a:hover{background:#fff;border-color:#83ad9f}.batch-switch a:focus-visible{outline:2px solid #2c8068;outline-offset:3px}
.section-visit-note{display:grid;gap:4px;margin:0 10px 14px 0;padding:10px;border:1px solid #cfe1d5;border-radius:9px;background:#eef7f1}.section-visit-note span{font-size:.7rem;color:#60796b}.section-visit-note button{padding-left:0;color:#23684d;font-weight:650}
.is-catalog .material-hero dl:has(.reading-state){grid-template-columns:repeat(2,minmax(92px,1fr))}
@media(max-width:800px){.is-catalog .page-actions{display:flex;align-items:center;gap:6px}.is-catalog .page-actions>div{display:flex}.is-catalog .page-actions button{font-size:.76rem;padding:8px}.is-catalog .material-hero h1{font-size:1.45rem}.is-catalog .material-hero>div>span{font-size:.85rem}}
.batch-path{margin-bottom:24px}.batch-path>div{display:flex;align-items:baseline;gap:16px;margin-bottom:13px}.batch-path>div>span{font-size:.72rem;color:#647970}.batch-path>div>strong{font-size:.92rem;font-weight:650}.batch-path ol{display:grid;grid-template-columns:repeat(var(--chapter-count,4),minmax(0,1fr));gap:9px;margin:0;padding:0;list-style:none}.batch-path a{display:flex;align-items:center;gap:12px;height:100%;padding:13px 16px;color:#65736d;border:1px solid #dce5df;border-radius:12px;background:#ffffffb3;text-decoration:none;transition:background .15s,border-color .15s}.batch-path a>span{font:500 1.2rem ui-monospace;color:#9baaa2}.batch-path a div{display:grid;gap:4px;min-width:0}.batch-path a small{font-size:.63rem;letter-spacing:.07em}.batch-path a strong{font-size:.82rem;font-weight:650}.batch-path a:hover{border-color:#83ad9f;background:#fff}.batch-path a[aria-current=page]{color:#165e4c;border-color:#82aa9b;background:#eaf5ef}.batch-path a[aria-current=page]>span{color:#2e7b61}.batch-path a:focus-visible,.concept-connections a:focus-visible,.chapter-pagination a:focus-visible{outline:2px solid #2c8068;outline-offset:3px}
.chapter-intro{padding:27px 42px;background:#f3f8f5;border-bottom:1px solid #e0e8e2}.chapter-intro>span{font-size:.71rem;color:#728379}.chapter-intro h2{margin:9px 0 14px;font-size:1.2rem;line-height:1.6;letter-spacing:0}.chapter-intro ul{display:grid;gap:8px;margin:0;padding-left:1.1em;color:#53685d;font-size:.83rem;line-height:1.7}.chapter-pagination{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding:22px 30px;border-top:1px solid #e0e7e3}.chapter-pagination a{display:grid;gap:7px;padding:15px;border:1px solid #d6e3da;border-radius:12px;color:#245e4b;background:#f8fbf9;text-decoration:none}.chapter-pagination a.forward{grid-column:2;text-align:right}.chapter-pagination small{font-size:.72rem;color:#71847a}.chapter-pagination strong{font-size:.88rem;font-weight:650}.chapter-pagination a:hover{background:#ecf5ef;border-color:#8bb6a3}.concept-connections a{display:grid;gap:7px;margin-top:16px;padding-top:15px;border-top:1px solid #e0e7e3;text-decoration:none}.concept-connections a small{margin:0;font-size:.62rem}.concept-connections a strong{color:#275e4d;font-size:.8rem;font-weight:650;line-height:1.6}.concept-connections a span{font-size:.73rem;line-height:1.65;color:#6c7d74}.concept-connections a:hover strong{text-decoration:underline}.is-catalog .material-hero h1{font-size:clamp(1.65rem,2.5vw,2.65rem);line-height:1.35;letter-spacing:-.025em}.is-catalog .reader-content :deep(.markdown-body){line-height:1.95}.is-catalog .reader-content :deep(a){text-underline-offset:4px}.is-catalog .reader-content :deep(.material-reading-badge){display:none}
@media(max-width:800px){.batch-path>div{align-items:flex-start;flex-direction:column;gap:5px}.batch-path ol{grid-template-columns:repeat(2,minmax(0,1fr))}.batch-path a{padding:12px 10px;gap:8px}.batch-path a strong{font-size:.75rem}.batch-path a>span{font-size:1rem}.chapter-intro{padding:22px 21px}.chapter-pagination{padding:18px;gap:8px}.chapter-pagination a{padding:12px}.is-catalog .material-hero dl:has(.reading-state){grid-template-columns:repeat(2,minmax(0,1fr));width:100%}.is-catalog .material-hero dd{white-space:normal}.is-catalog .material-hero{gap:20px}.is-catalog .reader-content :deep(.markdown-body){font-size:.98rem}}
.material-page{--ink:#193028;--muted:#667970;--paper:#fffefa;--line:#dce5df;--accent:#176a55;--accent-warm:#c85d37;width:min(1460px,calc(100% - 36px));margin:0 auto;padding:20px 0 72px;color:var(--ink)}.material-page.without-toc{width:min(1280px,calc(100% - 36px))}
.reading-progress{position:fixed;top:0;left:0;z-index:80;width:100%;height:3px;background:rgba(23,106,85,.1)}.reading-progress i{display:block;height:100%;background:linear-gradient(90deg,var(--accent),#4e9a80,var(--accent-warm));transition:width .12s linear}
.page-actions{display:flex;align-items:center;justify-content:space-between;margin-bottom:18px}.page-actions>div{display:flex;gap:8px}.page-actions button{padding:8px 11px;color:#385b4f;font-weight:750;background:rgba(255,255,255,.72);border:1px solid #d6e1db;border-radius:9px;cursor:pointer}.page-actions button:hover{border-color:#91b2a6;background:#fff}.back-link{border-color:transparent!important;background:transparent!important}
.state-panel{padding:28px;border:1px solid #d7e0dc;border-radius:16px;background:#fff}.state-panel.error{color:#9b302b;background:#fff4f2}
.material-hero{position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:30px;align-items:end;overflow:hidden;margin-bottom:18px;padding:34px 38px;border:1px solid #d6e3dc;border-radius:24px;background:linear-gradient(135deg,#f8fcfa 0%,#eef7f3 68%,#fff5ef 100%);box-shadow:0 18px 52px rgba(31,67,54,.08)}.material-hero::after{position:absolute;right:-70px;bottom:-100px;width:300px;height:300px;content:'';background:radial-gradient(circle,rgba(200,93,55,.12),transparent 68%);pointer-events:none}.material-hero>*{position:relative;z-index:1}.material-hero p{margin:0;color:#397664;font:800 .7rem ui-monospace;letter-spacing:.11em;text-transform:uppercase}.material-hero p span{color:#bd6a4c}.material-hero h1{max-width:920px;margin:9px 0 10px;font-size:clamp(1.85rem,3.7vw,3.4rem);line-height:1.12;letter-spacing:-.045em}.without-toc .material-hero h1{font-size:clamp(1.85rem,3vw,3rem)}.material-hero>div>span{display:block;max-width:760px;color:#60736b;line-height:1.7}.material-hero dl{display:grid;grid-template-columns:repeat(3,minmax(92px,1fr));gap:1px;margin:0;overflow:hidden;border:1px solid rgba(125,157,145,.25);border-radius:14px;background:rgba(125,157,145,.2)}.material-hero dl div{padding:13px 15px;background:rgba(255,255,255,.74)}.material-hero dt{color:#7a8983;font-size:.66rem}.material-hero dd{margin:5px 0 0;color:#274c40;font-size:.82rem;font-weight:800;white-space:nowrap}
.material-hero dl:has(.reading-state){grid-template-columns:repeat(4,minmax(92px,1fr))}.reading-state[data-state=completed] dd{color:#14704e}.reading-state[data-state=reading] dd{color:#8b5c1d}.reading-layout{display:grid;grid-template-columns:minmax(0,1fr) 230px;gap:18px;align-items:start}.reading-layout.has-toc{grid-template-columns:220px minmax(0,850px) 230px;justify-content:center}.toc-rail,.support-rail{position:sticky;top:24px;max-height:calc(100vh - 48px);overflow:auto}.toc-rail{padding:16px 0}.toc-rail>small,.support-rail small{display:block;margin-bottom:10px;color:#71827b;font:800 .66rem ui-monospace;letter-spacing:.1em;text-transform:uppercase}.toc-rail nav{display:grid;gap:3px;border-left:1px solid #d9e3de}.toc-rail button{width:100%;padding:7px 10px;color:#60726b;font-size:.75rem;line-height:1.4;text-align:left;background:transparent;border:0;border-left:2px solid transparent;cursor:pointer}.toc-rail button.level-4{padding-left:25px;font-size:.7rem}.toc-rail button:hover{color:#234f40}.toc-rail button.active{color:#0f664f;font-weight:800;background:linear-gradient(90deg,rgba(23,106,85,.09),transparent);border-left-color:#1d8064}
.material-sheet{min-width:0;overflow:hidden;border:1px solid #d6e0da;border-radius:22px;background:var(--paper);box-shadow:0 20px 60px rgba(27,54,43,.09)}.sheet-note{display:flex;gap:10px;align-items:baseline;padding:15px 30px;color:#526c61;font-size:.75rem;line-height:1.55;background:#f1f7f4;border-bottom:1px solid #dce7e1}.sheet-note strong{flex:0 0 auto;color:#1c604d}.reader-content{padding:34px 42px 46px}.reader-content :deep(.markdown-body){font-size:1.02rem;line-height:1.9}.reader-content :deep(.markdown-body>h2:first-child){display:none}.reader-content :deep(h2),.reader-content :deep(h3),.reader-content :deep(h4){scroll-margin-top:90px}.reader-content :deep(h2){margin-top:2.2em;padding-top:.25em;border-top:1px solid #e3e9e5}.reader-content :deep(h3){position:relative;padding-left:.75rem}.reader-content :deep(h3)::before{position:absolute;top:.35em;bottom:.22em;left:0;width:3px;content:'';background:linear-gradient(#2c8068,#d27a59);border-radius:3px}.material-sheet>footer{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:20px 30px;color:#6b7c75;font-size:.76rem;background:#f7faf8;border-top:1px solid #e0e7e3}.material-sheet>footer button{padding:9px 12px;color:#fff;font-weight:800;background:#245f4e;border:0;border-radius:9px;cursor:pointer}
.reader-content :deep(.pronunciation-button){display:inline-grid;width:1.35rem;height:1.35rem;margin:0 .12rem;padding:0;place-items:center;vertical-align:.12rem;color:#8a4c38;background:linear-gradient(145deg,#fff8f1,#eef8f4);border:1px solid #d7e4dd;border-radius:999px;box-shadow:0 2px 7px rgba(44,86,70,.12);cursor:pointer;transition:transform .15s ease,box-shadow .15s ease,background .15s ease}.reader-content :deep(.pronunciation-button span){font-size:.68rem;line-height:1}.reader-content :deep(.pronunciation-button:hover){background:linear-gradient(145deg,#fff0e5,#e4f5ed);box-shadow:0 3px 10px rgba(44,86,70,.2);transform:translateY(-1px) scale(1.06)}.reader-content :deep(.pronunciation-button:focus-visible){outline:2px solid #2c8068;outline-offset:2px}.reader-content :deep(.pronunciation-button.is-playing){background:#dff3e9;border-color:#62a58d;animation:pronunciation-pulse .62s ease-in-out infinite alternate}.reader-content :deep(.pronunciation-button.has-error){background:#fff0ed;border-color:#d98b78}.reader-content :deep(.material-reading-badge){display:inline-block;margin-left:.38rem;padding:.08rem .38rem;color:#66766f;font-size:.6rem;font-weight:800;line-height:1.5;text-decoration:none;background:#f0f3f1;border:1px solid #dce4df;border-radius:999px;vertical-align:.08rem}.reader-content :deep(.material-reading-badge[data-state=reading]){color:#815a1e;background:#fff7dd;border-color:#eadba7}.reader-content :deep(.material-reading-badge[data-state=completed]){color:#176448;background:#e7f6ee;border-color:#bddfce}.pronunciation-feedback,.reading-save-feedback{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.support-rail{display:grid;gap:12px}.support-rail section{padding:15px;border:1px solid #dbe4df;border-radius:15px;background:rgba(255,255,255,.76)}.support-rail ol{margin:0;padding-left:1.2rem;color:#52665d;font-size:.76rem;line-height:1.7}.support-rail li+li{margin-top:6px}.support-rail p{margin:7px 0 0;color:#64766f;font-size:.75rem;line-height:1.65}.beginner-card{background:linear-gradient(145deg,#f2f8f5,#fff7f2)!important;border-color:#cfded7!important}.beginner-card strong{display:block;color:#254d40;font-size:.86rem}.beginner-card button{margin-top:12px;padding:0;color:#a94e31;font-weight:800;background:transparent;border:0;cursor:pointer}.mobile-toc-trigger{display:none}
@media(max-width:1480px){.reading-layout{grid-template-columns:minmax(0,1fr)}.reading-layout.has-toc{grid-template-columns:190px minmax(0,1fr)}.support-rail{position:static;grid-column:1;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));max-height:none}.reading-layout.has-toc .support-rail{grid-column:2}.material-hero{grid-template-columns:1fr}.material-hero dl{width:max-content}}
@media(max-width:800px){.material-page{width:min(100% - 22px,1460px);padding-top:12px}.page-actions{display:grid;grid-template-columns:1fr;align-items:start;gap:8px}.page-actions>div{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.page-actions button{width:100%;white-space:nowrap}.page-actions .back-link{width:max-content;padding-left:0}.material-hero{padding:25px 22px;border-radius:19px}.material-hero dl{width:100%;grid-template-columns:1fr}.reading-layout{display:block}.mobile-toc-trigger{display:block;width:100%;margin:0 0 10px;padding:11px;color:#315c4d;font-weight:800;background:#f3f8f5;border:1px solid #d7e2dc;border-radius:11px}.toc-rail{display:none;position:static;max-height:none;margin-bottom:10px;padding:10px 0;background:#fff;border:1px solid #dce5e0;border-radius:12px}.toc-open .toc-rail{display:block}.toc-rail>small{padding:0 12px}.support-rail{display:grid;grid-template-columns:1fr;margin-top:12px}.reader-content{padding:26px 21px 34px}.sheet-note{display:grid;padding:14px 20px}.material-sheet>footer{align-items:flex-start;flex-direction:column;padding:18px 20px}}
@keyframes pronunciation-pulse{to{box-shadow:0 0 0 4px rgba(44,128,104,.15);transform:scale(1.08)}}
@media(prefers-reduced-motion:reduce){.reading-progress i,.reader-content :deep(.pronunciation-button){transition:none;animation:none}}
@media (max-width: 800px) {
  .material-sheet[data-material-path$="/web-01"] :deep(.mermaid-diagram svg) {
    min-width: 25rem;
  }
  .material-sheet[data-material-path$="/vue-02"] :deep(.mermaid-diagram svg) {
    min-width: 29rem;
  }
  .material-sheet[data-material-path$="/web-01"] :deep(.mermaid-diagram),
  .material-sheet[data-material-path$="/vue-02"] :deep(.mermaid-diagram),
  .material-sheet:is([data-material-path$="/vue-03"], [data-material-path$="/vue-04"], [data-material-path$="/vue-05"], [data-material-path$="/react-04"]) :deep(.mermaid-diagram) {
    justify-items: start;
  }
  .material-sheet:is([data-material-path$="/vue-03"], [data-material-path$="/vue-04"], [data-material-path$="/vue-05"], [data-material-path$="/react-04"]) :deep(.mermaid-diagram svg) {
    min-width: 42rem;
  }
}
</style>
