// 公共工具：仅使用 Node.js 内置模块（Node 20+，全局 fetch）。
import { readFile, writeFile, rename } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const DIGEST_PATH = path.join(ROOT, 'src', 'data', 'digest.json')

const UA =
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36 tech-digest-updater'

export function log(...args) {
  console.log('[digest]', ...args)
}

export function warn(...args) {
  console.warn('[digest][warn]', ...args)
}

/** 北京时间，格式 "YYYY-MM-DD HH:mm Asia/Shanghai" */
export function shanghaiStamp(date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  )
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute} Asia/Shanghai`
}

/** 北京时间日期 "YYYY-MM-DD" */
export function shanghaiDate(date = new Date()) {
  return shanghaiStamp(date).slice(0, 10)
}

export async function readText(relPath) {
  return readFile(path.join(ROOT, relPath), 'utf8')
}

export async function readJson(filePath) {
  return JSON.parse(await readFile(filePath, 'utf8'))
}

export async function writeJsonAtomic(filePath, data) {
  const tmp = `${filePath}.tmp-${process.pid}`
  await writeFile(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8')
  await rename(tmp, filePath)
}

export async function fetchText(url, { timeoutMs = 30000, headers = {} } = {}) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { 'user-agent': UA, accept: '*/*', ...headers },
      redirect: 'follow',
    })
    if (!res.ok) throw new Error(`HTTP ${res.status} ${res.statusText}`)
    return await res.text()
  } finally {
    clearTimeout(timer)
  }
}

/** 抓取失败时返回 fallback 并记录警告，不让单个来源中断整个流程。 */
export async function safeSource(label, fn, fallback) {
  try {
    const value = await fn()
    const n = Array.isArray(value) ? value.length : ''
    log(`来源 ${label}：成功${n !== '' ? `（${n} 条）` : ''}`)
    return value
  } catch (err) {
    warn(`来源 ${label} 抓取失败：${err?.message || err}`)
    return fallback
  }
}

const NAMED_ENTITIES = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  hellip: '…',
  mdash: '—',
  ndash: '–',
  ldquo: '“',
  rdquo: '”',
  lsquo: '‘',
  rsquo: '’',
}

export function decodeEntities(str = '') {
  return String(str)
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => safeCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => safeCodePoint(parseInt(d, 10)))
    .replace(/&([a-z]+);/gi, (m, name) => NAMED_ENTITIES[name.toLowerCase()] ?? m)
}

function safeCodePoint(n) {
  try {
    return String.fromCodePoint(n)
  } catch {
    return ''
  }
}

export function stripTags(html = '') {
  return decodeEntities(
    String(html)
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/\s+/g, ' ')
    .trim()
}

function toInt(s) {
  if (s == null) return null
  const n = parseInt(String(s).replace(/[^\d]/g, ''), 10)
  return Number.isFinite(n) ? n : null
}

/** 解析 GitHub Trending HTML，返回按官方顺序排列的仓库列表。 */
export function parseTrending(html, since) {
  const articles = String(html).split(/<article\b[^>]*class="[^"]*Box-row[^"]*"[^>]*>/i).slice(1)
  const repos = []
  for (const raw of articles) {
    const article = raw.split(/<\/article>/i)[0]
    const h2 = article.match(/<h2\b[\s\S]*?<\/h2>/i)?.[0] ?? ''
    const href = h2.match(/href="\/([^"#?]+\/[^"#?]+)"/i)?.[1]
    if (!href) continue
    const name = decodeEntities(href).trim()
    const descHtml = article.match(/<p\b[^>]*class="[^"]*col-9[^"]*"[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? ''
    const language = stripTags(article.match(/itemprop="programmingLanguage"[^>]*>([\s\S]*?)<\/span>/i)?.[1] ?? '')
    const starsText = article.match(/href="\/[^"]+\/stargazers"[^>]*>([\s\S]*?)<\/a>/i)?.[1] ?? ''
    const forksText = article.match(/href="\/[^"]+\/forks"[^>]*>([\s\S]*?)<\/a>/i)?.[1] ?? ''
    const deltaMatch = stripTags(article).match(/([\d,]+)\s+stars?\s+(today|this week|this month)/i)
    repos.push({
      rank: repos.length + 1,
      name,
      url: `https://github.com/${name}`,
      description: stripTags(descHtml),
      language,
      stars: toInt(stripTags(starsText)),
      forks: toInt(stripTags(forksText)),
      delta: deltaMatch ? toInt(deltaMatch[1]) : null,
      deltaPeriod: deltaMatch ? deltaMatch[2].toLowerCase() : since,
    })
  }
  return repos
}

