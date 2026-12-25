#!/usr/bin/env node
// 热榜速览 · 工作日更新脚本（Node 20+，无第三方依赖）
// 用法：LLM_API_KEY=xxx node scripts/update-digest.mjs
//
// 流程：
// 1. 抓取公开来源：GitHub Trending 周榜 / 月榜、Hacker News 热门、V2EX 热议、IoT 软件项目 Releases。
// 2. 读取当前 src/data/digest.json，保留 weeklyBrief。
// 3. 以 MEMORY.md 与 migration/routine-weekday-prompt.md 为规则上下文，调用 OpenAI 兼容接口生成新数据。
// 4. 校验返回结果，挂回原 weeklyBrief，写回 src/data/digest.json。
// 5. 可选：通过 NOTIFY_WEBHOOK_URL 发送摘要通知。

import {
  DIGEST_PATH,
  MISSING_KEY_MESSAGE,
  callLLMJson,
  fetchHackerNews,
  fetchIotReleases,
  fetchTrending,
  fetchV2exHot,
  log,
  notify,
  readJson,
  readText,
  safeSource,
  shanghaiDate,
  shanghaiStamp,
  siteLine,
  warn,
  writeJsonAtomic,
} from './lib.mjs'

const REGIONS = ['cn', 'intl', 'tech', 'iot']

