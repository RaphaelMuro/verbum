import { describe, expect, it } from 'vitest'
import { achievementDefinitions, evaluateAchievements, type AchievementContext } from '@/services/achievements/achievements'
import { createReviewState, scheduleReviewState } from '@/services/scheduler/scheduler'
import type { Flashcard } from '@/types/content'
import type { ReviewLog } from '@/types/progress'

const card = (id: string, overrides: Partial<Flashcard> = {}): Flashcard => ({
  id,
  front: id,
  answer: id,
  ref: 'rut.1.1',
  category: 'characters',
  difficulty: 'beginner',
  tags: [],
  source: 'biblical',
  pool: 'free',
  books: ['rut'],
  testament: 'old',
  ...overrides,
})

const now = Date.UTC(2026, 0, 1)

const log = (cardId: string, correct: boolean, offset: number): ReviewLog => ({
  cardId,
  grade: correct ? 'good' : 'again',
  correct,
  reviewedAt: now + offset,
  day: '2026-01-01',
  elapsedMs: 1000,
  mode: 'flashcard',
  category: 'characters',
  books: ['rut'],
  difficulty: 'beginner',
  intervalBefore: 0,
  intervalAfter: 0,
})

const baseContext = (overrides: Partial<AchievementContext> = {}): AchievementContext => ({
  cards: [card('a'), card('b')],
  reviews: new Map(),
  logs: [],
  sessions: 0,
  bestStreak: 0,
  goalDays: 0,
  quizCorrect: 0,
  completedPlans: 0,
  notes: 0,
  lessons: 0,
  ...overrides,
})

describe('achievements', () => {
  it('has unique ids', () => {
    const ids = achievementDefinitions.map((definition) => definition.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('unlocks nothing without progress', () => {
    expect(evaluateAchievements(baseContext(), new Set())).toEqual([])
  })

  it('unlocks first study, first session and streak milestones', () => {
    const unlocked = evaluateAchievements(baseContext({ logs: [log('a', true, 0)], sessions: 1, bestStreak: 8 }), new Set())
    expect(unlocked.map((definition) => definition.id)).toEqual(expect.arrayContaining(['first-study', 'first-session', 'streak-7']))
    expect(unlocked.map((definition) => definition.id)).not.toContain('streak-30')
  })

  it('detects a completed book only when every card was answered correctly', () => {
    const reviews = new Map([['a', scheduleReviewState(createReviewState(card('a'), now), 'good', now)]])
    expect(evaluateAchievements(baseContext({ reviews }), new Set()).map((definition) => definition.id)).not.toContain('first-book')
    reviews.set('b', scheduleReviewState(createReviewState(card('b'), now), 'good', now))
    expect(evaluateAchievements(baseContext({ reviews }), new Set()).map((definition) => definition.id)).toContain('first-book')
  })

  it('skips achievements already unlocked', () => {
    const result = evaluateAchievements(baseContext({ logs: [log('a', true, 0)] }), new Set(['first-study']))
    expect(result.map((definition) => definition.id)).not.toContain('first-study')
  })
})
