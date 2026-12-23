import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { CircleAlert } from 'lucide-react'
import { cx } from '@/utils/cx'
import { Spinner } from '@/components/ui/Spinner'

export const EmptyState = ({ icon: Icon, title, description, action, className }: { icon: LucideIcon; title: string; description?: string; action?: ReactNode; className?: string }) => (
  <div className={cx('flex flex-col items-center rounded-[var(--radius-card)] border border-dashed border-line-strong bg-surface/60 px-6 py-10 text-center', className)}>
    <div className="mb-3 grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent">
      <Icon size={22} aria-hidden />
    </div>
    <h3 className="font-serif text-lg font-semibold">{title}</h3>
    {description !== undefined && <p className="mt-1 max-w-sm text-sm text-pretty text-muted">{description}</p>}
    {action !== undefined && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
  </div>
)

export const ErrorState = ({ title = 'Algo deu errado', message, action }: { title?: string; message: string; action?: ReactNode }) => (
  <div role="alert" className="flex flex-col items-center rounded-[var(--radius-card)] border border-danger/30 bg-danger-soft px-6 py-8 text-center">
    <CircleAlert size={24} className="mb-2 text-danger" aria-hidden />
    <h3 className="font-semibold text-ink">{title}</h3>
    <p className="mt-1 max-w-md text-sm text-muted">{message}</p>
    {action !== undefined && <div className="mt-4">{action}</div>}
  </div>
)

export const Skeleton = ({ className }: { className?: string }) => <div className={cx('skeleton rounded-xl', className)} aria-hidden />

export const LoadingBlock = ({ label = 'Carregando…' }: { label?: string }) => (
  <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-muted" role="status">
    <Spinner size={22} />
    <span className="text-sm">{label}</span>
  </div>
)

export const PageSkeleton = () => (
  <div className="space-y-4" aria-busy="true" aria-label="Carregando">
    <Skeleton className="h-8 w-48" />
    <Skeleton className="h-28 w-full" />
    <div className="grid gap-4 sm:grid-cols-2">
      <Skeleton className="h-36" />
      <Skeleton className="h-36" />
    </div>
  </div>
)
