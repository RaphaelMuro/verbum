import { db } from '@/services/database/db'
import { emptyFilter, matchesFilter } from '@/services/content/cardFilter'
import type { Flashcard } from '@/types/content'
import type { CardFilter, Deck, SessionConfig } from '@/types/progress'
import { createId } from '@/utils/text'

export const deckColors = ['#213A36', '#B89A61', '#3E6A8A', '#6B4E7A', '#8A4B3E', '#4F7A52'] as const

export interface DeckDraft {
  name: string
  description: string
  color: string
}

const hasFilterCriteria = (filter: CardFilter | undefined): filter is CardFilter =>
  filter !== undefined && (filter.testament !== 'both' || filter.books.length > 0 || filter.categories.length > 0 || filter.difficulties.length > 0 || (filter.tags?.length ?? 0) > 0 || filter.entity !== undefined)

export const resolveDeckCards = (deck: Pick<Deck, 'cardIds' | 'filter'>, cards: Flashcard[]): Flashcard[] => {
  const ids = new Set(deck.cardIds)
  const filter = deck.filter
  const byFilter = hasFilterCriteria(filter)
  return cards.filter((card) => ids.has(card.id) || (byFilter && matchesFilter(card, filter)))
}

export const deckSession = (deck: Deck, cards: Flashcard[]): SessionConfig => {
  const ids = resolveDeckCards(deck, cards).map((card) => card.id)
  return { filter: { ...emptyFilter(), cardIds: ids }, kind: 'mixed', order: 'priority', size: Math.min(30, ids.length), reverse: false, title: deck.name, deckId: deck.id }
}

export const createDeck = async (draft: DeckDraft, cardIds: string[] = []): Promise<Deck> => {
  const now = Date.now()
  const deck: Deck = { id: createId('deck'), name: draft.name.trim(), description: draft.description.trim(), color: draft.color, icon: 'layers', cardIds: [...new Set(cardIds)], favorite: false, createdAt: now, updatedAt: now }
  await db.decks.put(deck)
  return deck
}

export const updateDeck = async (id: string, changes: Partial<Omit<Deck, 'id' | 'createdAt'>>): Promise<void> => {
  await db.decks.update(id, { ...changes, updatedAt: Date.now() })
}

export const duplicateDeck = async (deck: Deck): Promise<Deck> => {
  const now = Date.now()
  const copy: Deck = { ...deck, id: createId('deck'), name: `${deck.name} (cópia)`, favorite: false, createdAt: now, updatedAt: now }
  delete copy.lastStudiedAt
  await db.decks.put(copy)
  return copy
}

export const deleteDeck = async (id: string): Promise<void> => {
  await db.transaction('rw', db.decks, db.favorites, async () => {
    await db.decks.delete(id)
    await db.favorites.delete(`deck:${id}`)
  })
}

export const addCardsToDeck = async (id: string, cardIds: string[]): Promise<void> => {
  const deck = await db.decks.get(id)
  if (deck === undefined) return
  await updateDeck(id, { cardIds: [...new Set([...deck.cardIds, ...cardIds])] })
}

export const removeCardFromDeck = async (deck: Deck, cardId: string, cards: Flashcard[]): Promise<void> => {
  if (deck.cardIds.includes(cardId)) {
    await updateDeck(deck.id, { cardIds: deck.cardIds.filter((id) => id !== cardId) })
    return
  }
  const resolved = resolveDeckCards(deck, cards).map((card) => card.id).filter((id) => id !== cardId)
  const next: Deck = { ...deck, cardIds: resolved, updatedAt: Date.now() }
  delete next.filter
  await db.decks.put(next)
}
