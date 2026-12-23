import type { Book, BookId, CategoryId, Difficulty, Flashcard } from '@/types/content'
import type { DailyActivity, MasteryStatus, ReviewLog, ReviewState } from '@/types/progress'
import { masteryOf, masteryScore } from '@/services/scheduler/scheduler'
import { addDays, fromDayKey, toDayKey } from '@/utils/date'

export interface OverviewStats {
  studiedCards: number
  totalReviews: number
  correct: number
  wrong: number
  accuracy: number
  timeMs: number
  xp: number
  quizQuestions: number
  studyDays: number
}

export const overviewStats = (activity: DailyActivity[], reviews: ReviewState[]): OverviewStats => {
  const totals = activity.reduce(
    (sum, entry) => ({
      totalReviews: sum.totalReviews + entry.cards,
      correct: sum.correct + entry.correct,
      wrong: sum.wrong + entry.wrong,
      timeMs: sum.timeMs + entry.timeMs,
      xp: sum.xp + entry.xp,
      quizQuestions: sum.quizQuestions + entry.quizQuestions,
      studyDays: sum.studyDays + (entry.cards + entry.quizQuestions > 0 ? 1 : 0),
    }),
    { totalReviews: 0, correct: 0, wrong: 0, timeMs: 0, xp: 0, quizQuestions: 0, studyDays: 0 },
  )
  const answered = totals.correct + totals.wrong
  return { ...totals, studiedCards: reviews.length, accuracy: answered === 0 ? 0 : totals.correct / answered }
}

export interface DailyPoint {
  day: string
  cards: number
  correct: number
  wrong: number
  accuracy: number | null
  minutes: number
  xp: number
}

export const dailySeries = (activity: DailyActivity[], days: number, today = toDayKey()): DailyPoint[] => {
  const byDay = new Map(activity.map((entry) => [entry.day, entry]))
  return Array.from({ length: days }, (_, index) => {
    const day = addDays(today, index - days + 1)
    const entry = byDay.get(day)
    const answered = (entry?.correct ?? 0) + (entry?.wrong ?? 0)
    return {
      day,
      cards: (entry?.cards ?? 0) + (entry?.quizQuestions ?? 0),
      correct: entry?.correct ?? 0,
      wrong: entry?.wrong ?? 0,
      accuracy: answered === 0 ? null : (entry?.correct ?? 0) / answered,
      minutes: Math.round((entry?.timeMs ?? 0) / 60_000),
      xp: entry?.xp ?? 0,
    }
  })
}

export interface MonthPoint {
  month: string
  label: string
  cards: number
  days: number
  accuracy: number | null
}

export const monthlySeries = (activity: DailyActivity[], months: number, today = toDayKey()): MonthPoint[] => {
  const base = fromDayKey(today)
  return Array.from({ length: months }, (_, index) => {
    const date = new Date(base.getFullYear(), base.getMonth() - (months - 1 - index), 1)
    const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    const entries = activity.filter((entry) => entry.day.startsWith(month))
    const correct = entries.reduce((total, entry) => total + entry.correct, 0)
    const wrong = entries.reduce((total, entry) => total + entry.wrong, 0)
    return {
      month,
      label: new Intl.DateTimeFormat('pt-BR', { month: 'short' }).format(date).replace('.', ''),
      cards: entries.reduce((total, entry) => total + entry.cards + entry.quizQuestions, 0),
      days: entries.filter((entry) => entry.cards + entry.quizQuestions > 0).length,
      accuracy: correct + wrong === 0 ? null : correct / (correct + wrong),
    }
  })
}

export interface HeatmapCell {
  day: string
  count: number
  level: 0 | 1 | 2 | 3 | 4
}

export const heatmap = (activity: DailyActivity[], weeks: number, today = toDayKey()): HeatmapCell[][] => {
  const byDay = new Map(activity.map((entry) => [entry.day, entry.cards + entry.quizQuestions]))
  const end = fromDayKey(today)
  const lastSaturday = addDays(today, 6 - end.getDay())
  const start = addDays(lastSaturday, -(weeks * 7 - 1))
  const max = Math.max(1, ...byDay.values())
  return Array.from({ length: weeks }, (_, week) =>
    Array.from({ length: 7 }, (_, weekday) => {
      const day = addDays(start, week * 7 + weekday)
      const count = day > today ? -1 : byDay.get(day) ?? 0
      const ratio = count <= 0 ? 0 : count / max
      const level = (count <= 0 ? 0 : ratio > 0.75 ? 4 : ratio > 0.5 ? 3 : ratio > 0.25 ? 2 : 1) as HeatmapCell['level']
      return { day, count, level }
    }),
  )
}

