import { Link } from 'react-router-dom'
import type { RepoItem } from '../types'
import { formatDelta, formatStars, langColor } from '../lib/format'
import { repoPath } from '../lib/repos'

interface RepoCardProps {
  repo: RepoItem
  index: number
}

export function RepoCard({ repo, index }: RepoCardProps) {
  const [owner, name] = repo.name.split('/')
  const periodLabel = repo.period === 'week' ? '近一周' : '近一个月'

  return (
    <article
      className="card-glow fade-in group relative flex flex-col rounded-3xl bg-[var(--color-panel)] p-5"
      style={{ animationDelay: `${Math.min(index, 8) * 30}ms` }}
    >
      <Link
        to={repoPath(repo)}
        className="absolute inset-0 z-0 rounded-3xl"
        aria-label={`查看 ${repo.name} 详情`}
      />

      <div className="relative z-10 mb-3 flex items-start justify-between gap-3 pointer-events-none">
        <div className="min-w-0">
          <div className="truncate text-xs text-[var(--color-ink-faint)]">{owner}/</div>
          <h3 className="truncate text-lg font-semibold tracking-tight text-white group-hover:text-[var(--color-accent)]">
            {name}
          </h3>
          {repo.channel ? (
            <span className="mt-1.5 inline-flex rounded-full border border-[rgba(94,234,212,0.22)] bg-[rgba(94,234,212,0.12)] px-2 py-0.5 text-[10px] font-medium text-[#5eead4]">
              {repo.channel}
            </span>
          ) : null}
        </div>
        <span className="shrink-0 rounded-full bg-[rgba(251,191,36,0.12)] px-2.5 py-1 text-xs font-medium text-[var(--color-ember)]">
          {periodLabel}
        </span>
      </div>

      <p className="relative z-10 mb-5 line-clamp-2 flex-1 text-sm leading-relaxed text-[var(--color-ink-muted)] pointer-events-none">
        {repo.summary}
      </p>

      <div className="relative z-10 mt-auto flex flex-wrap items-center gap-3 text-xs text-[var(--color-ink-muted)]">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-line)] bg-[rgba(255,255,255,0.02)] px-2.5 py-1 pointer-events-none">
          <span className="lang-dot" style={{ background: langColor(repo.language) }} />
          {repo.language}
        </span>
        <span className="inline-flex items-center gap-1 font-mono pointer-events-none">
          <svg className="h-3.5 w-3.5 text-[var(--color-ember)]" viewBox="0 0 16 16" fill="currentColor">
            <path d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.75.75 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z" />
          </svg>
          {formatStars(repo.stars)}
        </span>
        <span className="inline-flex items-center gap-1 font-mono text-[var(--color-mint)] pointer-events-none">
          ↑ {formatDelta(repo.delta, repo.period)}
        </span>
        <a
          href={repo.url}
          target="_blank"
          rel="noopener noreferrer"
          className="ml-auto text-[var(--color-ink-faint)] opacity-0 transition group-hover:opacity-100 hover:text-[var(--color-accent)]"
          onClick={(e) => e.stopPropagation()}
        >
          GitHub →
        </a>
      </div>
    </article>
  )
}
