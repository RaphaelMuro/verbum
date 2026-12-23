import { Link } from 'react-router'
import { BookOpen, CalendarClock, GitBranch, Hammer, Landmark, Layers, MapPin, NotebookPen, Presentation, Quote, Route, Sparkles, UserRound } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { IntentAnswer } from '@/services/search/intents'
import type { SearchHit } from '@/services/search/search'
import { searchTypeLabels, type SearchEntryType } from '@/services/search/searchIndex'
import { formatRef } from '@/utils/references'
import { Badge } from '@/components/ui/Badge'
import { cx } from '@/utils/cx'

export const searchTypeIcons: Record<SearchEntryType, LucideIcon> = {
  character: UserRound,
  book: BookOpen,
  place: MapPin,
  event: Landmark,
  theme: Sparkles,
  profession: Hammer,
  genealogy: GitBranch,
  connection: Route,
  verse: Quote,
  card: Layers,
  note: NotebookPen,
  lesson: Presentation,
  period: CalendarClock,
}

const certaintyLabel = { explicit: null, inferred: 'Inferido', disputed: 'Discutido' } as const

export const IntentPanel = ({ intent, onNavigate }: { intent: IntentAnswer; onNavigate?: () => void }) => (
  <section aria-label="Resposta direta" className="rounded-2xl border border-accent/30 bg-accent-soft p-4">
    <p className="text-[0.7rem] font-semibold text-accent">Resposta encontrada</p>
    <h3 className="mt-1 font-serif text-lg font-semibold">{intent.title}</h3>
    {intent.description !== undefined && <p className="mt-1 text-sm text-muted">{intent.description}</p>}
    {intent.items.length > 0 && (
      <ul className="mt-3 divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
        {intent.items.slice(0, 40).map((item, index) => {
          const content = (
            <>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{item.label}</span>
                  {item.certainty !== undefined && certaintyLabel[item.certainty] !== null && <Badge tone="warning">{certaintyLabel[item.certainty]}</Badge>}
                </div>
                {item.detail !== undefined && <p className="mt-0.5 line-clamp-2 text-sm text-muted">{item.detail}</p>}
              </div>
              {item.ref !== undefined && <span className="shrink-0 font-serif text-xs text-muted">{formatRef(item.ref, 'short')}</span>}
            </>
          )
          return (
            <li key={`${item.label}-${index}`}>
              {item.path !== undefined ? (
                <Link to={item.path} onClick={onNavigate} className="flex min-h-12 items-start gap-3 px-3.5 py-2.5 hover:bg-surface-2">
                  {content}
                </Link>
              ) : (
                <div className="flex items-start gap-3 px-3.5 py-2.5">{content}</div>
              )}
            </li>
          )
        })}
      </ul>
    )}
    {intent.note !== undefined && <p className="mt-2 text-xs text-muted">{intent.note}</p>}
  </section>
)

export const SearchHitList = ({ hits, onNavigate, activeIndex }: { hits: SearchHit[]; onNavigate?: () => void; activeIndex?: number }) => (
  <ul className="space-y-1" role="listbox" aria-label="Resultados">
    {hits.map(({ entry }, index) => {
      const Icon = searchTypeIcons[entry.type]
      return (
        <li key={entry.key} role="option" aria-selected={index === activeIndex}>
          <Link to={entry.path} onClick={onNavigate} className={cx('flex min-h-14 items-center gap-3 rounded-xl px-3 py-2 hover:bg-surface-2', index === activeIndex && 'bg-surface-2')}>
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface-2 text-muted">
              <Icon size={17} aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{entry.title}</span>
              <span className="block truncate text-sm text-muted">{entry.subtitle}</span>
            </span>
            <span className="hidden shrink-0 text-xs text-muted sm:inline">{searchTypeLabels[entry.type]}</span>
          </Link>
        </li>
      )
    })}
  </ul>
)
