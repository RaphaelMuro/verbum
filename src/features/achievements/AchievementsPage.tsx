import { useLiveQuery } from 'dexie-react-hooks'
import { PageHeader } from '@/components/ui/PageHeader'
import { Badge } from '@/components/ui/Badge'
import { ProgressBar } from '@/components/ui/Progress'
import { PageSkeleton } from '@/components/ui/States'
import { Medal } from '@/components/achievements/Medal'
import { useAllCards } from '@/hooks/useCatalog'
import { useLevel } from '@/hooks/useProgress'
import { useAsync } from '@/hooks/useAsync'
import { db } from '@/services/database/db'
import { buildAchievementContext } from '@/services/achievements/achievementService'
import { achievementDefinitions, tierLabels } from '@/services/achievements/achievements'
import { levels } from '@/services/progress/levels'
import { formatDateTime } from '@/utils/date'
import { formatNumber } from '@/utils/text'
import { cx } from '@/utils/cx'

export const AchievementsPage = () => {
  const { cards } = useAllCards()
  const unlocked = useLiveQuery(() => db.achievements.toArray(), [])
  const level = useLevel()
  const context = useAsync(() => buildAchievementContext(cards), [cards, unlocked?.length])
  if (unlocked === undefined || level === undefined || context.status === 'loading') return <PageSkeleton />
  const unlockedAt = new Map(unlocked.map((entry) => [entry.id, entry.unlockedAt]))
  const sorted = [...achievementDefinitions].sort((a, b) => Number(unlockedAt.has(b.id)) - Number(unlockedAt.has(a.id)))
  return (
    <div className="space-y-6">
      <PageHeader
        title="Conquistas"
        description={`${unlocked.length} de ${achievementDefinitions.length} conquistas desbloqueadas. Cada marco reflete estudo real registrado neste dispositivo.`}
        back={{ to: '/progresso', label: 'Progresso' }}
      />
      <section className="rounded-2xl border border-line bg-surface p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-muted">Nível {level.level.index}</p>
            <h2 className="font-serif text-2xl font-semibold">{level.level.title}</h2>
          </div>
          <p className="text-sm text-muted tabular-nums">{formatNumber(level.xp)} XP</p>
        </div>
        <ProgressBar value={level.progress} label="Progresso para o próximo nível" tone="accent" className="mt-3" />
        <p className="mt-2 text-sm text-muted">{level.next === null ? 'Nível máximo alcançado.' : `${formatNumber(level.xpForNext - level.xpIntoLevel)} XP para ${level.next.title}`}</p>
        <ol className="mt-4 flex gap-1.5 overflow-x-auto scrollbar-none" aria-label="Níveis">
          {levels.map((item) => (
            <li key={item.index} className={cx('shrink-0 rounded-lg px-2.5 py-1 text-xs', item.index <= level.level.index ? 'bg-primary text-on-primary' : 'bg-surface-2 text-muted')}>
              {item.index}. {item.title}
            </li>
          ))}
        </ol>
      </section>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {sorted.map((definition) => {
          const when = unlockedAt.get(definition.id)
          const progress = context.status === 'ready' ? definition.progress(context.value) : { current: 0, target: 1 }
          const ratio = Math.min(1, progress.current / progress.target)
          return (
            <li key={definition.id} className={cx('flex gap-4 rounded-2xl border p-4', when === undefined ? 'border-line bg-surface' : 'border-accent/40 bg-accent-soft')}>
              <Medal definition={definition} unlocked={when !== undefined} />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold">{definition.title}</h3>
                  <Badge>{tierLabels[definition.tier]}</Badge>
                </div>
                <p className="mt-0.5 text-sm text-muted">{definition.description}</p>
                {when === undefined ? (
                  <>
                    <ProgressBar value={ratio} label={`Progresso de ${definition.title}`} size="sm" className="mt-2" />
                    <p className="mt-1 text-xs text-muted tabular-nums">
                      {formatNumber(Math.min(progress.current, progress.target))} / {formatNumber(progress.target)}
                    </p>
                  </>
                ) : (
                  <p className="mt-2 text-xs text-muted">Desbloqueada em {formatDateTime(when)}</p>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