function isObj(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function isStr(v) {
  return typeof v === 'string' && v.trim().length > 0
}

function isHttpUrl(v) {
  return typeof v === 'string' && /^https?:\/\//i.test(v.trim())
}

function validateRepoList(list, period, errors) {
  if (!Array.isArray(list) || list.length === 0) {
    errors.push(`${period === 'week' ? 'weekly' : 'monthly'} 必须是非空数组`)
    return
  }
  if (list.length > 15) errors.push(`${period} 榜单条目过多（${list.length}）`)
  const ids = new Set()
  list.forEach((r, i) => {
    const at = `${period}[${i}]`
    if (!isObj(r)) return errors.push(`${at} 不是对象`)
    for (const k of ['id', 'name', 'summary', 'url']) if (!isStr(r[k])) errors.push(`${at}.${k} 缺失`)
    if (typeof r.language !== 'string') errors.push(`${at}.language 必须是字符串`)
    if (!Number.isFinite(r.stars) || !Number.isFinite(r.delta)) errors.push(`${at}.stars / delta 必须是数字`)
    if (r.period !== period) errors.push(`${at}.period 应为 "${period}"`)
    if (typeof r.name === 'string' && !/^[^/\s]+\/[^/\s]+$/.test(r.name)) errors.push(`${at}.name 应为 owner/repo`)
    if (!isHttpUrl(r.url)) errors.push(`${at}.url 不是有效链接`)
    const d = r.detail
    if (!isObj(d)) {
      errors.push(`${at}.detail 缺失`)
    } else {
      for (const k of ['summary', 'about', 'whyHot']) if (!isStr(d[k])) errors.push(`${at}.detail.${k} 缺失`)
      for (const k of ['useCases', 'highlights']) if (!Array.isArray(d[k])) errors.push(`${at}.detail.${k} 必须是数组`)
    }
    if (ids.has(r.id)) errors.push(`${at}.id 重复：${r.id}`)
    ids.add(r.id)
  })
}

function validateNewsItem(n, at, errors) {
  if (!isObj(n)) return errors.push(`${at} 不是对象`)
  for (const k of ['id', 'title', 'summary', 'source', 'date']) if (!isStr(n[k])) errors.push(`${at}.${k} 缺失`)
  if (!isHttpUrl(n.url)) errors.push(`${at}.url 不是有效链接`)
}

function validateColumn(col, name, errors) {
  if (!isObj(col)) return errors.push(`columns.${name} 缺失`)
  for (const k of ['title', 'subtitle', 'updatedAt', 'fullScript']) if (!isStr(col[k])) errors.push(`columns.${name}.${k} 缺失`)
  if (name === 'aiWeekly' && !isStr(col.weekOf)) errors.push('columns.aiWeekly.weekOf 缺失')
  if (!Array.isArray(col.items) || col.items.length === 0) {
    errors.push(`columns.${name}.items 必须是非空数组`)
    return
  }
  col.items.forEach((it, i) => {
    const at = `columns.${name}.items[${i}]`
    if (!isObj(it)) return errors.push(`${at} 不是对象`)
    for (const k of ['id', 'headline', 'gapAngle', 'whatHappened', 'whyCare', 'source', 'date', 'scriptBeat'])
      if (!isStr(it[k])) errors.push(`${at}.${k} 缺失`)
    if (!isHttpUrl(it.url)) errors.push(`${at}.url 不是有效链接`)
  })
}

export function validateDigest(d) {
  const errors = []
  if (!isObj(d)) return ['返回结果不是 JSON 对象']
  if (!isStr(d.updatedAt)) errors.push('updatedAt 缺失')
  validateRepoList(d.weekly, 'week', errors)
  validateRepoList(d.monthly, 'month', errors)
  if (!Array.isArray(d.news) || d.news.length === 0) {
    errors.push('news 必须是非空数组')
  } else {
    d.news.forEach((n, i) => {
      validateNewsItem(n, `news[${i}]`, errors)
      if (isObj(n) && !REGIONS.includes(n.region)) errors.push(`news[${i}].region 非法：${n.region}`)
    })
    for (const region of REGIONS) {
      if (!d.news.some((n) => isObj(n) && n.region === region)) errors.push(`news 缺少 region=${region} 的条目`)
    }
  }
  if (!isObj(d.columns)) errors.push('columns 缺失')
  else {
    validateColumn(d.columns.infoGap, 'infoGap', errors)
    validateColumn(d.columns.aiWeekly, 'aiWeekly', errors)
  }
  return errors
}

/** 防止模型编造仓库：榜单中的仓库必须出现在官方 Trending 抓取结果里，星数 / 增量以官方页面为准。 */
function reconcileRepos(list, official, label) {
  if (!official.length) return list
  const byName = new Map(official.map((r) => [r.name.toLowerCase(), r]))
  const out = []
  for (const r of list) {
    const o = byName.get(String(r.name).toLowerCase())
    if (!o) {
      warn(`${label} 中的 ${r.name} 不在官方 Trending 抓取结果中，已移除。`)
      continue
    }
    if (o.stars != null && r.stars !== o.stars) {
      warn(`${label} ${r.name} 的 stars ${r.stars} 与官方页面 ${o.stars} 不一致，已改为官方数值。`)
      r.stars = o.stars
    }
    if (o.delta != null && r.delta !== o.delta) {
      warn(`${label} ${r.name} 的 delta ${r.delta} 与官方页面 ${o.delta} 不一致，已改为官方数值。`)
      r.delta = o.delta
    }
    if (!r.language && o.language) r.language = o.language
    out.push(r)
  }
  return out
}

function unwrap(result) {
  if (isObj(result) && !Array.isArray(result.weekly) && isObj(result.digest)) return result.digest
  return result
}

async function main() {
  if (!(process.env.LLM_API_KEY || '').trim()) {
    console.log(MISSING_KEY_MESSAGE)
    return 0
  }

  const current = await readJson(DIGEST_PATH)
  const preservedWeeklyBrief = current.weeklyBrief
  const stamp = shanghaiStamp()
  const today = shanghaiDate()

  const [memory, routine, schema, weeklyTrending, monthlyTrending, hn, v2ex, iot] = await Promise.all([
    readText('MEMORY.md'),
    readText('migration/routine-weekday-prompt.md'),
    readText('migration/DIGEST_SCHEMA.md'),
    safeSource('GitHub Trending weekly', () => fetchTrending('weekly'), []),
    safeSource('GitHub Trending monthly', () => fetchTrending('monthly'), []),
    safeSource('Hacker News top', () => fetchHackerNews(30), []),
    safeSource('V2EX hot', () => fetchV2exHot(20), []),
    fetchIotReleases(3),
  ])

  if (!weeklyTrending.length && !monthlyTrending.length && !hn.length && !v2ex.length && !iot.length) {
    throw new Error('所有公开来源都抓取失败，为避免编造内容，本次不更新。')
  }

  const { weeklyBrief: _omit, ...currentWithoutBrief } = current

  const system = [
    '你是「热榜速览」的中文科技内容编辑。你的任务是根据提供的真实来源数据，生成新一期的 src/data/digest.json。',
    '必须严格遵守下面的筛选记忆、例行任务提示词和数据结构说明。',
    '硬性规则：',
    '1. 只输出一个 JSON 对象，不要输出 Markdown 代码块或解释文字。',
    '2. 输出对象包含 updatedAt、weekly、monthly、news、columns（infoGap、aiWeekly），不要包含 weeklyBrief（脚本会自动保留原值）。',
    '3. 绝不编造事实、数字、日期或链接。新闻条目的 url 必须来自提供的来源数据，或是你能确定真实存在的原文地址；没有可靠来源的内容不要写。',
    '4. weekly / monthly 中的仓库只能从提供的官方 GitHub Trending 列表中选取，stars 与 delta 必须与官方列表一致。',
    '5. 保持与「当前数据」相同的字段结构和写作风格，所有面向读者的文字使用中文。',
    '',
    '===== MEMORY.md =====',
    memory,
    '',
    '===== migration/routine-weekday-prompt.md =====',
    routine,
    '',
    '===== migration/DIGEST_SCHEMA.md =====',
    schema,
  ].join('\n')

  const user = [
    `当前北京时间：${stamp}（今天是 ${today}）。新数据的 updatedAt 请写为 "${stamp}"。`,
    '',
    '===== 官方 GitHub Trending 周榜（按官方顺序） =====',
    JSON.stringify(weeklyTrending),
    '',
    '===== 官方 GitHub Trending 月榜（按官方顺序） =====',
    JSON.stringify(monthlyTrending),
    '',
    '===== Hacker News 热门 =====',
    JSON.stringify(hn),
    '',
    '===== V2EX 热议 =====',
    JSON.stringify(v2ex),
    '',
    '===== IoT 软件项目 GitHub Releases =====',
    JSON.stringify(iot),
    '',
    '===== 当前数据（不含 weeklyBrief，可参考其中仍有价值的近期条目与写作风格） =====',
    JSON.stringify(currentWithoutBrief),
    '',
    '请输出新一期完整 JSON 对象。',
  ].join('\n')

  const result = unwrap(await callLLMJson({ system, user }))
  const errors = validateDigest(result)
  if (errors.length) {
    throw new Error(`模型返回的数据未通过校验，未写入文件：\n - ${errors.slice(0, 30).join('\n - ')}`)
  }

  result.weekly = reconcileRepos(result.weekly, weeklyTrending, '周榜')
  result.monthly = reconcileRepos(result.monthly, monthlyTrending, '月榜')
  if (!result.weekly.length || !result.monthly.length) {
    throw new Error('校正后榜单为空，未写入文件。')
  }

  const next = {
    updatedAt: result.updatedAt,
    weekly: result.weekly,
    monthly: result.monthly,
    news: result.news,
    columns: { infoGap: result.columns.infoGap, aiWeekly: result.columns.aiWeekly },
  }
  if (preservedWeeklyBrief !== undefined) next.weeklyBrief = preservedWeeklyBrief

  if (JSON.stringify(next) === JSON.stringify(current)) {
    log('生成结果与当前数据一致，文件未改动。')
    return 0
  }

  await writeJsonAtomic(DIGEST_PATH, next)
  const counts = REGIONS.map((r) => `${r} ${next.news.filter((n) => n.region === r).length}`).join(' / ')
  const summary = [
    `热榜速览工作日更新完成（${next.updatedAt}）`,
    `周榜 ${next.weekly.length} 个，月榜 ${next.monthly.length} 个；资讯：${counts}`,
    `信息差 ${next.columns.infoGap.items.length} 条，AI 速览 ${next.columns.aiWeekly.items.length} 条`,
    preservedWeeklyBrief ? `每周必知保持不变：${preservedWeeklyBrief.weekOf}` : '',
  ]
    .filter(Boolean)
    .join('\n')
  log(summary)
  await notify(summary + siteLine(), { status: 'success', kind: 'weekday', updatedAt: next.updatedAt })
  return 0
}

main()
  .then((code) => process.exit(code ?? 0))
  .catch(async (err) => {
    const msg = `热榜速览工作日更新失败：${err?.message || err}`
    console.error('[digest][error]', msg)
    await notify(msg + siteLine(), { status: 'failure', kind: 'weekday' })
    process.exit(1)
  })
