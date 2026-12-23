import type { Flashcard } from '@/types/content'
import { lowerFirst } from '@/data/flashcards/helpers'
import { formatRef } from '@/utils/references'
import { normalizeText } from '@/utils/text'

export const anchorToReference = (card: Flashcard): Flashcard => ({ ...card, front: `Segundo ${formatRef(card.ref)}, ${lowerFirst(card.front)}`, reversible: false })

const answersByFront = (cards: Flashcard[]): Map<string, string[]> => {
  const grouped = new Map<string, string[]>()
  cards.forEach((card) => {
    const key = normalizeText(card.front)
    const answers = grouped.get(key) ?? []
    if (!answers.some((answer) => normalizeText(answer) === normalizeText(card.answer))) answers.push(card.answer)
    grouped.set(key, answers)
  })
  return grouped
}

const joinAnswers = (answers: string[]): string => answers.map((answer, index) => (index === 0 ? answer : lowerFirst(answer))).join(' e ')

export const disambiguateCards = (cards: Flashcard[]): Flashcard[] => {
  const first = answersByFront(cards)
  const anchored = cards.map((card) => ((first.get(normalizeText(card.front))?.length ?? 0) > 1 ? anchorToReference(card) : card))
  const second = answersByFront(anchored)
  return anchored.map((card) => {
    const answers = second.get(normalizeText(card.front)) ?? []
    return answers.length > 1 ? { ...card, answer: joinAnswers(answers), pool: 'free' } : card
  })
}
