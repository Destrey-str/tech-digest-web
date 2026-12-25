import type { ColumnItem } from '../types'

interface ColumnItemCardProps {
  item: ColumnItem
  index: number
  accent?: 'ember' | 'violet'
}

export function ColumnItemCard({ item, index, accent = 'ember' }: ColumnItemCardProps) {
  const callout =
    accent === 'violet'
      ? 'border-[rgba(167,139,250,0.25)] bg-[rgba(167,139,250,0.10)] text-[#ddd6fe]'
      : 'border-[rgba(251,191,36,0.25)] bg-[rgba(251,191,36,0.10)] text-[#fde68a]'
  const badge =
    accent === 'violet'
      ? 'bg-[rgba(167,139,250,0.16)] text-[#c4b5fd]'
      : 'bg-[rgba(251,191,36,0.14)] text-[var(--color-ember)]'

  return (
    <article
      className="card-glow fade-in flex flex-col rounded-[28px] bg-[var(--color-panel)] p-5 sm:p-6"
      style={{ animationDelay: `${Math.min(index, 8) * 35}ms` }}
    >
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-[var(--color-ink-faint)]">
        <span className={`rounded-full px-2.5 py-1 font-medium ${badge}`}>#{index + 1}</span>
        {item.channel ? (
          <span className="rounded-full border border-[rgba(94,234,212,0.22)] bg-[rgba(94,234,212,0.12)] px-2.5 py-1 font-medium text-[#5eead4]">
            {item.channel}
          </span>
        ) : null}
        <span className="rounded-full bg-[rgba(148,163,184,0.10)] px-2.5 py-1">{item.source}</span>
        <span className="font-mono">{item.date}</span>
      </div>

      <h3 className="mb-3 text-lg font-semibold leading-snug tracking-tight text-white sm:text-xl">
        {item.headline}
      </h3>

      <div className={`mb-4 rounded-2xl border px-4 py-3 text-sm leading-relaxed ${callout}`}>
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.12em] opacity-80">信息差 / 角度</p>
        <p>{item.gapAngle}</p>
      </div>

      <div className="mb-3 space-y-2 text-sm leading-relaxed text-[var(--color-ink-muted)]">
        <p>
          <span className="font-medium text-[var(--color-ink)]">发生了什么 · </span>
          {item.whatHappened}
        </p>
        <p>
          <span className="font-medium text-[var(--color-ink)]">为什么在意 · </span>
          {item.whyCare}
        </p>
      </div>

      <div className="mt-auto space-y-3 border-t border-[var(--color-line)] pt-4">
        <p className="rounded-xl bg-[rgba(11,15,22,0.45)] px-3 py-2 text-xs leading-relaxed text-[var(--color-ink-muted)]">
          <span className="font-medium text-[var(--color-accent)]">口播一句 · </span>
          {item.scriptBeat}
        </p>
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex text-xs font-medium text-[var(--color-accent)] transition hover:opacity-80"
        >
          查看来源 / 原文 →
        </a>
      </div>
    </article>
  )
}
