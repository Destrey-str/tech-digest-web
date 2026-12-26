import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import modelsData from '../data/models.json'

interface ModelEntry {
  rank: number
  id: string
  name: string
  provider: string
  openWeights: boolean
  aaScore: number
  releaseDate: string
  priceIn: number | null
  priceOut: number | null
  context: number | null
  costPerTask?: number | null
  timePerTask?: number | null
  ttft?: number | null
  url?: string
}

interface BenchmarkModel {
  rank: number
  name: string
  provider: string
  openWeights: boolean
  score: number
}

interface BenchmarkBoard {
  name: string
  nameCN: string
  description?: string
  lowerIsBetter?: boolean
  modelCount: number
  models: BenchmarkModel[]
}

interface HighlightValue {
  name: string
  provider: string
  score?: number
  note?: string
}

interface ModelsData {
  updatedAt: string
  dataAsOf: string
  source?: string
  totalModels: number
  totalScores: number
  sources?: { name: string; url: string }[]
  highlights: {
    bestClosed: { name: string; provider: string; score: number }
    bestOpen: { name: string; provider: string; score: number }
    bestValue: HighlightValue
    gapNote: string
  }
  allModels: ModelEntry[]
  benchmarks: BenchmarkBoard[]
  openLeaderboard?: any
}

const data = modelsData as ModelsData

type FilterMode = 'all' | 'closed' | 'open'

interface ModelsProps {
  /** Embedded mode hides the standalone header/nav when rendered inside Home tab */
  embedded?: boolean
}

