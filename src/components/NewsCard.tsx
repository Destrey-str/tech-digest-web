import type { NewsItem, NewsRegion } from '../types'

interface NewsCardProps {
  item: NewsItem
  index: number
}

const REGION_LABEL: Record<NewsRegion, string> = {
  cn: '国内',
  intl: '国外',
  tech: '科技',
  iot: '物联网',
}

const REGION_CLASS: Record<NewsRegion, string> = {
  cn: 'bg-[rgba(52,211,153,0.12)] text-[var(--color-mint)]',
  intl: 'bg-[rgba(167,139,250,0.14)] text-[#c4b5fd]',
  tech: 'bg-[rgba(251,113,133,0.12)] text-[var(--color-rose)]',
  iot: 'bg-[rgba(56,189,248,0.14)] text-[#7dd3fc]',
}

const CHANNEL_CLASS =
  'bg-[rgba(94,234,212,0.12)] text-[#5eead4] border border-[rgba(94,234,212,0.22)]'

export function NewsCard({ item, index }: NewsCardProps) {
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      className="card-glow fade-in group flex flex-col rounded-3xl bg-[var(--color-panel)] p-5"
      style={{ animationDelay: `${Math.min(index, 8) * 30}ms` }}
    >
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-[var(--color-ink-faint)]">
        <span className={`rounded-full px-2.5 py-1 font-medium ${REGION_CLASS[item.region]}`}>
          {REGION_LABEL[item.region]}
        </span>
        {item.channel ? (
          <span className={`rounded-full px-2.5 py-1 font-medium ${CHANNEL_CLASS}`}>{item.channel}</span>
        ) : null}
        <span className="rounded-full bg-[rgba(251,113,133,0.08)] px-2.5 py-1 font-medium text-[var(--color-rose)]">
          {item.source}
        </span>
        <span className="font-mono">{item.date}</span>
      </div>
      <h3 className="mb-2 text-base font-semibold leading-snug tracking-tight text-white group-hover:text-[var(--color-accent)] sm:text-lg">
        {item.title}
      </h3>
      <p className="mb-4 flex-1 text-sm leading-relaxed text-[var(--color-ink-muted)]">{item.summary}</p>
      <div className="mt-auto text-xs text-[var(--color-ink-faint)] opacity-80 transition group-hover:text-[var(--color-accent)] group-hover:opacity-100">
        阅读原文 →
      </div>
    </a>
  )
}
