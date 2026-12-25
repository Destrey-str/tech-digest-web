# 热榜速览 · GitHub 迁移版

「热榜速览」是一个面向产品视角的中文科技 / AI 精选站点：GitHub 周榜与月榜、国内 / 国外 / 科技 / 物联网资讯、口播风格栏目「信息差」「AI 速览」，以及每周一更新的「每周必知」。

这个仓库是从原来的运行环境迁移出来的完整副本，包含网页源码、筛选规则、定时更新提示词，以及用 GitHub Actions + GitHub Pages 自动更新和发布的模板。发布后地址固定为：

```
https://<你的用户名>.github.io/<仓库名>/
```

不再依赖会随时失效的临时隧道。

## 仓库内容

| 路径 | 说明 |
| --- | --- |
| `AGENTS.md` | 给 Codex / Cursor / Claude Code 的仓库说明：筛选规则、「更新」一句话指令与工作流 |
| `src/` | 前端源码（Vite + React + Tailwind）。页面数据全部来自 `src/data/digest.json` |
| `src/data/digest.json` | 当前最新一期数据（迁移时的版本） |
| `public/404.html` | GitHub Pages 回退页，把旧的路径式详情链接转到哈希路由 |
| `MEMORY.md` | 内容筛选记忆与规则（只含产品与内容口径，不含个人信息） |
| `migration/routine-weekday-prompt.md` | 「热榜速览工作日更新」完整提示词与计划（工作日 09:00 北京时间） |
| `migration/routine-weekly-brief-prompt.md` | 「热榜每周必知更新」完整提示词与计划（周一 09:17 北京时间） |
| `migration/DIGEST_SCHEMA.md` | `digest.json` 数据结构说明 |
| `scripts/update-digest.mjs` | 工作日更新脚本：抓取公开来源，调用大模型生成新数据，保留每周必知 |
| `scripts/update-weekly-brief.mjs` | 周一更新脚本：只重新生成每周必知 |
| `scripts/lib.mjs` | 两个脚本共用的抓取、解析、模型调用与通知工具（仅用 Node 内置模块） |
| `.github/workflows/deploy-pages.yml` | 推送到 `main` 后构建并发布到 GitHub Pages |
| `.github/workflows/update-weekday.yml` | 工作日定时更新（UTC `0 1 * * 1-5`，即北京时间 09:00） |
| `.github/workflows/update-weekly-brief.yml` | 周一「每周必知」定时更新（UTC `17 1 * * 1`，即北京时间周一 09:17） |

### GitHub Pages 子路径说明

- `vite.config.ts` 默认 `base: './'`，部署工作流会设置 `VITE_BASE=/<仓库名>/`，静态资源在子路径下能正确加载。
- 前端路由改为 `HashRouter`（地址形如 `#/repo/owner/name`）。GitHub Pages 是纯静态托管，路径式路由刷新会 404；哈希路由不需要服务器回退。页面功能和原来一致。

## 在 GitHub 上启用

### 1. 开启 GitHub Pages

仓库页面 → **Settings** → **Pages** → **Build and deployment** → **Source** 选择 **GitHub Actions**。

然后打开 **Actions** 标签页，选择 **Deploy to GitHub Pages** → **Run workflow**，完成后即可通过上面的固定地址访问。之后每次推送到 `main` 都会自动重新发布。

> 如果仓库名是 `<用户名>.github.io`（用户站点），请把 `deploy-pages.yml` 里的 `VITE_BASE` 改为 `/`。

### 2. 添加 Actions Secrets

仓库页面 → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**：

| Secret | 是否必需 | 说明 |
| --- | --- | --- |
| `LLM_API_KEY` | 必需 | 大模型 API Key |
| `LLM_BASE_URL` | 可选 | OpenAI 兼容接口地址，默认 `https://api.openai.com/v1`。例如 DeepSeek：`https://api.deepseek.com/v1`；其他兼容服务填其 `/v1` 地址 |
| `LLM_MODEL` | 可选 | 模型名，默认 `gpt-4o-mini`。工作日更新需要一次输出完整 JSON（约几万字符），建议选择输出长度上限足够大的模型 |
| `NOTIFY_WEBHOOK_URL` | 可选 | 更新完成后的通知地址，兼容飞书自定义机器人和通用 JSON webhook |

