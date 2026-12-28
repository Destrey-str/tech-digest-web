import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { createPortal } from 'react-dom'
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
/* Chart geometry                                                      */
/* ------------------------------------------------------------------ */

const CHART_COUNT = 24
const LOGO_SIZE = 18
const BAR_MAX_H = 300
/** Space reserved above the tallest bar for its score. */
const SCORE_H = 28
/** Longest label before it is truncated (full name is in the tooltip). */
const LABEL_MAX_W = 208
/** Horizontal / vertical room a LABEL_MAX_W label needs once rotated -38°. */
const LABEL_GUTTER = 148
const LABEL_AREA_H = 182
const TOOLTIP_W = 248

function formatScore(score: number, unit: string): string {
  if (unit === 'usd') return `$${score.toFixed(2)}`
  if (unit === 'ratio') return score.toFixed(2)
  if (Number.isInteger(score)) return String(score)
  return score.toFixed(1)
}

/** Chart labels only: "(Max, Default Fallback)" → "(Max)", so the model name keeps its room. */
function shortDetail(detail: string): string {
  return detail.replace(/,\s*Default Fallback/i, '')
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

      <main className={`mx-auto max-w-7xl ${embedded ? '' : 'pb-20 pt-6'} px-4 sm:px-6 lg:px-8`}>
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
          <div className="overflow-x-auto">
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
/* Bar chart                                                           */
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
  const [tip, setTip] = useState<{ entry: BoardEntry; rect: DOMRect } | null>(null)

  if (!board || entries.length === 0) {
    return (
      <div className="rounded-xl border border-line p-6 text-center text-ink-faint">
        该榜单暂无数据
      </div>
    )
  }

  const maxScore = Math.max(...entries.map((e) => e.score))

  return (
    <div className="aa-chart-wrap relative rounded-2xl border border-zinc-800/50 bg-gradient-to-b from-zinc-950 to-zinc-900 p-4 shadow-2xl sm:p-6">
      <div className="overflow-x-auto">
        {/* Left padding leaves room for the first labels, which hang down-left */}
        <div className="relative min-w-[960px] pr-2" style={{ paddingLeft: LABEL_GUTTER }}>
          <div className="flex">
            {entries.map((e) => {
              const barH = maxScore > 0 ? (e.score / maxScore) * BAR_MAX_H : 0
              const color = orgColor(e.orgSlug)
              const isHovered = tip?.entry === e
              return (
                <a
                  key={`${e.rank}-${e.name}`}
                  href={e.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${displayName(e)}，${e.org}，${formatScore(e.score, board.unit)}`}
                  className="relative block shrink-0 transition-opacity duration-150"
                  style={{ width: `${100 / CHART_COUNT}%`, opacity: tip && !isHovered ? 0.45 : 1 }}
                  onMouseEnter={(ev) => {
                    const bar = ev.currentTarget.querySelector('[data-bar]')
                    if (bar) setTip({ entry: e, rect: bar.getBoundingClientRect() })
                  }}
                  onMouseLeave={() => setTip(null)}
                >
                  {/* Plot area: score sits directly on top of the bar */}
                  <div
                    className="flex flex-col items-center justify-end border-b border-zinc-700"
                    style={{ height: BAR_MAX_H + SCORE_H }}
                  >
                    <span className="mb-1.5 text-xs font-bold leading-none tabular-nums text-zinc-100">
                      {formatScore(e.score, board.unit)}
                    </span>
                    <div
                      data-bar
                      className="w-[68%] rounded-t-md"
                      style={{
                        height: barH,
                        background: `linear-gradient(180deg, ${color} 0%, ${color}cc 100%)`,
                        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.25)',
                      }}
                    />
                  </div>

                  {/* Icon + label area */}
                  <div className="relative" style={{ height: LABEL_AREA_H }}>
                    <div className="flex justify-center pt-2">
                      <OrgBadge slug={e.orgSlug} org={e.org} size={LOGO_SIZE} />
                    </div>
                    {/* Pivot on the top-right corner so text hangs away from the icon and bar */}
                    <div
                      className="absolute right-1/2 text-right"
                      style={{
                        top: LOGO_SIZE + 14,
                        width: LABEL_MAX_W,
                        transformOrigin: 'top right',
                        transform: 'rotate(-38deg)',
                      }}
                    >
                      <div className="flex justify-end gap-1 whitespace-nowrap text-[11px] leading-[13px]">
                        <span className="min-w-0 truncate font-semibold text-zinc-200">{e.name}</span>
                        {e.detail && <span className="shrink-0 text-zinc-400">{shortDetail(e.detail)}</span>}
                      </div>
                      <div className="truncate text-[9px] leading-[11px] text-zinc-500">
                        #{e.rank} · {e.org}
                      </div>
                    </div>
                  </div>
                </a>
              )
            })}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2.5">
        {Array.from(new Map(entries.map((e) => [e.orgSlug, e.org])).entries()).map(([slug, label]) => (
          <div key={slug} className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-400">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: orgColor(slug) }} />
            <OrgBadge slug={slug} org={label} size={12} />
            <span>{label}</span>
          </div>
        ))}
      </div>

      {tip && <ChartTooltip entry={tip.entry} rect={tip.rect} unit={board.unit} />}
    </div>
  )
}

/** Rendered in <body> so the chart's scroll container can't clip it; kept inside the viewport. */
function ChartTooltip({ entry, rect, unit }: { entry: BoardEntry; rect: DOMRect; unit: string }) {
  const half = TOOLTIP_W / 2
  const center = rect.left + rect.width / 2
  const left = Math.min(Math.max(center, half + 8), window.innerWidth - half - 8)
  const above = rect.top > 190

  return createPortal(
    <div
      role="tooltip"
      className="pointer-events-none fixed z-50 rounded-xl border border-zinc-700/60 bg-zinc-900/95 p-3.5 shadow-2xl backdrop-blur-xl"
      style={{
        width: TOOLTIP_W,
        left,
        top: above ? rect.top - 28 : rect.top + 12,
        transform: above ? 'translate(-50%, -100%)' : 'translateX(-50%)',
      }}
    >
      <div className="mb-2 flex items-center justify-between border-b border-zinc-700/50 pb-2">
        <span className="text-xs font-semibold text-zinc-500">#{entry.rank}</span>
        <span className="text-lg font-bold leading-none" style={{ color: orgColor(entry.orgSlug) }}>
          {formatScore(entry.score, unit)}
        </span>
      </div>
      <div className="mb-1 text-sm font-semibold leading-snug text-zinc-100">{displayName(entry)}</div>
      <div className="text-xs text-zinc-400">{entry.org}</div>
    </div>,
    document.body,
  )
}
