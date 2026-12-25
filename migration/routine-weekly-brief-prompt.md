# 热榜每周必知更新

- 任务名：热榜每周必知更新
- 计划：`CRON_TZ=Asia/Shanghai 17 9 * * 1`（每周一 09:17，北京时间）
- GitHub Actions 对应：`.github/workflows/update-weekly-brief.yml`，cron 为 `17 1 * * 1`（UTC，等于北京时间周一 09:17）
- 执行脚本：`scripts/update-weekly-brief.mjs`

## 背景

- 2026-10-10 确认在「热榜速览」页面内增加每周一的「每周必知」模块：从 YouTube、Bilibili、V2EX、GitHub 和博客中挑选 5–7 条重点，每条三句话（发生了什么、为什么重要、跟你有什么关系），另附 1–2 条深入阅读推荐。范围：AI/Agent、开源工具、IoT 软件，以及重大科技与社会新闻。
- 2026-10-12 起，周一更新时间定在 09:17（北京时间），方便早上查看。
- `weekOf` 通常写上一周的周一至周五，例如 `2026-12-14 ~ 2026-12-19`。

## 完整提示词（GitHub Pages 静态托管版）

```text
更新「热榜速览」站点 src/data/digest.json 中的 weeklyBrief（每周必知）。

背景：
- 站点通过 GitHub Pages 静态托管，地址固定为 https://<用户名>.github.io/<仓库名>/ 。
- 不再使用临时 Cloudflare 隧道。数据提交到 main 分支后，.github/workflows/deploy-pages.yml 会自动构建并发布。
- 筛选口径以仓库根目录的 MEMORY.md 为准。

每周一执行：
1. 回顾上一周（上周一至上周五，必要时包含周末）的重点动态，来源包括 YouTube、Bilibili、V2EX、GitHub、
   Hacker News、RSS 与技术博客。范围：AI/Agent、开源工具、IoT 软件（平台、协议、设备管理、边缘软件、数字孪生应用），
   以及重大科技与社会新闻。不要门户风格的填充内容。
2. 挑选 5–7 条，写入 weeklyBrief.items。每条包含：
   - title：标题
   - whatHappened：发生了什么
   - whyMatters：为什么重要
   - forYou：跟你有什么关系（从产品 / 开发者视角说明）
   - source、url、date，可选 channel
3. 挑选 1–2 条「本周值得深入」，写入 weeklyBrief.deepDive，每条包含 title、kind（如 article / paper / video）、why、url，可选 channel。
4. weeklyBrief.title 固定为「每周必知」；weekOf 写上一周范围，格式 "YYYY-MM-DD ~ YYYY-MM-DD"；
   updatedAt 写本次更新时间，格式 "YYYY-MM-DD HH:mm Asia/Shanghai"。
5. 只替换 weeklyBrief。不要改动 updatedAt、weekly、monthly、news、columns 等其他字段。
6. 绝不编造事实、数字或链接；链接必须是真实可访问的原文地址。
7. 运行 bun install --frozen-lockfile && bun run build 确认构建通过；把 src/data/digest.json 的变更提交并推送到 main。
8. 通知：列出本期 5–7 条标题和深入阅读推荐，并以可见文本附上完整的固定站点地址。成功或失败都要通知。
```

## 自动脚本如何使用本提示词

`scripts/update-weekly-brief.mjs` 会读取当前 `src/data/digest.json`、`MEMORY.md` 和本文件，并补充抓取 GitHub Trending 周榜、Hacker News 热门与 V2EX 热议作为候选素材，然后调用 OpenAI 兼容接口生成新的 `weeklyBrief`。校验通过后只替换 `weeklyBrief`，其他字段保持不变。

注意：脚本无法直接检索 YouTube 和 Bilibili，候选素材主要来自当前 digest 中本周已收录的内容与上述公开源。若要完全复现原来的多平台选题，建议在编码 Agent 中使用上面的完整提示词。
