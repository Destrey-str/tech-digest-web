import type { WangbaXinxicha } from '../types'

function fmtPlay(n?: number) {
  if (n == null) return null
  return n >= 10000 ? `${(n / 10000).toFixed(1)} 万播放` : `${n} 播放`
}

export function WangbaBlock({ column }: { column: WangbaXinxicha }) {
  return (
    <div className="mt-6 rounded-3xl border border-[rgba(251,113,133,0.22)] bg-[rgba(251,113,133,0.05)] p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-base font-semibold tracking-tight text-white">
          📺 {column.title}
        </h3>
        <a
          href={column.spaceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs text-[var(--color-ink-faint)] hover:text-[var(--color-accent)]"
        >
          Bilibili · @{column.uploader} · 更新于 {column.updatedAt} →
        </a>
      </div>
      {column.note ? <p className="mb-3 text-xs text-[var(--color-ink-faint)]">{column.note}</p> : null}
      <ul className="divide-y divide-[var(--color-line)]">
        {column.items.map((v) => (
          <li key={v.id} className="py-2.5">
            <a href={v.url} target="_blank" rel="noopener noreferrer" className="group block">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-ink-faint)]">
                <span className="font-mono">{v.publishedAt ?? v.date}</span>
                {v.duration ? <span>⏱ {v.duration}</span> : null}
                {fmtPlay(v.play) ? <span>▶ {fmtPlay(v.play)}</span> : null}
                <span className="font-mono opacity-70">{v.bvid}</span>
              </div>
              <p className="mt-1 text-sm font-medium text-white group-hover:text-[var(--color-accent)]">{v.title}</p>
              <p className="mt-0.5 text-xs leading-relaxed text-[var(--color-ink-muted)]">{v.gist}</p>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
