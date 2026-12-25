export function formatStars(n: number): string {
  if (n >= 10000) {
    const v = n / 10000
    return `${v >= 10 ? v.toFixed(0) : v.toFixed(1).replace(/\.0$/, '')}万`
  }
  if (n >= 1000) {
    return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`
  }
  return String(n)
}

export function formatDelta(n: number, period: 'week' | 'month'): string {
  const label = period === 'week' ? '周' : '月'
  return `+${formatStars(n)}/${label}`
}

const LANG_COLORS: Record<string, string> = {
  JavaScript: '#f1e05a',
  TypeScript: '#3178c6',
  Python: '#3572A5',
  HTML: '#e34c26',
  Shell: '#89e051',
  Swift: '#f05138',
  Rust: '#dea584',
}

export function langColor(lang: string): string {
  return LANG_COLORS[lang] ?? '#94a3b8'
}
