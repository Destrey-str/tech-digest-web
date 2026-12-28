# digest.json 数据结构说明

线上数据文件：`src/data/digest.json`。前端类型定义见 `src/types.ts`（`DigestData`）。
本文档根据当前实际数据文件与 TypeScript 类型整理。

编码：UTF-8，建议 2 空格缩进，文件末尾保留换行。所有面向读者的文字使用中文（专有名词可保留英文）。

## 顶层结构

```jsonc
{
  "updatedAt": "2026-12-25 08:55 Asia/Shanghai",
  "weekly":  [ /* RepoItem，约 10 条，period = "week" */ ],
  "monthly": [ /* RepoItem，约 10 条，period = "month" */ ],
  "news":    [ /* NewsItem，cn / intl / tech / iot 各约 8 条 */ ],
  "columns": {
    "infoGap":  { /* InfoGapColumn，5–7 条 */ },
    "aiWeekly": { /* AiWeeklyColumn，15–20 条 */ }
  },
  "weeklyBrief": { /* WeeklyBrief，可选；周一更新，工作日必须原样保留 */ }
}
```

| 字段 | 类型 | 必需 | 说明 |
| --- | --- | --- | --- |
| `updatedAt` | string | 是 | 工作日数据的更新时间，格式 `YYYY-MM-DD HH:mm Asia/Shanghai` |
| `weekly` | RepoItem[] | 是 | GitHub 周榜（基于官方 `since=weekly`） |
| `monthly` | RepoItem[] | 是 | GitHub 月榜（基于官方 `since=monthly`） |
| `news` | NewsItem[] | 是 | 四个资讯分区合在一个数组里，用 `region` 区分 |
| `columns.infoGap` | InfoGapColumn | 是 | 「信息差」栏目 |
| `columns.aiWeekly` | AiWeeklyColumn | 是 | 「AI 速览」栏目 |
| `weeklyBrief` | WeeklyBrief | 否 | 「每周必知」，类型上可选，当前数据中存在 |
| `wangbaXinxicha` | object | 否 | 历史遗留的可选字段，类型中仍保留定义，但该栏目已按要求移除，当前数据中不存在，不要重新添加 |

## RepoItem（weekly / monthly 数组元素）

| 字段 | 类型 | 必需 | 说明 |
| --- | --- | --- | --- |
| `id` | string | 是 | 唯一 ID。惯例：`owner-repo` 小写并把非字母数字替换为 `-`，周榜加后缀 `-w`，月榜加后缀 `-m`，例如 `leonxlnx-cinetic-w` |
| `name` | string | 是 | `owner/repo`，例如 `Leonxlnx/cinetic`。详情页路由 `#/repo/:owner/:name` 依赖它 |
| `summary` | string | 是 | 一句话中文简介 |
| `language` | string | 是 | 主要语言，例如 `TypeScript`；官方页面未标注时可为空字符串 |
| `stars` | number | 是 | 总星数，整数，来自官方页面 |
| `delta` | number | 是 | 周期内新增星数，整数（周榜为本周新增，月榜为本月新增） |
| `period` | `"week"` \| `"month"` | 是 | 周榜为 `week`，月榜为 `month` |
| `url` | string | 是 | `https://github.com/owner/repo` |
| `channel` | string | 否 | 来源渠道，仓库通常为 `GitHub` |
| `detail` | RepoDetail | 是 | 中文详情页内容 |

### RepoDetail

| 字段 | 类型 | 必需 | 说明 |
| --- | --- | --- | --- |
| `summary` | string | 是 | 详情页摘要，通常与条目 `summary` 相同或相近 |
| `about` | string | 是 | 项目介绍，可注明官方位次、本页位次、增量与总星 |
| `useCases` | string[] | 是 | 能做什么，通常 3 条 |
| `highlights` | string[] | 是 | 技术要点 / 亮点，通常 3 条 |
| `whyHot` | string | 是 | 为什么热 |
| `links` | { label: string; url: string }[] | 否 | 相关链接，通常包含「GitHub 仓库」和「GitHub 周趋势原榜」或「GitHub 月趋势原榜」 |

## NewsItem（news 数组元素）

