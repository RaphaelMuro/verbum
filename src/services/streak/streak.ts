import type { StreakState } from '@/types/progress'
import { addDays } from '@/utils/date'

export const STREAK_MINIMUM_CARDS = 5
export const MAX_FREEZES = 2
export const FREEZE_MILESTONE = 7

export interface StreakSummary {
  current: number
  best: number
  todayDone: boolean
  startDay: string | null
}

export const emptyStreakState: StreakState = { freezes: 0, frozenDays: [], awardedMilestones: [] }

const runEndingAt = (counted: Set<string>, day: string): number => {
  let length = 0
  let cursor = day
  while (counted.has(cursor)) {
    length += 1
    cursor = addDays(cursor, -1)
  }
  return length
}

export const computeStreak = (activeDays: Iterable<string>, frozenDays: Iterable<string>, today: string): StreakSummary => {
  const active = new Set(activeDays)
  const counted = new Set([...active, ...frozenDays])
  const todayDone = active.has(today)
  const anchor = counted.has(today) ? today : addDays(today, -1)
  const current = runEndingAt(counted, anchor)
  const sorted = [...counted].sort()
  let best = 0
  let run = 0
  let previous: string | null = null
  sorted.forEach((day) => {
    run = previous !== null && addDays(previous, 1) === day ? run + 1 : 1
    best = Math.max(best, run)
    previous = day
  })
  return { current, best: Math.max(best, current), todayDone, startDay: current > 0 ? addDays(anchor, -(current - 1)) : null }
}

export const applyStreakFreeze = (activeDays: Iterable<string>, state: StreakState, today: string): StreakState => {
  const active = new Set(activeDays)
  const counted = new Set([...active, ...state.frozenDays])
  const yesterday = addDays(today, -1)
  const beforeYesterday = addDays(today, -2)
  if (state.freezes <= 0 || counted.has(yesterday) || !counted.has(beforeYesterday)) return state
  return { ...state, freezes: state.freezes - 1, frozenDays: [...state.frozenDays, yesterday].sort() }
}

export const awardStreakFreezes = (summary: StreakSummary, state: StreakState): { state: StreakState; awarded: number } => {
  if (summary.startDay === null || summary.current < FREEZE_MILESTONE) return { state, awarded: 0 }
  const milestones = Math.floor(summary.current / FREEZE_MILESTONE)
  let next = state
  let awarded = 0
  for (let index = 1; index <= milestones; index += 1) {
    const key = `${summary.startDay}:${index * FREEZE_MILESTONE}`
    if (next.awardedMilestones.includes(key)) continue
    awarded += 1
    next = {
      ...next,
      freezes: Math.min(MAX_FREEZES, next.freezes + 1),
      awardedMilestones: [...next.awardedMilestones, key],
    }
  }
  return { state: next, awarded }
}
