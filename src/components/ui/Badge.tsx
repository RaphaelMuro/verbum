import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cx } from '@/utils/cx'

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'danger' | 'warning' | 'info' | 'primary'

const tones: Record<BadgeTone, string> = {
  neutral: 'bg-surface-2 text-muted',
  accent: 'bg-accent-soft text-ink',
  success: 'bg-success-soft text-success',
  danger: 'bg-danger-soft text-danger',
  warning: 'bg-warning-soft text-warning',
  info: 'bg-info-soft text-info',
  primary: 'bg-primary text-on-primary',
}

export const Badge = ({ tone = 'neutral', icon: Icon, children, className }: { tone?: BadgeTone; icon?: LucideIcon; children: ReactNode; className?: string }) => (
  <span className={cx('inline-flex max-w-full shrink-0 items-center gap-1 rounded-2xl px-2.5 py-0.5 text-xs font-medium wrap-break-word', tones[tone], className)}>
    {Icon !== undefined && <Icon size={12} aria-hidden strokeWidth={2.2} />}
    {children}
  </span>
)

export const Chip = ({ selected, onClick, children, icon: Icon, className }: { selected: boolean; onClick: () => void; children: ReactNode; icon?: LucideIcon; className?: string }) => (
  <button
    type="button"
    aria-pressed={selected}
    onClick={onClick}
    className={cx(
      'inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors',
      selected ? 'border-primary bg-primary text-on-primary' : 'border-line bg-surface text-ink hover:border-line-strong',
      className,
    )}
  >
    {Icon !== undefined && <Icon size={15} aria-hidden />}
    {children}
  </button>
)
