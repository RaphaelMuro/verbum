import { describe, expect, it } from 'vitest'
import { dailySeries, heatmap, overviewStats, strengthsAndWeaknesses } from '@/services/statistics/statistics'
import type { DailyActivity } from '@/types/progress'

const activity = (day: string, cards: number, correct: number): DailyActivity => ({
  day,
  cards,
  correct,
  wrong: cards - correct,
  timeMs: cards * 10_000,
  xp: cards * 10,
  quizQuestions: 0,
  sessions: 1,
  goalReached: false,
})

describe('statistics', () => {
  it('summarises real activity without inventing values', () => {
    expect(overviewStats([], []).accuracy).toBe(0)
    const stats = overviewStats([activity('2026-01-01', 10, 8), activity('2026-01-02', 10, 6)], [])
    expect(stats.totalReviews).toBe(20)
    expect(stats.accuracy).toBeCloseTo(0.7)
    expect(stats.studyDays).toBe(2)
  })

  it('fills missing days with zeros', () => {
    const series = dailySeries([activity('2026-01-05', 4, 4)], 7, '2026-01-07')
    expect(series).toHaveLength(7)
    expect(series[4]?.cards).toBe(4)
    expect(series[0]?.accuracy).toBeNull()
  })

  it('builds a heatmap with seven days per week', () => {
    const grid = heatmap([activity('2026-01-07', 5, 5)], 4, '2026-01-07')
    expect(grid).toHaveLength(4)
    grid.forEach((week) => expect(week).toHaveLength(7))
    expect(grid.flat().find((cell) => cell.day === '2026-01-07')?.level).toBe(4)
  })

  it('separates strengths from weaknesses with enough attempts', () => {
    const result = strengthsAndWeaknesses([
      { key: 'books', attempts: 10, correct: 9, accuracy: 0.9 },
      { key: 'kings', attempts: 10, correct: 3, accuracy: 0.3 },
      { key: 'parables', attempts: 2, correct: 0, accuracy: 0 },
    ])
    expect(result.strengths.map((item) => item.key)).toEqual(['books'])
    expect(result.weaknesses.map((item) => item.key)).toEqual(['kings'])
  })
})