| 字段 | 类型 | 必需 | 说明 |
| --- | --- | --- | --- |
| `id` | string | 是 | 唯一 ID，惯例以分区前缀开头，如 `cn-...`、`intl-...`、`tech-...`、`iot-...` |
| `title` | string | 是 | 标题 |
| `summary` | string | 是 | 摘要 |
| `source` | string | 是 | 来源名称，多个来源用 ` / ` 分隔 |
| `date` | string | 是 | 发布日期 `YYYY-MM-DD` |
| `url` | string | 是 | 原文链接 |
| `region` | `"cn"` \| `"intl"` \| `"tech"` \| `"iot"` | 是 | 国内热点 / 国外热点 / 科技资讯 / 物联网 |
| `channel` | string | 否 | 来源渠道，如 `web`、`V2EX`、`Bilibili`、`GitHub`、`RSS`、`YouTube` |

## ColumnItem（信息差 / AI 速览的条目）

| 字段 | 类型 | 必需 | 说明 |
| --- | --- | --- | --- |
| `id` | string | 是 | 唯一 ID，信息差惯例前缀 `ig-` |
| `headline` | string | 是 | 标题 |
| `gapAngle` | string | 是 | 信息差角度：大家忽略了什么 |
| `whatHappened` | string | 是 | 发生了什么 |
| `whyCare` | string | 是 | 为什么值得关心 / 应该怎么做 |
| `source` | string | 是 | 来源名称 |
| `date` | string | 是 | `YYYY-MM-DD` |
| `url` | string | 是 | 原文链接 |
| `scriptBeat` | string | 是 | 口播版片段，口语化 |
| `channel` | string | 否 | 来源渠道 |

### columns.infoGap（InfoGapColumn）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `title` | string | 当前为「信息差」 |
| `subtitle` | string | 栏目副标题 |
| `updatedAt` | string | `YYYY-MM-DD HH:mm Asia/Shanghai` |
| `items` | ColumnItem[] | 5–7 条 |
| `fullScript` | string | 完整口播稿，按「第一条…第二条…」串联 |

### columns.aiWeekly（AiWeeklyColumn）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `title` | string | 当前为「AI 速览」 |
| `subtitle` | string | 栏目副标题 |
| `weekOf` | string | 覆盖范围，如 `2026-12-21 ~ 2026-12-25` |
| `updatedAt` | string | `YYYY-MM-DD HH:mm Asia/Shanghai` |
| `items` | ColumnItem[] | 15–20 条 |
| `fullScript` | string | 完整口播稿 |

## weeklyBrief（WeeklyBrief，「每周必知」）

| 字段 | 类型 | 必需 | 说明 |
| --- | --- | --- | --- |
| `title` | string | 是 | 当前为「每周必知」 |
| `weekOf` | string | 是 | 覆盖的上一周，如 `2026-12-14 ~ 2026-12-19` |
| `updatedAt` | string | 是 | 本模块更新时间，`YYYY-MM-DD HH:mm Asia/Shanghai` |
| `items` | WeeklyBriefItem[] | 是 | 5–7 条 |
| `deepDive` | WeeklyBriefDeepDive[] | 是 | 1–2 条「本周值得深入」 |

### WeeklyBriefItem

| 字段 | 类型 | 必需 | 说明 |
| --- | --- | --- | --- |
| `id` | string | 是 | 唯一 ID，惯例前缀 `wb` + 日期，如 `wb1221-...` |
| `title` | string | 是 | 标题 |
| `whatHappened` | string | 是 | 发生了什么 |
| `whyMatters` | string | 是 | 为什么重要 |
| `forYou` | string | 是 | 跟你有什么关系 |
| `source` | string | 是 | 来源名称 |
| `url` | string | 是 | 原文链接 |
| `channel` | string | 否 | 来源渠道 |
| `date` | string | 是 | `YYYY-MM-DD` |

### WeeklyBriefDeepDive

| 字段 | 类型 | 必需 | 说明 |
| --- | --- | --- | --- |
| `id` | string | 是 | 唯一 ID，惯例前缀 `dd` + 日期 |
| `title` | string | 是 | 标题 |
| `kind` | string | 是 | 类型，如 `article`、`paper`、`video` |
| `why` | string | 是 | 为什么值得深入 |
| `url` | string | 是 | 原文链接 |
| `channel` | string | 否 | 来源渠道 |

## 更新时的约束

- 工作日更新：可以重写 `updatedAt`、`weekly`、`monthly`、`news`、`columns`，但 `weeklyBrief` 必须与更新前完全一致。
- 周一「每周必知」更新：只替换 `weeklyBrief`，其他字段保持不变。
- 所有数字（星数、增量、日期）必须来自真实来源。
- 前端按上述字段渲染；缺少必需字段会导致页面显示异常或构建后的类型检查失败（`bun run build` 会先执行 `tsc -b`）。
