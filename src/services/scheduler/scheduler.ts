import type { Flashcard } from '@/types/content'
import type { Grade, MasteryStatus, ReviewState } from '@/types/progress'
import { DAY_MS, endOfDay } from '@/utils/date'

export interface SchedulerConfig {
  learningSteps: number[]
  relearningSteps: number[]
  graduatingInterval: number
  easyInterval: number
  startingEase: number
  minimumEase: number
  maximumInterval: number
  hardFactor: number
  easyBonus: number
  lapseFactor: number
  masteredInterval: number
  attentionLapses: number
}

export const defaultSchedulerConfig: SchedulerConfig = {
  learningSteps: [1, 10],
  relearningSteps: [10],
  graduatingInterval: 1,
  easyInterval: 4,
  startingEase: 2.5,
  minimumEase: 1.3,
  maximumInterval: 3650,
  hardFactor: 1.2,
  easyBonus: 1.3,
  lapseFactor: 0.5,
  masteredInterval: 21,
  attentionLapses: 3,
}

const MINUTE_MS = 60_000

export const grades: Grade[] = ['again', 'hard', 'good', 'easy']

export const isCorrectGrade = (grade: Grade): boolean => grade !== 'again'

const clampInterval = (days: number, config: SchedulerConfig): number =>
  Math.min(config.maximumInterval, Math.max(1, Math.round(days)))

export const createReviewState = (card: Pick<Flashcard, 'id' | 'category' | 'books'>, now: number, config = defaultSchedulerConfig): ReviewState => ({
  cardId: card.id,
  phase: 'learning',
  ease: config.startingEase,
  interval: 0,
  step: 0,
  due: now,
  reps: 0,
  lapses: 0,
  correct: 0,
  wrong: 0,
  streak: 0,
  lastGrade: 'good',
  lastReviewed: 0,
  firstReviewed: now,
  category: card.category,
  books: card.books,
})

const stepDelay = (steps: number[], step: number, grade: Grade): number => {
  const current = steps[Math.min(step, steps.length - 1)] ?? 1
  if (grade === 'again') return (steps[0] ?? 1) * MINUTE_MS
  if (grade === 'hard') {
    const next = steps[step + 1]
    return (next === undefined ? current * 1.5 : (current + next) / 2) * MINUTE_MS
  }
  return current * MINUTE_MS
}

const scheduleSteps = (state: ReviewState, grade: Grade, now: number, config: SchedulerConfig): ReviewState => {
  const steps = state.phase === 'learning' ? config.learningSteps : config.relearningSteps
  if (grade === 'easy') {
    const interval = state.phase === 'learning' ? config.easyInterval : clampInterval(state.interval + 1, config)
    return { ...state, phase: 'review', step: 0, interval, due: now + interval * DAY_MS }
  }
  if (grade === 'again') return { ...state, step: 0, due: now + stepDelay(steps, 0, 'again') }
  if (grade === 'hard') return { ...state, due: now + stepDelay(steps, state.step, 'hard') }
  const nextStep = state.step + 1
  if (nextStep >= steps.length) {
    const interval = state.phase === 'learning' ? config.graduatingInterval : clampInterval(state.interval, config)
    return { ...state, phase: 'review', step: 0, interval, due: now + interval * DAY_MS }
  }
  return { ...state, step: nextStep, due: now + (steps[nextStep] ?? 1) * MINUTE_MS }
}

const scheduleReview = (state: ReviewState, grade: Grade, now: number, config: SchedulerConfig): ReviewState => {
  if (grade === 'again') {
    const interval = clampInterval(state.interval * config.lapseFactor, config)
    return {
      ...state,
      phase: 'relearning',
      step: 0,
      interval,
      lapses: state.lapses + 1,
      ease: Math.max(config.minimumEase, state.ease - 0.2),
      due: now + (config.relearningSteps[0] ?? 10) * MINUTE_MS,
    }
  }
  const overdueDays = Math.max(0, (now - state.due) / DAY_MS)
  if (grade === 'hard') {
    const interval = clampInterval(Math.max(state.interval + 1, state.interval * config.hardFactor), config)
    return { ...state, interval, ease: Math.max(config.minimumEase, state.ease - 0.15), due: now + interval * DAY_MS }
  }
  if (grade === 'good') {
    const interval = clampInterval(Math.max(state.interval + 1, (state.interval + overdueDays / 2) * state.ease), config)
    return { ...state, interval, due: now + interval * DAY_MS }
  }
  const interval = clampInterval(Math.max(state.interval + 2, (state.interval + overdueDays) * state.ease * config.easyBonus), config)
  return { ...state, interval, ease: state.ease + 0.15, due: now + interval * DAY_MS }
}

export const scheduleReviewState = (state: ReviewState, grade: Grade, now: number, config = defaultSchedulerConfig): ReviewState => {
  const scheduled = state.phase === 'review' ? scheduleReview(state, grade, now, config) : scheduleSteps(state, grade, now, config)
  const correct = isCorrectGrade(grade)
  return {
    ...scheduled,
    reps: state.reps + 1,
    correct: state.correct + (correct ? 1 : 0),
    wrong: state.wrong + (correct ? 0 : 1),
    streak: correct ? state.streak + 1 : 0,
    lastGrade: grade,
    lastReviewed: now,
  }
}

export const previewIntervals = (state: ReviewState, now: number, config = defaultSchedulerConfig): Record<Grade, number> => {
  const entries = grades.map((grade) => [grade, scheduleReviewState(state, grade, now, config).due - now] as const)
  return Object.fromEntries(entries) as Record<Grade, number>
}

export const masteryOf = (state: ReviewState | undefined, config = defaultSchedulerConfig): MasteryStatus => {
  if (state === undefined || state.reps === 0) return 'new'
  const attempts = state.correct + state.wrong
  const errorRate = attempts === 0 ? 0 : state.wrong / attempts
  if (state.lapses >= config.attentionLapses || (attempts >= 4 && errorRate >= 0.5)) return 'attention'
  if (state.phase !== 'review') return 'learning'
  if (state.interval >= config.masteredInterval) return 'mastered'
  return 'review'
}

export const masteryLabels: Record<MasteryStatus, string> = {
  new: 'Novo',
  learning: 'Em aprendizagem',
  review: 'Em revisão',
  mastered: 'Dominado',
  attention: 'Necessita de atenção',
}

export const masteryScore = (state: ReviewState | undefined, config = defaultSchedulerConfig): number => {
  if (state === undefined || state.reps === 0) return 0
  if (state.phase !== 'review') return 0.15
  return Math.min(1, 0.35 + (state.interval / config.masteredInterval) * 0.65)
}

export const retentionOf = (state: ReviewState): number => {
  const attempts = state.correct + state.wrong
  return attempts === 0 ? 0 : state.correct / attempts
}

export const isDue = (state: ReviewState, now: number): boolean =>
  state.phase === 'review' ? state.due <= endOfDay(now) : state.due <= now + 20 * MINUTE_MS

export const reviewPriority = (state: ReviewState, now: number): number => {
  const overdue = Math.max(0, now - state.due) / DAY_MS
  const lapsesWeight = state.lapses * 2
  const learningWeight = state.phase === 'review' ? 0 : 5
  return overdue + lapsesWeight + learningWeight + (state.lastGrade === 'again' ? 3 : 0)
}

export const gradeLabels: Record<Grade, string> = {
  again: 'Errei',
  hard: 'Difícil',
  good: 'Acertei',
  easy: 'Muito fácil',
}
