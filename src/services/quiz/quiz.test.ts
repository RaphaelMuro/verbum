import { describe, expect, it } from 'vitest'
import { buildCatalog } from '@/data/catalog'
import { adaptLevel, initialAdaptiveState } from '@/services/quiz/adaptive'
import { evaluateResponse } from '@/services/quiz/evaluate'
import { distractorsFor, generateQuestion, generateQuiz, type QuizContext } from '@/services/quiz/quizGenerator'
import { quizKinds } from '@/services/quiz/quizTypes'
import { createSeededRandom } from '@/services/session/sessionBuilder'
import { normalizeText } from '@/utils/text'

const catalog = buildCatalog()
const context = (seed: number): QuizContext => ({ catalog, cards: catalog.cards, level: 'intermediate', random: createSeededRandom(seed), used: new Set() })

describe('quiz', () => {
  it('generates every question type', () => {
    quizKinds.forEach((kind) => {
      const questions = generateQuiz(context(3), [kind], 3)
      expect(questions.length, kind).toBeGreaterThan(0)
      questions.forEach((question) => expect(question.kind).toBe(kind))
    })
  })

  it('always finds a multiple choice question at the starting level', () => {
    Array.from({ length: 60 }, (_, seed) => seed).forEach((seed) => {
      expect(generateQuestion({ ...context(seed), level: 'beginner' }, ['multiple-choice']), `seed ${seed}`).not.toBeNull()
    })
  })

  it('creates valid choice questions with a single correct answer', () => {
    generateQuiz(context(11), ['multiple-choice', 'identify-book', 'complete-verse', 'kinship', 'who-am-i'], 40).forEach((question) => {
      if (question.format !== 'choice') return
      expect(question.options.length).toBeGreaterThanOrEqual(4)
      expect(new Set(question.options.map(normalizeText)).size).toBe(question.options.length)
      expect(question.answerIndex).toBeGreaterThanOrEqual(0)
      expect(evaluateResponse(question, { format: 'choice', index: question.answerIndex })).toBe(true)
    })
  })

  it('never reveals the answer of who am I clues', () => {
    generateQuiz(context(5), ['who-am-i', 'clues'], 30).forEach((question) => {
      if (question.format !== 'choice') return
      const answer = question.options[question.answerIndex] ?? ''
      ;(question.clues ?? []).forEach((clue) => expect(clue.includes(answer), `${answer}: ${clue}`).toBe(false))
    })
  })

  it('builds plausible distractors from the same pool', () => {
    const card = catalog.cards.find((item) => item.id === 'book-order-gen')
    expect(card).toBeDefined()
    const distractors = distractorsFor(context(1), card!)
    expect(distractors).toHaveLength(3)
    distractors.forEach((value) => expect(catalog.books.map((book) => book.name)).toContain(value))
  })

  it('evaluates ordering and matching', () => {
    const [order] = generateQuiz(context(9), ['order-events'], 1)
    if (order?.format !== 'order') throw new Error('expected order question')
    expect(evaluateResponse(order, { format: 'order', items: order.items })).toBe(true)
    expect(evaluateResponse(order, { format: 'order', items: [...order.items].reverse() })).toBe(false)
    const [match] = generateQuiz(context(9), ['match-professions'], 1)
    if (match?.format !== 'match') throw new Error('expected match question')
    expect(evaluateResponse(match, { format: 'match', rights: match.pairs.map((pair) => pair.right) })).toBe(true)
  })

  it('keeps verse location questions for advanced students', () => {
    const mixed = context(7)
    Array.from({ length: 40 }).forEach(() => {
      expect(generateQuestion({ ...mixed, level: 'beginner' }, ['multiple-choice', 'identify-book', 'identify-chapter'])?.kind).toBe('multiple-choice')
    })
    expect(generateQuestion({ ...context(3), level: 'beginner' }, ['identify-book'])?.kind).toBe('identify-book')
  })

  it('adapts difficulty to performance', () => {
    let state = initialAdaptiveState('beginner')
    state = adaptLevel(adaptLevel(adaptLevel(state, true), true), true)
    expect(state.level).toBe('intermediate')
    state = adaptLevel(adaptLevel(state, false), false)
    expect(state.level).toBe('beginner')
  })
})
