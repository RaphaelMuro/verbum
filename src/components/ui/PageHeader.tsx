import type { ReactNode } from 'react'
import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router'
import { cx } from '@/utils/cx'

interface PageHeaderProps {
  title: string
  eyebrow?: string
  description?: ReactNode
  actions?: ReactNode
  back?: { to: string; label: string }
  className?: string
}

export const PageHeader = ({ title, eyebrow, description, actions, back, className }: PageHeaderProps) => (
  <header className={cx('mb-6', className)}>
    {back !== undefined && (
      <Link to={back.to} className="-ml-1 mb-2 inline-flex min-h-9 items-center gap-1 rounded-lg pr-2 text-sm text-muted hover:text-ink">
        <ChevronLeft size={16} aria-hidden />
        {back.label}
      </Link>
    )}
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        {eyebrow !== undefined && <p className="mb-1 text-sm text-muted">{eyebrow}</p>}
        <h1 className="font-serif text-[1.75rem] leading-tight font-semibold text-balance sm:text-3xl">{title}</h1>
        {description !== undefined && <div className="mt-1.5 max-w-2xl text-[0.95rem] text-pretty text-muted">{description}</div>}
      </div>
      {actions !== undefined && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  </header>
)
