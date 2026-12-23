import { useMemo, useState } from 'react'
import { GraduationCap, Play } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Segmented'
import { QuizRunner } from '@/features/quiz/QuizRunner'
import type { QuizSetup } from '@/features/quiz/useQuizEngine'
import { difficultyLabels, difficultyOrder, emptyFilter } from '@/services/content/cardFilter'
import { quizKinds } from '@/services/quiz/quizTypes'
import { paths } from '@/routes/paths'
import type { Difficulty } from '@/types/content'

export const ExamPage = () => {
  const [size, setSize] = useState(20)
  const [level, setLevel] = useState<Difficulty>('intermediate')
  const [run, setRun] = useState(0)
  const setup: QuizSetup = useMemo(() => ({ kinds: quizKinds, size, level, filter: emptyFilter(), exam: true }), [size, level])
  if (run > 0) return <QuizRunner key={run} setup={setup} title="Simulado bíblico" onRestart={() => setRun((value) => value + 1)} />
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Simulado bíblico" back={{ to: paths.study, label: 'Estudar' }} />
      <Card className="space-y-6">
        <div className="flex items-center gap-3">
          <span className="grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent">
            <GraduationCap size={22} aria-hidden />
          </span>
          <p className="text-sm text-muted">Livros, personagens, versículos, cronologia, parentescos e conexões entre os Testamentos.</p>
        </div>
        <fieldset>
          <legend className="mb-2.5 text-sm font-semibold">Número de questões</legend>
          <Segmented label="Número de questões" value={String(size)} onChange={(value) => setSize(Number(value))} options={[10, 20, 30, 40].map((value) => ({ value: String(value), label: String(value) }))} />
        </fieldset>
        <fieldset>
          <legend className="mb-2.5 text-sm font-semibold">Nível</legend>
          <Segmented label="Nível" value={level} onChange={setLevel} options={difficultyOrder.map((value) => ({ value, label: difficultyLabels[value] }))} />
        </fieldset>
        <Button size="lg" fullWidth icon={Play} onClick={() => setRun(1)}>
          Iniciar simulado
        </Button>
      </Card>
    </div>
  )
}
