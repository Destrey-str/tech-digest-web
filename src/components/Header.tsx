import { Link } from 'react-router-dom'
import type { TabKey } from '../types'

const TABS: { key: TabKey; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'week', label: '近一周' },
  { key: 'month', label: '近一个月' },
  { key: 'news-cn', label: '国内热点' },
  { key: 'news-intl', label: '国外热点' },
  { key: 'news-tech', label: '科技资讯' },
  { key: 'news-iot', label: '物联网' },
  { key: 'info-gap', label: '信息差' },
  { key: 'ai-weekly', label: 'AI 速览' },
  { key: 'models', label: '模型排行' },
]

interface HeaderProps {
  updatedAt: string
  query: string
  onQueryChange: (v: string) => void
  tab: TabKey
  onTabChange: (t: TabKey) => void
  compact?: boolean
}

export function Header({
  updatedAt,
  query,
  onQueryChange,
  tab,
  onTabChange,
  compact = false,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[var(--color-line)] bg-[rgba(11,15,22,0.78)] backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <Link
                to="/"
                className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--color-accent-soft)] text-lg shadow-[inset_0_0_0_1px_rgba(125,211,252,0.28)]"
                aria-label="返回首页"
              >
                🔥
              </Link>
              <div>
                <Link to="/" className="block">
                  <h1 className="text-xl font-semibold tracking-tight text-white sm:text-2xl">热榜速览</h1>
                </Link>
                <p className="mt-0.5 text-xs text-[var(--color-ink-muted)] sm:text-sm">
                  更新于 <span className="font-mono text-[var(--color-accent)]">{updatedAt}</span>
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/models"
              className="hidden whitespace-nowrap rounded-full border border-[var(--color-line)] px-4 py-2 text-sm font-medium text-[var(--color-mint,#34d399)] transition hover:bg-[rgba(52,211,153,0.1)] hover:border-[rgba(52,211,153,0.4)] sm:inline-block"
            >
              🧠 模型排行榜
            </Link>
            {!compact ? (
              <label className="relative block w-full sm:max-w-xs">
                <span className="sr-only">搜索</span>
              <svg
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-ink-faint)]"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="M20 20l-3.5-3.5" />
              </svg>
              <input
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                placeholder="搜索仓库、资讯或栏目…"
                className="w-full rounded-2xl border border-[var(--color-line)] bg-[var(--color-panel)] py-2.5 pl-10 pr-3 text-sm text-[var(--color-ink)] outline-none transition placeholder:text-[var(--color-ink-faint)] focus:border-[rgba(125,211,252,0.45)] focus:shadow-[0_0_0_3px_rgba(125,211,252,0.12)]"
              />
            </label>
            ) : null}
          </div>
        </div>

        {!compact ? (
          <nav className="scrollbar-thin -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" aria-label="分类">
            {TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => onTabChange(t.key)}
                className={`whitespace-nowrap rounded-full px-4 py-2 text-sm font-medium transition ${
                  tab === t.key
                    ? 'pill-active'
                    : 'bg-[rgba(18,24,38,0.7)] text-[var(--color-ink-muted)] hover:bg-[var(--color-panel-hover)] hover:text-[var(--color-ink)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </nav>
        ) : null}
      </div>
    </header>
  )
}
