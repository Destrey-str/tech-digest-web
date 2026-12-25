#!/usr/bin/env node
// 热榜速览 · 周一「每周必知」更新脚本（Node 20+，无第三方依赖）
// 用法：LLM_API_KEY=xxx node scripts/update-weekly-brief.mjs
//
// 只替换 src/data/digest.json 中的 weeklyBrief，其他字段保持不变。

import {
  DIGEST_PATH,
  MISSING_KEY_MESSAGE,
  callLLMJson,
  fetchHackerNews,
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

function isObj(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}
function isStr(v) {
  return typeof v === 'string' && v.trim().length > 0
}
function isHttpUrl(v) {
  return typeof v === 'string' && /^https?:\/\//i.test(v.trim())
}

export function validateWeeklyBrief(b) {
  const errors = []
  if (!isObj(b)) return ['weeklyBrief 不是对象']
  for (const k of ['title', 'weekOf', 'updatedAt']) if (!isStr(b[k])) errors.push(`weeklyBrief.${k} 缺失`)
  if (!Array.isArray(b.items)) {
    errors.push('weeklyBrief.items 必须是数组')
  } else {
    if (b.items.length < 5 || b.items.length > 7) errors.push(`weeklyBrief.items 应为 5–7 条，实际 ${b.items.length} 条`)
    b.items.forEach((it, i) => {
      const at = `weeklyBrief.items[${i}]`
      if (!isObj(it)) return errors.push(`${at} 不是对象`)
      for (const k of ['id', 'title', 'whatHappened', 'whyMatters', 'forYou', 'source', 'date'])
        if (!isStr(it[k])) errors.push(`${at}.${k} 缺失`)
      if (!isHttpUrl(it.url)) errors.push(`${at}.url 不是有效链接`)
    })
  }
  if (!Array.isArray(b.deepDive)) {
    errors.push('weeklyBrief.deepDive 必须是数组')
  } else {
    if (b.deepDive.length < 1 || b.deepDive.length > 2)
      errors.push(`weeklyBrief.deepDive 应为 1–2 条，实际 ${b.deepDive.length} 条`)
    b.deepDive.forEach((d, i) => {
      const at = `weeklyBrief.deepDive[${i}]`
      if (!isObj(d)) return errors.push(`${at} 不是对象`)
      for (const k of ['id', 'title', 'kind', 'why']) if (!isStr(d[k])) errors.push(`${at}.${k} 缺失`)
      if (!isHttpUrl(d.url)) errors.push(`${at}.url 不是有效链接`)
    })
  }
  return errors
}

/** 上一周的周一至周五（按北京时间）。 */
function previousWeekRange() {
  const now = new Date()
  const todaySh = shanghaiDate(now)
  const d = new Date(`${todaySh}T00:00:00+08:00`)
  const dow = (d.getUTCDay() + 7) % 7 // 0 = Sunday
  const daysSinceMonday = (dow + 6) % 7
  const thisMonday = new Date(d.getTime() - daysSinceMonday * 86400000)
  const prevMonday = new Date(thisMonday.getTime() - 7 * 86400000)
  const prevFriday = new Date(prevMonday.getTime() + 4 * 86400000)
  const fmt = (x) => shanghaiDate(x)
  return `${fmt(prevMonday)} ~ ${fmt(prevFriday)}`
}

function unwrap(result) {
  if (isObj(result) && isObj(result.weeklyBrief)) return result.weeklyBrief
  return result
}

async function main() {
  if (!(process.env.LLM_API_KEY || '').trim()) {
    console.log(MISSING_KEY_MESSAGE.replace('scripts/update-digest.mjs', 'scripts/update-weekly-brief.mjs'))
    return 0
  }

  const current = await readJson(DIGEST_PATH)
  const before = JSON.stringify({ ...current, weeklyBrief: undefined })
  const stamp = shanghaiStamp()
  const range = previousWeekRange()

  const [memory, routine, schema, weeklyTrending, hn, v2ex] = await Promise.all([
    readText('MEMORY.md'),
    readText('migration/routine-weekly-brief-prompt.md'),
    readText('migration/DIGEST_SCHEMA.md'),
    safeSource('GitHub Trending weekly', () => fetchTrending('weekly'), []),
    safeSource('Hacker News top', () => fetchHackerNews(30), []),
    safeSource('V2EX hot', () => fetchV2exHot(20), []),
  ])

  const system = [
    '你是「热榜速览」的中文科技内容编辑。你的任务是生成新一期「每周必知」（weeklyBrief）。',
    '必须严格遵守下面的筛选记忆、例行任务提示词和数据结构说明。',
    '硬性规则：',
    '1. 只输出一个 JSON 对象，即 weeklyBrief 本身，包含 title、weekOf、updatedAt、items、deepDive。不要输出 Markdown 代码块或解释文字。',
    '2. items 为 5–7 条，每条包含 id、title、whatHappened（发生了什么）、whyMatters（为什么重要）、forYou（跟你有什么关系）、source、url、date，可选 channel。',
    '3. deepDive 为 1–2 条，每条包含 id、title、kind、why、url，可选 channel。',
    '4. 绝不编造事实、数字、日期或链接。优先使用「当前数据」中本周已收录的真实条目及其链接，其次使用提供的公开来源。',
    '5. 所有面向读者的文字使用中文。',
    '',
    '===== MEMORY.md =====',
    memory,
    '',
    '===== migration/routine-weekly-brief-prompt.md =====',
    routine,
    '',
    '===== migration/DIGEST_SCHEMA.md =====',
    schema,
  ].join('\n')

  const user = [
    `当前北京时间：${stamp}。weeklyBrief.updatedAt 请写为 "${stamp}"。`,
    `本期覆盖的上一周通常为 "${range}"，如无特殊情况 weekOf 请使用该值；title 使用「每周必知」。`,
    '',
    '===== 上一期 weeklyBrief（仅供参考格式，不要照抄内容） =====',
    JSON.stringify(current.weeklyBrief ?? null),
    '',
    '===== 当前数据（本周工作日已收录的榜单、资讯与栏目，可作为选题素材） =====',
    JSON.stringify({ ...current, weeklyBrief: undefined }),
    '',
    '===== 官方 GitHub Trending 周榜 =====',
    JSON.stringify(weeklyTrending),
    '',
    '===== Hacker News 热门 =====',
    JSON.stringify(hn),
    '',
    '===== V2EX 热议 =====',
    JSON.stringify(v2ex),
    '',
    '请输出新一期 weeklyBrief JSON 对象。',
  ].join('\n')

  const brief = unwrap(await callLLMJson({ system, user }))
  const errors = validateWeeklyBrief(brief)
  if (errors.length) {
    throw new Error(`模型返回的 weeklyBrief 未通过校验，未写入文件：\n - ${errors.join('\n - ')}`)
  }
  if (brief.weekOf === current.weeklyBrief?.weekOf) {
    warn(`新一期 weekOf（${brief.weekOf}）与上一期相同，请人工确认是否符合预期。`)
  }

  const next = { ...current, weeklyBrief: brief }
  const after = JSON.stringify({ ...next, weeklyBrief: undefined })
  if (before !== after) throw new Error('内部错误：其他字段被意外修改，未写入文件。')

  await writeJsonAtomic(DIGEST_PATH, next)
  const summary = [
    `热榜「每周必知」已更新（${brief.updatedAt}，${brief.weekOf}）`,
    ...brief.items.map((it, i) => `${i + 1}. ${it.title}`),
    ...brief.deepDive.map((d) => `深入阅读：${d.title} ${d.url}`),
  ].join('\n')
  log(summary)
  await notify(summary + siteLine(), { status: 'success', kind: 'weeklyBrief', weekOf: brief.weekOf })
  return 0
}

main()
  .then((code) => process.exit(code ?? 0))
  .catch(async (err) => {
    const msg = `热榜「每周必知」更新失败：${err?.message || err}`
    console.error('[digest][error]', msg)
    await notify(msg + siteLine(), { status: 'failure', kind: 'weeklyBrief' })
    process.exit(1)
  })
