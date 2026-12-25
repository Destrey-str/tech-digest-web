import { Link, useParams } from 'react-router-dom'
import digest from '../data/digest.json'
import type { DigestData } from '../types'
import { Header } from '../components/Header'
import { formatStars, langColor } from '../lib/format'
import { findRepoByOwnerName } from '../lib/repos'

const data = digest as DigestData

function Paragraphs({ text }: { text: string }) {
  return (
    <div className="space-y-4 text-[15px] leading-relaxed text-[var(--color-ink-muted)] sm:text-base">
      {text.split(/\n\n+/).map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  )
}

export default function RepoDetail() {
  const { owner = '', name = '' } = useParams<{ owner: string; name: string }>()
  const repo = findRepoByOwnerName(data, decodeURIComponent(owner), decodeURIComponent(name))

  if (!repo) {
    return (
      <div className="min-h-screen">
        <Header updatedAt={data.updatedAt} query="" onQueryChange={() => {}} tab="all" onTabChange={() => {}} compact />
        <main className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
          <h2 className="text-2xl font-semibold text-white">未找到该项目</h2>
          <p className="mt-3 text-[var(--color-ink-muted)]">没有匹配的仓库详情，可能链接有误或数据已更新。</p>
          <Link to="/" className="mt-8 inline-flex rounded-full bg-[var(--color-accent-soft)] px-5 py-2.5 text-sm font-medium text-[var(--color-accent)] shadow-[inset_0_0_0_1px_rgba(125,211,252,0.28)]">
            ← 返回首页
          </Link>
        </main>
      </div>
    )
  }

  const [ownerName, repoName] = repo.name.split('/')
  const d = repo.detail

  return (
    <div className="min-h-screen">
      <Header updatedAt={data.updatedAt} query="" onQueryChange={() => {}} tab="all" onTabChange={() => {}} compact />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:py-10">
        <div className="mb-6 flex flex-wrap items-center gap-3 text-sm">
          <Link to="/" className="inline-flex items-center gap-1 rounded-full border border-[var(--color-line)] bg-[rgba(18,24,38,0.7)] px-3.5 py-1.5 text-[var(--color-ink-muted)] transition hover:border-[rgba(125,211,252,0.35)] hover:text-[var(--color-accent)]">
            ← 返回热榜
          </Link>
          <span className="text-[var(--color-ink-faint)]">/</span>
          <span className="font-mono text-[var(--color-ink-faint)]">{repo.name}</span>
        </div>

        <article className="fade-in rounded-[28px] border border-[var(--color-line)] bg-[rgba(18,24,38,0.72)] p-6 sm:p-8">
          <header className="border-b border-[var(--color-line)] pb-6">
            <p className="text-sm text-[var(--color-ink-faint)]">{ownerName}/</p>
            <h1 className="mt-1 text-3xl font-semibold tracking-tight text-white sm:text-4xl">{repoName}</h1>
            <p className="mt-3 text-base leading-relaxed text-[var(--color-ink-muted)] sm:text-lg">{d.summary}</p>
            <div className="mt-5 flex flex-wrap items-center gap-3 text-sm">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-line)] px-3 py-1 text-[var(--color-ink-muted)]">
                <span className="lang-dot" style={{ background: langColor(repo.language) }} />
                {repo.language}
              </span>
              <span className="font-mono text-[var(--color-ember)]">★ {formatStars(repo.stars)}</span>
              <span className="rounded-full bg-[rgba(251,191,36,0.12)] px-2.5 py-1 text-xs font-medium text-[var(--color-ember)]">
                {repo.period === 'week' ? '近一周热榜' : '近一个月热榜'}
              </span>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href={repo.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-2xl bg-[var(--color-accent)] px-5 py-2.5 text-sm font-semibold text-[#0b0f16] shadow-[0_8px_24px_rgba(125,211,252,0.25)] transition hover:brightness-110">
                <svg className="h-4 w-4" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
                  <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
                </svg>
                打开 GitHub
              </a>
              <Link to="/" className="inline-flex items-center rounded-2xl border border-[var(--color-line)] px-5 py-2.5 text-sm font-medium text-[var(--color-ink-muted)] transition hover:border-[rgba(125,211,252,0.35)] hover:text-white">
                返回列表
              </Link>
            </div>
          </header>

          <section className="doc-section border-b border-[var(--color-line)] py-7">
            <h2 className="doc-h2">项目简介</h2>
            <Paragraphs text={d.about} />
          </section>

          <section className="doc-section border-b border-[var(--color-line)] py-7">
            <h2 className="doc-h2">能做什么 / 适用场景</h2>
            <ul className="space-y-2.5">
              {d.useCases.map((item) => (
                <li key={item} className="flex gap-3 text-[15px] leading-relaxed text-[var(--color-ink-muted)] sm:text-base">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-accent)]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="doc-section border-b border-[var(--color-line)] py-7">
            <h2 className="doc-h2">技术要点</h2>
            <ul className="space-y-2.5">
              <li className="flex gap-3 text-[15px] leading-relaxed text-[var(--color-ink-muted)] sm:text-base">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-mint)]" />
                <span>
                  主要语言 / 技术栈：<strong className="font-medium text-white">{repo.language}</strong>
                </span>
              </li>
              {d.highlights.map((item) => (
                <li key={item} className="flex gap-3 text-[15px] leading-relaxed text-[var(--color-ink-muted)] sm:text-base">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--color-mint)]" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="doc-section border-b border-[var(--color-line)] py-7">
            <h2 className="doc-h2">为什么最近热</h2>
            <p className="text-[15px] leading-relaxed text-[var(--color-ink-muted)] sm:text-base">{d.whyHot}</p>
          </section>

          {d.links && d.links.length > 0 ? (
            <section className="doc-section pt-7">
              <h2 className="doc-h2">相关链接</h2>
              <ul className="space-y-2">
                {d.links.map((link) => (
                  <li key={link.url}>
                    <a href={link.url} target="_blank" rel="noopener noreferrer" className="text-[var(--color-accent)] underline-offset-4 hover:underline">
                      {link.label} ↗
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </article>
      </main>
      <footer className="border-t border-[var(--color-line)] py-8 text-center text-xs text-[var(--color-ink-faint)]">
        热榜速览 · 中文项目说明页
      </footer>
    </div>
  )
}
