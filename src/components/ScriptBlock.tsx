import { useState } from 'react'

interface ScriptBlockProps {
  title?: string
  script: string
  accent?: 'ember' | 'violet'
}

export function ScriptBlock({ title = '口播脚本', script, accent = 'ember' }: ScriptBlockProps) {
  const [copied, setCopied] = useState(false)
  const accentClass =
    accent === 'violet'
      ? 'border-[rgba(167,139,250,0.28)] bg-[rgba(167,139,250,0.08)]'
      : 'border-[rgba(251,191,36,0.28)] bg-[rgba(251,191,36,0.08)]'
  const btnClass =
    accent === 'violet'
      ? 'bg-[rgba(167,139,250,0.18)] text-[#ddd6fe] hover:bg-[rgba(167,139,250,0.28)]'
      : 'bg-[rgba(251,191,36,0.18)] text-[#fde68a] hover:bg-[rgba(251,191,36,0.28)]'

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(script)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className={`rounded-[24px] border ${accentClass} p-5 sm:p-6`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-[var(--color-ink-faint)]">
            Douyin-ready
          </p>
          <h3 className="mt-1 text-lg font-semibold tracking-tight text-white">{title}</h3>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className={`rounded-full px-4 py-2 text-sm font-medium transition ${btnClass}`}
        >
          {copied ? '已复制 ✓' : '一键复制全文'}
        </button>
      </div>
      <pre className="max-h-[28rem] overflow-auto whitespace-pre-wrap break-words rounded-2xl border border-[var(--color-line)] bg-[rgba(11,15,22,0.55)] p-4 font-sans text-sm leading-relaxed text-[var(--color-ink)] sm:text-[15px]">
        {script}
      </pre>
      <p className="mt-3 text-xs text-[var(--color-ink-faint)]">可直接用于口播拍摄 · 建议按小节拆条或一次成片</p>
    </div>
  )
}
