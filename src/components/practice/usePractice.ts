import { useMemo } from 'react'
import { useNavigate } from 'react-router'
import { useCatalog } from '@/hooks/useCatalog'
import { useStartSession } from '@/hooks/useStartSession'
import { useSettings } from '@/app/SettingsProvider'
import { cardInReadBooks, emptyFilter, isTargetedFilter, matchesFilter, readBooksScope } from '@/services/content/cardFilter'
import { choicePool } from '@/services/quiz/quizGenerator'
import { defaultScopeKinds, type PracticeScope } from '@/components/practice/practiceScope'
import type { QuizKind } from '@/services/quiz/quizTypes'
import type { CardFilter } from '@/types/progress'
import { paths } from '@/routes/paths'

const minimumChoiceCards = 4

const catalogWideKinds: QuizKind[] = ['kinship', 'order-events', 'match-professions', 'match-prophecies', 'identify-book', 'order-books', 'complete-verse']

export interface PracticeOptions {
  title: string
  filter: Partial<CardFilter>
  quizKinds?: QuizKind[]
}

export const usePractice = ({ title, filter, quizKinds = defaultScopeKinds }: PracticeOptions) => {
  const catalog = useCatalog()
  const { settings } = useSettings()
  const start = useStartSession()
  const navigate = useNavigate()
  const filterKey = JSON.stringify(filter)
  const fullFilter = useMemo<CardFilter>(() => ({ ...emptyFilter(), ...(JSON.parse(filterKey) as Partial<CardFilter>) }), [filterKey])
  const readBooks = useMemo(() => (isTargetedFilter(fullFilter) ? undefined : readBooksScope(settings.readBooks, settings.onlyReadBooks)), [fullFilter, settings.readBooks, settings.onlyReadBooks])
  const matching = useMemo(() => catalog.cards.filter((card) => matchesFilter(card, fullFilter) && cardInReadBooks(card, readBooks)), [catalog, fullFilter, readBooks])
  const cardCount = matching.length
  const choiceCount = useMemo(() => matching.filter((card) => choicePool.has(card.pool)).length, [matching])
  const quizAvailable = quizKinds.some((kind) => catalogWideKinds.includes(kind)) || choiceCount >= minimumChoiceCards
  const startFlashcards = () => start({ config: { filter: fullFilter, kind: 'random', order: 'priority', size: Math.min(cardCount, settings.sessionSize), reverse: false, title } })
  const startQuiz = () => {
    const scope: PracticeScope = { title, filter: fullFilter, kinds: quizKinds }
    navigate(paths.quiz, { state: { scope } })
  }
  return { cardCount, quizAvailable, startFlashcards, startQuiz }
}
