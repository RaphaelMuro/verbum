import { Lock } from 'lucide-react'
import type { AchievementDefinition } from '@/services/achievements/achievements'
import { achievementIcons, tierRing } from '@/components/achievements/achievementIcons'
import { cx } from '@/utils/cx'

export const Medal = ({ definition, unlocked, size = 'md' }: { definition: AchievementDefinition; unlocked: boolean; size?: 'sm' | 'md' }) => {
  const Icon = unlocked ? achievementIcons[definition.icon] : Lock
  return (
    <span
      className={cx(
        'grid shrink-0 place-items-center rounded-full ring-2 ring-offset-2 ring-offset-surface',
        size === 'sm' ? 'size-10' : 'size-14',
        unlocked ? cx('bg-primary text-on-primary', tierRing[definition.tier]) : 'bg-surface-2 text-muted ring-line',
      )}
      aria-hidden
    >
      <Icon className={size === 'sm' ? 'size-5' : 'size-6'} />
    </span>
  )
}
