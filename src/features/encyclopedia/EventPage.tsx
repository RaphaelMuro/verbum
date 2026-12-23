import { Link, useParams } from 'react-router'
import { Landmark } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, SectionTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/States'
import { EntityActions } from '@/components/explore/EntityActions'
import { RefLink } from '@/components/explore/RefLink'
import { PassageText } from '@/components/bible/PassageText'
import { sourceLabels } from '@/components/flashcards/cardMeta'
import { useAllCards, useCatalog } from '@/hooks/useCatalog'
import { shortName } from '@/utils/text'
import { entitySession } from '@/services/session/sessionPresets'
import { paths } from '@/routes/paths'

export const EventPage = () => {
  const { eventId = '' } = useParams()
  const catalog = useCatalog()
  const { cards } = useAllCards()
  const event = catalog.eventById.get(eventId)
  if (event === undefined) return <EmptyState icon={Landmark} title="Acontecimento não encontrado" />
  const period = catalog.periods.find((item) => item.id === event.period)
  const index = catalog.events.findIndex((item) => item.id === event.id)
  const previous = catalog.events[index - 1]
  const next = catalog.events[index + 1]
  const cardCount = cards.filter((card) => card.entity?.type === 'event' && card.entity.id === event.id).length
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={period?.name}
        title={event.title}
        description={event.summary}
        back={{ to: paths.timeline, label: 'Linha do tempo' }}
        actions={<EntityActions favorite={{ type: 'event', id: event.id, label: event.title }} session={entitySession('event', event.id, event.title)} cardCount={cardCount} note={{ type: 'event', id: event.id, label: event.title }} lesson={{ type: 'passage', id: event.refs[0] ?? 'gen.1' }} graphId={`event:${event.id}`} />}
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="space-y-4 lg:col-span-2">
          {event.refs[0] !== undefined && (
            <div>
              <SectionTitle title="Texto bíblico" as="h2" action={<RefLink refString={event.refs[0]} className="text-sm" />} />
              <PassageText refString={event.refs[0]} maxVerses={12} />
            </div>
          )}
          {event.context !== undefined && (
            <div className="rounded-2xl bg-surface-2 p-4">
              <p className="flex items-center gap-2 text-sm font-semibold">
                Contexto histórico
                {event.context.kind !== undefined && <Badge tone={event.context.kind === 'biblical' ? 'success' : 'warning'}>{sourceLabels[event.context.kind]}</Badge>}
              </p>
              <p className="mt-1 text-[0.95rem]">{event.context.text}</p>
              {event.context.ref !== undefined && <RefLink refString={event.context.ref} short className="text-sm" />}
            </div>
          )}
        </Card>
        <Card className="space-y-4">
          <div>
            <p className="text-sm font-medium text-muted">Datação</p>
            <p>{event.dating ?? period?.dating ?? 'Sem data estabelecida'}</p>
            {period !== undefined && <p className="mt-1 text-xs text-muted">{period.datingNote}</p>}
          </div>
          <div>
            <p className="text-sm font-medium text-muted">Personagens envolvidos</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {event.characters.length === 0 && <span className="text-sm text-muted italic">Não cadastrados</span>}
              {event.characters.map((id) => {
                const character = catalog.characterById.get(id)
                return character === undefined ? null : (
                  <Link key={id} to={paths.character(id)} className="rounded-lg bg-surface-2 px-2 py-1 text-sm hover:bg-surface-3">
                    {shortName(character.name)}
                  </Link>
                )
              })}
            </div>
          </div>
          <div>
            <p className="text-sm font-medium text-muted">Localização</p>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {event.places.length === 0 && <span className="text-sm text-muted italic">Não informada</span>}
              {event.places.map((id) => {
                const place = catalog.placeById.get(id)
                return place === undefined ? null : (
                  <Link key={id} to={paths.place(id)} className="rounded-lg bg-surface-2 px-2 py-1 text-sm hover:bg-surface-3">
                    {place.name}
                  </Link>
                )
              })}
            </div>
          </div>
          <div>
            <p className="text-sm font-medium text-muted">Referências</p>
            <ul className="mt-1 flex flex-wrap gap-2">
              {event.refs.map((ref) => (
                <li key={ref}>
                  <RefLink refString={ref} short className="text-sm" />
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>
      <nav className="grid gap-3 sm:grid-cols-2" aria-label="Acontecimentos vizinhos">
        {previous !== undefined ? (
          <Link to={paths.event(previous.id)} className="rounded-2xl border border-line bg-surface p-4 hover:border-line-strong">
            <span className="text-xs text-muted">Anterior</span>
            <span className="block font-medium">{previous.title}</span>
          </Link>
        ) : (
          <span />
        )}
        {next !== undefined && (
          <Link to={paths.event(next.id)} className="rounded-2xl border border-line bg-surface p-4 text-right hover:border-line-strong">
            <span className="text-xs text-muted">Seguinte</span>
            <span className="block font-medium">{next.title}</span>
          </Link>
        )}
      </nav>
    </div>
  )
}
