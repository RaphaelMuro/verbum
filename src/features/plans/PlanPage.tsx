import { useMemo, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowDown, ArrowUp, BookOpen, CalendarDays, Check, CircleCheck, Layers, Pause, Pencil, Play, Puzzle, RotateCcw, Trash2 } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, SectionTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Button, ButtonLink, IconButton } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { TextArea, TextField } from '@/components/ui/Field'
import { ProgressRing } from '@/components/ui/Progress'
import { EmptyState, PageSkeleton } from '@/components/ui/States'
import { useToast } from '@/components/ui/Toast'
import { WeekdayPicker } from '@/components/plans/WeekdayPicker'
import { refPath } from '@/components/explore/RefLink'
import { useAllCards } from '@/hooks/useCatalog'
import { useReviewMap } from '@/hooks/useProgress'
import { useStartSession } from '@/hooks/useStartSession'
import { db, describeStorageError } from '@/services/database/db'
import { matchesFilter } from '@/services/content/cardFilter'
import { isDayComplete, moveDay, pausePlan, planProgress, rescheduleDay, resumePlan, setActivityDone, updatePlanSettings, weekdayLabels } from '@/services/plans/planEngine'
import { planStatusLabels } from '@/features/plans/PlansPage'
import { formatDay, toDayKey } from '@/utils/date'
import { paths } from '@/routes/paths'
import { cx } from '@/utils/cx'
import type { PlanActivity, PlanDay, StudyPlan } from '@/types/progress'

const activityIcons = { read: BookOpen, 'new-cards': Layers, review: RotateCcw, quiz: Puzzle } as const

const longDate = (day: string) => formatDay(day, { weekday: 'short', day: '2-digit', month: 'short' })

const EditPlanModal = ({ plan, open, onClose, onSave }: { plan: StudyPlan; open: boolean; onClose: () => void; onSave: (changes: { name: string; goal: string; cardsPerDay: number; weekdays: number[] }) => Promise<void> }) => {
  const [name, setName] = useState(plan.name)
  const [goal, setGoal] = useState(plan.goal)
  const [cards, setCards] = useState(String(plan.cardsPerDay))
  const [weekdays, setWeekdays] = useState(plan.weekdays)
  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (name.trim().length === 0) return
    await onSave({ name: name.trim(), goal: goal.trim(), cardsPerDay: Math.min(100, Math.max(0, Math.round(Number(cards) || 0))), weekdays })
  }
  return (
    <Modal open={open} onClose={onClose} title="Editar plano" description="Dias já concluídos não são alterados.">
      <form onSubmit={(event) => void submit(event)} className="space-y-4">
        <TextField label="Nome" value={name} onChange={(event) => setName(event.target.value)} required />
        <TextArea label="Objetivo" rows={2} value={goal} onChange={(event) => setGoal(event.target.value)} />
        <TextField label="Cartões novos por dia" type="number" inputMode="numeric" min={0} max={100} value={cards} onChange={(event) => setCards(event.target.value)} />
        <WeekdayPicker value={weekdays} onChange={setWeekdays} />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit">Salvar</Button>
        </div>
      </form>
    </Modal>
  )
}

const RescheduleModal = ({ day, onClose, onSave }: { day: PlanDay | null; onClose: () => void; onSave: (date: string) => Promise<void> }) => {
  const [date, setDate] = useState(day?.date ?? toDayKey())
  if (day === null) return null
  return (
    <Modal open onClose={onClose} title="Reagendar dia" description={day.title} size="sm">
      <form
        onSubmit={(event) => {
          event.preventDefault()
          void onSave(date)
        }}
        className="space-y-4"
      >
        <TextField label="Nova data" type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit">Reagendar</Button>
        </div>
      </form>
    </Modal>
  )
}

const ActivityItem = ({ plan, day, activity, onSave, onRun }: { plan: StudyPlan; day: PlanDay; activity: PlanActivity; onSave: (next: StudyPlan) => void; onRun: (day: PlanDay, activity: PlanActivity) => void }) => {
  const Icon = activityIcons[activity.kind]
  return (
    <li className="flex items-center gap-2 py-2">
      <button
        type="button"
        role="checkbox"
        aria-checked={activity.done}
        aria-label={activity.done ? `Desmarcar ${activity.label}` : `Marcar ${activity.label} como concluída`}
        onClick={() => onSave(setActivityDone(plan, day.id, activity.id, !activity.done, Date.now()))}
        className={cx('grid size-11 shrink-0 place-items-center rounded-xl border', activity.done ? 'border-success bg-success text-white' : 'border-line-strong text-transparent hover:text-muted')}
      >
        <Check className="size-5" aria-hidden />
      </button>
      <Icon className="size-4 shrink-0 text-muted" aria-hidden />
      <span className={cx('min-w-0 flex-1 text-sm', activity.done && 'text-muted line-through')}>{activity.label}</span>
      {!activity.done && plan.status !== 'paused' && (
        <Button size="sm" variant="secondary" icon={Play} onClick={() => onRun(day, activity)}>
          {activity.kind === 'read' ? 'Ler' : 'Iniciar'}
        </Button>
      )}
    </li>
  )
}


