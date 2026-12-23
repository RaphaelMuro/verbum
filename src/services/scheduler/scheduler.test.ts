import { describe, expect, it } from 'vitest'
import { createReviewState, isDue, masteryOf, previewIntervals, scheduleReviewState } from '@/services/scheduler/scheduler'
import { DAY_MS } from '@/utils/date'

const card = { id: 'card-1', category: 'books' as const, books: ['gen' as const] }
const now = new Date(2026, 0, 10, 9).getTime()

describe('scheduler', () => {
  it('starts new cards in learning and moves through steps', () => {
    const initial = createReviewState(card, now)
    const first = scheduleReviewState(initial, 'good', now)
    expect(first.phase).toBe('learning')
    expect(first.step).toBe(1)
    expect(first.due - now).toBe(10 * 60_000)
    const graduated = scheduleReviewState(first, 'good', first.due)
    expect(graduated.phase).toBe('review')
    expect(graduated.interval).toBe(1)
  })

  it('graduates immediately with easy', () => {
    const state = scheduleReviewState(createReviewState(card, now), 'easy', now)
    expect(state.phase).toBe('review')
    expect(state.interval).toBe(4)
    expect(masteryOf(state)).toBe('review')
  })

  it('grows intervals with good and easy answers', () => {
    let state = scheduleReviewState(createReviewState(card, now), 'easy', now)
    const intervals: number[] = []
    for (let index = 0; index < 4; index += 1) {
      state = scheduleReviewState(state, 'good', state.due)
      intervals.push(state.interval)
    }
    expect(intervals).toEqual([...intervals].sort((a, b) => a - b))
    expect(state.interval).toBeGreaterThanOrEqual(21)
    expect(masteryOf(state)).toBe('mastered')
  })

  it('handles lapses by relearning and reducing ease', () => {
    let state = scheduleReviewState(createReviewState(card, now), 'easy', now)
    state = scheduleReviewState(state, 'good', state.due)
    const before = state.interval
    const lapsed = scheduleReviewState(state, 'again', state.due)
    expect(lapsed.phase).toBe('relearning')
    expect(lapsed.lapses).toBe(1)
    expect(lapsed.ease).toBeLessThan(state.ease)
    expect(lapsed.interval).toBeLessThan(before)
    expect(lapsed.wrong).toBe(1)
    const recovered = scheduleReviewState(lapsed, 'good', lapsed.due)
    expect(recovered.phase).toBe('review')
  })

  it('never lets ease drop below the minimum', () => {
    let state = scheduleReviewState(createReviewState(card, now), 'easy', now)
    for (let index = 0; index < 20; index += 1) {
      state = scheduleReviewState(state, 'again', state.due)
      state = scheduleReviewState(state, 'good', state.due)
    }
    expect(state.ease).toBeGreaterThanOrEqual(1.3)
    expect(masteryOf(state)).toBe('attention')
  })

  it('orders preview intervals by grade', () => {
    const state = scheduleReviewState(createReviewState(card, now), 'easy', now)
    const preview = previewIntervals(state, state.due)
    expect(preview.again).toBeLessThan(preview.hard)
    expect(preview.hard).toBeLessThan(preview.good)
    expect(preview.good).toBeLessThan(preview.easy)
  })

  it('treats review cards as due during their day', () => {
    const state = scheduleReviewState(createReviewState(card, now), 'easy', now)
    expect(isDue(state, now)).toBe(false)
    expect(isDue(state, now + 4 * DAY_MS - 3 * 3_600_000)).toBe(true)
  })
})
