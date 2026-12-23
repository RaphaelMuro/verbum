import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '@/services/database/db'
import { buildCatalog } from '@/data/catalog'
import { addCardsToDeck, createDeck, deleteDeck, duplicateDeck, removeCardFromDeck, resolveDeckCards } from '@/services/decks/decks'
import { emptyFilter } from '@/services/content/cardFilter'

const catalog = buildCatalog()

describe('decks', () => {
  beforeEach(async () => {
    await db.decks.clear()
  })

  it('resolves explicit cards and filter matches', () => {
    const first = catalog.cards[0]
    if (first === undefined) throw new Error('sem cartões')
    const byIds = resolveDeckCards({ cardIds: [first.id] }, catalog.cards)
    expect(byIds.map((card) => card.id)).toEqual([first.id])
    const byFilter = resolveDeckCards({ cardIds: [], filter: { ...emptyFilter(), books: ['rut'] } }, catalog.cards)
    expect(byFilter.length).toBeGreaterThan(0)
    expect(byFilter.every((card) => card.books.includes('rut'))).toBe(true)
    expect(resolveDeckCards({ cardIds: [], filter: emptyFilter() }, catalog.cards)).toHaveLength(0)
  })

  it('creates, adds, duplicates, removes and deletes', async () => {
    const [a, b] = catalog.cards
    if (a === undefined || b === undefined) throw new Error('sem cartões')
    const deck = await createDeck({ name: ' Reis ', description: '', color: '#213A36' }, [a.id])
    expect(deck.name).toBe('Reis')
    await addCardsToDeck(deck.id, [a.id, b.id])
    const stored = await db.decks.get(deck.id)
    expect(stored?.cardIds).toEqual([a.id, b.id])
    if (stored === undefined) throw new Error('deck ausente')
    const copy = await duplicateDeck(stored)
    expect(copy.id).not.toBe(deck.id)
    expect(copy.cardIds).toEqual(stored.cardIds)
    await removeCardFromDeck(stored, a.id, catalog.cards)
    expect((await db.decks.get(deck.id))?.cardIds).toEqual([b.id])
    await deleteDeck(deck.id)
    expect(await db.decks.get(deck.id)).toBeUndefined()
    expect(await db.decks.count()).toBe(1)
  })

  it('converts a filter deck into explicit cards when removing one', async () => {
    const deck = await createDeck({ name: 'Rute', description: '', color: '#213A36' })
    const withFilter = { ...deck, filter: { ...emptyFilter(), books: ['rut' as const] } }
    await db.decks.put(withFilter)
    const cards = resolveDeckCards(withFilter, catalog.cards)
    const removed = cards[0]
    if (removed === undefined) throw new Error('sem cartões')
    await removeCardFromDeck(withFilter, removed.id, catalog.cards)
    const stored = await db.decks.get(deck.id)
    expect(stored?.filter).toBeUndefined()
    expect(stored?.cardIds).toHaveLength(cards.length - 1)
  })
})
