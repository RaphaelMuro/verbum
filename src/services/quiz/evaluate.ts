import type { QuizQuestion, QuizResponse } from '@/services/quiz/quizTypes'
import { isTypedAnswerCorrect } from '@/utils/text'

export const evaluateResponse = (question: QuizQuestion, response: QuizResponse): boolean => {
  if (question.format === 'choice' && response.format === 'choice') return response.index === question.answerIndex
  if (question.format === 'true-false' && response.format === 'true-false') return response.value === question.value
  if (question.format === 'typing' && response.format === 'typing') return isTypedAnswerCorrect(response.text, question.answer)
  if (question.format === 'order' && response.format === 'order') return response.items.length === question.items.length && response.items.every((item, index) => item === question.items[index])
  if (question.format === 'match' && response.format === 'match') return question.pairs.every((pair, index) => response.rights[index] === pair.right)
  return false
}
