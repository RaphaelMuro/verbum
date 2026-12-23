import { CircleCheck, CircleX, RotateCcw } from 'lucide-react'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ProgressRing } from '@/components/ui/Progress'
import { quizKindLabels } from '@/services/quiz/quizTypes'
import type { AnsweredQuestion } from '@/features/quiz/useQuizEngine'
import { formatRef } from '@/utils/references'
import { paths } from '@/routes/paths'
import { xpRewards } from '@/services/progress/levels'

const verdict = (ratio: number): string => {
  if (ratio >= 0.9) return 'Excelente domínio.'
  if (ratio >= 0.7) return 'Muito bom. Continue revisando.'
  if (ratio >= 0.5) return 'Bom começo. Vale revisar os pontos abaixo.'
  return 'Use a correção abaixo para aprender com cada erro.'
}

export const QuizResult = ({ answers, title, onRestart }: { answers: AnsweredQuestion[]; title: string; onRestart: () => void }) => {
  const correct = answers.filter((answer) => answer.correct).length
  const ratio = answers.length === 0 ? 0 : correct / answers.length
  const score = Math.round(ratio * 100) / 10
  const xp = answers.reduce((total, answer) => total + (answer.correct ? xpRewards.quizCorrect : xpRewards.quizWrong), 0)
  return (
    <div className="space-y-6">
      <Card className="flex flex-col items-center gap-4 py-8 text-center sm:flex-row sm:text-left">
        <ProgressRing value={ratio} size={112} stroke={10} label="Aproveitamento">
          <span className="font-serif text-2xl font-semibold tabular-nums">{score.toLocaleString('pt-BR')}</span>
        </ProgressRing>
        <div>
          <p className="text-sm text-muted">{title}</p>
          <h1 className="font-serif text-2xl font-semibold">
            {correct} de {answers.length} corretas
          </h1>
          <p className="mt-1 text-muted">{verdict(ratio)}</p>
          <p className="mt-1 text-sm text-accent">+{xp} XP</p>
        </div>
      </Card>
      <section>
        <h2 className="mb-3 font-serif text-xl font-semibold">Correção comentada</h2>
        <ol className="space-y-3">
          {answers.map(({ question, correct: isCorrect }, index) => (
            <li key={question.id} className="rounded-2xl border border-line bg-surface p-4">
              <div className="flex items-start gap-3">
                {isCorrect ? <CircleCheck size={20} className="mt-0.5 shrink-0 text-success" aria-label="Correta" /> : <CircleX size={20} className="mt-0.5 shrink-0 text-danger" aria-label="Incorreta" />}
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted">
                    {index + 1}. {quizKindLabels[question.kind]}
                  </p>
                  <p className="font-medium">{question.prompt}</p>
                  {question.format === 'choice' && question.quote !== undefined && <p className="mt-1 font-serif text-sm text-muted">{question.quote}</p>}
                  <p className="mt-2 text-sm">
                    <span className="text-muted">Resposta: </span>
                    <span className="font-semibold">{question.feedback.answer}</span>
                  </p>
                  <p className="mt-1 text-sm text-muted">{question.feedback.explanation}</p>
                  <p className="mt-1 font-serif text-sm text-accent">{formatRef(question.feedback.ref)}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
        <Button icon={RotateCcw} onClick={onRestart}>
          Jogar novamente
        </Button>
        <ButtonLink to={paths.study} variant="secondary">
          Outros modos
        </ButtonLink>
      </div>
    </div>
  )
}
