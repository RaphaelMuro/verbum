import { Layers, ListChecks } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { usePractice, type PracticeOptions } from '@/components/practice/usePractice'
import { cx } from '@/utils/cx'

export const PracticePanel = ({ className, ...options }: PracticeOptions & { description?: string; className?: string }) => {
  const { cardCount, quizAvailable, startFlashcards, startQuiz } = usePractice(options)
  if (cardCount === 0 && !quizAvailable) return null
  return (
    <section aria-label="Teste-se" className={cx('mb-5 flex gap-3', className)}>
      {cardCount > 0 && (
        <Button icon={Layers} onClick={startFlashcards} className="flex-1 sm:flex-none">
          Flashcards
        </Button>
      )}
      {quizAvailable && (
        <Button variant="secondary" icon={ListChecks} onClick={startQuiz} className="flex-1 sm:flex-none">
          Marcar X
        </Button>
      )}
    </section>
  )
}
