import { Link, useParams } from 'react-router'
import { MapPin } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, SectionTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/States'
import { EntityActions } from '@/components/explore/EntityActions'
import { RefLink } from '@/components/explore/RefLink'
import { sourceLabels } from '@/components/flashcards/cardMeta'
import { useAllCards, useCatalog } from '@/hooks/useCatalog'
import { entitySession } from '@/services/session/sessionPresets'
import { placeKindLabels } from '@/features/encyclopedia/PlacesPage'
import { paths } from '@/routes/paths'

export const PlacePage = () => {
  const { placeId = '' } = useParams()
  const catalog = useCatalog()
  const { cards } = useAllCards()
  const place = catalog.placeById.get(placeId)
  if (place === undefined) return <EmptyState icon={MapPin} title="Lugar não encontrado" />
  const cardCount = cards.filter((card) => card.entity?.type === 'place' && card.entity.id === place.id).length
  const events = catalog.events.filter((event) => event.places.includes(place.id))
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={placeKindLabels[place.kind]}
        title={place.name}
        description={place.summary}
        back={{ to: paths.places, label: 'Lugares' }}
        actions={<EntityActions favorite={{ type: 'place', id: place.id, label: place.name }} session={entitySession('place', place.id, place.name)} cardCount={cardCount} note={{ type: 'place', id: place.id, label: place.name }} graphId={`place:${place.id}`} />}
      />
      <Card>
        <SectionTitle title="O que as Escrituras registram" as="h2" />
        <ul className="divide-y divide-line">
          {place.facts.map((fact) => (
            <li key={fact.text} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3">
              <span className="flex-1">{fact.text}</span>
              <span className="flex items-center gap-2">
                {fact.kind !== undefined && fact.kind !== 'biblical' && <Badge tone="warning">{sourceLabels[fact.kind]}</Badge>}
                {fact.ref !== undefined && <RefLink refString={fact.ref} short className="text-sm" />}
              </span>
            </li>
          ))}
        </ul>
      </Card>
      {events.length > 0 && (
        <Card>
          <SectionTitle title="Acontecimentos neste lugar" as="h2" />
          <ul className="space-y-2">
            {events.map((event) => (
              <li key={event.id}>
                <Link to={paths.event(event.id)} className="font-medium hover:underline">
                  {event.title}
                </Link>
                <p className="text-sm text-muted">{event.summary}</p>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  )
}
