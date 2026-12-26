export type Period = 'week' | 'month'

export type NewsRegion = 'cn' | 'intl' | 'tech' | 'iot'

/** Agent Reach / ingest channel label shown as a chip when present. */
export type ContentChannel =
  | 'GitHub'
  | 'YouTube'
  | 'Bilibili'
  | 'RSS'
  | 'V2EX'
  | 'arXiv'
  | string

export interface RepoDetail {
  summary: string
  about: string
  useCases: string[]
  highlights: string[]
  whyHot: string
  links?: { label: string; url: string }[]
}

export interface RepoItem {
  id: string
  name: string
  summary: string
  language: string
  stars: number
  delta: number
  period: Period
  url: string
  detail: RepoDetail
  /** Optional Agent Reach channel (usually GitHub). */
  channel?: ContentChannel
}

export interface NewsItem {
  id: string
  title: string
  summary: string
  /** Publication / outlet name (existing field). */
  source: string
  date: string
  url: string
  region: NewsRegion
  /** Optional Agent Reach channel chip (GitHub / YouTube / Bilibili / RSS / V2EX). */
  channel?: ContentChannel
}

export interface ColumnItem {
  id: string
  headline: string
  gapAngle: string
  whatHappened: string
  whyCare: string
  source: string
  date: string
  url: string
  scriptBeat: string
  channel?: ContentChannel
}

export interface InfoGapColumn {
  title: string
  subtitle: string
  updatedAt: string
  items: ColumnItem[]
  fullScript: string
}

export interface AiWeeklyColumn {
  title: string
  subtitle: string
  weekOf: string
  updatedAt: string
  items: ColumnItem[]
  fullScript: string
}

export interface DigestColumns {
  infoGap: InfoGapColumn
  aiWeekly: AiWeeklyColumn
}

export interface DigestData {
  updatedAt: string
  weekly: RepoItem[]
  monthly: RepoItem[]
  news: NewsItem[]
  columns: DigestColumns
  weeklyBrief?: WeeklyBrief
  wangbaXinxicha?: WangbaXinxicha
}

export type TabKey =
  | 'all'
  | 'week'
  | 'month'
  | 'news-cn'
  | 'news-intl'
  | 'news-tech'
  | 'news-iot'
  | 'info-gap'
  | 'ai-weekly'
  | 'models'

export interface WeeklyBriefItem {
  id: string
  title: string
  whatHappened: string
  whyMatters: string
  forYou: string
  source: string
  url: string
  channel?: ContentChannel
  date: string
}

export interface WeeklyBriefDeepDive {
  id: string
  title: string
  kind: string
  why: string
  url: string
  channel?: ContentChannel
}

export interface WeeklyBrief {
  title: string
  weekOf: string
  updatedAt: string
  items: WeeklyBriefItem[]
  deepDive: WeeklyBriefDeepDive[]
}

export interface WangbaVideoItem {
  id: string
  bvid: string
  title: string
  date: string
  publishedAt?: string
  url: string
  duration?: string
  play?: number
  gist: string
  /** What the gist is based on: 'subtitle' | 'desc' | 'title+tags' */
  gistSource?: string
}

export interface WangbaXinxicha {
  title: string
  uploader: string
  mid: string
  spaceUrl: string
  updatedAt: string
  note?: string
  items: WangbaVideoItem[]
}
