import { cx } from '@/utils/cx'

interface SegmentedProps<T extends string> {
  value: T
  onChange: (value: T) => void
  options: Array<{ value: T; label: string }>
  label: string
  className?: string
}

export const Segmented = <T extends string>({ value, onChange, options, label, className }: SegmentedProps<T>) => (
  <div role="radiogroup" aria-label={label} className={cx('scrollbar-none flex gap-1 overflow-x-auto rounded-2xl bg-surface-2 p-1', className)}>
    {options.map((option) => (
      <button
        key={option.value}
        type="button"
        role="radio"
        aria-checked={option.value === value}
        onClick={() => onChange(option.value)}
        className={cx(
          'min-h-10 flex-1 rounded-xl px-3 text-sm font-medium whitespace-nowrap transition-colors',
          option.value === value ? 'bg-surface text-ink shadow-[var(--shadow-soft)]' : 'text-muted hover:text-ink',
        )}
      >
        {option.label}
      </button>
    ))}
  </div>
)
