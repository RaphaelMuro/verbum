import { useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { cx } from '@/utils/cx'

export const Disclosure = ({ title, hint, children, className }: { title: string; hint?: string; children: ReactNode; className?: string }) => {
  const [open, setOpen] = useState(false)
  return (
    <section className={cx('border-b border-line', className)}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-14 w-full items-center gap-3 py-2 text-left">
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-semibold">{title}</span>
          {hint !== undefined && <span className="block text-sm text-muted">{hint}</span>}
        </span>
        <ChevronDown size={20} className={cx('shrink-0 text-muted transition-transform', open && 'rotate-180')} aria-hidden />
      </button>
      {open && <div className="pt-2 pb-6">{children}</div>}
    </section>
  )
}
