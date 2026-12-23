import type { BookId, RefString } from '@/types/content'
import type { CardFilter, PlanActivity, PlanDay, StudyPlan } from '@/types/progress'
import { addDays, diffDays, weekdayOf } from '@/utils/date'
import { formatRef } from '@/utils/references'

export interface ChapterRef {
  book: BookId
  chapter: number
}

export interface PlanBlueprint {
  name: string
  goal: string
  templateId?: string
  days: number
  startDate: string
  weekdays: number[]
  minutesPerDay: number
  cardsPerDay: number
  chapters: ChapterRef[]
  cardFilter?: CardFilter
  includeReview: boolean
  includeQuiz: boolean
  dayTitles?: string[]
}

export const allWeekdays = [0, 1, 2, 3, 4, 5, 6]

export const weekdayLabels = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

export const scheduleDates = (startDate: string, count: number, weekdays: number[]): string[] => {
  const allowed = weekdays.length === 0 ? allWeekdays : weekdays
  const dates: string[] = []
  let cursor = startDate
  let guard = 0
  while (dates.length < count && guard < count * 8 + 14) {
    if (allowed.includes(weekdayOf(cursor))) dates.push(cursor)
    cursor = addDays(cursor, 1)
    guard += 1
  }
  return dates
}

export const distribute = <T>(items: T[], buckets: number): T[][] => {
  const result: T[][] = Array.from({ length: buckets }, () => [])
  if (buckets <= 0) return result
  items.forEach((item, index) => {
    result[Math.min(buckets - 1, Math.floor((index * buckets) / items.length))]?.push(item)
  })
  return result
}

const chapterRefs = (chapters: ChapterRef[]): RefString[] => {
  const refs: RefString[] = []
  let start: ChapterRef | null = null
  let previous: ChapterRef | null = null
  const flush = () => {
    if (start === null || previous === null) return
    refs.push(start.chapter === previous.chapter ? `${start.book}.${start.chapter}` : `${start.book}.${start.chapter}-${previous.chapter}`)
  }
  chapters.forEach((chapter) => {
    if (previous !== null && start !== null && chapter.book === previous.book && chapter.chapter === previous.chapter + 1) {
      previous = chapter
      return
    }
    flush()
    start = chapter
    previous = chapter
  })
  flush()
  return refs
}

export const describeRefs = (refs: RefString[]): string => refs.map((ref) => formatRef(ref)).join(', ')

const makeActivityId = (dayIndex: number, kind: string): string => `d${dayIndex}-${kind}`

export const buildPlan = (blueprint: PlanBlueprint, id: string, now: number): StudyPlan => {
  const dates = scheduleDates(blueprint.startDate, blueprint.days, blueprint.weekdays)
  const chapterGroups = distribute(blueprint.chapters, dates.length)
  const days: PlanDay[] = dates.map((date, index) => {
    const refs = chapterRefs(chapterGroups[index] ?? [])
    const dayBooks = [...new Set((chapterGroups[index] ?? []).map((chapter) => chapter.book))]
    const activities: PlanActivity[] = []
    if (refs.length > 0) activities.push({ id: makeActivityId(index, 'read'), kind: 'read', label: `Ler ${describeRefs(refs)}`, refs, done: false })
    if (blueprint.cardsPerDay > 0 && blueprint.cardFilter !== undefined) {
      const filter = blueprint.cardFilter.books.length === 0 && dayBooks.length > 0 && blueprint.chapters.length > 0 ? { ...blueprint.cardFilter, books: dayBooks } : blueprint.cardFilter
      activities.push({ id: makeActivityId(index, 'cards'), kind: 'new-cards', label: `${blueprint.cardsPerDay} cartões novos`, filter, count: blueprint.cardsPerDay, done: false })
    }
    if (blueprint.includeReview && index > 0) activities.push({ id: makeActivityId(index, 'review'), kind: 'review', label: index === 1 ? 'Revisão do dia anterior' : 'Revisão acumulada', filter: blueprint.cardFilter, done: false })
    if (blueprint.includeQuiz && (index + 1) % 7 === 0) activities.push({ id: makeActivityId(index, 'quiz'), kind: 'quiz', label: 'Quiz semanal de fixação', filter: blueprint.cardFilter, count: 10, done: false })
    const title = blueprint.dayTitles?.[index] ?? (refs.length > 0 ? describeRefs(refs.slice(0, 2)) + (refs.length > 2 ? '…' : '') : `Dia ${index + 1}`)
    return { id: `day-${index + 1}`, index, date, title, activities }
  })
  return {
    id,
    name: blueprint.name,
    goal: blueprint.goal,
    templateId: blueprint.templateId,
    weekdays: blueprint.weekdays,
    minutesPerDay: blueprint.minutesPerDay,
    cardsPerDay: blueprint.cardsPerDay,
    startDate: dates[0] ?? blueprint.startDate,
    days,
    status: 'active',
    createdAt: now,
    updatedAt: now,
  }
}

export const isDayComplete = (day: PlanDay): boolean => day.activities.length > 0 && day.activities.every((activity) => activity.done)

export interface PlanProgress {
  completedDays: number
  pendingDays: number
  lateDays: number
  totalActivities: number
  doneActivities: number
  ratio: number
  today: PlanDay | null
  next: PlanDay[]
  endDate: string
}

