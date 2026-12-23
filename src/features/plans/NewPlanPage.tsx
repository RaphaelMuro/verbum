import { useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { BookOpen, CalendarPlus, Layers } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Segmented } from '@/components/ui/Segmented'
import { Switch, TextArea, TextField } from '@/components/ui/Field'
import { useToast } from '@/components/ui/Toast'
import { BookPicker } from '@/components/study/BookPicker'
import { WeekdayPicker } from '@/components/plans/WeekdayPicker'
import { useAllCards } from '@/hooks/useCatalog'
import { db, describeStorageError } from '@/services/database/db'
import { blueprintFromCustom, blueprintFromTemplate, countPlanCards, createPlanFromBlueprint } from '@/services/plans/planFactory'
import { categoryLabels, categoryOrder, emptyFilter } from '@/services/content/cardFilter'
import { chaptersOf, planTemplates, type PlanTemplate } from '@/data/plans/templates'
import { createId } from '@/utils/text'
import { toDayKey } from '@/utils/date'
import { paths } from '@/routes/paths'
import type { PlanBlueprint } from '@/services/plans/planEngine'
import type { BookId, CategoryId } from '@/types/content'
import type { CardFilter } from '@/types/progress'

const clamp = (value: number, min: number, max: number): number => Math.min(max, Math.max(min, Number.isFinite(value) ? Math.round(value) : min))

const useCreatePlan = () => {
  const { cards } = useAllCards()
  const navigate = useNavigate()
  const { notify } = useToast()
  return async (blueprint: PlanBlueprint) => {
    try {
      const plan = createPlanFromBlueprint(blueprint, cards, createId('plan'), Date.now())
      await db.plans.put(plan)
      notify({ tone: 'success', title: 'Plano criado', description: plan.name })
      navigate(paths.plan(plan.id), { replace: true })
    } catch (error) {
      notify({ tone: 'error', title: 'Não foi possível criar o plano', description: describeStorageError(error) })
    }
  }
}

const TemplateModal = ({ template, onClose }: { template: PlanTemplate | null; onClose: () => void }) => {
  const create = useCreatePlan()
  const [startDate, setStartDate] = useState(toDayKey())
  const [weekdays, setWeekdays] = useState<number[]>([])
  const [days, setDays] = useState('')
  const [cardsPerDay, setCardsPerDay] = useState('')
  const [saving, setSaving] = useState(false)
  if (template === null) return null
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    await create(
      blueprintFromTemplate(template, {
        startDate,
        weekdays,
        days: days === '' ? undefined : clamp(Number(days), 1, 730),
        cardsPerDay: cardsPerDay === '' ? undefined : clamp(Number(cardsPerDay), 0, 100),
      }),
    )
    setSaving(false)
  }
  return (
    <Modal open onClose={onClose} title={template.name} description={template.goal}>
      <form onSubmit={(event) => void submit(event)} className="space-y-4">
        <p className="text-sm text-muted">{template.description}</p>
        <TextField label="Data de início" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value || toDayKey())} />
        <WeekdayPicker value={weekdays} onChange={setWeekdays} />
        <div className="grid grid-cols-2 gap-3">
          <TextField label="Dias de estudo" type="number" inputMode="numeric" min={1} max={730} placeholder={String(template.days)} value={days} onChange={(event) => setDays(event.target.value)} />
          <TextField label="Cartões novos por dia" type="number" inputMode="numeric" min={0} max={100} placeholder={String(template.cardsPerDay)} value={cardsPerDay} onChange={(event) => setCardsPerDay(event.target.value)} />
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" loading={saving} icon={CalendarPlus}>
            Começar plano
          </Button>
        </div>
      </form>
    </Modal>
  )
}

type CardSource = 'books' | 'categories' | 'none'

