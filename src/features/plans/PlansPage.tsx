import { Link } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { CalendarDays, Plus } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { ButtonLink } from '@/components/ui/Button'
import { Badge } from '@/components/ui/Badge'
import { ProgressBar } from '@/components/ui/Progress'
import { EmptyState, PageSkeleton } from '@/components/ui/States'
import { db } from '@/services/database/db'
import { planProgress } from '@/services/plans/planEngine'
import { formatDay, toDayKey } from '@/utils/date'
import { paths } from '@/routes/paths'
import type { PlanStatus, StudyPlan } from '@/types/progress'

export const planStatusLabels: Record<PlanStatus, string> = { active: 'Ativo', paused: 'Pausado', completed: 'Concluído' }

const statusTone = { active: 'success', paused: 'warning', completed: 'accent' } as const

const PlanTile = ({ plan }: { plan: StudyPlan }) => {
  const progress = planProgress(plan, toDayKey())
  return (
    <Link to={paths.plan(plan.id)} className="block rounded-2xl border border-line bg-surface p-4 hover:border-line-strong">
      <div className="flex items-start justify-between gap-2">
        <h2 className="font-semibold">{plan.name}</h2>
        <Badge tone={statusTone[plan.status]}>{planStatusLabels[plan.status]}</Badge>
      </div>
      <p className="mt-1 line-clamp-2 text-sm text-muted">{plan.goal}</p>
      <ProgressBar value={progress.ratio} label={`Progresso de ${plan.name}`} className="mt-3" />
      <p className="mt-2 text-xs text-muted">
        {progress.completedDays} de {plan.days.length} dias · termina em {formatDay(progress.endDate, { day: '2-digit', month: 'short', year: 'numeric' })}
      </p>
    </Link>
  )
}

export const PlansPage = () => {
  const plans = useLiveQuery(() => db.plans.orderBy('updatedAt').reverse().toArray(), [])
  if (plans === undefined) return <PageSkeleton />
  const groups: Array<{ status: PlanStatus; title: string }> = [
    { status: 'active', title: 'Em andamento' },
    { status: 'paused', title: 'Pausados' },
    { status: 'completed', title: 'Concluídos' },
  ]
  return (
    <div className="space-y-6">
      <PageHeader
        title="Planos de estudo"
        actions={
          <ButtonLink to={paths.newPlan} icon={Plus}>
            Novo plano
          </ButtonLink>
        }
      />
      {plans.length === 0 ? (
        <EmptyState icon={CalendarDays} title="Nenhum plano ainda" description="Escolha um modelo, como Bíblia em um ano ou Vida de Davi, ou monte o seu." action={<ButtonLink to={paths.newPlan}>Escolher plano</ButtonLink>} />
      ) : (
        groups.map(({ status, title }) => {
          const items = plans.filter((plan) => plan.status === status)
          if (items.length === 0) return null
          return (
            <section key={status}>
              <h2 className="mb-2 text-sm font-semibold text-muted">{title}</h2>
              <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {items.map((plan) => (
                  <li key={plan.id}>
                    <PlanTile plan={plan} />
                  </li>
                ))}
              </ul>
            </section>
          )
        })
      )}
    </div>
  )
}
