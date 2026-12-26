import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import modelsData from '../data/models.json'

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

interface BoardEntry {
  rank: number
  name: string
  detail: string | null
  org: string
  orgSlug: string
  score: number
  rankDelta: number
  url: string
}

interface Board {
  key: string
  nameCN: string
  description: string
  unit: string
  higherIsBetter: boolean
  sourceUrl: string
  snapshotAt: string | null
  entries: BoardEntry[]
}

interface ModelsData {
  updatedAt: string
  dataAsOf: string
  source: string
  snapshotAt: string | null
  boards: Board[]
  sources: { name: string; url: string }[]
}

const data = modelsData as ModelsData

/* ------------------------------------------------------------------ */
/* Org colors — same palette Trendkiln uses for AA bars                */
/* ------------------------------------------------------------------ */

const ORG_COLORS: Record<string, string> = {
  anthropic: '#D4A27F',
  openai: '#10A37F',
  google: '#4285F4',
  meta: '#0668E1',
  minimax: '#F59E0B',
  moonshot: '#A5B4FC',
  deepseek: '#4D6BFE',
  alibaba: '#FF6A00',
  zhipu: '#3B82F6',
  mistral: '#F54E00',
  xai: '#A1A1AA',
  tencent: '#60A5FA',
  amazon: '#34D399',
  github: '#D4D4D8',
  microsoft: '#00A4EF',
  nvidia: '#76B900',
  bytedance: '#3C8CFF',
  klingai: '#A3E635',
  kling: '#A3E635',
  pixverse: '#A5B4FC',
  blackforestlabs: '#A78BFA',
  cognition: '#93C5FD',
  sandai: '#FDE68A',
  videorebirth: '#A5B4FC',
  pruna: '#BEF264',
  fal: '#F97316',
  reflection: '#C4B5FD',
  sublinear: '#F472B6',
  'thinking machines': '#D4D4D8',
}

/** Two-letter monogram for the fallback badge when no logo asset exists. */
function orgInitials(org: string): string {
  const words = org.replace(/[^a-zA-Z ]/g, ' ').trim().split(/\s+/).filter(Boolean)
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase()
  const w = words[0] ?? '?'
  return w.slice(0, 2).toUpperCase()
}

function orgColor(slug: string): string {
  return ORG_COLORS[slug.toLowerCase()] ?? '#71717A'
}

/** Map org slug → logo file under public/logos (Simple Icons, CC0). */
const LOGO_FILES: Record<string, string> = {
  anthropic: 'anthropic.svg',
  openai: 'openai.svg',
  google: 'google.svg',
  meta: 'meta.svg',
  deepseek: 'deepseek.svg',
  alibaba: 'alibaba.svg',
  'alibaba-ath': 'alibaba.svg',
  mistral: 'mistralai.svg',
  xai: 'xai.svg',
  amazon: 'amazon.svg',
  nvidia: 'nvidia.svg',
  github: 'github.svg',
  microsoft: 'microsoft.svg',
  bytedance: 'bytedance.svg',
  tencent: 'tencentqq.svg',
}

function logoUrl(slug: string): string | null {
  const file = LOGO_FILES[slug.toLowerCase()]
  if (!file) return null
  const base = import.meta.env.BASE_URL || './'
  return `${base}logos/${file}`
}

/* ------------------------------------------------------------------ */
/* Chart geometry (mirrors Trendkiln's aa-chart-svg: 960×380)         */
/* ------------------------------------------------------------------ */

// Widened canvas (1280×560) with horizontal labels directly under each bar,
// so every score/icon/name maps to exactly one column. Height = 280 × score/max.
const CHART_W = 1280
const CHART_H = 560
const BASELINE_Y = 360
const BAR_MAX_H = 280
const CHART_COUNT = 24

function formatScore(score: number, unit: string): string {
  if (unit === 'usd') return `$${score.toFixed(2)}`
  if (unit === 'ratio') return score.toFixed(2)
  if (Number.isInteger(score)) return String(score)
  return score.toFixed(1)
}

function displayName(e: BoardEntry): string {
  return e.detail ? `${e.name} ${e.detail}` : e.name
}

/* ------------------------------------------------------------------ */
/* Main page                                                           */
/* ------------------------------------------------------------------ */