const CustomPlanForm = () => {
  const create = useCreatePlan()
  const { cards } = useAllCards()
  const [name, setName] = useState('')
  const [goal, setGoal] = useState('')
  const [selectedBooks, setSelectedBooks] = useState<BookId[]>([])
  const [source, setSource] = useState<CardSource>('books')
  const [categories, setCategories] = useState<CategoryId[]>([])
  const [days, setDays] = useState('30')
  const [cardsPerDay, setCardsPerDay] = useState('8')
  const [minutes, setMinutes] = useState('20')
  const [quiz, setQuiz] = useState(true)
  const [startDate, setStartDate] = useState(toDayKey())
  const [weekdays, setWeekdays] = useState<number[]>([])
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const filter = useMemo((): CardFilter | undefined => {
    if (source === 'none') return undefined
    if (source === 'books') return selectedBooks.length === 0 ? undefined : { ...emptyFilter(), books: selectedBooks }
    return categories.length === 0 ? undefined : { ...emptyFilter(), categories, books: selectedBooks }
  }, [source, selectedBooks, categories])
  const available = countPlanCards(cards, filter)
  const chapters = chaptersOf(selectedBooks)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (name.trim().length === 0) {
      setError('Dê um nome ao plano.')
      return
    }
    if (chapters.length === 0 && available === 0) {
      setError('Escolha livros para ler ou uma fonte de cartões com conteúdo disponível.')
      return
    }
    setError(null)
    setSaving(true)
    await create(
      blueprintFromCustom({ name, goal, chapters, filter: available > 0 ? filter : undefined, days: clamp(Number(days), 1, 730), cardsPerDay: clamp(Number(cardsPerDay), 0, 100), minutesPerDay: clamp(Number(minutes), 5, 240), includeQuiz: quiz, startDate, weekdays }),
    )
    setSaving(false)
  }

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-5">
      <Card className="space-y-4">
        <TextField label="Nome do plano" value={name} maxLength={80} onChange={(event) => setName(event.target.value)} placeholder="Ex.: Profetas maiores" error={error ?? undefined} />
        <TextArea label="Objetivo" rows={2} maxLength={240} value={goal} onChange={(event) => setGoal(event.target.value)} placeholder="O que você quer alcançar?" />
      </Card>
      <Card className="space-y-3">
        <div>
          <h2 className="font-semibold">Leitura</h2>
          <p className="text-sm text-muted">Os capítulos dos livros escolhidos são distribuídos entre os dias. {chapters.length > 0 && `${chapters.length} capítulos selecionados.`}</p>
        </div>
        <BookPicker value={selectedBooks} onChange={setSelectedBooks} />
      </Card>
      <Card className="space-y-3">
        <h2 className="font-semibold">Cartões</h2>
        <Segmented
          label="Fonte dos cartões"
          value={source}
          onChange={setSource}
          options={[
            { value: 'books', label: 'Dos livros' },
            { value: 'categories', label: 'Por categoria' },
            { value: 'none', label: 'Sem cartões' },
          ]}
        />
        {source === 'categories' && (
          <div className="flex flex-wrap gap-1.5">
            {categoryOrder.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={categories.includes(id)}
                onClick={() => setCategories(categories.includes(id) ? categories.filter((item) => item !== id) : [...categories, id])}
                className={`min-h-10 rounded-xl border px-3 text-sm ${categories.includes(id) ? 'border-primary bg-primary text-on-primary' : 'border-line bg-surface hover:border-line-strong'}`}
              >
                {categoryLabels[id]}
              </button>
            ))}
          </div>
        )}
        {source !== 'none' && <p className="text-sm text-muted">{filter === undefined ? 'Escolha livros ou categorias para incluir cartões.' : available === 0 ? 'Nenhum cartão corresponde a essa seleção. O plano terá só leitura.' : `${available} cartões disponíveis para este plano.`}</p>}
      </Card>
      <Card className="space-y-4">
        <h2 className="font-semibold">Ritmo</h2>
        <div className="grid grid-cols-3 gap-3">
          <TextField label="Dias" type="number" inputMode="numeric" min={1} max={730} value={days} onChange={(event) => setDays(event.target.value)} />
          <TextField label="Cartões/dia" type="number" inputMode="numeric" min={0} max={100} value={cardsPerDay} onChange={(event) => setCardsPerDay(event.target.value)} />
          <TextField label="Minutos/dia" type="number" inputMode="numeric" min={5} max={240} value={minutes} onChange={(event) => setMinutes(event.target.value)} />
        </div>
        <TextField label="Data de início" type="date" value={startDate} onChange={(event) => setStartDate(event.target.value || toDayKey())} />
        <WeekdayPicker value={weekdays} onChange={setWeekdays} />
        <Switch label="Quiz semanal" description="Um quiz de fixação a cada sete dias de plano." checked={quiz} onChange={setQuiz} />
      </Card>
      <div className="flex justify-end">
        <Button type="submit" icon={CalendarPlus} loading={saving}>
          Criar plano
        </Button>
      </div>
    </form>
  )
}

export const NewPlanPage = () => {
  const [mode, setMode] = useState<'templates' | 'custom'>('templates')
  const [selected, setSelected] = useState<PlanTemplate | null>(null)
  const { cards } = useAllCards()
  return (
    <div className="space-y-5">
      <PageHeader title="Novo plano" back={{ to: paths.plans, label: 'Planos' }} />
      <Segmented
        label="Tipo de plano"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'templates', label: 'Modelos' },
          { value: 'custom', label: 'Personalizado' },
        ]}
      />
      {mode === 'templates' ? (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {planTemplates.map((template) => {
            const chapterCount = template.chapters().length
            const cardCount = countPlanCards(cards, template.filter)
            return (
              <li key={template.id}>
                <button type="button" onClick={() => setSelected(template)} className="flex h-full w-full flex-col rounded-2xl border border-line bg-surface p-4 text-left hover:border-line-strong">
                  <h2 className="font-semibold">{template.name}</h2>
                  <p className="mt-1 flex-1 text-sm text-muted">{template.goal}</p>
                  <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
                    <span>{template.days} dias</span>
                    {chapterCount > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <BookOpen className="size-3.5" aria-hidden />
                        {chapterCount} capítulos
                      </span>
                    )}
                    {cardCount > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <Layers className="size-3.5" aria-hidden />
                        {cardCount} cartões
                      </span>
                    )}
                    <span>~{template.minutesPerDay} min/dia</span>
                  </div>
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <CustomPlanForm />
      )}
      <TemplateModal key={selected?.id ?? 'none'} template={selected} onClose={() => setSelected(null)} />
    </div>
  )
}
