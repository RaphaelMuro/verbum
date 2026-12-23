import type { HeatmapCell } from '@/services/statistics/statistics'
import { formatDay } from '@/utils/date'
import { cx } from '@/utils/cx'

const levelClass: Record<HeatmapCell['level'], string> = {
  0: 'bg-surface-3',
  1: 'bg-primary/25',
  2: 'bg-primary/50',
  3: 'bg-primary/75',
  4: 'bg-primary',
}

const weekdayInitials = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S']

export const ActivityHeatmap = ({ weeks }: { weeks: HeatmapCell[][] }) => (
  <div>
    <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-none" role="grid" aria-label="Calendário de atividade">
      <div className="flex shrink-0 flex-col gap-1 pr-1" aria-hidden>
        {weekdayInitials.map((initial, index) => (
          <span key={index} className="grid size-3.5 place-items-center text-[0.6rem] text-muted sm:size-4">
            {index % 2 === 1 ? initial : ''}
          </span>
        ))}
      </div>
      {weeks.map((week, weekIndex) => (
        <div key={weekIndex} className="flex shrink-0 flex-col gap-1" role="row">
          {week.map((cell) => (
            <span
              key={cell.day}
              role="gridcell"
              title={cell.count < 0 ? undefined : `${formatDay(cell.day, { day: '2-digit', month: 'short', year: 'numeric' })}: ${cell.count} itens`}
              aria-label={cell.count < 0 ? undefined : `${formatDay(cell.day, { day: '2-digit', month: 'long' })}: ${cell.count} itens estudados`}
              className={cx('size-3.5 rounded-[3px] sm:size-4', cell.count < 0 ? 'bg-transparent' : levelClass[cell.level])}
            />
          ))}
        </div>
      ))}
    </div>
    <div className="mt-2 flex items-center justify-end gap-1 text-[0.7rem] text-muted" aria-hidden>
      Menos
      {([0, 1, 2, 3, 4] as const).map((level) => (
        <span key={level} className={cx('size-3 rounded-[3px]', levelClass[level])} />
      ))}
      Mais
    </div>
  </div>
)
