# REACT-03 组件验证

2026-12-08（Asia/Shanghai），在隔离工程中从讲义抽取 React TSX、两个故障差异、空数量差异及 REACT-01 工程配置。TypeScript 通过，Vite 生产构建通过。Chrome 158.0.8127.108 无页面运行错误，视口 960 × 720。Node 22.14.0、React 与 React DOM 19.2.0、TypeScript 5.7.3、Vite 6.4.4。构建输出、每次实测 DOM 和完整日志见 [results.json](results.json)。

| 变式 | Chrome 观察与日志 |
| --- | --- |
| 正确代码 | A 的价格 10→12，草稿保留 `x 已改`，总额 20→24；B 开始于 `3/y/21`。图见 [A 刷新并提交](base-a-refreshed.png)和 [B 提交](base-b-submitted.png)。 |
| 过期总额 | A 的显示和提交都仍为 20，B 保持正常。图见 [A 过期总额](stale-a-refreshed.png)。 |
| 复用身份 | A 刷新仍得 24；B 继承 `2/x 已改`，显示并提交 14。图见 [B 串草稿](identity-b-submitted.png)。 |
| 两处故障与各自修复 | 启用两处后分别撤去一个差异，另一故障仍出现。撤去两处后精确恢复基线源码和 DOM/载荷，见 [B 修复后提交](repairedBoth-b-submitted.png)。 |
| 空数量 | 首开及 A 刷新后均实际点击提交，数量为空、总额占位 `—`、日志保持 `[]`。恢复 `2` 后 A 得 24 并新增一条载荷，B 得 21 并追加第二条。图见 [拒绝后的空日志](empty-rejected.png)和 [恢复后的首条载荷](empty-recovered.png)。 |

将讲义中的正确代码保存为示例工程的 `src/App.tsx`，再把空数量复测的 diff 代码块原样保存为 `empty.diff`。在示例工程根目录执行前两条命令检查并应用补丁，运行复测后再执行后两条命令检查并撤销补丁。[讲义空数量复测](../../../../knowledge/chinese-guides/react-03-state-model-derived-controlled.md#空数量复测)

```sh
git apply --check empty.diff
git apply empty.diff
git apply --check --reverse empty.diff
git apply --reverse empty.diff
```

验证脚本确认正向应用只把 A 的数量初值由 `'2'` 改为空串，反向应用逐字节恢复 `src/App.tsx`。

在仓库根目录执行以下命令。第二个参数可选，可复用与正文声明相同版本的独立依赖目录。脚本把工程放入系统临时目录，并使用系统 Chrome 打开本地生产构建。

```sh
node scripts/verify-react03-examples.mjs tmp/react03-evidence/components
```

本记录覆盖独立组件工程的同步操作。产品页面、服务端请求、学习记录与评分单独验证。
