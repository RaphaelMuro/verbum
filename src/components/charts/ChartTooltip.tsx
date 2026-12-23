import type { ReactNode } from 'react'

export const ChartTooltipBox = ({ title, children }: { title: string; children: ReactNode }) => (
  <div className="rounded-xl border border-line bg-surface px-3 py-2 text-sm shadow-[var(--shadow-lift)]">
    <p className="font-semibold">{title}</p>
    <div className="mt-0.5 text-muted">{children}</div>
  </div>
)
