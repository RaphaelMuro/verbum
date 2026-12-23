import { describe, expect, it } from 'vitest'
import { buildSessionQueue, createSeededRandom } from '@/services/session/sessionBuilder'
import { createReviewState, scheduleReviewState } from '@/services/scheduler/scheduler'
import { emptyFilter } from '@/services/content/cardFilter'
import type { Flashcard } from '@/types/content'
import type { ReviewState, SessionConfig } from '@/types/progress'

const makeTestCard = (index: number, overrides: Partial<Flashcard> = {}): Flashcard => ({
  id: `card-${index}`,
  front: `Pergunta ${index}`,
  answer: `Resposta ${index}`,
  ref: 'gen.1.1',
  category: index % 2 === 0 ? 'books' : 'characters',
  difficulty: index % 3 === 0 ? 'beginner' : 'advanced',
  tags: [],
  source: 'biblical',
  pool: 'free',
  books: [index % 2 === 0 ? 'gen' : 'mat'],
  testament: index % 2 === 0 ? 'old' : 'new',
  ...overrides,
})

const cards = Array.from({ length: 30 }, (_, index) => makeTestCard(index))
const now = new Date(2026, 4, 1, 10).getTime()

const baseConfig = (overrides: Partial<SessionConfig> = {}): SessionConfig => ({
  filter: emptyFilter(),
  kind: 'random',
  order: 'sequential',
  size: 10,
  reverse: false,
  ...overrides,
})

const input = (config: SessionConfig, reviews = new Map<string, ReviewState>(), favorites = new Set<string>()) => ({
  cards,
  reviews,
  favorites,
  config,
  now,
  bookOrder: (card: Flashcard) => (card.books[0] === 'gen' ? 1 : 40),
  random: createSeededRandom(7),
})

describe('session builder', () => {
  it('respects size and filters', () => {
    const queue = buildSessionQueue(input(baseConfig({ filter: { ...emptyFilter(), testament: 'old', categories: ['books'] } })))
    expect(queue).toHaveLength(10)
    queue.forEach((id) => expect(Number(id.split('-')[1]) % 2).toBe(0))
  })

  it('returns only unseen cards for new sessions', () => {
    const reviews = new Map<string, ReviewState>([['card-0', scheduleReviewState(createReviewState(cards[0]!, now), 'good', now)]])
    const queue = buildSessionQueue(input(baseConfig({ kind: 'new', size: 50 }), reviews))
    expect(queue).not.toContain('card-0')
    expect(queue).toHaveLength(29)
  })

  it('returns due cards for review sessions', () => {
    const past = now - 5 * 86_400_000
    const due = scheduleReviewState(createReviewState(cards[1]!, past), 'easy', past)
    const later = scheduleReviewState(createReviewState(cards[2]!, now), 'easy', now)
    const reviews = new Map([[due.cardId, due], [later.cardId, later]])
    expect(buildSessionQueue(input(baseConfig({ kind: 'review' }), reviews))).toEqual(['card-1'])
  })

  it('selects mistakes and favorites', () => {
    const wrong = scheduleReviewState(createReviewState(cards[3]!, now), 'again', now)
    const reviews = new Map([[wrong.cardId, wrong]])
    expect(buildSessionQueue(input(baseConfig({ kind: 'mistakes' }), reviews))).toEqual(['card-3'])
    expect(buildSessionQueue(input(baseConfig({ kind: 'favorites' }), new Map(), new Set(['card-5', 'card-6'])))).toEqual(['card-5', 'card-6'])
  })

  it('puts due cards before new cards in mixed sessions', () => {
    const past = now - 5 * 86_400_000
    const due = scheduleReviewState(createReviewState(cards[9]!, past), 'easy', past)
    const queue = buildSessionQueue(input(baseConfig({ kind: 'mixed', order: 'priority', size: 5 }), new Map([[due.cardId, due]])))
    expect(queue[0]).toBe('card-9')
    expect(queue).toHaveLength(5)
  })

  it('swaps cards for their reverse counterparts in reverse mode', () => {
    const forward = makeTestCard(100, { id: 'char-occ-pedro-pescador' })
    const reverse = makeTestCard(101, { id: 'char-occ-rev-pedro-pescador' })
    const queue = buildSessionQueue({ ...input(baseConfig({ reverse: true })), cards: [...cards, forward, reverse] })
    expect(queue).toEqual(['char-occ-rev-pedro-pescador'])
  })

  it('orders by difficulty', () => {
    const queue = buildSessionQueue(input(baseConfig({ order: 'difficulty', size: 30 })))
    const first = cards.find((card) => card.id === queue[0])
    expect(first?.difficulty).toBe('beginner')
  })

  it('limita os cartões novos aos livros lidos, mas mantém os já revisados', () => {
    const reviews = new Map<string, ReviewState>([['card-1', createReviewState(makeTestCard(1), now)]])
    const queue = buildSessionQueue({ ...input(baseConfig({ size: 30 }), reviews), readBooks: new Set(['gen']) })
    expect(queue).toContain('card-1')
    expect(queue.filter((id) => id !== 'card-1').every((id) => Number(id.split('-')[1]) % 2 === 0)).toBe(true)
  })

  it('ignora os livros lidos quando a sessão escolhe um livro específico', () => {
    const queue = buildSessionQueue({ ...input(baseConfig({ size: 30, filter: { ...emptyFilter(), books: ['mat'] } })), readBooks: new Set(['gen']) })
    expect(queue.length).toBe(15)
  })
})
