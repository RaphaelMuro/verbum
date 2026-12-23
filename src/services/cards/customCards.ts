import { db } from '@/services/database/db'
import type { CategoryId, Difficulty, RefString } from '@/types/content'
import type { CustomCard } from '@/types/progress'
import { getBook, parseRef } from '@/utils/references'
import { createId } from '@/utils/text'

export interface CustomCardDraft {
  front: string
  answer: string
  detail: string
  ref: RefString
  category: CategoryId
  difficulty: Difficulty
  tags: string[]
}

export type DraftErrors = Partial<Record<'front' | 'answer' | 'ref', string>>

export const parseTags = (value: string): string[] => [...new Set(value.split(',').map((tag) => tag.trim().toLowerCase()).filter((tag) => tag.length > 0))].slice(0, 12)

export const validateDraft = (draft: CustomCardDraft): DraftErrors => {
  const errors: DraftErrors = {}
  if (draft.front.trim().length < 3) errors.front = 'Escreva a pergunta (mínimo de 3 caracteres).'
  if (draft.answer.trim().length === 0) errors.answer = 'Escreva a resposta.'
  if (draft.ref.trim().length === 0) errors.ref = 'Informe a referência bíblica que fundamenta o cartão.'
  else {
    try {
      parseRef(draft.ref)
    } catch {
      errors.ref = 'Referência inválida.'
    }
  }
  return errors
}

export const draftToCard = (draft: CustomCardDraft, id: string, createdAt: number, now: number): CustomCard => {
  const parsed = parseRef(draft.ref)
  const book = getBook(parsed.book)
  const detail = draft.detail.trim()
  const card: CustomCard = {
    id,
    front: draft.front.trim(),
    answer: draft.answer.trim(),
    ref: draft.ref,
    category: draft.category,
    difficulty: draft.difficulty,
    tags: draft.tags,
    source: 'biblical',
    pool: 'free',
    books: [book.id],
    testament: book.testament,
    custom: true,
    createdAt,
    updatedAt: now,
  }
  if (detail.length > 0) card.detail = detail
  return card
}

export const saveCustomCard = async (draft: CustomCardDraft, existing?: CustomCard): Promise<CustomCard> => {
  const now = Date.now()
  const card = draftToCard(draft, existing?.id ?? createId('custom'), existing?.createdAt ?? now, now)
  await db.customCards.put(card)
  return card
}

export const deleteCustomCard = async (id: string): Promise<void> => {
  await db.transaction('rw', [db.customCards, db.reviews, db.favorites, db.decks], async () => {
    await db.customCards.delete(id)
    await db.reviews.delete(id)
    await db.favorites.delete(`card:${id}`)
    const decks = await db.decks.filter((deck) => deck.cardIds.includes(id)).toArray()
    await Promise.all(decks.map((deck) => db.decks.update(deck.id, { cardIds: deck.cardIds.filter((cardId) => cardId !== id) })))
  })
}
