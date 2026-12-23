import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/ui/PageHeader'
import { Segmented } from '@/components/ui/Segmented'
import { Badge } from '@/components/ui/Badge'
import { ListToolbar, ResultCount } from '@/components/explore/FilterableList'
import { useCatalog } from '@/hooks/useCatalog'
import { normalizeText } from '@/utils/text'
import { paths } from '@/routes/paths'
import type { PlaceKind } from '@/types/content'
import { PracticePanel } from '@/components/practice/PracticePanel'

export const placeKindLabels: Record<PlaceKind, string> = {
  city: 'Cidade',
  region: 'Região',
  mountain: 'Monte',
  river: 'Rio',
  sea: 'Mar',
  country: 'País',
  island: 'Ilha',
}

export const PlacesPage = () => {
  const catalog = useCatalog()
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState<'all' | PlaceKind>('all')
  const places = useMemo(() => {
    const term = normalizeText(query)
    return catalog.places
      .filter((place) => (kind === 'all' || place.kind === kind) && (term === '' || normalizeText(`${place.name} ${place.summary}`).includes(term)))
      .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
  }, [catalog.places, query, kind])
  const kinds = [...new Set(catalog.places.map((place) => place.kind))]
  return (
    <div>
      <PageHeader title="Lugares" back={{ to: paths.explore, label: 'Explorar' }} />
      <PracticePanel title="Lugares" filter={{ categories: ['geography'] }} description="Cidades, montes, rios e regiões, em flashcards ou quiz de marcar." />
      <ListToolbar query={query} onQuery={setQuery} placeholder="Buscar lugar">
        <Segmented label="Tipo de lugar" value={kind} onChange={setKind} options={[{ value: 'all' as const, label: 'Todos' }, ...kinds.map((value) => ({ value, label: placeKindLabels[value] }))]} />
      </ListToolbar>
      <ResultCount count={places.length} singular="lugar" plural="lugares" />
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {places.map((place) => (
          <li key={place.id}>
            <Link to={paths.place(place.id)} className="flex h-full flex-col rounded-2xl border border-line bg-surface p-4 shadow-[var(--shadow-soft)] hover:border-line-strong">
              <span className="flex items-start justify-between gap-2">
                <span className="font-serif text-lg font-semibold">{place.name}</span>
                <Badge>{placeKindLabels[place.kind]}</Badge>
              </span>
              <span className="mt-1 text-sm text-muted">{place.summary}</span>
              <span className="mt-auto pt-3 text-xs text-muted">{place.facts.length} fatos com referência</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
