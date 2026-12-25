import type { AiWeeklyColumn, InfoGapColumn } from '../types'
import { ColumnItemCard } from './ColumnItemCard'
import { ScriptBlock } from './ScriptBlock'

type ColumnStudioProps =
  | { kind: 'info-gap'; column: InfoGapColumn }
  | { kind: 'ai-weekly'; column: AiWeeklyColumn }

export function ColumnStudio(props: ColumnStudioProps) {
  const { column, kind } = props
  const accent = kind === 'ai-weekly' ? 'violet' : 'ember'
  const weekLabel = kind === 'ai-weekly' ? `本周起始 ${column.weekOf}` : null
  const heroGradient =
    kind === 'ai-weekly'
      ? 'from-[rgba(167,139,250,0.18)] via-[rgba(18,24,38,0.4)] to-transparent'
      : 'from-[rgba(251,191,36,0.16)] via-[rgba(18,24,38,0.4)] to-transparent'
  const chip =
    kind === 'ai-weekly'
      ? 'bg-[rgba(167,139,250,0.16)] text-[#ddd6fe]'
      : 'bg-[rgba(251,191,36,0.14)] text-[#fde68a]'

  return (
    <div className="space-y-8">
      <div
        className={`relative overflow-hidden rounded-[28px] border border-[var(--color-line)] bg-gradient-to-br ${heroGradient} px-5 py-6 sm:px-8 sm:py-8`}
      >
        <div className="relative z-10 max-w-3xl">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${chip}`}>内容工作室</span>
            <span className="rounded-full bg-[rgba(18,24,38,0.65)] px-3 py-1 text-xs text-[var(--color-ink-muted)]">
              {column.subtitle}
            </span>
            {weekLabel ? (
              <span className="rounded-full bg-[rgba(18,24,38,0.65)] px-3 py-1 font-mono text-xs text-[var(--color-ink-muted)]">
                {weekLabel}
              </span>
            ) : null}
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">{column.title}</h2>
          <p className="mt-2 text-sm text-[var(--color-ink-muted)] sm:text-base">
            编辑向栏目：每条含信息差角度、为何在意，以及可直接拍摄的口播脚本。更新于{' '}
            <span className="font-mono text-[var(--color-accent)]">{column.updatedAt}</span>
            · 共 {column.items.length} 条
          </p>
        </div>
        <div
          className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full opacity-40 blur-3xl"
          style={{
            background:
              kind === 'ai-weekly' ? 'rgba(167,139,250,0.55)' : 'rgba(251,191,36,0.45)',
          }}
        />
      </div>

      <ScriptBlock
        title={kind === 'ai-weekly' ? '本周完整口播稿' : '今日完整口播稿'}
        script={column.fullScript}
        accent={accent}
      />

      <div>
        <div className="mb-5">
          <h3 className="text-xl font-semibold tracking-tight text-white">条目拆解</h3>
          <p className="mt-1 text-sm text-[var(--color-ink-muted)]">
            可单条拍短视频，也可按口播稿串联成片
          </p>
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          {column.items.map((item, i) => (
            <ColumnItemCard key={item.id} item={item} index={i} accent={accent} />
          ))}
        </div>
      </div>
    </div>
  )
}
