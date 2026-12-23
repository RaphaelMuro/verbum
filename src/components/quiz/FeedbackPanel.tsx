import { BookOpen, CircleCheck, CircleX, Lightbulb } from 'lucide-react'
import type { QuizFeedback } from '@/services/quiz/quizTypes'
import { formatRef } from '@/utils/references'
import { cx } from '@/utils/cx'

export const FeedbackPanel = ({ feedback, correct, onOpenReference }: { feedback: QuizFeedback; correct: boolean; onOpenReference: (ref: string) => void }) => (
  <section aria-live="polite" className={cx('rounded-2xl border p-4', correct ? 'border-success/40 bg-success-soft' : 'border-danger/40 bg-danger-soft')}>
    <p className={cx('flex items-center gap-2 font-semibold', correct ? 'text-success' : 'text-danger')}>
      {correct ? <CircleCheck size={20} aria-hidden /> : <CircleX size={20} aria-hidden />}
      {correct ? 'Correto' : 'Não foi desta vez'}
    </p>
    <div className="mt-3 space-y-3 text-[0.95rem] text-ink">
      <p>
        <span className="text-muted">Resposta correta: </span>
        <span className="font-semibold">{feedback.answer}</span>
      </p>
      {feedback.explanation !== '' && <p className="text-pretty">{feedback.explanation}</p>}
      <button type="button" onClick={() => onOpenReference(feedback.ref)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg font-serif text-accent hover:underline">
        <BookOpen size={16} aria-hidden />
        {formatRef(feedback.ref)}
      </button>
      {feedback.context !== undefined && feedback.context !== '' && (
        <p className="text-sm text-muted">
          <span className="font-semibold text-ink">Contexto: </span>
          {feedback.context}
        </p>
      )}
      {feedback.curiosity !== undefined && (
        <div className="rounded-xl bg-surface/70 p-3 text-sm">
          <p className="flex items-center gap-1.5 font-semibold">
            <Lightbulb size={15} className="text-accent" aria-hidden />
            Curiosidade relacionada
          </p>
          <p className="mt-1">{feedback.curiosity.front}</p>
          <p className="mt-0.5 font-medium">
            {feedback.curiosity.answer} <span className="font-serif text-muted">({formatRef(feedback.curiosity.ref, 'short')})</span>
          </p>
        </div>
      )}
    </div>
  </section>
)
