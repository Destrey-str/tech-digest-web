import { useMemo, useState } from 'react'
import digest from '../data/digest.json'
import type { DigestData, NewsRegion, TabKey } from '../types'
import { Header } from '../components/Header'
import { Section } from '../components/Section'
import { RepoCard } from '../components/RepoCard'
import { NewsCard } from '../components/NewsCard'
import { ColumnStudio } from '../components/ColumnStudio'
import ModelsContent from './Models'
import { WeeklyBrief } from '../components/WeeklyBrief'

const data = digest as DigestData

function matchesQuery(text: string, query: string) {
  if (!query.trim()) return true
  return text.toLowerCase().includes(query.trim().toLowerCase())
}

function newsRegionForTab(tab: TabKey): NewsRegion | null {
  if (tab === 'news-cn') return 'cn'
  if (tab === 'news-intl') return 'intl'
  if (tab === 'news-tech') return 'tech'
  if (tab === 'news-iot') return 'iot'
  return null
}

export default function Home() {
  const [tab, setTab] = useState<TabKey>('all')
  const [query, setQuery] = useState('')

  const weekly = useMemo(
    () =>
      data.weekly.filter((r) =>
        matchesQuery(`${r.name} ${r.summary} ${r.language} ${r.channel ?? ''} ${r.detail?.summary ?? ''}`, query),
      ),
    [query],
  )

  const monthly = useMemo(
    () =>
      data.monthly.filter((r) =>
        matchesQuery(`${r.name} ${r.summary} ${r.language} ${r.channel ?? ''} ${r.detail?.summary ?? ''}`, query),
      ),
    [query],
  )

  const news = useMemo(() => {
    const region = newsRegionForTab(tab)
    return data.news.filter((n) => {
      if (region && n.region !== region) return false
      return matchesQuery(`${n.title} ${n.summary} ${n.source} ${n.channel ?? ''}`, query)
    })
  }, [query, tab])

  const newsCn = useMemo(() => news.filter((n) => n.region === 'cn'), [news])
  const newsIntl = useMemo(() => news.filter((n) => n.region === 'intl'), [news])
  const newsTech = useMemo(() => news.filter((n) => n.region === 'tech'), [news])
  const newsIot = useMemo(() => news.filter((n) => n.region === 'iot'), [news])

  const infoGap = data.columns.infoGap
  const aiWeekly = data.columns.aiWeekly

  const infoGapFiltered = useMemo(() => {
    if (!query.trim()) return infoGap
    const items = infoGap.items.filter((it) =>
      matchesQuery(
        `${it.headline} ${it.gapAngle} ${it.whatHappened} ${it.whyCare} ${it.scriptBeat} ${it.channel ?? ''} ${infoGap.fullScript}`,
        query,
      ),
    )
    return { ...infoGap, items }
  }, [query, infoGap])

  const aiWeeklyFiltered = useMemo(() => {
    if (!query.trim()) return aiWeekly
    const items = aiWeekly.items.filter((it) =>
      matchesQuery(
        `${it.headline} ${it.gapAngle} ${it.whatHappened} ${it.whyCare} ${it.scriptBeat} ${it.channel ?? ''} ${aiWeekly.fullScript}`,
        query,
      ),
    )
    return { ...aiWeekly, items }
  }, [query, aiWeekly])

  const isStudioTab = tab === 'info-gap' || tab === 'ai-weekly'
  const showWeek = tab === 'all' || tab === 'week'
  const showMonth = tab === 'all' || tab === 'month'
  const showNewsCn = tab === 'all' || tab === 'news-cn'
  const showNewsIntl = tab === 'all' || tab === 'news-intl'
  const showNewsTech = tab === 'all' || tab === 'news-tech'
  const showNewsIot = tab === 'all' || tab === 'news-iot'
  const anyNewsTab =
    tab === 'news-cn' || tab === 'news-intl' || tab === 'news-tech' || tab === 'news-iot'

  const empty =
    !isStudioTab &&
    (showWeek ? weekly.length === 0 : true) &&
    (showMonth ? monthly.length === 0 : true) &&
    (showNewsCn || showNewsIntl || showNewsTech || showNewsIot || anyNewsTab
      ? (showNewsCn ? newsCn.length === 0 : true) &&
        (showNewsIntl ? newsIntl.length === 0 : true) &&
        (showNewsTech ? newsTech.length === 0 : true) &&
        (showNewsIot ? newsIot.length === 0 : true)
      : true)

  const studioEmpty =
    (tab === 'info-gap' && infoGapFiltered.items.length === 0) ||
    (tab === 'ai-weekly' && aiWeeklyFiltered.items.length === 0)

  return (
    <div className="min-h-screen">
      <Header
        updatedAt={data.updatedAt}
        query={query}
        onQueryChange={setQuery}
        tab={tab}
        onTabChange={setTab}
      />

      {tab === 'models' ? (
        <ModelsContent embedded />
      ) : (
        <main className="mx-auto max-w-6xl space-y-12 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
          {tab === 'all' && !query.trim() && data.weeklyBrief?.items.length ? (
            <WeeklyBrief brief={data.weeklyBrief} />
          ) : null}
          {!isStudioTab ? (
            <div className="rounded-[28px] border border-[var(--color-line)] bg-[rgba(18,24,38,0.55)] px-5 py-5 sm:px-7 sm:py-6">
              <p className="text-sm leading-relaxed text-[var(--color-ink-muted)] sm:text-base">
                精选 GitHub 热榜、国内前沿热点、国外热点、科技资讯与物联网动态（含 YouTube / Bilibili / RSS / V2EX 等渠道汇入，卡片带渠道标签）；另有抖音向栏目「信息差」「AI 速览」（含完整口播脚本）。点击仓库卡片可阅读中文项目说明。
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <button
                  type="button"
                  onClick={() => setTab('info-gap')}
                  className="rounded-2xl border border-[rgba(251,191,36,0.22)] bg-[rgba(251,191,36,0.08)] px-4 py-3 text-left transition hover:bg-[rgba(251,191,36,0.14)]"
                >
                  <p className="text-sm font-semibold text-[#fde68a]">信息差 →</p>
                  <p className="mt-1 text-xs text-[var(--color-ink-muted)]">国内热点 · 一日一更 · 含口播稿</p>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('ai-weekly')}
                  className="rounded-2xl border border-[rgba(167,139,250,0.22)] bg-[rgba(167,139,250,0.08)] px-4 py-3 text-left transition hover:bg-[rgba(167,139,250,0.14)]"
                >
                  <p className="text-sm font-semibold text-[#ddd6fe]">AI 速览 →</p>
                  <p className="mt-1 text-xs text-[var(--color-ink-muted)]">一周 AI 大事 · 一周一更 · 含口播稿</p>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('news-iot')}
                  className="rounded-2xl border border-[rgba(56,189,248,0.22)] bg-[rgba(56,189,248,0.08)] px-4 py-3 text-left transition hover:bg-[rgba(56,189,248,0.14)] sm:col-span-2 lg:col-span-1"
                >
                  <p className="text-sm font-semibold text-[#7dd3fc]">物联网 →</p>
                  <p className="mt-1 text-xs text-[var(--color-ink-muted)]">软件与平台 · MQTT · Matter · 边缘</p>
                </button>
              </div>
            </div>
          ) : null}

          {empty || studioEmpty ? (
            <div className="rounded-3xl border border-dashed border-[var(--color-line)] px-6 py-16 text-center text-[var(--color-ink-muted)]">
              没有匹配「{query}」的结果，试试其他关键词。
            </div>
          ) : null}

          {tab === 'info-gap' && infoGapFiltered.items.length > 0 ? (
            <ColumnStudio kind="info-gap" column={infoGapFiltered} />
          ) : null}

          {tab === 'ai-weekly' && aiWeeklyFiltered.items.length > 0 ? (
            <ColumnStudio kind="ai-weekly" column={aiWeeklyFiltered} />
          ) : null}

          {showWeek ? (
            <Section title="近一周" subtitle={`基于 GitHub 周趋势精选 · ${weekly.length} 个仓库`}>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {weekly.map((repo, i) => (
                  <RepoCard key={`w-${repo.id}`} repo={repo} index={i} />
                ))}
              </div>
            </Section>
          ) : null}

          {showMonth ? (
            <Section title="近一个月" subtitle={`基于 GitHub 月趋势精选 · ${monthly.length} 个仓库`}>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {monthly.map((repo, i) => (
                  <RepoCard key={`m-${repo.id}-${repo.delta}`} repo={repo} index={i} />
                ))}
              </div>
            </Section>
          ) : null}

          {showNewsCn && (tab !== 'all' || newsCn.length > 0) ? (
            <Section id="news-cn" title="国内前沿热点" subtitle={`${newsCn.length} 条 · 政策 / 产业 / 科研`}>
              <div className="grid gap-4 sm:grid-cols-2">
                {newsCn.map((item, i) => (
                  <NewsCard key={item.id} item={item} index={i} />
                ))}
              </div>
            </Section>
          ) : null}

          {showNewsIntl && (tab !== 'all' || newsIntl.length > 0) ? (
            <Section id="news-intl" title="国外热点新闻" subtitle={`${newsIntl.length} 条 · 国际时政与经贸`}>
              <div className="grid gap-4 sm:grid-cols-2">
                {newsIntl.map((item, i) => (
                  <NewsCard key={item.id} item={item} index={i} />
                ))}
              </div>
            </Section>
          ) : null}

          {showNewsTech && (tab !== 'all' || newsTech.length > 0) ? (
            <Section id="news-tech" title="科技资讯" subtitle={`${newsTech.length} 条精选动态`}>
              <div className="grid gap-4 sm:grid-cols-2">
                {newsTech.map((item, i) => (
                  <NewsCard key={item.id} item={item} index={i} />
                ))}
              </div>
            </Section>
          ) : null}

          {showNewsIot && (tab !== 'all' || newsIot.length > 0) ? (
            <Section
              id="news-iot"
              title="物联网"
              subtitle={`${newsIot.length} 条 · 软件与平台`}
            >
              <div className="grid gap-4 sm:grid-cols-2">
                {newsIot.map((item, i) => (
                  <NewsCard key={item.id} item={item} index={i} />
                ))}
              </div>
            </Section>
          ) : null}
        </main>
      )}

      <footer className="border-t border-[var(--color-line)] py-8 text-center text-xs text-[var(--color-ink-faint)]">
        热榜速览 · 数据来自 <code className="font-mono text-[var(--color-ink-muted)]">src/data/digest.json</code>
      </footer>
    </div>
  )
}
