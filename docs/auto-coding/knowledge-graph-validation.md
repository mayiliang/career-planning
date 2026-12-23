# 知识关系图谱验证

2026-12-23（Asia/Shanghai），auto_coding，基线 1ce8d56。对应[图谱展示合同](knowledge-graph-relation-contract.md)。验证范围包括数据、交互、阅读记录与生产构建。没有开展学习者理解度、学习速度或长期掌握效果研究。

## 关系数据与兼容

- [服务测试](../../apps/server/src/services/graph.service.test.ts)在独立 SQLite 中执行真实导入和关系同步，遍历导入的全部领域，逐点比较共享合同的入边和出边，检查归属总数和画布端点。配合[路线合同测试](../../apps/server/src/services/learning/route-contract.test.ts)的无环检查和[展示测试](../../apps/web/src/features/calendar/capabilities.test.ts)的逐边用途检查，不固定节点数量。
- 合成 X-01、X-02、X-03 验证空关系、仅相关阅读和缺失端点。另在真实库加入高权重的人工 WEB-01 → VUE-01、人工 JS-01 → VUE-01 和来源未知的反向 VUE-01 → WEB-01。第一条附于同一条已审关系，后两条仍可查询，未增加已审前置。重复导入、同步及逐域读取后，原始边整表、领域标识、知识点标识与归属均相同。
- [浏览兼容用例](../../apps/web/e2e/core-route.spec.ts)以当前数据库格式写入非空历史样本，包含旧选择、笔记和版本、暂缓、练习、挑战、掌握事件、打卡、关联点和阅读进度。连续两次调用导入接口，与导入前的 12 张表逐字段比对。旧分组和焦点在知识点记录中。浏览时另比对完整偏好响应（含修订号）和 LearningRoute。测试使用改造前已有表结构，没有启动旧提交的独立服务，也没有迁移或重写历史记录。
- [样本计数与四种偏好](evidence/knowledge-graph/graph-states.json)。本次目录有 20 个领域、223 个知识点、402 条原始关系。未选方向、暂不学习框架、React 下浏览 Vue 入口，Vue 下浏览 React 入口，再到 WEB-01。每组测试在浏览前显式设置偏好，浏览后仍保持原修订号、焦点和下一步 REACT-03。无焦点及不同学习状态下的个人建议由原核心路线用例另测。

## 浏览器操作

使用 Chrome 159.0.8154.113，生产预览 http://127.0.0.1:42731，后端 42730。每次启动在工作副本 tmp/e2e/career-atlas-e2e-* 独立建库，后端 NODE_ENV=test、CAREER_ATLAS_ENV_FILE 为空、AUTO_BACKUP=false、模型密钥为空。沙箱内 Chrome 进程启动失败后，获准在沙箱外用同一隔离设置运行。使用工作副本临时 Playwright 配置复用已构建的 dist，沿用 global-setup 的端口检测、串行运行和隔离库回收。一次预览碰上 dist 重新生成，页面请求失败，待构建结束后重新验证。

[图谱用例](../../apps/web/e2e/knowledge-graph.spec.ts)用 Tab 和 Enter 从搜索结果选择 VUE-05，核对取消后检查结果归属的用途，定位 JS-05，再反查 REACT-04 与 VUE-05。第二条从 REACT-01 的三项基础进入 WEB-01。分别打开详情、讲义和目录中的“取消之后仍要判断结果是否过期”“在同一页填写姓名和调整设置”。核对正文标题焦点、代码块、外链属性、WEB-01 图示及小节查阅前后的阅读记录。后退经过详情和跨域节点，检查详情按钮与原检查器焦点、原地址及页面宽度。窄屏为桌面 Chrome 调整视口，不代表手机真机验证。

