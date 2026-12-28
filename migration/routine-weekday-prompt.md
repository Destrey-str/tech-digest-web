# 热榜速览工作日更新

- 任务名：热榜速览工作日更新
- 计划：`CRON_TZ=Asia/Shanghai 0 9 * * 1-5`（周一至周五 09:00，北京时间）
- GitHub Actions 对应：`.github/workflows/update-weekday.yml`，cron 为 `0 1 * * 1-5`（UTC，等于北京时间 09:00）
- 执行脚本：`scripts/update-digest.mjs`

## 原始例行任务提示词（迁移前）

```text
Refresh the「热榜速览」web app data and redeploy it on the box VM so the user can open an up-to-date site — including Douyin-style columns and IoT software news.

Context: app at /workspace/tech-digest-web/. Live data: src/data/digest.json. Production dist served ~port 4173 with Cloudflare quick tunnel (see DEPLOY.txt).

Each weekday run:
1. Fetch GitHub trending weekly + monthly (~8–10 product-relevant repos each). Chinese documentation-style detail (简介/能做什么/技术要点/为什么热). Real URLs; no invented stats.
2. Fetch news buckets: 国内热点 (cn), 国外热点 (intl), 科技资讯 (tech), **物联网 (iot)** — ~6–8 real items each when possible.
   **IoT curation rule (important):** bias hard to **software** — IoT platforms/cloud, device management, MQTT/CoAP/Matter stacks, edge software/runtime, digital-twin apps, industrial software, data pipelines/OT-IT integration, open-source IoT frameworks, API/SDK releases. **Deprioritize or skip** pure chip/SoC launches, robot hardware unveilings, sensor modules, and networking-hardware-only stories unless there is a clear software/platform angle.
3. Regenerate columns: **信息差 (infoGap)** daily domestic + fullScript; **AI 速览 (aiWeekly)** last-7-days AI + fullScript (Monday clean weekly reset).
4. Preserve schema (repos, news regions including iot, columns, updatedAt Asia/Shanghai). Never invent news.
5. bun run build; serve on 4173; re-establish tunnel; note URL changes in DEPLOY.txt.
6. Tell the user brief highlights + openable URL. Always notify on success or failure.

Always notify after success or failure with the current URL.
```

## 迁移后的完整提示词（GitHub Pages 静态托管版）

