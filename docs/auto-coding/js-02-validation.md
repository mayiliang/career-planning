# JS-02 验证记录

2026-12-27 至 28 日（Asia/Shanghai），基线 `108a48d`，路线 `framework-foundation-v3`。使用 Node 22.14.0、pnpm 12.10.1、Playwright 1.63.0 和 Chrome 159.0.8154.113。测试使用工作副本内的独立 DATA_DIR 和临时浏览器配置，关闭真实配置加载和自动备份。模型接口由本地测试替身接管。机制来源、核验日期、旧题映射与简化实现边界见[考核合同](js-02-assessment-contract.md)。以下仅记录本次执行结果。

## 从讲义提取和执行

[执行脚本](../../scripts/verify-js02-examples.mjs)读取实际 Markdown。[逐项输出](evidence/js-02/examples.json)覆盖保留的 11 例、新实验、三项故障的八种开关组合、错误对照和复测恢复。原有标题与示例标识保留。五组接收值和结果依次为 user / Ada、undefined / TypeError、other / Lin、user / Ada、user / Ada。预期异常被捕获，后续断言继续执行。apply 与预置参数分别得到 Hi Lin! 和 Hi Ada!。

child 和 parent 的原型分别是 parent 和 grand。child 读取 tone 得到 mid，写入后自有值为 own，parent 和 grand 仍为 mid 和 base，删除后又读到 mid。方法身份、共享数组变化、访问器归属与接收对象分别断言。简化构造对照原生的实例原型、参数、默认返回、7、null、显式对象及函数身份。普通绑定包装验证接收对象和两批参数，原生绑定构造另验预置实参、原型和绑定对象未被写入。

## 浏览器与页面

[桌面记录](evidence/js-02/pages/desktop-pages.json)和[窄屏记录](evidence/js-02/pages/narrow-pages.json)包含地址、视口与运行日志。1440×1000 和 390×844 均使用桌面 Chrome。由 JS-03 到 JS-02 再到 WEB-01，分别检查详情、课程后续、同组浏览、目录定位、代码复制与横滚、助手关闭后回焦和正文可见性。原型图首次窄屏超宽 15 像素，分行后已消除。详情小节最初没有定位片段，补登记概念入口后复跑通过。正文中的双下划线被解析为强调，改用行内代码后发音与后续串行用例通过。

- [桌面原型图](evidence/js-02/pages/desktop-material-state-diagram.png)、[窄屏原型图](evidence/js-02/pages/narrow-material-state-diagram.png)、[代码](evidence/js-02/pages/narrow-material-code.png)、[图谱](evidence/js-02/pages/graph.png)和[下一课](evidence/js-02/pages/narrow-WEB-01.png)。图谱的建议顺序和原有相关记录可分别查看。JS-02 没有新增硬前置。
- 从 `http://127.0.0.1:42851/knowledge/materials/js-03-types-equality-copy-immutability.md/js-03` 用键盘打开 [getter 小节](evidence/js-02/pages/390-getter.png)，地址为 `/knowledge/materials/js-02-prototype-object-model-this.md/js-02#getter-为什么也要关心接收对象`。标题获焦，[返回原文](evidence/js-02/pages/390-getter-return.png)后原链接获焦且可见，选读目标进度不变。原选读测试把所有目标视为未审，调整后断言 JS-02 提供 WEB-01 链接，其他未审目标继续隐藏课程后续。
- [Worker 与按钮记录](evidence/js-02/pages/faults.json)分开执行。站内真实 EventTarget 在绑定、撤销绑定和恢复后分别读到 Ada、Bell、Ada，监听期间 currentTarget 始终是目标。移除同一函数后再次派发没有新增记录。普通调用器直接执行脱离方法时才出现预设的 TypeError。三项故障逐个撤销，日志可见剩余差异。页面按钮的普通监听器接收按钮并读到 Bell，绑定后接收 user 并读到 Ada，两次 currentTarget 都是按钮。
- [练习历史](evidence/js-02/pages/desktop-practice-history.png)、[结构草稿](evidence/js-02/pages/narrow-structure-draft.png)、[首考](evidence/js-02/pages/desktop-challenge.png)、[复测](evidence/js-02/pages/narrow-challenge-retest.png)和[挑战历史](evidence/js-02/pages/narrow-challenge-history.png)分别留图。编辑代码后旧运行记录失效。页面记录与测试替身的响应不能证明真实模型评分质量或学习效果。

