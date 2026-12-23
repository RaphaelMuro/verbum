import type { Difficulty } from '@/types/content'
import { difficultyOrder } from '@/services/content/cardFilter'

export interface AdaptiveState {
  level: Difficulty
  streak: number
  recent: boolean[]
}

export const adaptiveStateKey = 'quizLevel'

export const initialAdaptiveState = (level: Difficulty = 'beginner'): AdaptiveState => ({ level, streak: 0, recent: [] })

const shift = (level: Difficulty, amount: number): Difficulty => {
  const index = Math.min(difficultyOrder.length - 1, Math.max(0, difficultyOrder.indexOf(level) + amount))
  return difficultyOrder[index] ?? level
}

export const adaptLevel = (state: AdaptiveState, correct: boolean): AdaptiveState => {
  const recent = [...state.recent, correct].slice(-4)
  const streak = correct ? state.streak + 1 : 0
  if (streak >= 3) return { level: shift(state.level, 1), streak: 0, recent: [] }
  if (recent.filter((value) => !value).length >= 2) return { level: shift(state.level, -1), streak: 0, recent: [] }
  return { level: state.level, streak, recent }
}
