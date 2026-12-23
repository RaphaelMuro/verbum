import type { SearchEntry, SearchEntryType } from '@/services/search/searchIndex'
import { expandToken, significantTokens, stem, tokenMatches } from '@/services/search/textMatch'

export interface SearchHit {
  entry: SearchEntry
  score: number
}

export const searchEntries = (entries: SearchEntry[], query: string, options: { types?: SearchEntryType[]; limit?: number } = {}): SearchHit[] => {
  const tokens = significantTokens(query)
  if (tokens.length === 0) return []
  const groups = tokens.map((token) => expandToken(token).map(stem))
  const hits: SearchHit[] = []
  entries.forEach((entry) => {
    if (options.types !== undefined && !options.types.includes(entry.type)) return
    let score = 0
    let matched = 0
    groups.forEach((variants) => {
      let best = 0
      variants.forEach((variant, index) => {
        const synonymPenalty = index === 0 ? 1 : 0.6
        const inTitle = tokenMatches(variant, entry.titleTokens)
        const inBody = inTitle === null ? tokenMatches(variant, entry.bodyTokens) : null
        const value = inTitle === 'exact' ? 6 : inTitle === 'prefix' ? 4 : inTitle === 'fuzzy' ? 2.5 : inBody === 'exact' ? 2 : inBody === 'prefix' ? 1.2 : inBody === 'fuzzy' ? 0.6 : 0
        best = Math.max(best, value * synonymPenalty)
      })
      if (best > 0) matched += 1
      score += best
    })
    const coverage = matched / groups.length
    if (coverage < (groups.length <= 2 ? 1 : 0.6)) return
    const exactTitle = entry.titleTokens.join(' ') === groups.map((variants) => variants[0]).join(' ') ? 8 : 0
    hits.push({ entry, score: (score + exactTitle) * coverage * entry.weight })
  })
  return hits.sort((a, b) => b.score - a.score).slice(0, options.limit ?? 60)
}