export async function fetchTrending(since) {
  const html = await fetchText(`https://github.com/trending?since=${since}`, {
    headers: { accept: 'text/html' },
  })
  const repos = parseTrending(html, since)
  if (!repos.length) throw new Error('未能从页面解析出仓库（页面结构可能已变化）')
  return repos
}

export async function fetchHackerNews(limit = 30) {
  const ids = JSON.parse(await fetchText('https://hacker-news.firebaseio.com/v0/topstories.json'))
  const picked = ids.slice(0, limit)
  const items = await Promise.all(
    picked.map(async (id) => {
      try {
        return JSON.parse(await fetchText(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, { timeoutMs: 15000 }))
      } catch {
        return null
      }
    }),
  )
  return items
    .filter((it) => it && it.title)
    .map((it, i) => ({
      rank: i + 1,
      title: it.title,
      url: it.url || `https://news.ycombinator.com/item?id=${it.id}`,
      hnUrl: `https://news.ycombinator.com/item?id=${it.id}`,
      score: it.score ?? null,
      comments: it.descendants ?? null,
      date: it.time ? new Date(it.time * 1000).toISOString().slice(0, 10) : null,
    }))
}

export async function fetchV2exHot(limit = 20) {
  const list = JSON.parse(
    await fetchText('https://www.v2ex.com/api/topics/hot.json', { headers: { accept: 'application/json' } }),
  )
  if (!Array.isArray(list)) throw new Error('返回格式不是数组')
  return list.slice(0, limit).map((t) => ({
    title: t.title,
    url: t.url,
    node: t.node?.title ?? t.node?.name ?? '',
    replies: t.replies ?? null,
    date: t.created ? shanghaiDate(new Date(t.created * 1000)) : null,
    excerpt: String(t.content || '').replace(/\s+/g, ' ').slice(0, 200),
  }))
}

export const IOT_RELEASE_REPOS = [
  ['EMQX', 'emqx/emqx'],
  ['ThingsBoard', 'thingsboard/thingsboard'],
  ['Home Assistant Core', 'home-assistant/core'],
  ['ESPHome', 'esphome/esphome'],
  ['Node-RED', 'node-red/node-red'],
  ['matter.js', 'matter-js/matter.js'],
  ['MQTTX', 'emqx/MQTTX'],
]

export function parseAtomEntries(xml, limit = 3) {
  const entries = String(xml).split(/<entry\b[^>]*>/i).slice(1)
  return entries.slice(0, limit).map((raw) => {
    const entry = raw.split(/<\/entry>/i)[0]
    const title = decodeEntities(entry.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '').trim()
    const link = entry.match(/<link[^>]*href="([^"]+)"/i)?.[1] ?? ''
    const updated = entry.match(/<updated>([^<]+)<\/updated>/i)?.[1] ?? ''
    const contentRaw = entry.match(/<content[^>]*>([\s\S]*?)<\/content>/i)?.[1] ?? ''
    const summary = stripTags(decodeEntities(contentRaw)).slice(0, 600)
    return {
      title,
      url: decodeEntities(link),
      date: updated ? shanghaiDate(new Date(updated)) : null,
      summary,
    }
  })
}

export async function fetchIotReleases(perRepo = 3) {
  const results = await Promise.all(
    IOT_RELEASE_REPOS.map(([label, repo]) =>
      safeSource(
        `GitHub Releases ${repo}`,
        async () => {
          const xml = await fetchText(`https://github.com/${repo}/releases.atom`)
          return { project: label, repo, url: `https://github.com/${repo}/releases`, releases: parseAtomEntries(xml, perRepo) }
        },
        null,
      ),
    ),
  )
  return results.filter(Boolean)
}

