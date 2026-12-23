import { buildPlan, type ChapterRef, type PlanBlueprint } from '@/services/plans/planEngine'
import { filterCards } from '@/services/content/cardFilter'
import type { PlanTemplate } from '@/data/plans/templates'
import type { Flashcard } from '@/types/content'
import type { CardFilter, StudyPlan } from '@/types/progress'

export interface PlanOptions {
  startDate: string
  weekdays: number[]
  days?: number
  cardsPerDay?: number
  name?: string
}

export const blueprintFromTemplate = (template: PlanTemplate, options: PlanOptions): PlanBlueprint => ({
  name: options.name ?? template.name,
  goal: template.goal,
  templateId: template.id,
  days: options.days ?? template.days,
  startDate: options.startDate,
  weekdays: options.weekdays,
  minutesPerDay: template.minutesPerDay,
  cardsPerDay: options.cardsPerDay ?? template.cardsPerDay,
  chapters: template.chapters(),
  cardFilter: template.filter,
  includeReview: template.filter !== undefined,
  includeQuiz: template.includeQuiz,
})

export interface CustomPlanInput {
  name: string
  goal: string
  chapters: ChapterRef[]
  filter: CardFilter | undefined
  days: number
  cardsPerDay: number
  minutesPerDay: number
  includeQuiz: boolean
  startDate: string
  weekdays: number[]
}

export const blueprintFromCustom = (input: CustomPlanInput): PlanBlueprint => ({
  name: input.name.trim(),
  goal: input.goal.trim(),
  days: input.days,
  startDate: input.startDate,
  weekdays: input.weekdays,
  minutesPerDay: input.minutesPerDay,
  cardsPerDay: input.filter === undefined ? 0 : input.cardsPerDay,
  chapters: input.chapters,
  cardFilter: input.filter,
  includeReview: input.filter !== undefined,
  includeQuiz: input.includeQuiz && input.filter !== undefined,
})

const hasCards = (cards: Flashcard[], filter: CardFilter | undefined): boolean => filter !== undefined && filterCards(cards, filter).length > 0

export const createPlanFromBlueprint = (blueprint: PlanBlueprint, cards: Flashcard[], id: string, now: number): StudyPlan => {
  const baseAvailable = hasCards(cards, blueprint.cardFilter)
  const plan = buildPlan(baseAvailable ? blueprint : { ...blueprint, cardFilter: undefined, includeReview: false, includeQuiz: false }, id, now)
  return {
    ...plan,
    days: plan.days
      .map((day) => ({
        ...day,
        activities: day.activities.flatMap((activity) => {
          if (activity.kind !== 'new-cards') return [activity]
          if (hasCards(cards, activity.filter)) return [activity]
          return blueprint.cardFilter !== undefined && baseAvailable ? [{ ...activity, filter: blueprint.cardFilter }] : []
        }),
      }))
      .filter((day) => day.activities.length > 0),
  }
}

export const countPlanCards = (cards: Flashcard[], filter: CardFilter | undefined): number => (filter === undefined ? 0 : filterCards(cards, filter).length)