export const PlanPage = () => {
  const { planId = '' } = useParams()
  const plan = useLiveQuery(async () => (await db.plans.get(planId)) ?? null, [planId])
  const { cards } = useAllCards()
  const reviews = useReviewMap()
  const start = useStartSession()
  const navigate = useNavigate()
  const { notify } = useToast()
  const [editing, setEditing] = useState(false)
  const [rescheduling, setRescheduling] = useState<PlanDay | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const today = toDayKey()

  const dueReviews = useMemo(() => {
    if (plan === undefined || plan === null || reviews === undefined) return 0
    const filter = plan.days.flatMap((day) => day.activities).find((activity) => activity.filter !== undefined)?.filter
    if (filter === undefined) return 0
    const now = Date.now()
    return cards.filter((card) => {
      const review = reviews.get(card.id)
      return review !== undefined && review.due <= now && matchesFilter(card, { ...filter, books: [] })
    }).length
  }, [plan, reviews, cards])

  if (plan === undefined) return <PageSkeleton />
  if (plan === null) return <EmptyState icon={CalendarDays} title="Plano não encontrado" action={<ButtonLink to={paths.plans}>Ver planos</ButtonLink>} />

  const progress = planProgress(plan, today)
  const todayDay = progress.today

  const save = async (next: StudyPlan, message?: string) => {
    try {
      await db.plans.put(next)
      if (message !== undefined) notify({ tone: 'success', title: message })
    } catch (error) {
      notify({ tone: 'error', title: 'Não foi possível salvar', description: describeStorageError(error) })
    }
  }

  const runActivity = (day: PlanDay, activity: PlanActivity) => {
    const planActivity = { planId: plan.id, dayId: day.id, activityId: activity.id }
    if (activity.kind === 'read') {
      const ref = activity.refs?.[0]
      if (ref !== undefined) navigate(refPath(ref))
      return
    }
    if (activity.kind === 'quiz') {
      navigate(`${paths.quiz}?n=${activity.count ?? 10}`)
      return
    }
    if (activity.filter === undefined) return
    start({
      config: { filter: activity.filter, kind: activity.kind === 'review' ? 'review' : 'new', order: activity.kind === 'review' ? 'priority' : 'sequential', size: activity.count ?? 30, reverse: false, title: `${plan.name}: ${activity.label}`, planActivity },
      newLimit: activity.kind === 'new-cards' ? activity.count : undefined,
    })
  }

  const visibleDays = showAll ? plan.days : plan.days.filter((day) => !isDayComplete(day)).slice(0, 14)
  const doneDays = plan.days.filter(isDayComplete)

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow={`Plano · ${planStatusLabels[plan.status]}`}
        title={plan.name}
        description={plan.goal}
        back={{ to: paths.plans, label: 'Planos' }}
        actions={
          <div className="flex flex-wrap gap-2">
            {plan.status === 'active' && (
              <Button variant="secondary" icon={Pause} onClick={() => void save(pausePlan(plan, today, Date.now()), 'Plano pausado')}>
                Pausar
              </Button>
            )}
            {plan.status === 'paused' && (
              <Button icon={Play} onClick={() => void save(resumePlan(plan, today, Date.now()), 'Plano retomado e datas reorganizadas')}>
                Retomar
              </Button>
            )}
            <IconButton icon={Pencil} label="Editar plano" onClick={() => setEditing(true)} />
            <IconButton icon={Trash2} label="Excluir plano" onClick={() => setConfirmDelete(true)} />
          </div>
        }
      />
      <Card className="flex flex-wrap items-center gap-5">
        <ProgressRing value={progress.ratio} label="Progresso do plano" size={84}>
          <span className="text-lg font-semibold tabular-nums">{Math.round(progress.ratio * 100)}%</span>
        </ProgressRing>
        <dl className="grid flex-1 grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-muted">Início</dt>
            <dd className="font-medium">{formatDay(plan.startDate, { day: '2-digit', month: 'short', year: 'numeric' })}</dd>
          </div>
          <div>
            <dt className="text-muted">Conclusão prevista</dt>
            <dd className="font-medium">{formatDay(progress.endDate, { day: '2-digit', month: 'short', year: 'numeric' })}</dd>
          </div>
          <div>
            <dt className="text-muted">Dias concluídos</dt>
            <dd className="font-medium tabular-nums">
              {progress.completedDays} / {plan.days.length}
            </dd>
          </div>
          <div>
            <dt className="text-muted">Revisões pendentes</dt>
            <dd className="font-medium tabular-nums">{dueReviews}</dd>
          </div>
        </dl>
        <p className="w-full text-xs text-muted">
          {plan.weekdays.length === 0 ? 'Todos os dias' : plan.weekdays.map((day) => weekdayLabels[day]).join(', ')} · cerca de {plan.minutesPerDay} min por dia
          {progress.lateDays > 0 && plan.status === 'active' ? ` · ${progress.lateDays} dias atrasados serão redistribuídos ao abrir o app amanhã` : ''}
        </p>
      </Card>

      {plan.status === 'paused' && (
        <Card tone="accent">
          <p className="font-medium">Plano pausado</p>
          <p className="text-sm text-muted">Ao retomar, os dias pendentes são redistribuídos a partir de hoje. O que você já concluiu permanece.</p>
        </Card>
      )}

      {plan.status === 'completed' ? (
        <Card tone="accent" className="flex items-center gap-3">
          <CircleCheck className="size-8 text-success" aria-hidden />
          <div>
            <p className="font-semibold">Plano concluído</p>
            <p className="text-sm text-muted">Todos os {plan.days.length} dias foram cumpridos.</p>
          </div>
        </Card>
      ) : (
        todayDay !== null && (
          <Card>
            <SectionTitle title={todayDay.date < today ? 'Atividade pendente' : 'Atividade de hoje'} description={`${todayDay.title} · ${longDate(todayDay.date)}`} />
            <ul className="divide-y divide-line">
              {todayDay.activities.map((activity) => (
                <ActivityItem key={activity.id} plan={plan} day={todayDay} activity={activity} onSave={(next) => void save(next)} onRun={runActivity} />
              ))}
            </ul>
          </Card>
        )
      )}

      <section>
        <SectionTitle
          title="Trilha"
          description="Reordene ou reagende dias pendentes. Dias concluídos ficam no histórico."
          action={
            <button type="button" className="text-sm font-medium text-accent hover:underline" onClick={() => setShowAll(!showAll)}>
              {showAll ? 'Mostrar próximos' : `Ver todos (${plan.days.length})`}
            </button>
          }
        />
        <ol className="relative space-y-3 border-l-2 border-line pl-5">
          {visibleDays.map((day) => {
            const complete = isDayComplete(day)
            const index = plan.days.indexOf(day)
            const isToday = progress.today?.id === day.id
            const previousDay = plan.days[index - 1]
            return (
              <li key={day.id} className="relative">
                <span className={cx('absolute top-4 -left-[29px] grid size-4 place-items-center rounded-full border-2 border-bg', complete ? 'bg-success' : isToday ? 'bg-accent' : day.date < today ? 'bg-warning' : 'bg-surface-3')} aria-hidden />
                <div className={cx('rounded-2xl border p-3', isToday ? 'border-accent/50 bg-accent-soft' : 'border-line bg-surface')}>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-muted tabular-nums">Dia {index + 1}</span>
                    <span className="text-xs text-muted">{longDate(day.date)}</span>
                    {complete && <Badge tone="success">Concluído</Badge>}
                    {!complete && day.date < today && <Badge tone="warning">Atrasado</Badge>}
                    {!complete && (
                      <div className="ml-auto flex gap-1">
                        <IconButton icon={ArrowUp} size="sm" label="Mover para antes" disabled={previousDay === undefined || isDayComplete(previousDay)} onClick={() => void save(moveDay(plan, day.id, -1, Date.now()))} />
                        <IconButton icon={ArrowDown} size="sm" label="Mover para depois" disabled={index === plan.days.length - 1} onClick={() => void save(moveDay(plan, day.id, 1, Date.now()))} />
                        <IconButton icon={CalendarDays} size="sm" label="Reagendar" onClick={() => setRescheduling(day)} />
                      </div>
                    )}
                  </div>
                  <p className="mt-1 font-medium">{day.title}</p>
                  <ul className="divide-y divide-line">
                    {day.activities.map((activity) => (
                      <ActivityItem key={activity.id} plan={plan} day={day} activity={activity} onSave={(next) => void save(next)} onRun={runActivity} />
                    ))}
                  </ul>
                </div>
              </li>
            )
          })}
        </ol>
        {!showAll && doneDays.length > 0 && <p className="mt-3 text-sm text-muted">{doneDays.length} dias concluídos no histórico.</p>}
      </section>

      <EditPlanModal
        key={editing ? 'open' : 'closed'}
        plan={plan}
        open={editing}
        onClose={() => setEditing(false)}
        onSave={async (changes) => {
          await save(updatePlanSettings(plan, changes, today, Date.now()), 'Plano atualizado')
          setEditing(false)
        }}
      />
      <RescheduleModal
        key={rescheduling?.id ?? 'none'}
        day={rescheduling}
        onClose={() => setRescheduling(null)}
        onSave={async (date) => {
          if (rescheduling !== null) await save(rescheduleDay(plan, rescheduling.id, date, Date.now()), 'Dia reagendado')
          setRescheduling(null)
        }}
      />
      <ConfirmDialog
        open={confirmDelete}
        title="Excluir plano?"
        message="O plano e o registro dos dias concluídos serão apagados. Seu histórico de cartões e a ofensiva não são afetados."
        confirmLabel="Excluir"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() =>
          void db.plans
            .delete(plan.id)
            .then(() => navigate(paths.plans, { replace: true }))
            .catch((error: unknown) => notify({ tone: 'error', title: 'Não foi possível excluir', description: describeStorageError(error) }))
        }
      />
    </div>
  )
}