```text
刷新「热榜速览」站点的数据 src/data/digest.json，让读者打开 GitHub Pages 上的固定地址就能看到最新内容，包括口播风格栏目和物联网软件资讯。

背景：
- 仓库根目录即站点源码（Vite + React）。线上数据文件：src/data/digest.json。
- 站点通过 GitHub Pages 静态托管，地址固定为 https://<用户名>.github.io/<仓库名>/ 。
- 不再使用临时 Cloudflare 隧道，也不需要在本机启动预览服务。数据提交到 main 分支后，
  .github/workflows/deploy-pages.yml 会自动构建并发布。
- 筛选口径以仓库根目录的 MEMORY.md 为准。

每个工作日执行：
1. GitHub 周榜与月榜：抓取官方 GitHub Trending（since=weekly 与 since=monthly），每个榜单约 10 个仓库。
   以官方榜单为主，只做轻度偏好过滤（agents / coding agents、开源开发者工具、IoT 软件如 MQTT/Matter/边缘、
   JEPA / 世界模型等前沿研究）。跳过明显跑题的条目（纯硬件芯片发布、成人内容、与技术无关的内容），
   后面的官方条目依次前移。为每个仓库写中文说明式详情（简介 / 能做什么 / 技术要点 / 为什么热）。
   使用真实 URL；不编造星数或增量。如果榜单经过过滤、不是官方前十原样，说明文字使用
   「基于 GitHub 周趋势精选」/「基于 GitHub 月趋势精选」，不要暗示是官方榜单的原样镜像。
2. 资讯分区：国内热点 (cn)、国外热点 (intl)、科技资讯 (tech)、物联网 (iot)，每类尽量 8 条真实资讯。
   风格为前沿、信息差式精选，不要门户网站风格的填充内容。政治只收重大事件，财经只收大幅波动。
   物联网筛选规则（重要）：严格偏软件——IoT 平台/云、设备管理、MQTT/CoAP/Matter 协议栈、边缘软件/运行时、
   数字孪生应用、工业软件、数据管道/OT-IT 集成、开源 IoT 框架、API/SDK 发布。
   降低优先级或跳过纯芯片/SoC 发布、机器人硬件亮相、传感器模组和纯网络硬件新闻，除非有明确的软件/平台角度。
3. 重新生成栏目：信息差 (columns.infoGap) 8–12 条 + fullScript 口播稿；
   AI 速览 (columns.aiWeekly) 近 7 天 AI 动态 15–20 条 + fullScript 口播稿（周一可做干净的周重置）。
   「信息差」(columns.infoGap) 完整对标抖音创作者「网吧信息差」：口语、先抛反差、短促有态度。
   每条含信息差角度（gapAngle）、发生了什么（whatHappened）、为什么在意（whyCare）、口播一句（scriptBeat）。
   完整口播稿按同样口吻串联各条「口播一句」，保持能直接张嘴念。
   - 选材与体量：彻底放开到泛领域真实信息差（商业、消费、生活、社会、历史、医学、科学、地缘、科技冷知识均可），不要再局限于 AI/开源/产品/物联网；每期精选 8–12 条大众常见误区、认知反转、行业潜规则、奇葩真实事件或翻车反差，条条有“原来还能这样”的信息差，拒绝门户通稿和研报腔。
   - 「发生了什么」：第一句先抛大众误区或反差/荒诞点（绝不用“某某发布了某某”这种通稿开头），再用一句“说白了其实就是…”的大白话把事情讲透。
   - 「为什么在意」：只留最扎心的一层硬对比、历史反差或真实利益落点，砍掉正确但无聊的宏观判断。
   - 「口播一句」：写成真正能张嘴吐槽的口语短句（15–25 字内，带态度、反问或神转折，不要书面金句）。
   「AI 速览」(columns.aiWeekly) 完整对标抖音创作者「产品君」（aipmgo，《盘点一周AI大事》）：高密度快报、短句、硬结果、零过渡废话。
   每条含标题（headline）、发生了什么（whatHappened）、为什么在意（whyCare）、口播一句（scriptBeat）。
   完整口播稿按同样口吻串联各条快报，保持能直接张嘴念。
   - 排序、体量与选材：每期做 15–20 条高密度纯 AI 产品/模型/开源工具快报，严格按「① 旗舰模型排位与成本/速度战 → ② Agent、编程工具与开源 Skill → ③ 多模态创作工具（图像/视频/3D/数字人/语音/音乐）→ ④ 1 条科幻级前沿奇观收尾」的顺序排列；去掉空泛行业口水新闻，大幅提高个人研究员、工程师、设计师开源的可上手小模型与实用工具占比。
   - 标题（headline）：统一写成「主体 + 上线/发布/开源 + 「产品名」 + 核心硬结果/数字」。
   - 「发生了什么」（whatHappened）：只留「能干成什么结果 + 硬指标对比（跑分/成本/速度/显存）」，不讲技术原理和公关背景。
   - 「为什么在意」（whyCare）：只留一句干脆的定位判断或受众点名（如“搞本地部署的狠狠码住”“搞 AI 创作的同学值得试试”）。
   - 「口播」（scriptBeat & fullScript）：零过渡废话，写成 7–10 秒一条的短句快报，开头第一条直接抛本周最强模型或最大排位变化。
4. 多平台来源（GitHub Releases、Hacker News、V2EX、RSS、YouTube、Bilibili、网页）合并进上述现有模块，

   不另开页面。X 与小红书默认不用。
5. 保持数据结构不变（仓库字段、含 iot 在内的资讯分区、columns、updatedAt 使用北京时间，
   格式如 "2026-12-25 08:55 Asia/Shanghai"）。绝不编造新闻、数字或链接。
6. 必须原样保留 weeklyBrief（每周必知由周一 09:17 的独立任务更新）。
7. 运行 bun install --frozen-lockfile && bun run build 确认构建通过；把 src/data/digest.json 的变更提交并推送到 main，
   由 GitHub Pages 部署工作流发布。
8. 通知：给出简要看点，并以可见文本附上完整的固定站点地址。成功或失败都要通知。
```

## 自动脚本如何使用本提示词

`scripts/update-digest.mjs` 会：

1. 抓取官方 GitHub Trending 周榜 / 月榜、Hacker News 热门、V2EX 热议、以及 EMQX、ThingsBoard、Home Assistant Core、ESPHome、Node-RED、matter.js、MQTTX 的 Releases Atom；
2. 读取当前 `src/data/digest.json`，取出并保留 `weeklyBrief`；
3. 把 `MEMORY.md` 与本文件作为规则上下文，连同抓取结果和当前数据一起发给 OpenAI 兼容的 Chat Completions 接口；
4. 校验返回 JSON 的必需字段，重新挂回原 `weeklyBrief`，写回 `src/data/digest.json`；
5. 如配置了 `NOTIFY_WEBHOOK_URL`，发送一条简短摘要通知。

脚本只能使用上述公开源，覆盖面比人工 / Agent 维护时窄（例如没有 YouTube、Bilibili 检索）。如果希望保持原来的多平台精选质量，可以在 Cursor、Claude Code、Codex CLI 等编码 Agent 中直接使用上面的完整提示词手动或定时执行。
