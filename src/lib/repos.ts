import type { DigestData, RepoItem } from '../types'

/** Dedupe weekly + monthly by id (prefer weekly row when both exist). */
export function allRepos(data: DigestData): RepoItem[] {
  const map = new Map<string, RepoItem>()
  for (const r of data.monthly) map.set(r.id, r)
  for (const r of data.weekly) map.set(r.id, r)
  return [...map.values()]
}

export function findRepoByOwnerName(
  data: DigestData,
  owner: string,
  name: string,
): RepoItem | undefined {
  const full = `${owner}/${name}`.toLowerCase()
  return allRepos(data).find((r) => r.name.toLowerCase() === full)
}

export function repoPath(repo: RepoItem): string {
  const [owner, name] = repo.name.split('/')
  return `/repo/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`
}
