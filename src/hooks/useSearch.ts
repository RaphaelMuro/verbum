import { useDeferredValue, useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { ContentCatalog } from '@/data/catalog'
import { useAllCards, useCatalog } from '@/hooks/useCatalog'
import { db } from '@/services/database/db'
import { detectIntent, type IntentAnswer } from '@/services/search/intents'
import { searchEntries, type SearchHit } from '@/services/search/search'
import { buildContentIndex, cardEntries, lessonEntries, noteEntries, type SearchEntry } from '@/services/search/searchIndex'

const contentIndexes = new WeakMap<ContentCatalog, SearchEntry[]>()

const contentIndexFor = (catalog: ContentCatalog): SearchEntry[] => {
  const cached = contentIndexes.get(catalog)
  if (cached !== undefined) return cached
  const built = buildContentIndex(catalog)
  contentIndexes.set(catalog, built)
  return built
}

export interface SearchResults {
  query: string
  intent: IntentAnswer | null
  hits: SearchHit[]
  pending: boolean
}

export const useSearch = (query: string, limit = 40): SearchResults => {
  const catalog = useCatalog()
  const { cards } = useAllCards()
  const notes = useLiveQuery(() => db.notes.toArray(), [], [])
  const lessons = useLiveQuery(() => db.lessons.toArray(), [], [])
  const deferred = useDeferredValue(query)
  const cardIndex = useMemo(() => cardEntries(cards), [cards])
  const personalIndex = useMemo(() => [...noteEntries(notes), ...lessonEntries(lessons)], [notes, lessons])
  return useMemo(() => {
    const trimmed = deferred.trim()
    if (trimmed.length < 2) return { query: trimmed, intent: null, hits: [], pending: deferred !== query }
    const entries = [...contentIndexFor(catalog), ...personalIndex, ...cardIndex]
    return { query: trimmed, intent: detectIntent(catalog, trimmed), hits: searchEntries(entries, trimmed, { limit }), pending: deferred !== query }
  }, [catalog, cardIndex, personalIndex, deferred, query, limit])
}
