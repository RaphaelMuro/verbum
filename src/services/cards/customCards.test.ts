import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { db } from '@/services/database/db'
import { deleteCustomCard, draftToCard, parseTags, saveCustomCard, validateDraft, type CustomCardDraft } from '@/services/cards/customCards'

const draft: CustomCardDraft = { front: 'Quem construiu a arca?', answer: 'Noé', detail: '', ref: 'gen.6.14', category: 'characters', difficulty: 'beginner', tags: ['noé'] }

describe('custom cards', () => {
  it('validates required fields and the reference', () => {
    expect(validateDraft(draft)).toEqual({})
    expect(Object.keys(validateDraft({ ...draft, front: '', answer: '', ref: '' }))).toEqual(['front', 'answer', 'ref'])
    expect(validateDraft({ ...draft, ref: 'xyz.1' }).ref).toBeDefined()
  })

  it('derives book and testament from the reference', () => {
    const card = draftToCard({ ...draft, ref: 'mat.4.18' }, 'custom_1', 1, 2)
    expect(card.books).toEqual(['mat'])
    expect(card.testament).toBe('new')
    expect(card.detail).toBeUndefined()
  })

  it('parses tags', () => {
    expect(parseTags('Reis, reis ,  profetas,')).toEqual(['reis', 'profetas'])
  })

  it('saves, edits and deletes with cleanup', async () => {
    const card = await saveCustomCard(draft)
    await db.decks.put({ id: 'd1', name: 'D', description: '', color: '#000', icon: 'layers', cardIds: [card.id, 'x'], favorite: false, createdAt: 0, updatedAt: 0 })
    const edited = await saveCustomCard({ ...draft, answer: 'Noé, filho de Lameque' }, card)
    expect(edited.id).toBe(card.id)
    expect(edited.createdAt).toBe(card.createdAt)
    await deleteCustomCard(card.id)
    expect(await db.customCards.get(card.id)).toBeUndefined()
    expect((await db.decks.get('d1'))?.cardIds).toEqual(['x'])
  })
})
