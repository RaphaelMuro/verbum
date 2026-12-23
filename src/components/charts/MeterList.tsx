import { formatPercent } from '@/utils/text'

export interface MeterItem {
  key: string
  label: string
  value: number
  caption: string
}

export const MeterList = ({ items, tone = 'primary' }: { items: MeterItem[]; tone?: 'primary' | 'accent' | 'danger' | 'success' }) => {
  const barClass = { primary: 'bg-primary', accent: 'bg-accent', danger: 'bg-danger', success: 'bg-success' }[tone]
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li key={item.key}>
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <span className="font-medium">{item.label}</span>
            <span className="text-muted tabular-nums">
              {formatPercent(item.value)} · {item.caption}
            </span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-surface-3" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(item.value * 100)} aria-label={item.label}>
            <div className={`h-full rounded-full ${barClass}`} style={{ width: `${Math.max(2, item.value * 100)}%` }} />
          </div>
        </li>
      ))}
    </ul>
  )
}