export const planProgress = (plan: StudyPlan, today: string): PlanProgress => {
  const completed = plan.days.filter(isDayComplete)
  const pending = plan.days.filter((day) => !isDayComplete(day))
  const totalActivities = plan.days.reduce((total, day) => total + day.activities.length, 0)
  const doneActivities = plan.days.reduce((total, day) => total + day.activities.filter((activity) => activity.done).length, 0)
  const todayDay = pending.find((day) => day.date <= today) ?? null
  return {
    completedDays: completed.length,
    pendingDays: pending.length,
    lateDays: pending.filter((day) => day.date < today).length,
    totalActivities,
    doneActivities,
    ratio: totalActivities === 0 ? 0 : doneActivities / totalActivities,
    today: todayDay ?? (pending[0]?.date === today ? pending[0] : null),
    next: pending.filter((day) => day !== todayDay).slice(0, 5),
    endDate: plan.days[plan.days.length - 1]?.date ?? plan.startDate,
  }
}

const reassignPendingDates = (plan: StudyPlan, fromDate: string): StudyPlan => {
  const pending = plan.days.filter((day) => !isDayComplete(day))
  const dates = scheduleDates(fromDate, pending.length, plan.weekdays)
  let pointer = 0
  return {
    ...plan,
    days: plan.days.map((day) => {
      if (isDayComplete(day)) return day
      const date = dates[pointer] ?? day.date
      pointer += 1
      return { ...day, date }
    }),
  }
}

export const rescheduleLateDays = (plan: StudyPlan, today: string, now: number): StudyPlan => {
  if (plan.status !== 'active') return plan
  const hasLate = plan.days.some((day) => !isDayComplete(day) && day.date < today)
  if (!hasLate) return plan
  return { ...reassignPendingDates(plan, today), updatedAt: now }
}

export const pausePlan = (plan: StudyPlan, today: string, now: number): StudyPlan => ({ ...plan, status: 'paused', pausedAt: today, updatedAt: now })

export const resumePlan = (plan: StudyPlan, today: string, now: number): StudyPlan => {
  if (plan.status !== 'paused') return plan
  return { ...reassignPendingDates({ ...plan, status: 'active' }, today), pausedAt: undefined, updatedAt: now }
}

export const setActivityDone = (plan: StudyPlan, dayId: string, activityId: string, done: boolean, now: number): StudyPlan => {
  const days = plan.days.map((day) => {
    if (day.id !== dayId) return day
    const activities = day.activities.map((activity) => (activity.id === activityId ? { ...activity, done, doneAt: done ? now : undefined } : activity))
    const next = { ...day, activities }
    return { ...next, completedAt: isDayComplete(next) ? (day.completedAt ?? now) : undefined }
  })
  const finished = days.every(isDayComplete)
  return { ...plan, days, status: finished ? 'completed' : plan.status === 'completed' ? 'active' : plan.status, completedAt: finished ? (plan.completedAt ?? now) : undefined, updatedAt: now }
}

export const moveDay = (plan: StudyPlan, dayId: string, direction: -1 | 1, now: number): StudyPlan => {
  const index = plan.days.findIndex((day) => day.id === dayId)
  const target = index + direction
  const current = plan.days[index]
  const other = plan.days[target]
  if (current === undefined || other === undefined || isDayComplete(current) || isDayComplete(other)) return plan
  const days = [...plan.days]
  days[index] = { ...other, date: current.date, index: current.index }
  days[target] = { ...current, date: other.date, index: other.index }
  return { ...plan, days, updatedAt: now }
}

export const rescheduleDay = (plan: StudyPlan, dayId: string, date: string, now: number): StudyPlan => {
  const days = plan.days.map((day) => (day.id === dayId ? { ...day, date } : day))
  return { ...plan, days: [...days].sort((a, b) => (a.date === b.date ? a.index - b.index : a.date < b.date ? -1 : 1)), updatedAt: now }
}

export const updatePlanSettings = (plan: StudyPlan, changes: { name?: string; goal?: string; cardsPerDay?: number; weekdays?: number[]; minutesPerDay?: number }, today: string, now: number): StudyPlan => {
  const cardsPerDay = changes.cardsPerDay ?? plan.cardsPerDay
  const updated: StudyPlan = {
    ...plan,
    name: changes.name ?? plan.name,
    goal: changes.goal ?? plan.goal,
    minutesPerDay: changes.minutesPerDay ?? plan.minutesPerDay,
    weekdays: changes.weekdays ?? plan.weekdays,
    cardsPerDay,
    days: plan.days.map((day) =>
      isDayComplete(day)
        ? day
        : { ...day, activities: day.activities.map((activity) => (activity.kind === 'new-cards' && !activity.done ? { ...activity, count: cardsPerDay, label: `${cardsPerDay} cartões novos` } : activity)) },
    ),
    updatedAt: now,
  }
  if (changes.weekdays === undefined) return updated
  const firstPending = updated.days.find((day) => !isDayComplete(day))
  const from = firstPending === undefined ? today : firstPending.date < today ? today : firstPending.date
  return reassignPendingDates(updated, from)
}

export const daysBehind = (plan: StudyPlan, today: string): number => {
  const firstPending = plan.days.find((day) => !isDayComplete(day))
  return firstPending === undefined ? 0 : Math.max(0, diffDays(firstPending.date, today))
}