interface ModelsProps {
  /** Embedded mode hides the standalone header/nav when rendered inside Home tab */
  embedded?: boolean
}

export default function Models({ embedded = false }: ModelsProps) {
  const [activeKey, setActiveKey] = useState(data.boards[0]?.key ?? 'intelligence')
  const [search, setSearch] = useState('')

  const board = useMemo(
    () => data.boards.find((b) => b.key === activeKey) ?? data.boards[0],
    [activeKey],
  )

  const filtered = useMemo(() => {
    let list = board?.entries ?? []
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      list = list.filter(
        (e) => displayName(e).toLowerCase().includes(q) || e.org.toLowerCase().includes(q),
      )
    }
    return list
  }, [board, search])

  const chartEntries = filtered.slice(0, CHART_COUNT)

  const higher = board?.higherIsBetter ?? true

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {!embedded && (
        <header className="sticky top-0 z-40 border-b border-line bg-[rgba(11,15,22,0.78)] backdrop-blur-xl">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <Link to="/" className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-base">
                🔥
              </Link>
              <Link to="/" className="text-lg font-semibold text-white hover:text-accent">
                热榜速览
              </Link>
            </div>
            <nav className="flex items-center gap-2">
              <Link to="/" className="rounded-full px-3 py-1.5 text-sm text-ink-muted hover:bg-panel hover:text-ink">
                首页
              </Link>
              <span className="rounded-full bg-accent/20 px-3 py-1.5 text-sm text-accent ring-1 ring-accent/40">
                模型能力榜
              </span>
            </nav>
          </div>
        </header>
      )}

      <main className={`mx-auto max-w-6xl ${embedded ? '' : 'pb-20 pt-6'} px-4 sm:px-6 lg:px-8`}>
        {/* Hero — Trendkiln style */}
        <section>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-50 sm:text-3xl">
            模型能力榜
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-zinc-500">
            来自 Artificial Analysis 公开榜快照 · {higher ? '越高越好' : '越低越好'}
            {board?.snapshotAt ? ` · 快照 ${board.snapshotAt.slice(0, 10)}` : ''}
          </p>
        </section>

        {/* Kind tabs */}
        <div className="mt-5 flex flex-wrap gap-1 rounded-2xl border border-line bg-panel p-1 sm:gap-2" role="tablist">
          {data.boards.map((b) => (
            <button
              key={b.key}
              role="tab"
              aria-selected={b.key === activeKey}
              onClick={() => {
                setActiveKey(b.key)
                setSearch('')
              }}
              className={`rounded-xl px-3 py-1.5 text-sm transition-colors sm:px-4 ${
                b.key === activeKey
                  ? 'bg-violet-500/25 text-violet-100 ring-1 ring-violet-400/50'
                  : 'text-ink-muted hover:bg-panel-hover hover:text-ink'
              }`}
            >
              {b.nameCN}
            </button>
          ))}
        </div>

        {/* Chart + hint */}
        <p className="mt-3 text-xs text-ink-faint">点击柱或标签打开 Artificial Analysis 来源页</p>

        <section className="mt-3">
          <AaBarChart board={board} entries={chartEntries} />
        </section>

        {/* Search */}
        <div className="mt-4 flex items-center gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜索模型或厂商…"
            className="w-full max-w-md rounded-lg border border-line bg-panel px-3 py-2 text-sm placeholder:text-ink-faint focus:border-accent focus:outline-none"
          />
          <p className="text-xs text-ink-faint">
            {board?.description} · 显示 {filtered.length} / {board?.entries.length ?? 0} 个
          </p>
        </div>

        {/* Detail table */}
        <section className="mt-4">
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-panel text-left text-ink-muted">
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">变化</th>
                  <th className="px-3 py-2">模型</th>
                  <th className="px-3 py-2">厂商</th>
                  <th className="px-3 py-2 text-right">分数</th>
                  <th className="px-3 py-2 text-right">来源</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((e) => (
                  <tr key={`${e.rank}-${e.name}`} className="border-b border-line/50 hover:bg-panel-hover">
                    <td className="px-3 py-2 font-mono text-ink-faint">{e.rank}</td>
                    <td className="px-3 py-2 font-mono text-xs text-ink-faint">
                      {e.rankDelta > 0 ? `↑${e.rankDelta}` : e.rankDelta < 0 ? `↓${-e.rankDelta}` : '—'}
                    </td>
                    <td className="px-3 py-2 font-medium">
                      {e.name}{' '}
                      {e.detail && <span className="text-ink-faint">{e.detail}</span>}
                    </td>
                    <td className="px-3 py-2">
                      <OrgBadge slug={e.orgSlug} org={e.org} size={16} className="mr-1.5 align-middle" />
                      {e.org}
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-semibold">
                      {formatScore(e.score, board?.unit ?? '')}
                    </td>
                    <td className="px-3 py-2 text-right">
                      <a
                        href={e.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-accent underline hover:text-ink"
                      >
                        查看
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && (
            <p className="mt-4 text-center text-ink-faint">没有匹配的模型</p>
          )}
        </section>

        {/* Sources */}
        <section className="mt-10 border-t border-line pt-6">
          <h3 className="mb-2 text-sm font-medium text-ink-muted">数据来源</h3>
          <div className="flex flex-wrap gap-3 text-xs text-ink-faint">
            {(data.sources ?? []).map((s) => (
              <a
                key={s.url}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-accent"
              >
                {s.name}
              </a>
            ))}
          </div>
          <p className="mt-2 text-xs text-ink-faint">更新时间：{data.updatedAt}</p>
        </section>
      </main>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* SVG bar chart — geometry mirrors Trendkiln's aa-chart-svg          */
/* ------------------------------------------------------------------ */

/** Small org badge for HTML contexts (table / legend): real logo or monogram fallback. */
function OrgBadge({
  slug,
  org,
  size = 16,
  className = '',
}: {
  slug: string
  org: string
  size?: number
  className?: string
}) {
  const url = logoUrl(slug)
  if (url) {
    return (
      <img
        src={url}
        alt=""
        width={size}
        height={size}
        className={className}
        style={{ objectFit: 'contain' }}
      />
    )
  }
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full font-bold text-white ${className}`}
      style={{
        width: size,
        height: size,
        background: orgColor(slug),
        fontSize: Math.max(8, size * 0.5),
      }}
    >
      {orgInitials(org)}
    </span>
  )
}

function AaBarChart({
  board,
  entries,
}: {
  board: Board | undefined
  entries: BoardEntry[]
}) {
  const [tip, setTip] = useState<{ entry: BoardEntry; left: number; top: number } | null>(null)

  if (!board || entries.length === 0) {
    return (
      <div className="rounded-xl border border-line p-6 text-center text-ink-faint">
        该榜单暂无数据
      </div>
    )
  }

  // Direct proportion: height = 280 × score/max.
  const maxScore = Math.max(...entries.map((e) => e.score))
  const step = (CHART_W - 96) / CHART_COUNT
  const barW = 30
  const logoSize = 24
  const dimmed = tip !== null

  return (
    <div className="aa-chart-wrap relative rounded-xl border border-line bg-[#0a0a0b] p-2 sm:p-4">
      <div className="overflow-x-auto">
        <svg
          className="block h-auto w-full min-w-[860px]"
          viewBox={`0 0 ${CHART_W} ${CHART_H}`}
          width="100%"
          height={CHART_H}
          preserveAspectRatio="xMidYMid meet"
          role="img"
          aria-label={`${board.nameCN} 柱状图`}
        >
          <line x1={48} x2={CHART_W - 48} y1={BASELINE_Y} y2={BASELINE_Y} stroke="#3f3f46e6" strokeWidth={1} />

          {entries.map((e, i) => {
            const centerX = 48 + step * (i + 0.5)
            const h = maxScore > 0 ? (e.score / maxScore) * BAR_MAX_H : 0
            const barY = BASELINE_Y - h
            const color = orgColor(e.orgSlug)
            const isHovered = tip?.entry === e
            const url = logoUrl(e.orgSlug)
            // Alternate rows so long names never collide.
            const rowOffset = i % 2 === 0 ? 0 : 44
            return (
              <g key={`${e.rank}-${e.name}`}>
                <a
                  className="aa-bar-link"
                  href={e.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  onMouseEnter={(ev) => {
                    const wrap = ev.currentTarget.closest('.aa-chart-wrap') as HTMLElement | null
                    const rect = wrap?.getBoundingClientRect()
                    setTip({
                      entry: e,
                      left: Math.min(Math.max(ev.clientX - (rect?.left ?? 0) - 130, 8), 620),
                      top: 8,
                    })
                  }}
                  onMouseLeave={() => setTip(null)}
                >
                  <rect x={centerX - step / 2} y={28} width={step} height={BASELINE_Y - 28} fill="transparent" />
                  <rect
                    x={centerX - barW / 2}
                    y={barY}
                    width={barW}
                    height={h}
                    rx={5}
                    fill={color}
                    opacity={isHovered ? 1 : dimmed ? 0.35 : 0.92}
                    style={{ transition: 'opacity .15s ease, filter .15s ease' }}
                  />
                  <text
                    x={centerX}
                    y={barY - 10}
                    textAnchor="middle"
                    fill="#f4f4f5"
                    fontSize={16}
                    fontWeight={700}
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {formatScore(e.score, board.unit)}
                  </text>

                  {/* Icon directly under the bar — clearly lit on dark background */}
                  {url ? (
                    <image
                      href={url}
                      x={centerX - logoSize / 2}
                      y={BASELINE_Y + 12}
                      width={logoSize}
                      height={logoSize}
                      preserveAspectRatio="xMidYMid meet"
                      style={{ pointerEvents: 'none' }}
                    />
                  ) : (
                    <g transform={`translate(${centerX}, ${BASELINE_Y + 24})`}>
                      <circle r={12} fill={color} opacity={0.9} />
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        fill="#fafafa"
                        fontSize={10}
                        fontWeight={700}
                        pointerEvents="none"
                      >
                        {orgInitials(e.org)}
                      </text>
                    </g>
                  )}

                  {/* Horizontal name under the icon, alternating rows */}
                  <text
                    x={centerX}
                    y={BASELINE_Y + 64 + rowOffset}
                    textAnchor="middle"
                    fill="#e4e4e7"
                    fontSize={15}
                    fontWeight={600}
                  >
                    {e.name}
                  </text>
                  {e.detail && (
                    <text
                      x={centerX}
                      y={BASELINE_Y + 86 + rowOffset}
                      textAnchor="middle"
                      fill="#a1a1aa"
                      fontSize={13}
                    >
                      {e.detail}
                    </text>
                  )}
                  <text
                    x={centerX}
                    y={BASELINE_Y + 108 + rowOffset}
                    textAnchor="middle"
                    fill="#71717a"
                    fontSize={12}
                  >
                    #{e.rank} · {e.org}
                  </text>
                </a>
              </g>
            )
          })}
        </svg>
      </div>

      {/* Legend: swatch + real logo + name */}
      <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1.5 text-[11px] text-zinc-400" aria-label="厂商图例">
        {Array.from(new Map(entries.map((e) => [e.orgSlug, e.org])).entries()).map(([slug, label]) => (
          <li key={slug} className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: orgColor(slug) }} />
            <OrgBadge slug={slug} org={label} size={12} />
            <span>{label}</span>
          </li>
        ))}
      </ul>

      {/* Hover tooltip */}
      {tip && (
        <div
          className="pointer-events-none absolute z-30 max-w-[260px] rounded-xl border border-zinc-700 bg-zinc-900/95 p-3 shadow-xl backdrop-blur-md"
          style={{ left: tip.left, top: tip.top }}
          role="tooltip"
        >
          <div className="flex items-start gap-2">
            <OrgBadge slug={tip.entry.orgSlug} org={tip.entry.org} size={20} className="mt-0.5 shrink-0" />
            <div className="min-w-0">
              <div className="text-[13px] font-semibold leading-snug text-zinc-100">
                {displayName(tip.entry)}
              </div>
              <div className="mt-0.5 text-[11px] text-zinc-400">{tip.entry.org}</div>
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-zinc-700/80 pt-2">
            <span className="text-[11px] font-medium text-zinc-500">#{tip.entry.rank}</span>
            <span className="text-sm font-semibold text-violet-300">
              {formatScore(tip.entry.score, board.unit)}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}
