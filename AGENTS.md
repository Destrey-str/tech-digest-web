# 热榜速览 · Agent 工作说明

本文件供 Codex、Cursor、Claude Code 等编码 Agent 在打开本仓库时自动读取。沟通与站点内容使用中文。本仓库是公开仓库，规则与交付说明中不得写入密钥、账号或个人隐私信息。

## 1. 项目概览

「热榜速览」是静态站点：Vite + React + Tailwind。页面数据全部来自 `src/data/digest.json`。

推送到 `main` 后，`.github/workflows/deploy-pages.yml` 会构建并发布到 GitHub Pages。固定地址形如：

```
https://<用户名>.github.io/<仓库名>/
```

本地开发与校验：

```bash
bun install
bun run build      # 先 tsc -b，再 vite build；无 bun 时用 npm run build
```

## 2. 关键参考文件

更新数据前必须阅读：

| 文件 | 用途 |
| --- | --- |
| `MEMORY.md` | 内容筛选偏好与规则 |
| `migration/DIGEST_SCHEMA.md` | `src/data/digest.json` 的精确数据结构 |
| `migration/routine-weekday-prompt.md` | 工作日热榜更新提示词 |
| `migration/routine-weekly-brief-prompt.md` | 周一「每周必知」更新提示词 |

数据结构以 `migration/DIGEST_SCHEMA.md` 与 `src/types.ts` 为准。缺少必需字段会导致页面异常或 `bun run build` 失败。

## 3. 一句话更新指令

用户说出下列短句时，按对应流程执行，不要改走其他更新范围。

### 「更新今天的热榜」/「更新热榜」/「工作日更新」

1. 先执行 `git pull --rebase`。
2. 阅读 `MEMORY.md`、`migration/DIGEST_SCHEMA.md`、`migration/routine-weekday-prompt.md`。
3. 抓取实时真实数据，更新 `src/data/digest.json`。范围包括周榜、月榜、四个资讯分区、信息差、AI 速览。**必须原样保留现有 `weeklyBrief` 字段，不得改写。**
4. 运行 `bun run build`（无 bun 时用 `npm run build`），确认 TypeScript / 构建零错误。
5. 只提交 `src/data/digest.json`（例如 `chore(digest): update YYYY-MM-DD`），并推送到 `main`。

### 「更新每周必知」/「更新周报」

1. 先执行 `git pull --rebase`。
2. 阅读 `MEMORY.md`、`migration/DIGEST_SCHEMA.md`、`migration/routine-weekly-brief-prompt.md`。
3. 只更新 `src/data/digest.json` 中的 `weeklyBrief`：5–7 条，每条含「发生了什么 / 为什么重要 / 跟你有什么关系」，另附 1–2 条「本周值得深入」。其他日常分区保持不变。
4. 运行 `bun run build`（无 bun 时用 `npm run build`）确认构建通过。
5. 提交 `src/data/digest.json` 并推送到 `main`。

仓库里也有自动脚本 `scripts/update-digest.mjs` 与 `scripts/update-weekly-brief.mjs`，以及对应的 GitHub Actions。脚本覆盖面较窄。用户用上面的短句要求更新时，按本节的 Agent 流程执行，以保持多平台精选质量。

## 4. 核心筛选与交付规则

以下口径摘自 `MEMORY.md`，执行时仍以该文件全文为准。

- 做前沿、信息差式精选：AI、coding agents、开源开发者工具、世界模型 / JEPA、IoT 软件。不要今日头条 / 腾讯新闻式的门户填充。政治只收重大事件，财经只收大幅波动。
- 物联网分区必须偏软件：平台、MQTT / Matter 协议、设备管理、边缘软件、数字孪生。芯片 / 硬件新闻默认降低优先级或跳过，除非有明确软件或平台角度。
- GitHub 周榜 / 月榜以官方 GitHub Trending（This week / This month）为主数据源，只做轻度偏好过滤。不要另起一套重度筛选的替代榜单。过滤后须标明「基于 GitHub 周趋势精选」或「基于 GitHub 月趋势精选」。
- 绝不编造数字、链接或事实；来源不足时宁可少写。时间一律使用 `Asia/Shanghai`（UTC+8），格式如 `2026-12-25 08:55 Asia/Shanghai`。
- 公开仓库：禁止提交密钥、API Key、`.env` 或任何个人隐私信息。
