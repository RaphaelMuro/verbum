import { useCallback, useMemo, useRef, useState } from 'react'
import { useCatalog } from '@/hooks/useCatalog'
import { cardInReadBooks, isTargetedFilter, matchesFilter } from '@/services/content/cardFilter'
import { adaptiveStateKey, adaptLevel, initialAdaptiveState, type AdaptiveState } from '@/services/quiz/adaptive'
import { evaluateResponse } from '@/services/quiz/evaluate'
import { generateQuestion, generateQuiz, type QuizContext } from '@/services/quiz/quizGenerator'
import type { QuizKind, QuizQuestion, QuizResponse } from '@/services/quiz/quizTypes'
import { recordQuizAnswer } from '@/services/progress/reviewService'
import type { Difficulty } from '@/types/content'
import { writeValue } from '@/services/database/db'
import type { CardFilter } from '@/types/progress'

export interface QuizSetup {
  kinds: QuizKind[]
  size: number
  level: Difficulty | 'adaptive'
  filter: CardFilter
  exam: boolean
  readBooks?: Set<string>
  saved?: AdaptiveState
}

export interface AnsweredQuestion {
  question: QuizQuestion
  response: QuizResponse
  correct: boolean
}

export const useQuizEngine = (setup: QuizSetup) => {
  const catalog = useCatalog()
  const [initial] = useState<AdaptiveState>(() => (setup.level === 'adaptive' ? (setup.saved ?? initialAdaptiveState()) : initialAdaptiveState(setup.level)))
  const startLevel = initial.level
  const adaptive = useRef(initial)
  const context = useMemo<QuizContext>(() => {
    const matching = catalog.cards.filter((card) => matchesFilter(card, setup.filter))
    const scoped = isTargetedFilter(setup.filter) ? matching : matching.filter((card) => cardInReadBooks(card, setup.readBooks))
    const filtered = scoped.length >= 12 ? scoped : matching
    return { catalog, cards: filtered.length > 0 ? filtered : catalog.cards, level: startLevel, random: Math.random, used: new Set() }
  }, [catalog, setup.filter, setup.readBooks, startLevel])
  const [questions, setQuestions] = useState<QuizQuestion[]>(() => (setup.exam ? generateQuiz(context, setup.kinds, setup.size) : [generateQuestion(context, setup.kinds)].filter((item): item is QuizQuestion => item !== null)))
  const [answers, setAnswers] = useState<AnsweredQuestion[]>([])
  const [index, setIndex] = useState(0)
  const startedAt = useRef(Date.now())
  const questionStart = useRef(Date.now())

  const current = questions[index]
  const currentAnswer = answers.find((answer) => answer.question.id === current?.id) ?? null
  const finished = setup.exam ? answers.length >= questions.length && questions.length > 0 && index >= questions.length : index >= setup.size || (current === undefined && answers.length > 0)

  const answer = useCallback(
    (response: QuizResponse) => {
      if (current === undefined || currentAnswer !== null) return
      const correct = evaluateResponse(current, response)
      setAnswers((list) => [...list, { question: current, response, correct }])
      void recordQuizAnswer({ topic: current.topic, correct, level: current.level, elapsedMs: Date.now() - questionStart.current, card: current.card })
      if (setup.level === 'adaptive') {
        adaptive.current = adaptLevel(adaptive.current, correct)
        context.level = adaptive.current.level
        void writeValue(adaptiveStateKey, adaptive.current)
      }
    },
    [current, currentAnswer, setup.level, context],
  )

  const next = useCallback(() => {
    questionStart.current = Date.now()
    if (!setup.exam && index + 1 < setup.size && questions.length <= index + 1) {
      const question = generateQuestion(context, setup.kinds)
      if (question !== null) setQuestions((list) => [...list, question])
    }
    setIndex((value) => value + 1)
  }, [setup.exam, setup.size, setup.kinds, index, questions.length, context])

  return {
    questions,
    answers,
    index,
    current: finished ? undefined : current,
    currentAnswer,
    answer,
    next,
    finished,
    total: setup.exam ? questions.length : setup.size,
    level: adaptive.current.level,
    elapsedMs: Date.now() - startedAt.current,
  }
}
