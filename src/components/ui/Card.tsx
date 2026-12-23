import type { HTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router'
import { cx } from '@/utils/cx'

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padded?: boolean
  tone?: 'default' | 'muted' | 'accent' | 'primary'
}

const tones = {
  default: 'bg-surface border border-line',
  muted: 'bg-surface-2 border border-transparent',
  accent: 'bg-accent-soft border border-accent/30',
  primary: 'bg-primary text-on-primary border border-transparent',
}

export const Card = ({ padded = true, tone = 'default', className, ...rest }: CardProps) => (
  <div className={cx('rounded-[var(--radius-card)] shadow-[var(--shadow-soft)]', tones[tone], padded && 'p-4 sm:p-5', className)} {...rest} />
)

export const CardLink = ({ to, className, children, label }: { to: string; className?: string; children: ReactNode; label?: string }) => (
  <Link
    to={to}
    aria-label={label}
    className={cx(
      'block rounded-[var(--radius-card)] border border-line bg-surface p-4 shadow-[var(--shadow-soft)] transition duration-150 hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[var(--shadow-lift)] sm:p-5',
      className,
    )}
  >
    {children}
  </Link>
)

export const SectionTitle = ({ title, action, description, as: Tag = 'h2' }: { title: string; action?: ReactNode; description?: string; as?: 'h2' | 'h3' }) => (
  <div className="mb-3 flex items-end justify-between gap-3">
    <div className="min-w-0">
      <Tag className="font-serif text-lg font-semibold text-ink sm:text-xl">{title}</Tag>
      {description !== undefined && <p className="mt-0.5 text-sm text-muted">{description}</p>}
    </div>
    {action}
  </div>
)