export default function Models({ embedded = false }: ModelsProps) {
  const [filter, setFilter] = useState<FilterMode>('all')
  const [activeBoard, setActiveBoard] = useState(0)
  const [searchQuery, setSearchQuery] = useState('')

  const filteredModels = useMemo(() => {
    let list = data.allModels
    if (filter === 'closed') list = list.filter((m) => !m.openWeights)
    if (filter === 'open') list = list.filter((m) => m.openWeights)
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase()
      list = list.filter(
        (m) =>
          m.name.toLowerCase().includes(q) ||
          m.provider.toLowerCase().includes(q),
      )
    }
    return list
  }, [filter, searchQuery])

  const board = data.benchmarks[activeBoard]

  return (
    <div className="min-h-screen bg-canvas text-ink">
      {/* Nav bar — hidden when embedded as a tab in Home */}
      {!embedded && (
        <header className="sticky top-0 z-40 border-b border-line bg-[rgba(11,15,22,0.78)] backdrop-blur-xl">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
            <div className="flex items-center gap-3">
              <Link
                to="/"
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent-soft text-base"
              >
                🔥
              </Link>
              <Link to="/" className="text-lg font-semibold text-white hover:text-accent">
                热榜速览
              </Link>
            </div>
            <nav className="flex items-center gap-2">
              <Link
                to="/"
                className="rounded-full px-3 py-1.5 text-sm text-ink-muted hover:bg-panel hover:text-ink"
              >
                首页
              </Link>
              <span className="rounded-full bg-accent/20 px-3 py-1.5 text-sm text-accent ring-1 ring-accent/40">
                模型排行榜
              </span>
            </nav>
          </div>
        </header>
      )}
      <main className={`mx-auto max-w-6xl ${embedded ? '' : 'pb-20 pt-6'} px-4 sm:px-6 lg:px-8`}>
        {/* Hero */}
        <section className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight">
            🧠 模型排行榜
          </h1>
          <p className="mt-2 text-ink-muted">
            开源与闭源大模型综合评分对比 · 数据截至{' '}
            <span className="font-mono text-accent">{data.dataAsOf}</span> ·{' '}
            {data.totalModels} 个模型 / {data.totalScores} 条独立评测
          </p>
        </section>

        {/* Highlights cards */}
        <section className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <HighlightCard
            label="闭源最强"
            name={data.highlights.bestClosed.name}
            provider={data.highlights.bestClosed.provider}
            score={data.highlights.bestClosed.score}
            color="accent"
          />
          <HighlightCard
            label="开源最强"
            name={data.highlights.bestOpen.name}
            provider={data.highlights.bestOpen.provider}
            score={data.highlights.bestOpen.score}
            color="mint"
          />
          <HighlightCard
            label="最高性价比"
            name={data.highlights.bestValue.name}
            provider={data.highlights.bestValue.provider}
            score={
              data.highlights.bestValue.score ??
              data.allModels.find((m) => m.name === data.highlights.bestValue.name)?.aaScore ??
              0
            }
            color="ember"
          />
        </section>

        <p className="mb-6 text-sm text-ink-faint">
          📊 {data.highlights.gapNote}
        </p>

        {/* Benchmark tabs */}
        <section className="mb-8">
          <h2 className="mb-3 text-xl font-semibold">分榜对比</h2>
          <div className="mb-4 flex flex-wrap gap-2">
            {data.benchmarks.map((b, i) => (
              <button
                key={b.name}
                onClick={() => setActiveBoard(i)}
                className={`rounded-full px-3 py-1 text-sm transition-colors ${
                  activeBoard === i
                    ? 'bg-accent/20 text-accent ring-1 ring-accent/40'
                    : 'bg-panel text-ink-muted hover:bg-panel-hover'
                }`}
              >
                {b.nameCN}
              </button>
            ))}
          </div>
          {board && <BenchmarkChart board={board} filter={filter} />}
        </section>

        {/* Open-source dedicated leaderboard */}
        {data.openLeaderboard && (
          <OpenLeaderboardSection board={data.openLeaderboard} />
        )}

        {/* Full ranking table */}
        <section>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <h2 className="text-xl font-semibold">综合排名（AA 智力指数）</h2>
            <div className="flex gap-1 rounded-lg bg-panel p-1">
              {(['all', 'closed', 'open'] as FilterMode[]).map((m) => (
                <button
                  key={m}
                  onClick={() => setFilter(m)}
                  className={`rounded-md px-3 py-1 text-xs transition-colors ${
                    filter === m
                      ? 'bg-accent/20 text-accent'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {m === 'all' ? '全部' : m === 'closed' ? '闭源' : '开源'}
                </button>
              ))}
            </div>
            <input
              type="text"
              placeholder="搜索模型..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="rounded-lg border border-line bg-panel px-3 py-1.5 text-sm text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none"
            />
          </div>
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-panel text-left text-ink-muted">
                  <th className="px-3 py-2">#</th>
                  <th className="px-3 py-2">模型</th>
                  <th className="px-3 py-2">厂商</th>
                  <th className="px-3 py-2">类型</th>
                  <th className="px-3 py-2 text-right">AA 指数</th>
                  <th className="hidden px-3 py-2 text-right sm:table-cell">
                    价格 ($/M)
                  </th>
                  <th className="hidden px-3 py-2 text-right md:table-cell">
                    上下文
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredModels.map((m) => (
                  <tr
                    key={m.id}
                    className="border-b border-line/50 transition-colors hover:bg-panel-hover"
                  >
                    <td className="px-3 py-2 font-mono text-ink-faint">
                      {m.rank}
                    </td>
                    <td className="px-3 py-2 font-medium">{m.name}</td>
                    <td className="px-3 py-2 text-ink-muted">
                      {m.provider}
                    </td>
                    <td className="px-3 py-2">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-xs ${
                          m.openWeights
                            ? 'bg-mint/15 text-mint'
                            : 'bg-accent/15 text-accent'
                        }`}
                      >
                        {m.openWeights ? '开源' : '闭源'}
                      </span>
                    </td>
                    <td className="px-3 py-2 text-right font-mono font-semibold">
                      {m.aaScore.toFixed(1)}
                    </td>
                    <td className="hidden px-3 py-2 text-right font-mono text-ink-muted sm:table-cell">
                      {m.priceIn != null
                        ? `$${m.priceIn} → $${m.priceOut ?? '?'}`
                        : '—'}
                    </td>
                    <td className="hidden px-3 py-2 text-right font-mono text-ink-muted md:table-cell">
                      {m.context
                        ? `${Math.round(m.context / 1000)}K`
                        : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filteredModels.length === 0 && (
            <p className="mt-4 text-center text-ink-faint">
              没有匹配的模型
            </p>
          )}
        </section>

        {/* Sources */}
        <section className="mt-10 border-t border-line pt-6">
          <h3 className="mb-2 text-sm font-medium text-ink-muted">数据来源</h3>
          <div className="flex flex-wrap gap-3 text-xs text-ink-faint">
            {(data.sources ?? [
              { name: 'Artificial Analysis', url: 'https://artificialanalysis.ai/leaderboards/models' },
            ]).map((s) => (
              <a
                key={s.url}
                href={s.url}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-accent underline"
              >
                {s.name}
              </a>
            ))}
          </div>
          <p className="mt-2 text-xs text-ink-faint">
            更新时间：{data.updatedAt}
          </p>
        </section>
      </main>
    </div>
  )
}

function HighlightCard({
  label,
  name,
  provider,
  score,
  color,
}: {
  label: string
  name: string
  provider: string
  score: number
  color: 'accent' | 'mint' | 'ember'
}) {
  const colorMap = {
    accent: 'ring-accent/30 text-accent',
    mint: 'ring-mint/30 text-mint',
    ember: 'ring-ember/30 text-ember',
  }
  return (
    <div
      className={`rounded-xl border border-line bg-panel p-4 ring-1 ${colorMap[color]}`}
    >
      <div className="text-xs uppercase tracking-wide text-ink-muted">
        {label}
      </div>
      <div className="mt-1 text-lg font-bold">{name}</div>
      <div className="text-xs text-ink-faint">{provider}</div>
      <div className="mt-2 font-mono text-2xl font-bold">{score.toFixed(1)}</div>
    </div>
  )
}

function formatScore(score: number) {
  return Number.isInteger(score) ? String(score) : score.toFixed(1)
}

function BenchmarkChart({
  board,
  filter,
}: {
  board: BenchmarkBoard
  filter: FilterMode
}) {
  let models = board.models
  if (filter === 'closed') models = models.filter((m) => !m.openWeights)
  if (filter === 'open') models = models.filter((m) => m.openWeights)

  const visible = models.slice(0, 20)
  if (visible.length === 0) {
    return (
      <div className="rounded-xl border border-line p-6 text-center text-ink-faint">
        该榜单暂无此类型模型
      </div>
    )
  }

  const maxScore = Math.max(...visible.map((m) => m.score))
  const lowerIsBetter = board.lowerIsBetter ?? false
  const unit = lowerIsBetter ? '（数值越低越好）' : ''

  return (
    <div className="rounded-xl border border-line bg-panel/40 p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-ink">
            {board.nameCN} <span className="font-normal text-ink-faint">{unit}</span>
          </p>
          {board.description ? (
            <p className="mt-0.5 text-xs text-ink-muted">{board.description}</p>
          ) : null}
        </div>
        <p className="text-xs text-ink-faint">
          显示前 {visible.length} 名 · 横向滑动查看全部
        </p>
      </div>

      <div className="overflow-x-auto pb-2">
        <div className="flex min-w-max items-end gap-3 sm:gap-4">
          {visible.map((m) => {
            const pct = maxScore > 0 ? (m.score / maxScore) * 100 : 0
            // Vertical bars: keep a visible minimum so small values are still comparable.
            const heightPct = Math.max(pct, 8)
            return (
              <div
                key={`${board.name}-${m.name}`}
                className="group flex w-20 shrink-0 flex-col items-center sm:w-24"
                title={`${m.name} · #${m.rank} · ${formatScore(m.score)}`}
              >
                <div className="mb-2 text-center">
                  <div className="font-mono text-sm font-bold text-ink">
                    {formatScore(m.score)}
                  </div>
                  <div className="mt-1 text-[11px] leading-tight text-ink-faint">
                    #{m.rank} · {m.openWeights ? '开源' : '闭源'}
                  </div>
                </div>

                <div className="flex h-52 w-full items-end justify-center sm:h-64">
                  <div
                    className={`w-12 rounded-t-lg transition-transform duration-200 group-hover:scale-[1.02] sm:w-14 ${
                      m.openWeights
                        ? 'bg-mint shadow-[0_0_18px_rgba(52,211,153,0.35)]'
                        : 'bg-accent shadow-[0_0_18px_rgba(125,211,252,0.35)]'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                </div>

                <div className="mt-3 w-full border-t border-line pt-2 text-center">
                  <div className="line-clamp-2 min-h-8 text-xs font-medium leading-snug text-ink">
                    {m.name}
                  </div>
                  <div className="mt-1 truncate text-[11px] text-ink-faint">
                    {m.provider}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

interface OpenModel {
  rank: number
  name: string
  provider: string
  blIndex: number
  priceM: number
  speed: number | null
}

function OpenLeaderboardSection({ board }: { board: any }) {
  if (!board) return null
  const models: OpenModel[] = board.models || []
  const maxIdx = Math.max(...models.map((m) => m.blIndex))

  return (
    <section className="mb-10 rounded-xl border border-mint/20 bg-panel/50 p-5">
      <div className="mb-1 flex items-center gap-2">
        <h2 className="text-xl font-bold text-mint">🔓 开源模型专榜</h2>
        <span className="rounded-full bg-mint/15 px-2 py-0.5 text-xs text-mint">
          {board.totalTracked}+ 模型追踪
        </span>
      </div>
      <p className="mb-4 text-sm text-ink-muted">{board.subtitle}</p>

      {/* Highlights */}
      <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {board.highlights && (
          <>
            <div className="rounded-lg bg-mint/10 p-3 text-xs">
              <span className="font-semibold text-mint">🏆 综合最强</span>
              <p className="mt-1 text-ink-muted">{board.highlights.topPick}</p>
            </div>
            <div className="rounded-lg bg-ember/10 p-3 text-xs">
              <span className="font-semibold text-ember">💰 最低价格</span>
              <p className="mt-1 text-ink-muted">{board.highlights.bestValue}</p>
            </div>
            <div className="rounded-lg bg-accent/10 p-3 text-xs">
              <span className="font-semibold text-accent">⚡ 最快推理</span>
              <p className="mt-1 text-ink-muted">{board.highlights.fastest}</p>
            </div>
          </>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-line">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line bg-panel text-left text-ink-muted">
              <th className="px-3 py-2">#</th>
              <th className="px-3 py-2">模型</th>
              <th className="px-3 py-2">厂商</th>
              <th className="px-3 py-2 text-right">Index</th>
              <th className="px-3 py-2 text-right">$/M</th>
              <th className="hidden px-3 py-2 text-right sm:table-cell">tok/s</th>
              <th className="hidden w-1/4 px-3 py-2 sm:table-cell"></th>
            </tr>
          </thead>
          <tbody>
            {models.map((m) => {
              const pct = maxIdx > 0 ? (m.blIndex / maxIdx) * 100 : 0
              return (
                <tr
                  key={m.name}
                  className="border-b border-line/50 hover:bg-panel-hover"
                >
                  <td className="px-3 py-2 font-mono text-ink-faint">{m.rank}</td>
                  <td className="px-3 py-2 font-medium">{m.name}</td>
                  <td className="px-3 py-2 text-ink-muted">{m.provider}</td>
                  <td className="px-3 py-2 text-right font-mono font-semibold text-mint">
                    {m.blIndex.toFixed(1)}
                  </td>
                  <td className="px-3 py-2 text-right font-mono text-ink-muted">
                    ${m.priceM.toFixed(3)}
                  </td>
                  <td className="hidden px-3 py-2 text-right font-mono text-ink-muted sm:table-cell">
                    {m.speed ?? '—'}
                  </td>
                  <td className="hidden px-3 py-2 sm:table-cell">
                    <div className="h-2 rounded-full bg-line">
                      <div
                        className="h-2 rounded-full bg-mint"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex items-center justify-between text-xs text-ink-faint">
        <span>数据截至 {board.dataAsOf} · 来源：{board.source?.name}</span>
        {board.highlights?.note && (
          <span className="italic">{board.highlights.note}</span>
        )}
      </div>
      {board.source && (
        <a
          href={board.source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-block text-xs text-accent underline hover:text-ink"
        >
          查看完整榜单 →
        </a>
      )}
    </section>
  )
}