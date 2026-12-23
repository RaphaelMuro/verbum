import type { ReactNode } from 'react'
import { SearchInput } from '@/components/ui/Field'

export const ListToolbar = ({ query, onQuery, placeholder, children }: { query: string; onQuery: (value: string) => void; placeholder: string; children?: ReactNode }) => (
  <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center">
    <div className="flex-1">
      <SearchInput value={query} onChange={onQuery} placeholder={placeholder} label={placeholder} />
    </div>
    {children}
  </div>
)

export const ResultCount = ({ count, singular, plural }: { count: number; singular: string; plural: string }) => (
  <p className="mb-3 text-sm text-muted">
    {count} {count === 1 ? singular : plural}
  </p>
)