| 检查点 | [1440 × 1000 与地址](evidence/knowledge-graph/1440.json) | [390 × 844 与地址](evidence/knowledge-graph/390.json) |
| --- | --- | --- |
| 全局与独立方向 | [领域概览](evidence/knowledge-graph/1440-overview.png) | [文字导航](evidence/knowledge-graph/390-overview.png) |
| Vue 异步恢复 | [前置用途](evidence/knowledge-graph/1440-VUE-05.png) · [反查后继](evidence/knowledge-graph/1440-JS-05.png) | [前置用途](evidence/knowledge-graph/390-VUE-05.png) · [反查后继](evidence/knowledge-graph/390-JS-05.png) |
| JS-05 | [详情](evidence/knowledge-graph/1440-JS-05-detail.png) · [代码](evidence/knowledge-graph/1440-JS-05-section.png) · [返回](evidence/knowledge-graph/1440-VUE-05-return.png) | [详情](evidence/knowledge-graph/390-JS-05-detail.png) · [代码](evidence/knowledge-graph/390-JS-05-section.png) · [返回](evidence/knowledge-graph/390-VUE-05-return.png) |
| React 入口 | [前置](evidence/knowledge-graph/1440-REACT-01.png) · [原生表单](evidence/knowledge-graph/1440-WEB-01.png) | [前置](evidence/knowledge-graph/390-REACT-01.png) · [原生表单](evidence/knowledge-graph/390-WEB-01.png) |
| WEB-01 | [详情](evidence/knowledge-graph/1440-WEB-01-detail.png) · [小节](evidence/knowledge-graph/1440-WEB-01-section.png) · [图示](evidence/knowledge-graph/1440-diagram.png) · [返回](evidence/knowledge-graph/1440-REACT-01-return.png) | [详情](evidence/knowledge-graph/390-WEB-01-detail.png) · [小节](evidence/knowledge-graph/390-WEB-01-section.png) · [图示](evidence/knowledge-graph/390-diagram.png) · [返回](evidence/knowledge-graph/390-REACT-01-return.png) |

首次检查发现全局初次适配过早，返回缓存页面后焦点丢失，JS-05 详情在 390 像素下溢出 11 像素。改为节点初始化后定位，检查器挂载后恢复焦点，详情网格允许内容列收缩。复测还包括 320、390、1024、1440 像素主页面检查，以及 AIAPP-03 搜索、实际领域节点下钻、局部连线和详情访问。

故障注入让 Vue 请求在 React 之后才返回，检查器仍显示 React 的三项基础。筛选已掌握后 VUE-05 仍有两项直接基础，画布从一条变为零条，领域可见数归零。搜索被隐藏的 VUE-04 恢复全量，后退恢复筛选。另测空搜索、缺失节点与领域、关系请求失败和重试、未知状态不匹配未开始。

## 构建与检查

- [检查摘要](evidence/knowledge-graph/checks.txt)记录 pnpm content:check、content:links、lint、test 和 build。单测四个包共 400 项通过。1,632 个本地链接无失效，951 个远程地址中 5 个暂无法确认，未发现明确 404 或 410。[链接清单](evidence/knowledge-graph/links.txt)。
- 首次沿用 NODE_ENV=test 构建得到 8.07 MiB，超过预算。按生产环境重建，[预算与动态入口](evidence/knowledge-graph/bundle.json)显示首屏 JS 274.3 KiB、CSS 30.0 KiB，全部 JS 8,382,209 字节，余量 6,399 字节。按 Vite manifest 递归遍历首屏静态 imports，图谱与核心路线均为独立动态入口。保留原预算与源码映射检查。Vite 仍提示存在大于 500 kB 的分块。
- [Playwright 两组日志](evidence/knowledge-graph/browser.txt)。第一组运行 experience 的关系图和窄屏用例、ui-polish 的多视口用例、knowledge-graph 全部用例，6 项通过。发现一张截图处在页面过渡中，增加过渡结束检查与返回前后画布 transform 相等断言后，串行运行 async-pilot、core-route、knowledge-graph 三个文件，12 项通过。两组去重共 15 项，没有运行全站全部用例。截图采用第二组结果。异步试点额外核对了正常阅读到末尾才完成、复制代码与窄屏横滚。图谱用例在已有阅读进度和新库两种情况下分别跑过。

### 调度器首次验证超时复核

2026-12-23 22:23（Asia/Shanghai），[失败与复跑日志摘录](evidence/knowledge-graph/recheck.txt)。调度器的服务端测试耗时 2,209.99 秒，讲义链接遍历和旧候选稿冲突校验分别耗时 961,212 和 184,880 毫秒，均触发 5 秒超时。同轮助手、异步试点和学习服务的不同用例也各耗时约 960 秒。日志无法确定长时间停顿的原因，未发现断言错误。

沿用工作副本内按进程和 worker 隔离的 SQLite、空模型密钥和禁用自动备份的测试设置。系统 pnpm 切换版本失败后，通过工作副本临时入口调用已安装的 pnpm 12.10.1。两个文件单独复跑 32 项全部通过，耗时 2.77 秒。随后执行完整 pnpm test，四个包共 400 项通过，其中服务端 320 项耗时 26.80 秒。没有修改超时、并发配置或断言。本次仅补充复核记录，构建和浏览器结果沿用上文同一实现的验证。
