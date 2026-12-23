import { weekdayLabels } from '@/services/plans/planEngine'
import { cx } from '@/utils/cx'

export const WeekdayPicker = ({ value, onChange }: { value: number[]; onChange: (value: number[]) => void }) => {
  const active = value.length === 0 ? [0, 1, 2, 3, 4, 5, 6] : value
  const toggle = (day: number) => {
    const next = active.includes(day) ? active.filter((item) => item !== day) : [...active, day].sort()
    if (next.length > 0) onChange(next.length === 7 ? [] : next)
  }
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium">Dias de estudo</legend>
      <div className="flex flex-wrap gap-1.5">
        {weekdayLabels.map((label, day) => (
          <button
            key={label}
            type="button"
            aria-pressed={active.includes(day)}
            onClick={() => toggle(day)}
            className={cx('min-h-11 min-w-11 rounded-xl border px-2 text-sm font-medium', active.includes(day) ? 'border-primary bg-primary text-on-primary' : 'border-line bg-surface text-muted hover:border-line-strong')}
          >
            {label}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
