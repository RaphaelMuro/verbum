import { useEffect, useMemo, useState } from 'react'
import { useSettings } from '@/app/SettingsProvider'
import { ArrowRight, Puzzle, X } from 'lucide-react'
import { useNavigate } from 'react-router'
import { Button, IconButton } from '@/components/ui/Button'
import { ProgressBar } from '@/components/ui/Progress'
import { EmptyState, PageSkeleton } from '@/components/ui/States'
import { QuestionCard } from '@/components/quiz/QuestionCard'
import { FeedbackPanel } from '@/components/quiz/FeedbackPanel'
import { PassageModal } from '@/components/bible/PassageModal'
import { QuizResult } from '@/features/quiz/QuizResult'
import { useQuizEngine, type QuizSetup } from '@/features/quiz/useQuizEngine'
import { difficultyLabels, readBooksScope } from '@/services/content/cardFilter'
import { useHotkeys } from '@/hooks/useHotkeys'
import { paths } from '@/routes/paths'
import { checkAchievements } from '@/services/achievements/achievementService'
import { refreshStreak } from '@/services/progress/reviewService'
import { adaptiveStateKey, initialAdaptiveState, type AdaptiveState } from '@/services/quiz/adaptive'
import { readValue } from '@/services/database/db'
import { useCatalog } from '@/hooks/useCatalog'
import { useToast } from '@/components/ui/Toast'

interface QuizRunnerProps {
  setup: QuizSetup
  title: string
  onRestart: () => void
}

export const QuizRunner = (props: QuizRunnerProps) => {
  const [saved, setSaved] = useState<AdaptiveState>()
  useEffect(() => {
    void readValue(adaptiveStateKey, initialAdaptiveState()).then(setSaved)
  }, [])
  const setup = useMemo(() => ({ ...props.setup, saved }), [props.setup, saved])
  return saved === undefined ? <PageSkeleton /> : <QuizSession {...props} setup={setup} />
}

const QuizSession = ({ setup, title, onRestart }: QuizRunnerProps) => {
  const { settings } = useSettings()
  const readBooks = useMemo(() => readBooksScope(settings.readBooks, settings.onlyReadBooks), [settings.readBooks, settings.onlyReadBooks])
  const scopedSetup = useMemo(() => ({ ...setup, readBooks }), [setup, readBooks])
  const engine = useQuizEngine(scopedSetup)
  const navigate = useNavigate()
  const catalog = useCatalog()
  const { notify } = useToast()
  const [passage, setPassage] = useState<string | null>(null)
  const [closed, setClosed] = useState(false)
  const showFeedback = !setup.exam

  const goNext = () => {
    const last = engine.index + 1 >= engine.total
    engine.next()
    if (last) {
      void refreshStreak().then(() => checkAchievements(catalog.cards)).then((unlocked) => unlocked.forEach((achievement) => notify({ tone: 'achievement', title: `Conquista: ${achievement.title}`, description: achievement.description })))
    }
  }

  useHotkeys({ Enter: () => engine.currentAnswer !== null && goNext(), ArrowRight: () => engine.currentAnswer !== null && goNext() }, engine.currentAnswer !== null)

  if (engine.questions.length === 0)
    return <EmptyState icon={Puzzle} title="Sem perguntas disponíveis" description="Não há conteúdo suficiente para este tipo de pergunta com os filtros escolhidos." action={<Button onClick={() => navigate(paths.study)}>Voltar</Button>} />

  if (engine.finished || closed) return <QuizResult answers={engine.answers} title={title} onRestart={onRestart} />

  const current = engine.current
  if (current === undefined) return <QuizResult answers={engine.answers} title={title} onRestart={onRestart} />

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center gap-3">
        <IconButton icon={X} label="Encerrar quiz" onClick={() => setClosed(true)} />
        <div className="flex-1">
          <div className="flex justify-between text-sm">
            <span className="font-medium">{title}</span>
            <span className="text-muted tabular-nums">
              {engine.index + 1} / {engine.total}
            </span>
          </div>
          <ProgressBar value={engine.answers.length / Math.max(1, engine.total)} label="Progresso do quiz" size="sm" tone="accent" className="mt-1.5" />
        </div>
      </div>
      {setup.level === 'adaptive' && <p className="text-xs text-muted">Nível adaptativo: {difficultyLabels[engine.level]}</p>}
      <QuestionCard key={current.id} question={current} response={engine.currentAnswer?.response ?? null} onAnswer={engine.answer} showCorrection={showFeedback} />
      {engine.currentAnswer !== null && (
        <>
          {showFeedback && <FeedbackPanel feedback={current.feedback} correct={engine.currentAnswer.correct} onOpenReference={setPassage} />}
          <div className="safe-bottom sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] pt-2 lg:bottom-4">
            <Button fullWidth size="lg" iconRight={ArrowRight} onClick={goNext}>
              {engine.index + 1 >= engine.total ? 'Ver resultado' : 'Próxima pergunta'}
            </Button>
          </div>
        </>
      )}
      <PassageModal refString={passage} onClose={() => setPassage(null)} />
    </div>
  )
}
