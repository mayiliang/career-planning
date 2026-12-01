# REACT-02 交付证据索引

本目录由开发者显式归档，常规测试先写工作副本 tmp，不直接覆盖交付证据。日期、浏览器版本、视口与地址以各结果 JSON 为准。

- `checks.json`：命令退出状态，保留失败及中断批次。
- `content-*.txt`、`lint-*.txt`、`test.txt`、`build-production.txt`：内容、静态、全量单测及生产构建。
- `components/results.json`：从讲义提取的六变式类型检查、构建和真实浏览器行为；同目录为截图。
- `server/`：首考和复测题目、机制快照、模拟 Provider 边界请求、保护测试结果、真实隔离 SQLite 前后样本与逐表兼容比较。
- `source-coverage.json`：完整机制清单、字符预算和夹具摘要，与 `server/context.json` 对应。
- `pages.txt`、`pages-initial/`、`framework-entry/`、`async-pilot/`：中断前已通过的 17 项页面与截图。
- `pages-recovery.txt`、`recovery-pages/`：路线暂缓通过、新讲义链接失败的证据。
- `pages-finish.txt`、`finish-pages/`：链接修复后测试遗漏挑战页签导航。
- `pages-verified.txt`、`verified-pages/`：测试先打开整篇产生延迟进度保存的竞态。
- `pages-complete.txt`、`complete-pages/`：流程到历史练习通过，旧题样本的非 UUID ID 被前端拒绝。
- 各 `*-services/services.json`：测试服务地址、隔离 DATA_DIR、禁真实配置与自动备份；后端日志不含认证头。

失败批次未放宽断言，后续修复与最终结果见 [验证记录](../../../react-02-validation.md)。没有真实模型调用，不证明语义评分质量或真实用户数据迁移效果。

- `pages-accepted.txt`、`accepted-pages/`、`accepted-services/`：最终 REACT-02 完整流程通过，含历史原题、旧答案和反馈断言；桌面与窄屏截图、浏览器版本及页面地址一并归档。
- `pages-delivery.txt`、`pages-final.txt`：旧样本关联缺失及实际历史原题隐藏问题的失败记录；修复后以上述 accepted 批次为准。
- `lint-history.txt`、`web-history.txt`：最后页面修改后的静态检查与 51 项前端单测通过。
- `build-delivery.txt` 保留超预算 56 字节的失败；`build-release.txt` 为删除重复说明后最终生产构建退出 0，预算未改。