/** 调用 OpenAI 兼容的 Chat Completions 接口，要求返回 JSON 对象。 */
export async function callLLMJson({ system, user }) {
  const apiKey = (process.env.LLM_API_KEY || '').trim()
  const baseUrl = (process.env.LLM_BASE_URL || 'https://api.openai.com/v1').trim().replace(/\/+$/, '')
  const model = (process.env.LLM_MODEL || 'gpt-4o-mini').trim()
  const maxTokens = parseInt(process.env.LLM_MAX_TOKENS || '16000', 10)
  const timeoutMs = parseInt(process.env.LLM_TIMEOUT_MS || '600000', 10)
  const url = `${baseUrl}/chat/completions`

  const body = {
    model,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: user },
    ],
    response_format: { type: 'json_object' },
    temperature: 0.3,
  }
  if (Number.isFinite(maxTokens) && maxTokens > 0) body.max_tokens = maxTokens

  const post = async (payload) => {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), timeoutMs)
    try {
      const res = await fetch(url, {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
        body: JSON.stringify(payload),
      })
      const text = await res.text()
      return { ok: res.ok, status: res.status, text }
    } finally {
      clearTimeout(timer)
    }
  }

  log(`调用模型：${model} @ ${baseUrl}`)
  let res = await post(body)
  if (!res.ok && res.status === 400 && /response_format|max_tokens|temperature/i.test(res.text)) {
    warn('接口不接受部分参数，去掉 response_format / max_tokens / temperature 后重试一次。')
    const { response_format, max_tokens, temperature, ...rest } = body
    res = await post(rest)
  }
  if (!res.ok) {
    throw new Error(`模型接口返回 HTTP ${res.status}：${res.text.slice(0, 500)}`)
  }
  let data
  try {
    data = JSON.parse(res.text)
  } catch {
    throw new Error(`模型接口返回的不是 JSON：${res.text.slice(0, 300)}`)
  }
  const choice = data?.choices?.[0]
  const content = choice?.message?.content
  if (typeof content !== 'string' || !content.trim()) {
    throw new Error('模型返回内容为空')
  }
  if (choice.finish_reason === 'length') {
    throw new Error('模型输出被长度上限截断（finish_reason=length）。可尝试调大 LLM_MAX_TOKENS 或换用输出上限更高的模型。')
  }
  return parseJsonLoose(content)
}

export function parseJsonLoose(content) {
  let s = String(content).trim()
  const fence = s.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i)
  if (fence) s = fence[1].trim()
  try {
    return JSON.parse(s)
  } catch {
    const start = s.indexOf('{')
    const end = s.lastIndexOf('}')
    if (start >= 0 && end > start) return JSON.parse(s.slice(start, end + 1))
    throw new Error('无法解析模型返回的 JSON')
  }
}

/** 发送简短通知。兼容飞书自定义机器人（msg_type/content.text）与通用 JSON webhook。 */
export async function notify(text, extra = {}) {
  const hook = (process.env.NOTIFY_WEBHOOK_URL || '').trim()
  if (!hook) return
  const payload = {
    msg_type: 'text',
    content: { text },
    text,
    ...extra,
  }
  try {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 15000)
    try {
      const res = await fetch(hook, {
        method: 'POST',
        signal: ctrl.signal,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      })
      if (!res.ok) warn(`通知发送失败：HTTP ${res.status}`)
      else log('通知已发送。')
    } finally {
      clearTimeout(timer)
    }
  } catch (err) {
    warn(`通知发送失败：${err?.message || err}`)
  }
}

export function siteLine() {
  const site = (process.env.SITE_URL || '').trim()
  return site ? `\n站点地址：${site}` : ''
}

export const MISSING_KEY_MESSAGE = [
  '未配置 LLM_API_KEY，本次不更新数据，文件保持不变。',
  '请在 GitHub 仓库 Settings -> Secrets and variables -> Actions 中添加仓库 Secret：',
  '  - LLM_API_KEY（必需）：大模型 API Key',
  '  - LLM_BASE_URL（可选）：OpenAI 兼容接口地址，默认 https://api.openai.com/v1，例如 DeepSeek 为 https://api.deepseek.com/v1',
  '  - LLM_MODEL（可选）：模型名，默认 gpt-4o-mini',
  '  - NOTIFY_WEBHOOK_URL（可选）：更新完成后的通知 webhook（飞书自定义机器人或通用 JSON webhook）',
  '本地运行时可执行：LLM_API_KEY=xxx node scripts/update-digest.mjs',
].join('\n')
