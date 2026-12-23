import type { BiblicalEvent, Flashcard, Period, Place, TestamentConnection } from '@/types/content'
import { makeCard, slug, stripTrailingDot } from '@/data/flashcards/helpers'
import { formatRef } from '@/utils/references'
import { normalizeText } from '@/utils/text'

export const connectionKindLabels: Record<TestamentConnection['kind'], string> = {
  'direct-quote': 'Citação direta',
  'explicit-reference': 'Referência explícita',
  'prophecy-fulfillment': 'Profecia e cumprimento',
  typology: 'Tipologia',
  'thematic-parallel': 'Paralelo temático',
  'historical-context': 'Contexto histórico',
}

export const buildPlaceCards = (places: Place[]): Flashcard[] =>
  places.flatMap((place) =>
    place.facts
      .filter((fact) => fact.ref && !normalizeText(fact.text).includes(normalizeText(place.name).split(' ').slice(-1)[0] ?? ''))
      .map((fact) =>
        makeCard({
          id: `place-${place.id}-${slug(fact.text)}`,
          front: `Em qual lugar: ${stripTrailingDot(fact.text).charAt(0).toLowerCase()}${stripTrailingDot(fact.text).slice(1)}?`,
          answer: place.name,
          ref: fact.ref ?? '',
          category: 'geography',
          subcategory: place.kind,
          difficulty: 'intermediate',
          tags: [place.name, 'lugares'],
          pool: 'place',
          entity: { type: 'place', id: place.id },
        }),
      ),
  )

export const buildEventCards = (events: BiblicalEvent[], periods: Period[]): Flashcard[] => {
  const sorted = [...events].sort((a, b) => a.order - b.order)
  const periodName = new Map(periods.map((period) => [period.id, period.name]))
  const cards: Flashcard[] = []
  sorted.forEach((event, index) => {
    const ref = event.refs[0]
    if (!ref) return
    const entity = { type: 'event' as const, id: event.id }
    cards.push(
      makeCard({
        id: `event-period-${event.id}`,
        front: `Em qual período bíblico ocorreu: ${event.title}?`,
        answer: periodName.get(event.period) ?? event.period,
        ref,
        category: 'chronology',
        subcategory: 'periodos',
        difficulty: 'intermediate',
        tags: [event.title, 'linha do tempo'],
        pool: 'period',
        entity,
      }),
      makeCard({
        id: `event-summary-${event.id}`,
        front: `O que aconteceu em “${event.title}”?`,
        answer: event.summary,
        ref,
        category: 'context',
        subcategory: 'acontecimentos',
        difficulty: 'beginner',
        tags: [event.title],
        pool: 'summary',
        entity,
      }),
    )
    const next = sorted[index + 1]
    if (next && next.period === event.period) {
      cards.push(
        makeCard({
          id: `event-next-${event.id}`,
          front: `Na linha do tempo do Verbum, qual acontecimento vem logo depois de “${event.title}”?`,
          answer: next.title,
          ref: next.refs[0] ?? ref,
          category: 'chronology',
          subcategory: 'sequencia',
          difficulty: 'advanced',
          tags: [event.title, next.title, 'linha do tempo'],
          pool: 'event',
          entity,
        }),
      )
    }
  })
  return cards
}

export const buildConnectionCards = (connections: TestamentConnection[]): Flashcard[] =>
  connections.flatMap((connection) => {
    const base = { category: 'connections' as const, tags: [connection.title, 'AT e NT'], source: connection.explicitness === 'stated' ? ('biblical' as const) : ('interpretation' as const) }
    return [
      makeCard({ ...base, id: `conn-nt-${connection.id}`, front: `Qual passagem do Novo Testamento se relaciona com ${formatRef(connection.oldRef)} (${connection.title})?`, answer: formatRef(connection.newRef), detail: connection.note, ref: connection.newRef, subcategory: 'at-para-nt', difficulty: 'advanced', pool: 'reference' }),
      makeCard({ ...base, id: `conn-ot-${connection.id}`, front: `Qual texto do Antigo Testamento está por trás de ${formatRef(connection.newRef)}?`, answer: formatRef(connection.oldRef), detail: connection.note, ref: connection.oldRef, subcategory: 'nt-para-at', difficulty: 'expert', pool: 'reference' }),
      makeCard({ ...base, id: `conn-kind-${connection.id}`, front: `Como se classifica a conexão entre ${formatRef(connection.oldRef)} e ${formatRef(connection.newRef)}?`, answer: connectionKindLabels[connection.kind], detail: connection.note, ref: connection.newRef, subcategory: 'tipos', difficulty: 'advanced', pool: 'free' }),
    ]
  })
