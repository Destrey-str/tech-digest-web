#!/usr/bin/env node
// 模型能力榜 · 每日更新脚本（Node 20+，仅内置 fetch，无第三方依赖）
// 用法：node scripts/update-models.mjs
//
// 流程：
// 1. 抓取 trendkiln.pages.dev/models?kind=<kind> 的 SSR 页面（5 个榜单）。
// 2. 解码 __NUXT_DATA__（Nuxt devalue 扁平数组）还原 payload.items。
//    另从 Artificial Analysis 官方榜单页取开放权重模型，生成「开源模型能力排行榜」；
//    该来源失败时沿用上一次的数据，不影响其他榜单。
// 3. 校验：非空、rank 连续、分数为有限数；失败则不写入。
// 4. 与当前 src/data/models.json 对比，快照时间戳相同且内容一致则不改动。

import path from 'node:path'
import { ROOT, log, warn, shanghaiStamp, shanghaiDate, readJson, writeJsonAtomic, fetchText } from './lib.mjs'

const MODELS_PATH = path.join(ROOT, 'src', 'data', 'models.json')
const BASE_URL = 'https://trendkiln.pages.dev/models'

const OPEN_KEY = 'open_weights'
const OPEN_SOURCE_URL = 'https://artificialanalysis.ai/leaderboards/models'

const KINDS = ['intelligence', 'coding_index', 'coding_cost', 'text_to_image', 'image_to_video']

const META = {
  intelligence: {
    nameCN: '智能指数',
    desc: 'Artificial Analysis Intelligence Index 综合智能评分',
  },
  coding_index: {
    nameCN: '编程智能体指数',
    desc: 'Coding Agents Index · 编程智能体综合表现（越高越好）',
  },
  coding_cost: {
    nameCN: '编程成本',
    desc: 'Coding Agents Cost to Run · 完成任务的美元成本（越低越好）',
  },
  text_to_image: {
    nameCN: '文生图',
    desc: 'Text-to-Image Leaderboard · Elo 评分（越高越好）',
  },
  image_to_video: {
    nameCN: '图生视频',
    desc: 'Image-to-Video Leaderboard · Elo 评分（越高越好）',
  },
}

// Artificial Analysis 官方厂商名（小写）→ 本站使用的 orgSlug；未列出的直接用小写原名。
const AA_ORG_SLUG = {
  kimi: 'moonshot',
  'z.ai': 'zhipu',
}

// slug（小写）→ 显示名；未列出的原样保留。
const ORG_DISPLAY = {
  google: 'Google',
  anthropic: 'Anthropic',
  openai: 'OpenAI',
  meta: 'Meta',
  minimax: 'MiniMax',
  moonshot: 'Moonshot',
  deepseek: 'DeepSeek',
  alibaba: 'Alibaba',
  zhipu: 'Zhipu',
  mistral: 'Mistral',
  xai: 'xAI',
  tencent: 'Tencent',
  github: 'GitHub',
  microsoft: 'Microsoft',
  nvidia: 'NVIDIA',
  bytedance: 'ByteDance',
  kling: 'KlingAI',
  klingai: 'KlingAI',
  pixverse: 'PixVerse',
  amazon: 'Amazon',
  'thinking machines': 'Thinking Machines',
  cognition: 'Cognition',
  blackforestlabs: 'Black Forest Labs',
  sandai: 'Sand AI',
  videorebirth: 'Videorebirth',
  pruna: 'Pruna',
  fal: 'Fal',
  reflection: 'Reflection',
  sublinear: 'Sublinear',
  'alibaba-ath': 'Alibaba',
  artificialanalysis: 'Artificial Analysis',
  inclusionai: 'InclusionAI',
  baidu: 'Baidu',
  xiaomi: 'Xiaomi',
  cohere: 'Cohere',
}

/** 反序列化 Nuxt devalue 扁平数组。数字槽位存字面量，其余按引用递归展开。 */
function deserialize(arr) {
  const cache = new Map()
  function resolve(v, visiting) {
    if (typeof v === 'number' && !Number.isNaN(v) && Number.isInteger(v) && v >= 0 && v < arr.length) {
      const target = arr[v]
      if (typeof target === 'number' && !Number.isNaN(target)) return target
      if (visiting.has(v)) return `<cycle:${v}>`
      if (cache.has(v)) return cache.get(v)
      visiting.add(v)
      const r = resolve(target, visiting)
      visiting.delete(v)
      cache.set(v, r)
      return r
    }
    if (Array.isArray(v)) return v.map((x) => resolve(x, new Set(visiting)))
    if (v && typeof v === 'object') {
      const out = {}
      for (const [k, val] of Object.entries(v)) out[k] = resolve(val, new Set(visiting))
      return out
    }
    return v
  }
  return resolve(arr[0], new Set())
}

