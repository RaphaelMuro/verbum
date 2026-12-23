import { useId, type InputHTMLAttributes, type KeyboardEvent, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { cx } from '@/utils/cx'

const controlClass = 'w-full rounded-xl border border-line bg-surface px-3.5 text-[0.95rem] text-ink placeholder:text-muted/80 transition-colors focus:border-accent focus:outline-none focus-visible:outline-none focus:ring-2 focus:ring-accent/25 disabled:opacity-60'

interface FieldShellProps {
  label: string
  hint?: string
  error?: string
  children: (id: string, describedBy: string | undefined) => ReactNode
  hideLabel?: boolean
  className?: string
}

export const FieldShell = ({ label, hint, error, children, hideLabel = false, className }: FieldShellProps) => {
  const id = useId()
  const hintId = hint !== undefined || error !== undefined ? `${id}-hint` : undefined
  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className={cx('text-sm font-medium text-ink', hideLabel && 'sr-only')}>
        {label}
      </label>
      {children(id, hintId)}
      {(hint !== undefined || error !== undefined) && (
        <p id={hintId} className={cx('text-xs', error !== undefined ? 'text-danger' : 'text-muted')}>
          {error ?? hint}
        </p>
      )}
    </div>
  )
}

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string
  hint?: string
  error?: string
  hideLabel?: boolean
}

export const TextField = ({ label, hint, error, hideLabel, className, ...rest }: TextFieldProps) => (
  <FieldShell label={label} hint={hint} error={error} hideLabel={hideLabel} className={className}>
    {(id, describedBy) => <input id={id} aria-describedby={describedBy} aria-invalid={error !== undefined || undefined} className={cx(controlClass, 'min-h-11')} {...rest} />}
  </FieldShell>
)

interface TextAreaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'id'> {
  label: string
  hint?: string
  error?: string
  hideLabel?: boolean
}

export const TextArea = ({ label, hint, error, hideLabel, className, rows = 4, ...rest }: TextAreaProps) => (
  <FieldShell label={label} hint={hint} error={error} hideLabel={hideLabel} className={className}>
    {(id, describedBy) => <textarea id={id} rows={rows} aria-describedby={describedBy} className={cx(controlClass, 'py-2.5 leading-relaxed')} {...rest} />}
  </FieldShell>
)

interface SelectFieldProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'id'> {
  label: string
  hint?: string
  options: Array<{ value: string; label: string }>
  hideLabel?: boolean
}

export const SelectField = ({ label, hint, options, hideLabel, className, ...rest }: SelectFieldProps) => (
  <FieldShell label={label} hint={hint} hideLabel={hideLabel} className={className}>
    {(id, describedBy) => (
      <select id={id} aria-describedby={describedBy} className={cx(controlClass, 'min-h-11 appearance-none bg-[length:16px] bg-[right_0.85rem_center] bg-no-repeat pr-9')} style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2368736E' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")" }} {...rest}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    )}
  </FieldShell>
)

export const Switch = ({ checked, onChange, label, description }: { checked: boolean; onChange: (value: boolean) => void; label: string; description?: string }) => {
  const id = useId()
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <div className="min-w-0">
        <label htmlFor={id} className="text-[0.95rem] font-medium text-ink">
          {label}
        </label>
        {description !== undefined && <p className="text-sm text-muted">{description}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={cx('relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors', checked ? 'bg-primary' : 'bg-surface-3')}
      >
        <span className={cx('inline-block size-5 rounded-full bg-surface shadow transition-transform', checked ? 'translate-x-6' : 'translate-x-1')} />
      </button>
    </div>
  )
}

export const SearchInput = ({ value, onChange, placeholder, label, autoFocus, onKeyDown }: { value: string; onChange: (value: string) => void; placeholder: string; label: string; autoFocus?: boolean; onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void }) => (
  <div className="relative">
    <svg className="pointer-events-none absolute top-1/2 left-3.5 size-[18px] -translate-y-1/2 text-muted" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
    <input
      type="search"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={onKeyDown}
      placeholder={placeholder}
      aria-label={label}
      autoFocus={autoFocus}
      className={cx(controlClass, 'min-h-12 pl-10')}
    />
  </div>
)
