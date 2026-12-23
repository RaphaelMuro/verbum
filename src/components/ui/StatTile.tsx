import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

export const StatTile = ({ label, value, hint }: { icon?: LucideIcon; label: string; value: ReactNode; hint?: string; tone?: 'default' | 'accent' }) => (
  <div className="border-t border-line pt-3">
    <div className="font-serif text-3xl font-semibold tabular-nums">{value}</div>
    <div className="mt-0.5 text-sm font-medium">{label}</div>
    {hint !== undefined && <div className="text-xs text-muted">{hint}</div>}
  </div>
)
