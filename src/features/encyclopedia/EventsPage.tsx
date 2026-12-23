import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/ui/PageHeader'
import { ButtonLink } from '@/components/ui/Button'
import { ListToolbar } from '@/components/explore/FilterableList'
import { useCatalog } from '@/hooks/useCatalog'
import { normalizeText } from '@/utils/text'
import { paths } from '@/routes/paths'
import { formatRef } from '@/utils/references'
import { PracticePanel } from '@/components/practice/PracticePanel'

export const EventsPage = () => {
  const catalog = useCatalog()
  const [query, setQuery] = useState('')
  const term = normalizeText(query)
  const events = useMemo(() => catalog.events.filter((event) => term === '' || normalizeText(`${event.title} ${event.summary}`).includes(term)), [catalog.events, term])
  return (
    <div>
      <PageHeader title="Acontecimentos" back={{ to: paths.explore, label: 'Explorar' }} actions={<ButtonLink to={paths.timeline} variant="secondary">Ver linha do tempo</ButtonLink>} />
      <PracticePanel title="Acontecimentos" filter={{ categories: ['chronology'] }} quizKinds={['multiple-choice', 'true-false', 'order-events']} description="Inclui perguntas para colocar os fatos em ordem." />
      <ListToolbar query={query} onQuery={setQuery} placeholder="Buscar acontecimento" />
      <div className="space-y-8">
        {catalog.periods.map((period) => {
          const items = events.filter((event) => event.period === period.id)
          if (items.length === 0) return null
          return (
            <section key={period.id}>
              <h2 className="font-serif text-xl font-semibold">{period.name}</h2>
              <p className="mb-3 text-sm text-muted">{period.dating}</p>
              <ul className="grid gap-3 md:grid-cols-2">
                {items.map((event) => (
                  <li key={event.id}>
                    <Link to={paths.event(event.id)} className="flex h-full flex-col rounded-2xl border border-line bg-surface p-4 hover:border-line-strong">
                      <span className="font-semibold">{event.title}</span>
                      <span className="mt-1 line-clamp-2 text-sm text-muted">{event.summary}</span>
                      <span className="mt-auto pt-2 font-serif text-sm text-accent">{event.refs[0] === undefined ? '' : formatRef(event.refs[0])}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>
    </div>
  )
}
