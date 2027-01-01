<script setup lang="ts">
import { ASSESSMENT_PENDING, AUDITED_PREREQUISITES, assessmentContractVersion } from '@career-atlas/shared';
defineProps<{ code: string }>();
</script>
<template>
  <aside v-if="ASSESSMENT_PENDING[code]" class="assessment-readiness" aria-label="练习合同状态">
    <strong>练习合同待修订</strong><p>{{ ASSESSMENT_PENDING[code] }}</p>
    <p>本篇可正常阅读、自主标记学完和查看历史记录。新练习仅作结构检查并保存草稿，暂不创建新的语义挑战。</p>
    <p>本篇学习基础：<RouterLink v-for="dependency in AUDITED_PREREQUISITES[code]" :key="dependency" :to="{ path: `/knowledge/${dependency}`, query: { entryReturn: code } }">{{ dependency }} </RouterLink>。这与“我的下一步”分别说明本篇基础和个人推荐。</p>
  </aside>
  <aside v-else-if="code === 'JS-07'" class="assessment-readiness" aria-label="练习合同状态">
    <strong>专项选修 · {{ assessmentContractVersion(code) }}</strong>
    <p>选读后可返回原课。完整考核请先核对游标与归还、等待与取消、代理与接收对象。<RouterLink to="/knowledge/materials/js-07-iteration-metaprogramming-resources.md/js-07#学习前先确认">按需补读</RouterLink></p>
  </aside>
  <aside v-else-if="code === 'JS-06'" class="assessment-readiness" aria-label="练习合同状态">
    <strong>已发布考核合同 · {{ assessmentContractVersion(code) }}</strong>
    <p>完整实验先学 <RouterLink to="/knowledge/JS-05?entryReturn=JS-06">JS-05</RouterLink> 的错误处理。框架补读从“用两个文件建立公开入口”读到“返回框架入口”即可。</p>
  </aside>
  <aside v-else-if="code === 'JS-02'" class="assessment-readiness" aria-label="练习合同状态">
    <strong>已发布考核合同 · {{ assessmentContractVersion(code) }}</strong>
    <p>无需站内前置。先画原型链，再在练习区对照五次调用和事件派发。按钮示例只在页面控制台运行。</p>
  </aside>
  <aside v-else-if="code === 'JS-03'" class="assessment-readiness" aria-label="练习合同状态">
    <strong>已发布考核合同 · {{ assessmentContractVersion(code) }}</strong>
    <p>无需站内前置。先预测 15 次比较，再验证克隆与更新。可按需查阅<RouterLink to="/knowledge/materials/javascript-objects-properties-methods.md/prejs-03">对象、属性与方法</RouterLink>，JS-02 供深入阅读。</p>
  </aside>
  <aside v-else-if="code === 'JS-01'" class="assessment-readiness" aria-label="练习合同状态">
    <strong>已发布考核合同 · {{ assessmentContractVersion(code) }}</strong>
    <p>无需站内前置。先看同步回调，再到练习区核对三个定时读数、两个计数器和取消通知。掌握挑战可选。</p>
  </aside>
  <aside v-else-if="code === 'WEB-01'" class="assessment-readiness" aria-label="练习合同状态">
    <strong>已发布考核合同 · {{ assessmentContractVersion(code) }}</strong>
    <p>无需站内前置。用键盘填写姓名、调整间距，核对错误描述与关闭后的焦点。掌握挑战可选。</p>
  </aside>
  <aside v-else-if="code === 'REACT-02'" class="assessment-readiness" aria-label="练习合同状态">
    <strong>已发布考核合同 · {{ assessmentContractVersion(code) }}</strong>
    <p>新增可见订单、旧提交入口与双面板章节，可按目录补读；已有阅读进度和学习记录保留。合同发布不代表真实模型评分质量已验证。</p>
    <p>本篇基础：<RouterLink to="/knowledge/REACT-01?entryReturn=REACT-02">REACT-01</RouterLink>。可自由阅读、自主标记学完；掌握挑战可选。</p>
  </aside>
  <aside v-else-if="code === 'REACT-03' && assessmentContractVersion(code)" class="assessment-readiness" aria-label="练习合同状态">
    <strong>已发布考核合同 · {{ assessmentContractVersion(code) }}</strong>
    <p>在同一张表单上验证同一记录刷新、切换记录与提交。掌握挑战可选。</p>
    <p>本篇基础：<RouterLink to="/knowledge/REACT-02">REACT-02</RouterLink></p>
  </aside>
  <aside v-else-if="code === 'REACT-04' || code === 'VUE-05'" class="assessment-readiness" aria-label="练习合同状态">
    <strong>已发布考核合同 · {{ assessmentContractVersion(code) }}</strong>
    <p v-if="code === 'VUE-05'">在 Vue 工程逐步交付请求，记录写入、缓存监听和报表重试焦点。排错报告须附源码和采样。</p>
    <p v-else>逐步推进房间实验，记录切换、卸载和旧消息交付。</p>
    <p>本篇基础：<RouterLink v-for="dependency in AUDITED_PREREQUISITES[code]" :key="dependency"
      :to="{ path: '/knowledge/' + dependency, query: { entryReturn: code } }">{{ dependency }}</RouterLink></p>
  </aside>
  <aside v-else-if="code === 'VUE-02' || code === 'VUE-03' || code === 'VUE-04'" class="assessment-readiness" aria-label="练习合同状态">
    <strong>已发布考核合同 · {{ assessmentContractVersion(code) }}</strong>
    <p v-if="code === 'VUE-04'">在 Vue 工程运行筛选器，设计答卷须附源码、类型检查、事件、日期提交与焦点记录。</p>
    <p v-else-if="code === 'VUE-03'">在 Vue 工程编辑三份同名资料，核对焦点、草稿和提交日志。</p>
    <p v-else>先预测十项输出，再用筛选实验逐个排错。请在 Vue 工程运行，把源码和日志写进答卷。</p>
    <p>本篇基础：<RouterLink v-for="dependency in AUDITED_PREREQUISITES[code]" :key="dependency" :to="'/knowledge/' + dependency">{{ dependency }}</RouterLink></p>
  </aside>
</template>
<style scoped>
.assessment-readiness{padding:18px;border:1px solid #dfcca5;border-radius:12px;background:#fff9ed;color:#634d28;line-height:1.7}.assessment-readiness p{margin:7px 0}.assessment-readiness a{margin-right:8px;text-decoration:underline;color:inherit}
</style>
