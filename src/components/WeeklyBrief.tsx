import type { WeeklyBrief as WB } from '../types'

const chip =
  'rounded-full border border-[var(--color-line)] px-2 py-0.5 text-[11px] text-[var(--color-ink-muted)]'

export function WeeklyBrief({ brief }: { brief: WB }) {
  return (
    <section
      id="weekly-brief"
      className="rounded-[28px] border border-[rgba(52,211,153,0.28)] bg-[rgba(52,211,153,0.06)] px-5 py-6 sm:px-7"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-2xl font-semibold text-[#a7f3d0]">{brief.title || '每周必知'}</h2>
        <p className="text-xs text-[var(--color-ink-muted)]">
          {brief.weekOf} · {brief.items.length} 件事，看完不掉队
        </p>
      </div>
      <ol className="mt-5 space-y-4">
        {brief.items.map((it, i) => (
          <li key={it.id} className="rounded-2xl border border-[var(--color-line)] bg-[rgba(18,24,38,0.55)] px-4 py-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-sm text-[#6ee7b7]">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="text-base font-semibold">{it.title}</h3>
            </div>
            <dl className="mt-2 space-y-1 text-sm leading-relaxed text-[var(--color-ink-muted)]">
              <div><dt className="inline font-medium text-[var(--color-ink)]">发生了什么：</dt><dd className="inline">{it.whatHappened}</dd></div>
              <div><dt className="inline font-medium text-[var(--color-ink)]">为什么重要：</dt><dd className="inline">{it.whyMatters}</dd></div>
              <div><dt className="inline font-medium text-[var(--color-ink)]">跟你有什么关系：</dt><dd className="inline">{it.forYou}</dd></div>
            </dl>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              {it.channel ? <span className={chip}>{it.channel}</span> : null}
              <a href={it.url} target="_blank" rel="noreferrer" className="text-[#7dd3fc] hover:underline">
                {it.source} · {it.date} ↗
              </a>
            </div>
          </li>
        ))}
      </ol>
      {brief.deepDive?.length ? (
        <div className="mt-6">
          <h3 className="text-lg font-semibold text-[#a7f3d0]">本周值得深入</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {brief.deepDive.map((d) => (
              <li key={d.id} className="flex flex-wrap items-center gap-2">
                {d.channel ? <span className={chip}>{d.channel}</span> : null}
                <a href={d.url} target="_blank" rel="noreferrer" className="font-medium text-[#7dd3fc] hover:underline">{d.title}</a>
                <span className="text-[var(--color-ink-muted)]">— {d.why}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  )
}
