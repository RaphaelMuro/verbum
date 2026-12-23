import type { Difficulty, Flashcard, RefString } from '@/types/content'

export type QuizKind =
  | 'multiple-choice'
  | 'true-false'
  | 'complete-verse'
  | 'who-am-i'
  | 'clues'
  | 'identify-book'
  | 'identify-chapter'
  | 'order-events'
  | 'kinship'
  | 'match-professions'
  | 'match-prophecies'
  | 'secondary-characters'
  | 'typing'
  | 'order-books'

export interface QuizFeedback {
  answer: string
  explanation: string
  ref: RefString
  context?: string
  curiosity?: { front: string; answer: string; ref: RefString }
}

interface QuizBase {
  id: string
  kind: QuizKind
  topic: string
  level: Difficulty
  prompt: string
  feedback: QuizFeedback
  card?: Flashcard
}

export interface ChoiceQuestion extends QuizBase {
  format: 'choice'
  quote?: string
  clues?: string[]
  options: string[]
  answerIndex: number
}

export interface TrueFalseQuestion extends QuizBase {
  format: 'true-false'
  statement: string
  value: boolean
}

export interface TypingQuestion extends QuizBase {
  format: 'typing'
  answer: string
}

export interface OrderQuestion extends QuizBase {
  format: 'order'
  items: string[]
  shuffled: string[]
}

export interface MatchQuestion extends QuizBase {
  format: 'match'
  pairs: Array<{ left: string; right: string }>
  rightOptions: string[]
}

export type QuizQuestion = ChoiceQuestion | TrueFalseQuestion | TypingQuestion | OrderQuestion | MatchQuestion

export type QuizResponse =
  | { format: 'choice'; index: number }
  | { format: 'true-false'; value: boolean }
  | { format: 'typing'; text: string }
  | { format: 'order'; items: string[] }
  | { format: 'match'; rights: string[] }

export const quizKindLabels: Record<QuizKind, string> = {
  'multiple-choice': 'Múltipla escolha',
  'true-false': 'Verdadeiro ou falso',
  'complete-verse': 'Complete o versículo',
  'who-am-i': 'Quem sou eu?',
  clues: 'Descubra o personagem pelas pistas',
  'identify-book': 'Identifique o livro',
  'identify-chapter': 'Identifique o capítulo',
  'order-events': 'Organize os acontecimentos',
  kinship: 'Identifique os parentescos',
  'match-professions': 'Associe personagens e profissões',
  'match-prophecies': 'Associe profecias e cumprimentos',
  'secondary-characters': 'Personagens secundários',
  typing: 'Digite a resposta',
  'order-books': 'Ordene os livros',
}

export const quizKinds = Object.keys(quizKindLabels) as QuizKind[]
