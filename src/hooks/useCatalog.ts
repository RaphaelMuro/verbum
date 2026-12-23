import { use, useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { loadCatalog } from '@/services/content/catalogLoader'
import { db } from '@/services/database/db'
import type { ContentCatalog } from '@/data/catalog'
import type { Flashcard } from '@/types/content'

export const useCatalog = (): ContentCatalog => use(loadCatalog())

export interface CardSource {
  cards: Flashcard[]
  cardById: Map<string, Flashcard>
}

export const useAllCards = (): CardSource => {
  const catalog = useCatalog()
  const custom = useLiveQuery(() => db.customCards.toArray(), [], [])
  return useMemo(() => {
    if (custom.length === 0) return { cards: catalog.cards, cardById: catalog.cardById }
    const cardById = new Map(catalog.cardById)
    custom.forEach((card) => cardById.set(card.id, card))
    return { cards: [...catalog.cards, ...custom], cardById }
  }, [catalog, custom])
}
