# 知识图谱展示合同

2026-12-27，#32 更新，路线版本 `framework-foundation-v3`。适用于 /knowledge/graph 和 GET /api/v1/knowledge/graph。个人推荐仍由 [LearningRoute](../../packages/shared/src/domain/learning-route.ts) 决定。

## 来源和方向

[服务端派生](../../apps/server/src/services/graph-relations.ts)按编号解析合同，知识点 ID 用于关联原记录和画布。局部响应的 relations 包含至少一端在本领域的直接关系，edges 只包含两端都在画布内的连线和领域归属。全局返回领域节点，不生成领域间学习边。编号排列只决定画布坐标。

| 显示 | 依据与解释 |
| --- | --- |
| 已审直接前置、后继 | 对每个 AUDITED_PREREQUISITES[target] 中的 source 生成 source → target。两端存在即可显示，缺少已审点则报告编号，跳过悬空边。按同一条边从任一端查阅，复用[核心路线的目标和用途](../../apps/web/src/features/calendar/capabilities.ts)。例如 JS-05 帮助 VUE-05 防止旧成功覆盖新错误，帮助 REACT-04 拒绝已退订连接的消息。 |
| 建议顺序 | 按[核心路线说明](core-route-presentation-contract.md)单列 JS-01 → JS-03 → JS-02 → WEB-01，依次认识绑定、共享对象、接收对象与页面事件。图谱不把建议转成硬前置，JS-02 与 JS-03 的相关记录仍保留，JS-01 → JS-04 → JS-05 则是已审直接依赖。 |
| 推荐阅读 | [既有 RELATED](../../apps/server/src/services/knowledge-relations.service.ts)和建议顺序均可选。JS-02 补充访问器，JS-06 补充两个框架入口的模块知识，JS-07 补充 VUE-02 的代理机制。 |
| 其他关联 | APPLIED_WITH 表示共同应用，COMPARES_WITH 表示对照。合同外的 PREREQUISITE 均列为未审前置，包括反向、人工和来源无法确定的记录。保留说明，即使它与当前合同有冲突。 |
| 领域归属 | 每个局部知识点对应一条 CONTAINS，只计入领域统计。全局按共同基础、React 和 Vue 分别列出 FOUNDATION_CODES 和 FRAMEWORK_CHAINS。单条跨域依赖不要求学完整个领域。 |

原记录按类别和有向端点归组，ID、类型、方向、来源、说明、权重可追溯。与合同同向同类型的人工前置附于已审边下，只计一次。自动生成的同说明镜像 RELATED 合并为双向阅读，保留两条原记录。人工镜像不自动折叠。图谱不写库，不调用关系同步，不改历史 ID、版本、旧分组或学习记录，无迁移。没有数据库边时也不按相邻编号推导关系。

## 阅读和返回

- [页面](../../apps/web/src/features/knowledge/KnowledgeGraphPage.vue)的检查器按所选点分组。每组总数包含跨域与被筛掉的关系，画布数只统计当前仍能画出的关系。领域归属另列可见和全部节点数。已审边为实线，建议、归属、未审和普通关联使用不同虚线。文字列表给出具体方向和用途。
- 可 Tab 到搜索结果、领域、名称列表、关系按钮和详情，按 Enter 操作。跨域或定位隐藏点时清除筛选，域内可见目标沿用筛选。改变筛选保留检查器并标出被隐藏的当前点。未知状态不匹配未开始。没有已审前置不表示已掌握。
- 地址参数 domain、point、status 表示当前领域、选中点和筛选。跳转前在本条浏览历史保存画布视口，进入详情还记录触发点。后退时先等页面就绪，再恢复滚动、视口和检查器或详情按钮焦点。仅在当前浏览历史有效。请求按领域隔离，选中点从当前响应解析。加载失败提供重试，空目录、找不到节点、无匹配结果单独说明。
- /plan#structure 和 /plan#next 分别进入能力结构和个人建议。浏览其他方向不会提交偏好、变更焦点或标记完成。

## 图形接口核验

2026-12-23 对照安装的 @vue-flow/core 1.48.2 与上游同版本源码。[ViewportFunctions](https://github.com/bcakmakoglu/vue-flow/blob/v1.48.2/packages/core/src/types/zoom.ts#L80-L96)列出缩放、视口读写、居中与适配接口，[节点初始化事件](https://github.com/bcakmakoglu/vue-flow/blob/v1.48.2/packages/core/src/types/hooks.ts#L47)用于节点准备好后重新定位。在线指南 instance 页面未能打开，Actions 文档直连返回 404，以上采用对应标签的原始源码核验。实际页面行为见[验证报告](knowledge-graph-validation.md)。
