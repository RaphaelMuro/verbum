import { useMemo, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { readPracticeScope } from '@/components/practice/practiceScope'
import { Play } from 'lucide-react'
import { useSettings } from '@/app/SettingsProvider'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Segmented } from '@/components/ui/Segmented'
import { QuizRunner } from '@/features/quiz/QuizRunner'
import type { QuizSetup } from '@/features/quiz/useQuizEngine'
import { quizKindLabels, quizKinds, type QuizKind } from '@/services/quiz/quizTypes'
import { difficultyLabels, difficultyOrder, emptyFilter } from '@/services/content/cardFilter'
import { paths } from '@/routes/paths'
import type { Difficulty } from '@/types/content'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/services/database/db'
import { categoryLabels } from '@/services/content/cardFilter'
import type { CategoryId } from '@/types/content'
import { formatPercent } from '@/utils/text'

const parseKinds = (value: string | null): QuizKind[] => (value === null ? [] : value.split(',').filter((kind): kind is QuizKind => (quizKinds as string[]).includes(kind)))

export const QuizPage = () => {
  const [params] = useSearchParams()
  const location = useLocation()
  const scope = useMemo(() => readPracticeScope(location.state), [location.state])
  const { settings } = useSettings()
  const presetKinds = parseKinds(params.get('tipos'))
  const presetSize = Number(params.get('n') ?? 0)
  const [kinds, setKinds] = useState<QuizKind[]>(presetKinds)
  const [size, setSize] = useState(presetSize > 0 ? presetSize : 10)
  const [level, setLevel] = useState<Difficulty | 'adaptive'>('adaptive')
  const [testament, setTestament] = useState<'both' | 'old' | 'new'>('both')
  const [run, setRun] = useState(presetKinds.length > 0 || presetSize > 0 ? 1 : 0)
  const topics = useLiveQuery(() => db.topics.toArray(), [], [])
  const weakest = useMemo(() => topics.filter((topic) => topic.attempts >= 5).sort((a, b) => a.correct / a.attempts - b.correct / b.attempts).slice(0, 3), [topics])

  const setup: QuizSetup = useMemo(
    () => ({ kinds: kinds.length === 0 ? quizKinds : kinds, size, level, filter: { ...emptyFilter(), testament }, exam: false }),
    [kinds, size, level, testament],
  )

  const [scopeRun, setScopeRun] = useState(1)
  const scopedSetup: QuizSetup | null = useMemo(() => (scope === null ? null : { kinds: scope.kinds, size: 10, level: 'adaptive', filter: scope.filter, exam: false }), [scope])

  if (scope !== null && scopedSetup !== null) return <QuizRunner key={`scope-${scopeRun}`} setup={scopedSetup} title={`Quiz: ${scope.title}`} onRestart={() => setScopeRun((value) => value + 1)} />

  if (run > 0) return <QuizRunner key={run} setup={setup} title={kinds.length === 1 ? quizKindLabels[kinds[0] as QuizKind] : 'Quiz'} onRestart={() => setRun((value) => value + 1)} />

  const toggleKind = (kind: QuizKind) => setKinds((current) => (current.includes(kind) ? current.filter((item) => item !== kind) : [...current, kind]))

  return (
    <div>
      <PageHeader title="Teste o que você sabe" back={{ to: paths.study, label: 'Estudar' }} />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="space-y-6 lg:col-span-2">
          <fieldset>
            <legend className="mb-2.5 text-sm font-semibold">Tipos de pergunta</legend>
            <div className="flex flex-wrap gap-2">
              <Chip selected={kinds.length === 0} onClick={() => setKinds([])}>
                Todos
              </Chip>
              {quizKinds.map((kind) => (
                <Chip key={kind} selected={kinds.includes(kind)} onClick={() => toggleKind(kind)}>
                  {quizKindLabels[kind]}
                </Chip>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2.5 text-sm font-semibold">Nível</legend>
            <div className="flex flex-wrap gap-2">
              <Chip selected={level === 'adaptive'} onClick={() => setLevel('adaptive')}>
                Adaptativo
              </Chip>
              {difficultyOrder.map((item) => (
                <Chip key={item} selected={level === item} onClick={() => setLevel(item)}>
                  {difficultyLabels[item]}
                </Chip>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="mb-2.5 text-sm font-semibold">Quantidade</legend>
            <Segmented
              label="Quantidade de perguntas"
              value={String(size)}
              onChange={(value) => setSize(Number(value))}
              options={[5, 10, 20, 30].map((value) => ({ value: String(value), label: `${value}` }))}
            />
          </fieldset>
          <fieldset>
            <legend className="mb-2.5 text-sm font-semibold">Testamento</legend>
            <Segmented
              label="Testamento"
              value={testament}
              onChange={setTestament}
              options={[
                { value: 'both', label: 'Ambos' },
                { value: 'old', label: 'Antigo' },
                { value: 'new', label: 'Novo' },
              ]}
            />
          </fieldset>
          <Button size="lg" icon={Play} onClick={() => setRun(1)} fullWidth>
            Começar quiz
          </Button>
        </Card>
        <Card tone="muted" className="h-fit">
          <h2 className="font-serif text-lg font-semibold">Seus pontos de atenção</h2>
          {weakest.length === 0 ? (
            <p className="mt-2 text-sm text-muted">Responda algumas perguntas para o Verbum identificar os assuntos em que você tem mais dificuldade.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {weakest.map((topic) => (
                <li key={topic.topic} className="flex justify-between text-sm">
                  <span>{categoryLabels[topic.topic as CategoryId] ?? topic.topic}</span>
                  <span className="text-muted tabular-nums">{formatPercent(topic.correct / topic.attempts)} de acerto</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-xs text-muted">No nível adaptativo, três acertos seguidos sobem a dificuldade e dois erros recentes a reduzem.</p>
          <p className="mt-2 text-xs text-muted">Dificuldade padrão nas configurações: {settings.defaultDifficulty === 'mixed' ? 'mista' : difficultyLabels[settings.defaultDifficulty]}.</p>
        </Card>
      </div>
    </div>
  )
}
