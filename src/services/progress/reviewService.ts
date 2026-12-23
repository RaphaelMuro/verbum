import { db, readValue, writeValue } from '@/services/database/db'
import { createReviewState, isCorrectGrade, scheduleReviewState } from '@/services/scheduler/scheduler'
import { loadSettings } from '@/services/settings/settings'
import { xpRewards } from '@/services/progress/levels'
import type { Difficulty, Flashcard } from '@/types/content'
import type { DailyActivity, Grade, ReviewState, StreakState } from '@/types/progress'
import { toDayKey } from '@/utils/date'
import { applyStreakFreeze, awardStreakFreezes, computeStreak, emptyStreakState, STREAK_MINIMUM_CARDS } from '@/services/streak/streak'

export const emptyActivity = (day: string): DailyActivity => ({
  day,
  cards: 0,
  correct: 0,
  wrong: 0,
  timeMs: 0,
  xp: 0,
  quizQuestions: 0,
  sessions: 0,
  goalReached: false,
})

export const isQualifyingDay = (activity: DailyActivity): boolean => activity.cards + activity.quizQuestions >= STREAK_MINIMUM_CARDS

const bumpActivity = async (day: string, change: (activity: DailyActivity, goal: number) => DailyActivity): Promise<DailyActivity> => {
  const settings = await loadSettings()
  const current = (await db.activity.get(day)) ?? emptyActivity(day)
  const changed = change(current, settings.dailyGoal)
  const reachedNow = !changed.goalReached && changed.cards + changed.quizQuestions >= settings.dailyGoal
  const next = reachedNow ? { ...changed, goalReached: true, xp: changed.xp + xpRewards.dailyGoal } : changed
  await db.activity.put(next)
  return next
}

export interface ReviewOutcome {
  state: ReviewState
  activity: DailyActivity
  xp: number
}

export const recordReview = async (card: Flashcard, grade: Grade, elapsedMs: number, now = Date.now()): Promise<ReviewOutcome> =>
  db.transaction('rw', [db.reviews, db.reviewLogs, db.activity, db.kv], async () => {
    const day = toDayKey(now)
    const previous = (await db.reviews.get(card.id)) ?? createReviewState(card, now)
    const state = scheduleReviewState({ ...previous, category: card.category, books: card.books }, grade, now)
    const correct = isCorrectGrade(grade)
    const xp = xpRewards[grade]
    await db.reviews.put(state)
    await db.reviewLogs.add({
      cardId: card.id,
      grade,
      correct,
      reviewedAt: now,
      day,
      elapsedMs: Math.min(elapsedMs, 300_000),
      mode: 'flashcard',
      category: card.category,
      books: card.books,
      difficulty: card.difficulty,
      intervalBefore: previous.interval,
      intervalAfter: state.interval,
    })
    const activity = await bumpActivity(day, (current) => ({
      ...current,
      cards: current.cards + 1,
      correct: current.correct + (correct ? 1 : 0),
      wrong: current.wrong + (correct ? 0 : 1),
      timeMs: current.timeMs + Math.min(elapsedMs, 300_000),
      xp: current.xp + xp,
    }))
    return { state, activity, xp }
  })

export interface QuizAnswerInput {
  topic: string
  correct: boolean
  level: Difficulty
  elapsedMs: number
  card?: Flashcard
}

export const recordQuizAnswer = async (input: QuizAnswerInput, now = Date.now()): Promise<number> =>
  db.transaction('rw', [db.topics, db.reviewLogs, db.activity, db.kv], async () => {
    const day = toDayKey(now)
    const xp = input.correct ? xpRewards.quizCorrect : xpRewards.quizWrong
    const topic = (await db.topics.get(input.topic)) ?? { topic: input.topic, attempts: 0, correct: 0, level: input.level, streak: 0, updatedAt: now }
    await db.topics.put({
      ...topic,
      attempts: topic.attempts + 1,
      correct: topic.correct + (input.correct ? 1 : 0),
      streak: input.correct ? topic.streak + 1 : 0,
      level: input.level,
      updatedAt: now,
    })
    if (input.card !== undefined) {
      await db.reviewLogs.add({
        cardId: input.card.id,
        grade: input.correct ? 'good' : 'again',
        correct: input.correct,
        reviewedAt: now,
        day,
        elapsedMs: Math.min(input.elapsedMs, 300_000),
        mode: 'quiz',
        category: input.card.category,
        books: input.card.books,
        difficulty: input.card.difficulty,
        intervalBefore: 0,
        intervalAfter: 0,
      })
    }
    await bumpActivity(day, (current) => ({
      ...current,
      quizQuestions: current.quizQuestions + 1,
      correct: current.correct + (input.correct ? 1 : 0),
      wrong: current.wrong + (input.correct ? 0 : 1),
      timeMs: current.timeMs + Math.min(input.elapsedMs, 300_000),
      xp: current.xp + xp,
    }))
    return xp
  })

export const awardXp = async (amount: number, now = Date.now()): Promise<void> => {
  await db.transaction('rw', [db.activity, db.kv], async () => {
    await bumpActivity(toDayKey(now), (current) => ({ ...current, xp: current.xp + amount }))
  })
}

export const recordSessionCompleted = async (now = Date.now()): Promise<void> => {
  await db.transaction('rw', [db.activity, db.kv], async () => {
    await bumpActivity(toDayKey(now), (current) => ({ ...current, sessions: current.sessions + 1, xp: current.xp + xpRewards.sessionCompleted }))
  })
}

export const STREAK_KEY = 'streak'

export const loadStreakState = (): Promise<StreakState> => readValue<StreakState>(STREAK_KEY, emptyStreakState)

export const refreshStreak = async (now = Date.now()): Promise<{ awardedFreezes: number; usedFreeze: boolean }> =>
  db.transaction('rw', [db.activity, db.kv], async () => {
    const today = toDayKey(now)
    const activities = await db.activity.toArray()
    const activeDays = activities.filter(isQualifyingDay).map((activity) => activity.day)
    const stored = await loadStreakState()
    const afterFreeze = applyStreakFreeze(activeDays, stored, today)
    const summary = computeStreak(activeDays, afterFreeze.frozenDays, today)
    const { state, awarded } = awardStreakFreezes(summary, afterFreeze)
    if (awarded > 0) {
      const activity = (await db.activity.get(today)) ?? emptyActivity(today)
      await db.activity.put({ ...activity, xp: activity.xp + awarded * xpRewards.streakMilestone })
    }
    if (state !== stored) await writeValue(STREAK_KEY, state)
    return { awardedFreezes: awarded, usedFreeze: afterFreeze !== stored }
  })
