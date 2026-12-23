import { describe, expect, it } from 'vitest'
import { buildPlan, distribute, isDayComplete, moveDay, pausePlan, planProgress, rescheduleLateDays, resumePlan, scheduleDates, setActivityDone, updatePlanSettings } from '@/services/plans/planEngine'
import { chaptersOf, planTemplates } from '@/data/plans/templates'
import { emptyFilter } from '@/services/content/cardFilter'

const now = 1_700_000_000_000

const samplePlan = () =>
  buildPlan(
    { name: 'Gospels', goal: 'Ler', days: 10, startDate: '2026-02-02', weekdays: [], minutesPerDay: 15, cardsPerDay: 5, chapters: chaptersOf(['mrk']), cardFilter: emptyFilter(), includeReview: true, includeQuiz: false },
    'plan-1',
    now,
  )

describe('plan engine', () => {
  it('distributes items evenly', () => {
    const groups = distribute(Array.from({ length: 16 }, (_, index) => index), 10)
    expect(groups.flat()).toHaveLength(16)
    groups.forEach((group) => expect(group.length).toBeGreaterThanOrEqual(1))
  })

  it('schedules only allowed weekdays', () => {
    const dates = scheduleDates('2026-02-02', 4, [1, 3])
    expect(dates).toEqual(['2026-02-02', '2026-02-04', '2026-02-09', '2026-02-11'])
  })

  it('covers every chapter exactly once', () => {
    const plan = samplePlan()
    expect(plan.days).toHaveLength(10)
    const refs = plan.days.flatMap((day) => day.activities.filter((activity) => activity.kind === 'read').flatMap((activity) => activity.refs ?? []))
    expect(refs[0]).toBe('mrk.1-2')
    expect(refs.at(-1)).toBe('mrk.16')
  })

  it('tracks completion and finishes the plan', () => {
    let plan = samplePlan()
    plan.days.forEach((day) => day.activities.forEach((activity) => {
      plan = setActivityDone(plan, day.id, activity.id, true, now)
    }))
    expect(plan.status).toBe('completed')
    expect(planProgress(plan, '2026-02-20').ratio).toBe(1)
  })

  it('reschedules late days without touching completed ones', () => {
    let plan = samplePlan()
    const first = plan.days[0]!
    first.activities.forEach((activity) => {
      plan = setActivityDone(plan, first.id, activity.id, true, now)
    })
    const moved = rescheduleLateDays(plan, '2026-02-06', now)
    expect(moved.days[0]?.date).toBe('2026-02-02')
    expect(isDayComplete(moved.days[0]!)).toBe(true)
    expect(moved.days[1]?.date).toBe('2026-02-06')
    expect(planProgress(moved, '2026-02-06').lateDays).toBe(0)
  })

  it('pauses and resumes keeping history', () => {
    const paused = pausePlan(samplePlan(), '2026-02-03', now)
    expect(paused.status).toBe('paused')
    const resumed = resumePlan(paused, '2026-02-10', now)
    expect(resumed.status).toBe('active')
    expect(resumed.days[0]?.date).toBe('2026-02-10')
  })

  it('reorders pending days and updates goals', () => {
    const plan = samplePlan()
    const moved = moveDay(plan, 'day-1', 1, now)
    expect(moved.days[0]?.id).toBe('day-2')
    expect(moved.days[0]?.date).toBe(plan.days[0]?.date)
    const updated = updatePlanSettings(plan, { cardsPerDay: 9 }, '2026-02-02', now)
    expect(updated.days[0]?.activities.find((activity) => activity.kind === 'new-cards')?.count).toBe(9)
  })

  it('builds every template', () => {
    planTemplates.forEach((template) => {
      const plan = buildPlan(
        { name: template.name, goal: template.goal, templateId: template.id, days: template.days, startDate: '2026-01-01', weekdays: [], minutesPerDay: template.minutesPerDay, cardsPerDay: template.cardsPerDay, chapters: template.chapters(), cardFilter: template.filter, includeReview: true, includeQuiz: template.includeQuiz },
        template.id,
        now,
      )
      expect(plan.days).toHaveLength(template.days)
      plan.days.forEach((day) => expect(day.activities.length).toBeGreaterThan(0))
    })
  })
})
