import type { Flashcard } from '@/types/content'
import type { ReviewState, SessionConfig } from '@/types/progress'
import { cardInReadBooks, isTargetedFilter, matchesFilter, difficultyOrder } from '@/services/content/cardFilter'
import { isDue, reviewPriority } from '@/services/scheduler/scheduler'

export type RandomSource = () => number

export const createSeededRandom = (seed: number): RandomSource => {
  let value = seed >>> 0
  return () => {
    value = (value + 0x6d2b79f5) >>> 0
    let mixed = value
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1)
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61)
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296
  }
}

export const shuffle = <T>(items: T[], random: RandomSource = Math.random): T[] => {
  const result = [...items]
  for (let index = result.length - 1; index > 0; index -= 1) {
    const target = Math.floor(random() * (index + 1))
    const current = result[index] as T
    result[index] = result[target] as T
    result[target] = current
  }
  return result
}

export interface SessionInput {
  cards: Flashcard[]
  reviews: Map<string, ReviewState>
  favorites: Set<string>
  config: SessionConfig
  now: number
  bookOrder: (card: Flashcard) => number
  random?: RandomSource
  newLimit?: number
  readBooks?: Set<string>
}

const withinReadBooks = (input: Pick<SessionInput, 'reviews' | 'readBooks'>, filter: SessionConfig['filter'], card: Flashcard): boolean =>
  input.readBooks === undefined || isTargetedFilter(filter) || input.reviews.has(card.id) || cardInReadBooks(card, input.readBooks)

const partition = (input: SessionInput, candidates: Flashcard[]): { due: Flashcard[]; fresh: Flashcard[] } => ({
  due: candidates.filter((card) => {
    const state = input.reviews.get(card.id)
    return state !== undefined && state.reps > 0 && isDue(state, input.now)
  }),
  fresh: candidates.filter((card) => input.reviews.get(card.id) === undefined),
})

const sortCards = (input: SessionInput, cards: Flashcard[]): Flashcard[] => {
  const { config, reviews, now } = input
  const random = input.random ?? Math.random
  const priority = (card: Flashcard): number => {
    const state = reviews.get(card.id)
    return state === undefined ? -1 : reviewPriority(state, now)
  }
  switch (config.order) {
    case 'random':
      return shuffle(cards, random)
    case 'sequential':
      return cards
    case 'book':
      return [...cards].sort((a, b) => input.bookOrder(a) - input.bookOrder(b))
    case 'difficulty':
      return [...cards].sort((a, b) => difficultyOrder.indexOf(a.difficulty) - difficultyOrder.indexOf(b.difficulty))
    case 'priority':
      return [...cards].sort((a, b) => priority(b) - priority(a))
  }
}

const selectByKind = (input: SessionInput, candidates: Flashcard[]): Flashcard[] => {
  const { reviews, favorites, config } = input
  switch (config.kind) {
    case 'new':
      return partition(input, candidates).fresh
    case 'review':
      return partition(input, candidates).due
    case 'mistakes':
      return candidates.filter((card) => (reviews.get(card.id)?.wrong ?? 0) > 0)
    case 'favorites':
      return candidates.filter((card) => favorites.has(card.id))
    case 'random':
      return candidates
    case 'mixed': {
      const { due, fresh } = partition(input, candidates)
      return [...due, ...fresh.slice(0, input.newLimit ?? config.size)]
    }
  }
}

const reversePrefixes: Array<[string, string]> = [
  ['char-occ-', 'char-occ-rev-'],
  ['char-alias-', 'char-alias-rev-'],
  ['book-order-', 'book-position-'],
]

export const reverseIdOf = (id: string): string | null => {
  for (const [from, to] of reversePrefixes) {
    if (id.startsWith(from) && !id.startsWith(to)) return `${to}${id.slice(from.length)}`
  }
  return null
}

export const buildSessionQueue = (input: SessionInput): string[] => {
  if (input.config.reverse) {
    const ids = new Set(input.cards.map((card) => card.id))
    const forward = input.cards.filter((card) => {
      const reverse = reverseIdOf(card.id)
      return reverse !== null && ids.has(reverse)
    })
    return buildSessionQueue({ ...input, cards: forward, config: { ...input.config, reverse: false } }).map((id) => reverseIdOf(id) ?? id)
  }
  const { config } = input
  const candidates = input.cards.filter((card) => matchesFilter(card, config.filter) && withinReadBooks(input, config.filter, card))
  if (config.kind !== 'mixed') return sortCards(input, selectByKind(input, candidates)).slice(0, config.size).map((card) => card.id)
  const { due, fresh } = partition(input, candidates)
  const dueSorted = sortCards({ ...input, config: { ...config, order: config.order === 'random' ? 'priority' : config.order } }, due).slice(0, config.size)
  const freshLimit = Math.max(0, Math.min(config.size - dueSorted.length, input.newLimit ?? config.size))
  const freshSorted = sortCards(input, fresh).slice(0, freshLimit)
  const combined = [...dueSorted, ...freshSorted]
  return (config.order === 'random' ? shuffle(combined, input.random ?? Math.random) : combined).map((card) => card.id)
}

export const countAvailable = (input: Omit<SessionInput, 'config'> & { config: SessionConfig }): number => {
  const candidates = input.cards.filter((card) => matchesFilter(card, input.config.filter) && withinReadBooks(input, input.config.filter, card))
  return selectByKind(input, candidates).length
}
