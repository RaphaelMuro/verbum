import type { ReactNode } from 'react'
import { cx } from '@/utils/cx'

export const ProgressBar = ({ value, label, tone = 'primary', className, size = 'md' }: { value: number; label: string; tone?: 'primary' | 'accent' | 'success' | 'danger'; className?: string; size?: 'sm' | 'md' }) => {
  const percent = Math.round(Math.min(1, Math.max(0, value)) * 100)
  const fill = { primary: 'bg-primary', accent: 'bg-accent', success: 'bg-success', danger: 'bg-danger' }[tone]
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent} className={cx('w-full overflow-hidden rounded-full bg-surface-3', size === 'sm' ? 'h-1.5' : 'h-2.5', className)}>
      <div className={cx('h-full rounded-full transition-[width] duration-500 ease-out', fill)} style={{ width: `${percent}%` }} />
    </div>
  )
}

export const ProgressRing = ({ value, size = 72, stroke = 7, label, children }: { value: number; size?: number; stroke?: number; label: string; children?: ReactNode }) => {
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const clamped = Math.min(1, Math.max(0, value))
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={`${label}: ${Math.round(clamped * 100)}%`}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--surface-3)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped)}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  )
}