export interface GroupPerformance<T extends string> {
  key: T
  attempts: number
  correct: number
  accuracy: number
}

const groupLogs = <T extends string>(logs: ReviewLog[], keyOf: (log: ReviewLog) => T[]): GroupPerformance<T>[] => {
  const groups = new Map<T, { attempts: number; correct: number }>()
  logs.forEach((log) => {
    keyOf(log).forEach((key) => {
      const current = groups.get(key) ?? { attempts: 0, correct: 0 }
      groups.set(key, { attempts: current.attempts + 1, correct: current.correct + (log.correct ? 1 : 0) })
    })
  })
  return [...groups.entries()].map(([key, value]) => ({ key, ...value, accuracy: value.correct / value.attempts }))
}

export const performanceByCategory = (logs: ReviewLog[]): GroupPerformance<CategoryId>[] => groupLogs(logs, (log) => [log.category])

export const performanceByDifficulty = (logs: ReviewLog[]): GroupPerformance<Difficulty>[] => groupLogs(logs, (log) => [log.difficulty])

export const performanceByBook = (logs: ReviewLog[]): GroupPerformance<BookId>[] => groupLogs(logs, (log) => log.books)

export interface BookMastery {
  book: Book
  total: number
  studied: number
  mastery: number
}

export const bookMastery = (books: Book[], cards: Flashcard[], reviews: Map<string, ReviewState>): BookMastery[] => {
  const byBook = new Map<BookId, Flashcard[]>()
  cards.forEach((card) => card.books.forEach((book) => byBook.set(book, [...(byBook.get(book) ?? []), card])))
  return books.map((book) => {
    const bookCards = byBook.get(book.id) ?? []
    const scores = bookCards.map((card) => masteryScore(reviews.get(card.id)))
    return {
      book,
      total: bookCards.length,
      studied: bookCards.filter((card) => reviews.has(card.id)).length,
      mastery: bookCards.length === 0 ? 0 : scores.reduce((total, score) => total + score, 0) / bookCards.length,
    }
  })
}

export const masteryDistribution = (cards: Flashcard[], reviews: Map<string, ReviewState>): Record<MasteryStatus, number> => {
  const counts: Record<MasteryStatus, number> = { new: 0, learning: 0, review: 0, mastered: 0, attention: 0 }
  cards.forEach((card) => {
    counts[masteryOf(reviews.get(card.id))] += 1
  })
  return counts
}

export const hardestCards = (reviews: ReviewState[], limit: number): ReviewState[] =>
  reviews
    .filter((review) => review.wrong > 0)
    .sort((a, b) => b.wrong / (b.correct + b.wrong) - a.wrong / (a.correct + a.wrong) || b.lapses - a.lapses)
    .slice(0, limit)

export interface Insight<T extends string> {
  key: T
  accuracy: number
  attempts: number
}

export const strengthsAndWeaknesses = <T extends string>(groups: GroupPerformance<T>[], minimumAttempts = 5): { strengths: Insight<T>[]; weaknesses: Insight<T>[] } => {
  const eligible = groups.filter((group) => group.attempts >= minimumAttempts)
  const sorted = [...eligible].sort((a, b) => b.accuracy - a.accuracy)
  return {
    strengths: sorted.filter((group) => group.accuracy >= 0.75).slice(0, 4),
    weaknesses: [...sorted].reverse().filter((group) => group.accuracy < 0.75).slice(0, 4),
  }
}

export const upcomingReviews = (reviews: ReviewState[], days: number, now = Date.now()): Array<{ day: string; count: number }> => {
  const today = toDayKey(now)
  const counts = new Map<string, number>()
  reviews.forEach((review) => {
    const dueDay = review.due <= now ? today : toDayKey(review.due)
    counts.set(dueDay, (counts.get(dueDay) ?? 0) + 1)
  })
  return Array.from({ length: days }, (_, index) => {
    const day = addDays(today, index)
    return { day, count: counts.get(day) ?? 0 }
  })
}

export const studiedBooks = (logs: ReviewLog[]): Set<BookId> => new Set(logs.flatMap((log) => log.books))