## 评分依据和存量数据

使用实际导入的课程数据运行 [JS-02 专项测试](../../apps/server/src/services/js02-contract.test.ts)。AUTO 选中 CODING，本地生成并保存题目，检查生成指令、阶段合同、实际题面和模拟评分请求。挑战重评与创建时依据一致。客户端日志只作待核对的提交材料。

| 记录 | 机制小节 | 示例摘要 | 正文字符 |
| --- | ---: | ---: | ---: |
| [完整校验](evidence/js-02/server/complete-context.json) | 14 | 17 | 17,848 / 24,000 |
| [练习](evidence/js-02/server/practice-request.json)、[M1](evidence/js-02/server/M1-assessments.json)、[M2](evidence/js-02/server/M2-assessments.json)、[M3](evidence/js-02/server/M3-assessments.json) | 13 | 16 | 17,491 |
| [M4](evidence/js-02/server/M4-assessments.json) | 13 | 14 | 17,054 |

[缺节、摘要错误和超预算](evidence/js-02/server/context-guards.json)均只留下结构草稿，拒绝新语义挑战，模型调用和新增场次均为零。首考排除复测补丁，复测排除三项排错。[旧挑战重评](evidence/js-02/server/legacy-regrade-request.json)沿用保存题目与旧题源，缺失历史快照无法还原当时全部正文，保留限制提示。[回滚与版本隔离](evidence/js-02/server/legacy-and-rollbacks.json)覆盖新合同丢失快照等异常。

[SQLite 对比](evidence/js-02/server/compatibility.json)首次更新 1 项、跳过 222 项，重复导入跳过 223 项。核对知识点身份和状态、关系与来源、两版笔记、阅读记录、焦点、方向和修订号、旧路线、既有练习、挑战答卷与评分、掌握和打卡。新活动独立保存，无迁移或重考。[路线测试](../../apps/server/src/services/learning/route-contract.test.ts)另覆盖已学、暂缓、当前学习、旧共同基础完成后的补项与重复导入。NONE 在 JS-01、JS-03 完成后推荐 JS-02，随后到 WEB-01。焦点、缺项和未选方向保留原处理，React、Vue 的入口、递归补学与完成不依赖 JS-02。

## 检查结果

- `pnpm content:check` 通过，含 14 项内容测试、1,672 个概念入口和 390 个通用示例。`pnpm content:links` 检查 1,656 个本地链接，失效 0 个。952 个远程地址中 892 个可访问，60 个网络未确认，未发现 404 或 410。
- `pnpm lint` 和模块边界检查通过。`pnpm test` 通过 426 项，分别为解析器 18、共享 14、服务端 340、前端 54。加强保存题面和阶段指令断言后，专项 8 项再次通过。
- `pnpm build` 通过。首屏 JS 274.9 KiB，CSS 30.4 KiB，全部 JS 8,386,530 字节，比 #31 增加 733 字节，距离原 8 MiB 上限还有 2,078 字节。保留大分块提示，未调整阈值。浏览器测试副本与生产目录均为 86 个 JS 文件，字节总数一致。
- [Playwright 分批通过记录](evidence/js-02/checks.txt)共 58 个不同用例，含核心路线、框架入口、图谱、B01、JS-03、JS-02、WEB-01、JS-06、课程导航及异步提示。首批中断后续跑，修正小节定位、发音和选读预期后分别补跑失败或跳过的用例。此数只计成功记录，不代表全站端到端套件或真机验证。