function unwrap(x) {
  if (Array.isArray(x) && x.length === 2 && x[0] === 'ShallowReactive') return unwrap(x[1])
  if (Array.isArray(x)) return x.map(unwrap)
  if (x && typeof x === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(x)) out[k] = unwrap(v)
    return out
  }
  return x
}

function extractPayload(html) {
  const m = html.match(/<script[^>]*id="__NUXT_DATA__"[^>]*>([\s\S]*?)<\/script>/)
  if (!m) throw new Error('未找到 __NUXT_DATA__')
  const obj = unwrap(deserialize(JSON.parse(m[1])))
  const data = obj?.data
  if (!data || typeof data !== 'object') throw new Error('payload.data 缺失')
  const key = Object.keys(data)[0]
  return data[key]
}

function splitName(modelName) {
  const name = String(modelName)
  if (name.includes('(') && name.endsWith(')')) {
    const idx = name.lastIndexOf(' (')
    if (idx > 0) return { primary: name.slice(0, idx), detail: name.slice(idx + 1) }
  }
  return { primary: name, detail: null }
}

async function fetchBoard(kind) {
  const html = await fetchText(`${BASE_URL}?kind=${kind}`, { timeoutMs: 45000 })
  const payload = extractPayload(html)
  const km = payload?.kindMeta
  if (!km || !Array.isArray(payload.items) || payload.items.length === 0) {
    throw new Error(`${kind}：items 为空或 kindMeta 缺失`)
  }
  const entries = payload.items.map((it) => {
    const orgRaw = String(it.org ?? '').trim()
    const { primary, detail } = splitName(it.model_name)
    return {
      rank: it.rank,
      name: primary,
      detail,
      org: ORG_DISPLAY[orgRaw.toLowerCase()] ?? orgRaw,
      orgSlug: orgRaw.toLowerCase(),
      score: Math.round(Number(it.score) * 10000) / 10000,
      rankDelta: it.rank_delta ?? 0,
      url: it.source_url,
    }
  })
  // 校验：rank 从 1 连续递增、score 有限、url 有效。
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i]
    if (e.rank !== i + 1) throw new Error(`${kind}：rank 不连续（第 ${i + 1} 项为 ${e.rank}）`)
    if (!Number.isFinite(e.score)) throw new Error(`${kind}：${e.name} score 非数字`)
    if (!/^https?:\/\//i.test(String(e.url))) throw new Error(`${kind}：${e.name} url 无效`)
  }
  return {
    key: kind,
    nameCN: META[kind].nameCN,
    description: META[kind].desc,
    unit: km.unit,
    higherIsBetter: Boolean(km.higherIsBetter),
    sourceUrl: km.sourceUrl,
    snapshotAt: payload.items[0]?.snapshot_at ?? null,
    entries,
  }
}

/** 从 text 的 start 位置（必须是 '['）截取完整的 JSON 数组并解析。 */
function parseArrayAt(text, start) {
  let depth = 0
  let inString = false
  for (let i = start; i < text.length; i++) {
    const c = text[i]
    if (inString) {
      if (c === '\\') i++
      else if (c === '"') inString = false
    } else if (c === '"') inString = true
    else if (c === '[') depth++
    else if (c === ']' && --depth === 0) return JSON.parse(text.slice(start, i + 1))
  }
  throw new Error('JSON 数组不完整')
}

/** 官方页面不提供名次变化，按本站上一次快照计算；同一天重复运行时保留当天已算出的变化。 */
function openRankDelta(entry, previous, today) {
  const old = previous?.entries?.find((e) => e.url === entry.url)
  if (!old) return 0
  if (previous.snapshotAt === today && old.rank === entry.rank) return old.rankDelta
  return old.rank - entry.rank
}

