import type { QuizKind } from '@/services/quiz/quizTypes'
import { paths } from '@/routes/paths'

export const quizPath = (kinds: QuizKind[]): string => `${paths.quiz}?tipos=${kinds.join(',')}&n=10`

export const mixedKinds: QuizKind[] = ['multiple-choice', 'complete-verse', 'true-false', 'identify-book', 'who-am-i']

export const games: Array<{ label: string; kinds: QuizKind[] }> = [
  { label: 'Marcar X', kinds: ['multiple-choice'] },
  { label: 'Completar versículo', kinds: ['complete-verse'] },
  { label: 'Verdadeiro ou falso', kinds: ['true-false'] },
  { label: 'Quem sou eu?', kinds: ['who-am-i', 'clues', 'secondary-characters'] },
  { label: 'Qual é o livro?', kinds: ['identify-book'] },
  { label: 'Colocar em ordem', kinds: ['order-books', 'order-events'] },
]
