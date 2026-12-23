import type { QuizKind } from '@/services/quiz/quizTypes'
import type { CardFilter } from '@/types/progress'

export interface PracticeScope {
  title: string
  filter: CardFilter
  kinds: QuizKind[]
}

export const defaultScopeKinds: QuizKind[] = ['multiple-choice', 'true-false']

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

export const readPracticeScope = (state: unknown): PracticeScope | null => {
  if (!isRecord(state) || !isRecord(state.scope)) return null
  const scope = state.scope
  if (typeof scope.title !== 'string' || !isRecord(scope.filter) || !Array.isArray(scope.kinds)) return null
  return scope as unknown as PracticeScope
}