async function fetchOpenBoard(previous) {
  const html = await fetchText(OPEN_SOURCE_URL, { timeoutMs: 45000 })
  const flight = [...html.matchAll(/self\.__next_f\.push\(\[1,("(?:[^"\\]|\\.)*")\]\)/g)]
    .map((m) => JSON.parse(m[1]))
    .join('')
  const marker = '"initialModels":'
  const at = flight.indexOf(marker)
  if (at < 0) throw new Error('未找到 initialModels')
  const models = parseArrayAt(flight, at + marker.length)

  // 同一模型有多个推理档位时只保留最高分，与「智能指数」榜的口径一致。
  const best = new Map()
  for (const m of models) {
    if (m.isOpenWeights !== true || m.deprecated || !Number.isFinite(m.intelligenceIndex)) continue
    const slug = m.release?.slug
    if (!slug) throw new Error(`${m.name} 缺少 release.slug`)
    if (!best.has(slug) || m.intelligenceIndex > best.get(slug).intelligenceIndex) best.set(slug, m)
  }
  if (best.size < 5) throw new Error(`开放权重模型只有 ${best.size} 个，页面结构可能已变化`)

  const today = shanghaiDate()
  const entries = [...best.entries()]
    .sort(([, a], [, b]) => b.intelligenceIndex - a.intelligenceIndex)
    .map(([slug, m], i) => {
      const orgRaw = String(m.modelCreatorName ?? '').trim()
      const orgSlug = AA_ORG_SLUG[orgRaw.toLowerCase()] ?? orgRaw.toLowerCase()
      const { primary, detail } = splitName(m.shortName || m.name)
      const entry = {
        rank: i + 1,
        name: primary,
        detail,
        org: ORG_DISPLAY[orgSlug] ?? orgRaw,
        orgSlug,
        score: Math.round(m.intelligenceIndex * 10000) / 10000,
        rankDelta: 0,
        url: `https://artificialanalysis.ai/models/${slug}`,
      }
      entry.rankDelta = openRankDelta(entry, previous, today)
      return entry
    })

  return {
    key: OPEN_KEY,
    nameCN: '开源模型能力排行榜',
    description: '开放权重模型 · Artificial Analysis Intelligence Index 综合智能评分（越高越好）',
    unit: 'index',
    higherIsBetter: true,
    sourceUrl: OPEN_SOURCE_URL,
    snapshotAt: today,
    entries,
  }
}

async function main() {
  let current = null
  try {
    current = await readJson(MODELS_PATH)
  } catch {
    warn('读取当前 models.json 失败，将以新数据覆盖。')
  }

  const boards = []
  for (const kind of KINDS) {
    boards.push(await fetchBoard(kind))
    log(`已抓取 ${kind}：${boards[boards.length - 1].entries.length} 条`)
  }

  const previousOpen = current?.boards?.find((b) => b.key === OPEN_KEY)
  try {
    boards.push(await fetchOpenBoard(previousOpen))
    log(`已抓取 ${OPEN_KEY}：${boards[boards.length - 1].entries.length} 条`)
  } catch (err) {
    warn(`开源模型榜抓取失败，${previousOpen ? '沿用上一次数据' : '本次不显示该榜'}：${err?.message || err}`)
    if (previousOpen) boards.push(previousOpen)
  }

  const snap = boards[0].snapshotAt ?? new Date().toISOString()
  const next = {
    updatedAt: shanghaiStamp(),
    dataAsOf: shanghaiDate(),
    source: 'Artificial Analysis',
    snapshotAt: snap,
    boards,
    sources: [
      { name: 'Artificial Analysis — Models', url: 'https://artificialanalysis.ai/leaderboards/models' },
      { name: 'Artificial Analysis — Coding Agents', url: 'https://artificialanalysis.ai/agents/coding-agents' },
      { name: 'Artificial Analysis — Image Leaderboard', url: 'https://artificialanalysis.ai/image/leaderboard/text-to-image' },
      { name: 'Artificial Analysis — Video Leaderboard', url: 'https://artificialanalysis.ai/video/leaderboard/image-to-video' },
    ],
  }

  // 内容与快照相同 → 不动文件，避免每日空提交。
  if (current && JSON.stringify(current.boards) === JSON.stringify(next.boards)) {
    log('模型榜数据与当前文件一致，未改动。')
    return 0
  }

  await writeJsonAtomic(MODELS_PATH, next)
  log(
    `模型榜更新完成（快照 ${snap}）：${boards
      .map((b) => `${b.nameCN} ${b.entries.length} 条`)
      .join(' · ')}`,
  )
  return 0
}

main()
  .then((code) => process.exit(code ?? 0))
  .catch((err) => {
    console.error('[models][error]', err?.message || err)
    process.exit(1)
  })
