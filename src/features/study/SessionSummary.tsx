import { CircleCheck, CircleX, Clock, House, RotateCcw, Sparkles, Target } from 'lucide-react'
import { Link } from 'react-router'
import { Button, ButtonLink } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { StatTile } from '@/components/ui/StatTile'
import type { Flashcard } from '@/types/content'
import type { SessionResult } from '@/types/progress'
import { isCorrectGrade } from '@/services/scheduler/scheduler'
import { xpRewards } from '@/services/progress/levels'
import { formatDuration } from '@/utils/date'
import { formatPercent } from '@/utils/text'
import { paths } from '@/routes/paths'

interface SessionSummaryProps {
  results: SessionResult[]
  cardById: Map<string, Flashcard>
  completed: boolean
  elapsedMs: number
  onReviewMistakes: (cardIds: string[]) => void
}

export const SessionSummary = ({ results, cardById, completed, elapsedMs, onReviewMistakes }: SessionSummaryProps) => {
  const correct = results.filter((result) => isCorrectGrade(result.grade)).length
  const mistakes = [...new Set(results.filter((result) => !isCorrectGrade(result.grade)).map((result) => result.cardId))]
  const xp = results.reduce((total, result) => total + xpRewards[result.grade], 0) + (completed ? xpRewards.sessionCompleted : 0)
  return (
    <div className="space-y-6 py-4">
      <div className="text-center">
        <div className="mx-auto mb-4 grid size-16 place-items-center rounded-3xl bg-accent-soft text-accent">
          <Sparkles size={28} aria-hidden />
        </div>
        <h1 className="font-serif text-3xl font-semibold">{completed ? 'Sessão concluída' : 'Sessão encerrada'}</h1>
        <p className="mt-2 text-muted">{results.length === 0 ? 'Nenhum cartão foi respondido.' : 'Seu progresso foi salvo e as próximas revisões já foram agendadas.'}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatTile icon={Target} label="Respondidos" value={results.length} />
        <StatTile icon={CircleCheck} label="Acertos" value={results.length === 0 ? '—' : formatPercent(correct / results.length)} />
        <StatTile icon={Clock} label="Tempo" value={formatDuration(elapsedMs)} />
        <StatTile icon={Sparkles} label="XP" value={`+${xp}`} tone="accent" />
      </div>
      {mistakes.length > 0 && (
        <Card>
          <h2 className="font-serif text-lg font-semibold">Para revisar</h2>
          <ul className="mt-2 divide-y divide-line">
            {mistakes.map((id) => {
              const card = cardById.get(id)
              if (card === undefined) return null
              return (
                <li key={id}>
                  <Link to={paths.card(id)} className="flex min-h-12 items-start gap-3 py-2.5">
                    <CircleX size={18} className="mt-0.5 shrink-0 text-danger" aria-hidden />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium">{card.front}</span>
                      <span className="block text-sm text-muted">{card.answer}</span>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </Card>
      )}
      <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
        {mistakes.length > 0 && (
          <Button icon={RotateCcw} onClick={() => onReviewMistakes(mistakes)}>
            Revisar erros agora
          </Button>
        )}
        <ButtonLink to={paths.study} variant="secondary">
          Novo estudo
        </ButtonLink>
        <ButtonLink to={paths.home} variant="ghost" icon={House}>
          Início
        </ButtonLink>
      </div>
    </div>
  )
}
