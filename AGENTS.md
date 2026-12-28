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
| `migration/routine-weekday-prompt.md` | 日常热榜与 GitHub 周榜 / 月榜更新提示词 |
| `migration/routine-weekly-brief-prompt.md` | 「每周必知」更新提示词 |

数据结构以 `migration/DIGEST_SCHEMA.md` 与 `src/types.ts` 为准。缺少必需字段会导致页面异常或 `bun run build` 失败。

## 3. 一句话更新指令

用户只需说 **「更新」** 或 **「更新热榜」**。下列旧说法按同一流程执行：「更新今天的热榜」「工作日更新」。

### 「更新」/「更新热榜」

1. 先执行 `git pull --rebase`。
2. 阅读 `MEMORY.md`、`migration/DIGEST_SCHEMA.md`、`migration/routine-weekday-prompt.md`。
3. 抓取实时真实数据，更新 `src/data/digest.json` 中的日常内容：GitHub 周榜 / 月榜、四个资讯分区、信息差、AI 速览。
4. 自动检查 `weeklyBrief.weekOf`（时间以 `Asia/Shanghai` 为准）：
   - 「最近一个已结束的自然周」= 当前日期所在周的上一周。`weekOf` 惯例写该周周一至周五，格式 `YYYY-MM-DD ~ YYYY-MM-DD`。
   - 若 `weeklyBrief` 缺失，或 `weekOf` 尚未覆盖该已结束周（例如周一第一次更新，或新的一周已经开始但周报还没刷新），则在同一次运行中按 `migration/routine-weekly-brief-prompt.md` 更新 `weeklyBrief`：5–7 条，每条含「发生了什么 / 为什么重要 / 跟你有什么关系」，另附 1–2 条「本周值得深入」。
   - 若 `weekOf` 已覆盖该已结束周，保持现有 `weeklyBrief` 不变，以节省时间。
5. 运行 `bun run build`（无 bun 时用 `npm run build`），确认 TypeScript / 构建零错误。
6. 只提交 `src/data/digest.json`（例如 `chore(digest): update YYYY-MM-DD`），然后执行 `git push origin main`。

### 「全部更新」/「全量更新」/「强制更新每周必知」

无论 `weeklyBrief.weekOf` 是否已覆盖最近一个已结束周，都同时刷新日常热榜和 `weeklyBrief`。其余步骤与「更新」相同：先 `git pull --rebase`，阅读对应规则与两份提示词，构建校验后提交 `src/data/digest.json` 并 `git push origin main`。

仓库里也有自动脚本 `scripts/update-digest.mjs` 与 `scripts/update-weekly-brief.mjs`，以及对应的 GitHub Actions。脚本覆盖面较窄。用户用上面的短句要求更新时，按本节的 Agent 流程执行，以保持多平台精选质量。

## 4. 核心筛选与交付规则

以下口径摘自 `MEMORY.md`，执行时仍以该文件全文为准。

- 做前沿、信息差式精选：AI、coding agents、开源开发者工具、世界模型 / JEPA、IoT 软件。不要今日头条 / 腾讯新闻式的门户填充。政治只收重大事件，财经只收大幅波动。
- 物联网分区必须偏软件：平台、MQTT / Matter 协议、设备管理、边缘软件、数字孪生。芯片 / 硬件新闻默认降低优先级或跳过，除非有明确软件或平台角度。
- GitHub 周榜 / 月榜以官方 GitHub Trending（This week / This month）为主数据源，只做轻度偏好过滤。不要另起一套重度筛选的替代榜单。过滤后须标明「基于 GitHub 周趋势精选」或「基于 GitHub 月趋势精选」。
- 绝不编造数字、链接或事实；来源不足时宁可少写。时间一律使用 `Asia/Shanghai`（UTC+8），格式如 `2026-12-25 08:55 Asia/Shanghai`。
- 公开仓库：禁止提交密钥、API Key、`.env` 或任何个人隐私信息。

### 「信息差」(`columns.infoGap`) — 精确对标抖音「网吧信息差」

栏目 `columns.infoGap` 精确对标抖音创作者「网吧信息差」。本质是“2 分钟补齐今天网上大家都在聊什么梗和瓜”。写法像朋友聊天唠嗑。每条含信息差角度（`gapAngle`）、发生了什么（`whatHappened`）、为什么在意（`whyCare`）、口播一句（`scriptBeat`），栏目末尾有完整口播稿（`fullScript`）。完整口播稿按同样口吻串联各条「口播一句」，保持能直接张嘴念。

- **选材与体量**：每期精选 **5–7 条**。选材明确为：**今天/昨天中文互联网（抖音/微博/B站/小红书）最火的吃瓜热梗、网友抽象整活、品牌/IP 反转瓜、热门影视/游戏/数码热议、接地气社会或海外奇葩事**。
- **反面清单**：严禁写成知乎科普冷知识（如考古测年、恐龙化石、医学/睡眠研究）、315 消费打假或严肃财经调查。
- **写法**：像朋友聊天唠嗑，抛反差/热梗引子 → “说白了其实就是…”大白话讲透 → 最戳笑点/槽点的一层反转 → 15–25 字口语吐槽。
- **「发生了什么」**：第一句先抛反差或热梗引子（绝不用“某某发布了某某”这种通稿开头），再用一句“说白了其实就是…”的大白话把事情讲透。
- **「为什么在意」**：只留最戳笑点/槽点的一层反转。
- **「口播一句」**：写成真正能张嘴吐槽的口语短句（15–25 字内，带态度、反问或神转折，不要书面金句）。

### 「AI 速览」(`columns.aiWeekly`) — 精确对标抖音「产品君」《盘点一周AI大事》

栏目 `columns.aiWeekly` 精确对标抖音创作者「产品君」（aipmgo，《盘点一周AI大事》）：高密度快报、短句、硬结果、零过渡废话。覆盖近 7 天 AI 动态；每条含标题（`headline`）、发生了什么（`whatHappened`）、为什么在意（`whyCare`）、口播一句（`scriptBeat`），栏目末尾有完整口播稿（`fullScript`）。周一可以做一次干净的周重置。完整口播稿按同样口吻串联各条快报，保持能直接张嘴念。

- **排序、体量与选材**：每期做 **15–20 条**高密度纯 AI 产品/模型/开源工具快报，严格按「① 旗舰模型排位与成本/速度战 → ② Agent、编程工具与高画面感可上手开源小工具/Skill → ③ 多模态创作工具（图像/视频/3D/数字人/语音/音乐）→ ④ 1 条科幻级前沿奇观收尾」的顺序排列。
- **选材纠偏**：少放枯燥的后端底层更新日志（如协议细节、环境变量、API 细碎参数），多选普通人或创作者一眼能脑补画面、拿来就能玩的产品和个人开源项目。
- **标题（`headline`）**：统一写成「主体 + 上线/发布/开源 + 「产品名」 + 核心硬结果/数字」。
- **「发生了什么」（`whatHappened`）**：严格压到 **30–50 字左右**，只留「1 句具象结果 + 1 个最炸的对比数字」，严禁堆砌长串跑分参数表、API 单价清单或客服/律师式免责声明（如“需先获得授权”“注意显存”“尚待同行评审”）。
- **「为什么在意」（`whyCare`）**：写成一句带爽感的圈内短评或直接点名受众（如“搞本地模型的同学狠狠码住”“速度直接起飞”）。
- **「口播」（`scriptBeat` & `fullScript`）**：零过渡废话，写成 7–10 秒一条的短句快报，开头第一条直接抛本周最强模型或最大排位变化。
