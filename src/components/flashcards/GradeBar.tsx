import { Check, RotateCcw, Sparkles, TriangleAlert } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Grade } from '@/types/progress'
import { gradeLabels } from '@/services/scheduler/scheduler'
import { formatInterval } from '@/utils/date'
import { cx } from '@/utils/cx'

const gradeStyles: Record<Grade, { icon: LucideIcon; className: string; key: string }> = {
  again: { icon: RotateCcw, className: 'border-danger/40 bg-danger-soft text-danger', key: '1' },
  hard: { icon: TriangleAlert, className: 'border-warning/40 bg-warning-soft text-warning', key: '2' },
  good: { icon: Check, className: 'border-success/40 bg-success-soft text-success', key: '3' },
  easy: { icon: Sparkles, className: 'border-info/40 bg-info-soft text-info', key: '4' },
}

export const GradeBar = ({ onGrade, intervals, disabled }: { onGrade: (grade: Grade) => void; intervals?: Record<Grade, number>; disabled?: boolean }) => (
  <div className="grid grid-cols-4 gap-2" role="group" aria-label="Avalie sua resposta">
    {(Object.keys(gradeStyles) as Grade[]).map((grade) => {
      const { icon: Icon, className, key } = gradeStyles[grade]
      return (
        <button
          key={grade}
          type="button"
          disabled={disabled}
          onClick={() => onGrade(grade)}
          className={cx('flex min-h-16 flex-col items-center justify-center gap-0.5 rounded-2xl border px-1 text-center transition active:scale-[0.97] disabled:opacity-50', className)}
          aria-keyshortcuts={key}
        >
          <Icon size={18} aria-hidden />
          <span className="text-[0.8rem] leading-tight font-semibold sm:text-sm">{gradeLabels[grade]}</span>
          {intervals !== undefined && <span className="text-[0.7rem] opacity-80 tabular-nums">{formatInterval(intervals[grade])}</span>}
        </button>
      )
    })}
  </div>
)
