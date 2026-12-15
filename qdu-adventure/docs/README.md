# 青大模拟器 · 贴吧小应用文档归档

> 本目录是 `QDU-Tieba-Miniapps/qdu-adventure` 的文档归档副本，内容同步自 `QDU-Nav/docs/`（唯一源在 QDU-Nav，修改时请先改源再同步）。
> 同步时间：2026-12-16（发布号 1.1.4 · 修正轮复验后）。

| 文件 | 内容 |
| --- | --- |
| `adventure-prompt-archive.md` | 历次用户提示词原文与追加要求（含 2026-12-15 全面重制、2026-12-15 晚 ~ 12-16 修正与部署修复要求）及落实对照 |
| `adventure-requirements.md` | 需求归档、红线、当前基线、2026-12-15 全面重制验收与 2026-12-16 复验数据、版本记录、已知边界 |
| `adventure-design-principles.md` | 设计理念、历史根因反思、本轮设计规则、验收清单与验收记录 |
| `adventure-optimization.md` | 优化思路、待办池与迭代记录（O-34 / O-35 已完成） |

## 路径与同步说明

- 唯一源仓库：`QDU-Nav/`（核心数据 `src/data/adventure*.js`、组件 `src/components/adventure/DetailGame.vue`、文档 `docs/`、审计 / 模拟脚本 `scripts/`）
- 贴吧产物：`QDU-Tieba-Miniapps/qdu-adventure/`（`src/` 经 `npm run build:tieba` 同步；`dist/QDU-Adventure-Tieba.html` 为上传单文件，当前 920.7 KB / 942,765 字节，≤ 1 MB）
- 平台上传指南与复盘：`QDU-Tieba-Miniapps/docs/`
- 重新同步：在 QDU-Nav 目录运行 `npm run build:tieba` 同步代码与单文件；文档复制 `QDU-Nav/docs/adventure-*.md` 到本目录。

## 本轮关键数字（2026-12-16 复验）

- 审计：356 事件 / 918 选项 / 57 完整版结局（+ 12 简单版 = 69），0 严重 0 建议；`audit-refs.mjs` 0 错误 0 警告。
- 全量模拟 756 局：错误 / 不变量 0、重复一次性事件 0、属性满值 0.02%（仅焦虑）、坏结局 5.0%、最终路线-结局校验 0 违规、推免 68/126（54.0%）、四六级 66.7% / 44.6%、考研过线 64.4% / 复试录取 53.7%、社交月 4188 次缺失 0、居家不变量 0、5 月顺序错 0。
- 构建：Adventure chunk 654.1 KB / gzip 243.7 KB；贴吧单文件 920.7 KB（942,765 字节）；JSON 22.2 KB；Playwright 320 / 360 / 390px 与贴吧 file:// 冒烟 0 报错 0 溢出。