可选环境变量（脚本支持，工作流未默认设置）：`LLM_MAX_TOKENS`（默认 16000）、`LLM_TIMEOUT_MS`（默认 600000）。

另外请确认 **Settings** → **Actions** → **General** → **Workflow permissions** 允许读写（Read and write permissions），否则更新工作流无法提交数据。

没有配置 `LLM_API_KEY` 时，脚本会打印中文配置说明并以 0 退出，不会改动数据。

### 3. 手动试跑

**Actions** 标签页 → 选择 **Update digest (weekday)** 或 **Update weekly brief (Monday)** → **Run workflow**。

更新流程：抓取来源 → 调用模型 → 校验 → 构建检查 → 如 `src/data/digest.json` 有变化则提交到 `main` → 触发 Pages 部署。

说明：

- 用 `GITHUB_TOKEN` 推送的提交不会自动触发其他工作流，所以更新工作流在提交后会主动调用 `deploy-pages.yml`。
- GitHub 的定时任务可能延迟几分钟，且公开仓库连续 60 天没有活动时，定时工作流会被自动停用，届时在 Actions 页面重新启用即可。
- 工作日更新会原样保留 `weeklyBrief`；周一脚本只替换 `weeklyBrief`。
- 模型返回的数据如果缺少必需字段，脚本会拒绝写入，原数据保持不变。榜单中的仓库必须来自官方 GitHub Trending 抓取结果，星数和增量以官方页面为准。

### 4. 本地开发

需要 Node.js 20+ 和 Bun。

```bash
bun install
bun run dev        # http://localhost:5173
bun run build      # 输出到 dist/
bun run preview
```

本地试跑更新脚本：

```bash
LLM_API_KEY=你的Key LLM_BASE_URL=https://api.deepseek.com/v1 LLM_MODEL=deepseek-chat node scripts/update-digest.mjs
LLM_API_KEY=你的Key node scripts/update-weekly-brief.mjs
```

### 5. 在其他 Agent 中复用规则

自动脚本只抓取 GitHub Trending、Hacker News、V2EX 和若干 IoT 项目的 Releases，覆盖面比原来的多平台人工精选窄（没有 YouTube、Bilibili 检索）。如果希望保持原来的选题质量，可以把规则交给编码 Agent 执行：

- **Cursor**：把 `MEMORY.md` 的内容放进项目规则（`.cursor/rules`）或在对话中引用 `@MEMORY.md`，更新时引用 `@migration/routine-weekday-prompt.md` 或 `@migration/routine-weekly-brief-prompt.md`。
- **Claude Code**：在仓库根目录的 `CLAUDE.md` 中写明“更新热榜前先阅读 MEMORY.md 与 migration/ 下对应的提示词”，然后让它按提示词更新 `src/data/digest.json` 并运行 `bun run build`。
- **Codex CLI**：打开仓库后会读取根目录 `AGENTS.md`。对它说「更新」或「更新热榜」即可：先更新日常热榜与 GitHub 周榜 / 月榜，再按 `weeklyBrief.weekOf` 判断是否需要一并刷新「每周必知」；若要强制同时刷新周报，说「全部更新」「全量更新」或「强制更新每周必知」。
- **OpenClaw 等支持定时任务的平台**：按 `CRON_TZ=Asia/Shanghai 0 9 * * 1-5` 和 `CRON_TZ=Asia/Shanghai 17 9 * * 1` 建立两个定时任务，任务内容使用两份提示词全文。
- 也可以用 cron 直接定时运行 `node scripts/update-digest.mjs`，再提交并推送。

无论哪种方式，更新后提交到 `main` 就会自动发布到 GitHub Pages。
