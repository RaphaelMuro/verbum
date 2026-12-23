import { describe, expect, it } from 'vitest'
import { applyStreakFreeze, awardStreakFreezes, computeStreak, emptyStreakState } from '@/services/streak/streak'
import { addDays } from '@/utils/date'

const today = '2026-03-10'
const range = (end: string, length: number): string[] => Array.from({ length }, (_, index) => addDays(end, -index))

describe('streak', () => {
  it('counts consecutive days including today', () => {
    const summary = computeStreak(range(today, 5), [], today)
    expect(summary.current).toBe(5)
    expect(summary.todayDone).toBe(true)
  })

  it('keeps the streak alive until the end of today', () => {
    const summary = computeStreak(range(addDays(today, -1), 3), [], today)
    expect(summary.current).toBe(3)
    expect(summary.todayDone).toBe(false)
  })

  it('breaks after a missed day', () => {
    const summary = computeStreak(range(addDays(today, -2), 4), [], today)
    expect(summary.current).toBe(0)
    expect(summary.best).toBe(4)
  })

  it('tracks the best run', () => {
    const days = [...range('2026-02-01', 10), ...range(today, 2)]
    expect(computeStreak(days, [], today).best).toBe(10)
  })

  it('uses a freeze to cover a single missed day', () => {
    const active = range(addDays(today, -2), 6)
    const state = applyStreakFreeze(active, { ...emptyStreakState, freezes: 1 }, today)
    expect(state.freezes).toBe(0)
    expect(state.frozenDays).toEqual([addDays(today, -1)])
    expect(computeStreak(active, state.frozenDays, today).current).toBe(7)
  })

  it('does not use a freeze without one available', () => {
    const active = range(addDays(today, -2), 6)
    const state = applyStreakFreeze(active, emptyStreakState, today)
    expect(state.frozenDays).toEqual([])
  })

  it('awards freezes once per seven-day milestone up to the limit', () => {
    const summary = computeStreak(range(today, 21), [], today)
    const first = awardStreakFreezes(summary, emptyStreakState)
    expect(first.awarded).toBe(3)
    expect(first.state.freezes).toBe(2)
    const second = awardStreakFreezes(summary, first.state)
    expect(second.awarded).toBe(0)
  })
})
