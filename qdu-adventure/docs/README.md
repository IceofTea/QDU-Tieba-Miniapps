# 青大模拟器 · 贴吧小应用文档归档

> 本目录是青大模拟器提示词、需求、设计理念与优化分析的**唯一归档位置**。`QDU-Nav` 仓库只保留代码、数据、审计与模拟脚本，不再上传这些文档（`QDU-Nav/.gitignore` 已忽略）。
> 归档时间：2026-12-16（发布号 1.1.4 · 修正轮复验后）。

| 文件 | 内容 |
| --- | --- |
| `adventure-prompt-archive.md` | 历次用户提示词原文与追加要求（含 2026-12-15 全面重制、2026-12-15 晚 ~ 12-16 修正与部署修复、2026-12-16 文档迁移与严格一次性事件要求）及落实对照 |
| `adventure-requirements.md` | 需求归档、红线、当前基线、2026-12-15 全面重制验收与 2026-12-16 复验数据、版本记录、已知边界 |
| `adventure-design-principles.md` | 设计理念、历史根因反思、本轮设计规则、验收清单与验收记录 |
| `adventure-optimization.md` | 优化思路、待办池与迭代记录（O-34 / O-35 已完成） |

## 路径与同步说明

- 代码与数据唯一源：`QDU-Nav/`（核心数据 `src/data/adventure*.js`、组件 `src/components/adventure/DetailGame.vue`、审计 / 模拟脚本 `scripts/`）
- 文档归档唯一位置：本目录（`QDU-Tieba-Miniapps/qdu-adventure/docs/`）；`QDU-Nav/docs/` 不再保存这四份文档。
- 贴吧产物：`QDU-Tieba-Miniapps/qdu-adventure/`（`src/` 经 `npm run build:tieba` 同步；`dist/QDU-Adventure-Tieba.html` 为上传单文件，当前 922.7 KB / 944,853 字节，≤ 1 MB）
- 平台上传指南与复盘：`QDU-Tieba-Miniapps/docs/`
- 重新构建：在 QDU-Nav 目录运行 `npm run build:tieba` 同步代码与单文件；文档直接在本目录维护，不再从 QDU-Nav 复制。

## 本轮关键数字（2026-12-16 复验）

- 审计：356 事件 / 918 选项 / 57 完整版结局（+ 12 简单版 = 69），0 严重 0 建议；`audit-refs.mjs` 0 错误 0 警告。
- 全量模拟 756 局：错误 / 不变量 0、重复一次性事件 0、事件 / 月均值 4.53（最大 9）、属性满值 0.03%（仅焦虑）、坏结局 4.4%、最终路线-结局校验 0 违规、推免 62/126（49.2%）、四六级 65.8% / 42.7%、考研过线 60.0%（本校 77.0% / 外校 43.0%）/ 复试录取 61.4%、社交月 4216 次缺失 0、居家不变量 0、5 月顺序错 0。
- 构建：Adventure chunk 655.9 KB / gzip 244.1 KB；贴吧单文件 922.7 KB（944,853 字节）；JSON 22.2 KB；Playwright 320 / 360 / 390px 与贴吧 file:// 冒烟 0 报错 0 溢出。
