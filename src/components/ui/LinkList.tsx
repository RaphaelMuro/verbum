import type { ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'

export interface LinkListItem {
  label: string
  hint?: string
  value?: ReactNode
  to?: string
  onSelect?: () => void
}

const rowClass = 'flex min-h-14 w-full items-center gap-3 py-2 text-left hover:bg-surface-2'

const RowContent = ({ label, hint, value }: LinkListItem) => (
  <>
    <span className="min-w-0 flex-1">
      <span className="block text-lg leading-snug font-medium">{label}</span>
      {hint !== undefined && <span className="block text-sm text-muted">{hint}</span>}
    </span>
    {value !== undefined && <span className="text-muted tabular-nums">{value}</span>}
    <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
  </>
)

export const LinkRows = ({ items }: { items: LinkListItem[] }) => (
  <ul className="divide-y divide-line">
    {items.map((item) => (
      <li key={item.label}>
        {item.to !== undefined ? (
          <Link to={item.to} className={rowClass}>
            <RowContent {...item} />
          </Link>
        ) : (
          <button type="button" onClick={item.onSelect} className={rowClass}>
            <RowContent {...item} />
          </button>
        )}
      </li>
    ))}
  </ul>
)

export const LinkList = ({ title, items }: { title: string; items: LinkListItem[] }) => (
  <section>
    <h2 className="border-b border-line pb-2 font-serif text-xl font-semibold">{title}</h2>
    <LinkRows items={items} />
  </section>
)
