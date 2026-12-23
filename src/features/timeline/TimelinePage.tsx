import { useEffect, useMemo, useRef } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ArrowLeft, ArrowRight, CircleAlert } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { Modal } from '@/components/ui/Modal'
import { ButtonLink } from '@/components/ui/Button'
import { RefLink } from '@/components/explore/RefLink'
import { useCatalog } from '@/hooks/useCatalog'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { shortName } from '@/utils/text'
import { paths } from '@/routes/paths'
import { cx } from '@/utils/cx'
import type { BiblicalEvent } from '@/types/content'
import type { ContentCatalog } from '@/data/catalog'
import { PracticePanel } from '@/components/practice/PracticePanel'

const EventDetail = ({ event, catalog, onSelect }: { event: BiblicalEvent; catalog: ContentCatalog; onSelect: (id: string) => void }) => {
  const index = catalog.events.findIndex((item) => item.id === event.id)
  const previous = catalog.events[index - 1]
  const next = catalog.events[index + 1]
  const period = catalog.periods.find((item) => item.id === event.period)
  return (
    <div className="space-y-4 text-[0.95rem]">
      <div>
        <p className="text-sm font-semibold text-accent">{period?.name}</p>
        <h2 className="font-serif text-xl font-semibold">{event.title}</h2>
        <p className="mt-1 text-muted">{event.summary}</p>
      </div>
      <div className="rounded-xl bg-surface-2 p-3 text-sm">
        <p className="font-medium">{event.dating ?? period?.dating ?? 'Sem data estabelecida'}</p>
        {period !== undefined && <p className="mt-0.5 text-xs text-muted">{period.datingNote}</p>}
      </div>
      {event.context !== undefined && (
        <p className="text-sm">
          <span className="font-semibold">Contexto: </span>
          {event.context.text}
        </p>
      )}
      {event.characters.length > 0 && (
        <div>
          <p className="text-sm font-semibold">Personagens</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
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
      )}
      {event.places.length > 0 && (
        <div>
          <p className="text-sm font-semibold">Localização</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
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
      )}
      <div>
        <p className="text-sm font-semibold">Referências</p>
        <div className="mt-1 flex flex-wrap gap-3">
          {event.refs.map((ref) => (
            <RefLink key={ref} refString={ref} short className="text-sm" />
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 border-t border-line pt-3">
        {previous !== undefined ? (
          <button type="button" onClick={() => onSelect(previous.id)} className="flex min-h-12 items-center gap-2 rounded-xl px-2 text-left text-sm hover:bg-surface-2">
            <ArrowLeft size={16} className="shrink-0" aria-hidden />
            <span className="line-clamp-2">{previous.title}</span>
          </button>
        ) : (
          <span />
        )}
        {next !== undefined && (
          <button type="button" onClick={() => onSelect(next.id)} className="flex min-h-12 items-center justify-end gap-2 rounded-xl px-2 text-right text-sm hover:bg-surface-2">
            <span className="line-clamp-2">{next.title}</span>
            <ArrowRight size={16} className="shrink-0" aria-hidden />
          </button>
        )}
      </div>
      <ButtonLink to={paths.event(event.id)} variant="secondary" fullWidth>
        Abrir página completa
      </ButtonLink>
    </div>
  )
}

export const TimelinePage = () => {
  const catalog = useCatalog()
  const [params, setParams] = useSearchParams()
  const desktop = useMediaQuery('(min-width: 1024px)')
  const periodId = params.get('periodo') ?? ''
  const eventId = params.get('evento') ?? ''
  const selected = eventId === '' ? undefined : catalog.eventById.get(eventId)
  const chipsRef = useRef<HTMLDivElement>(null)
  const periods = catalog.periods
  const visible = useMemo(() => (periodId === '' ? periods : periods.filter((period) => period.id === periodId)), [periods, periodId])
  const select = (key: 'periodo' | 'evento', value: string) => {
    const next = new URLSearchParams(params)
    if (value === '') next.delete(key)
    else next.set(key, value)
    if (key === 'periodo') next.delete('evento')
    setParams(next, { replace: true })
  }
  useEffect(() => {
    chipsRef.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [periodId])

  return (
    <div>
      <PageHeader title="Linha do tempo bíblica" />
      <PracticePanel title="Linha do tempo" filter={{ categories: ['chronology'] }} quizKinds={['multiple-choice', 'true-false', 'order-events']} description="Perguntas de cronologia e de ordem dos acontecimentos." />
      <div ref={chipsRef} className="scrollbar-none -mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-wrap lg:px-0">
        <button type="button" aria-pressed={periodId === ''} onClick={() => select('periodo', '')} className={cx('min-h-10 shrink-0 rounded-full border px-3.5 text-sm font-medium', periodId === '' ? 'border-primary bg-primary text-on-primary' : 'border-line bg-surface')}>
          Todos os períodos
        </button>
        {periods.map((period) => (
          <button key={period.id} type="button" aria-pressed={periodId === period.id} onClick={() => select('periodo', period.id)} className={cx('min-h-10 shrink-0 rounded-full border px-3.5 text-sm font-medium', periodId === period.id ? 'border-primary bg-primary text-on-primary' : 'border-line bg-surface hover:border-line-strong')}>
            {period.order}. {period.name}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="space-y-10">
          {visible.map((period) => {
            const events = catalog.events.filter((event) => event.period === period.id)
            return (
              <section key={period.id} aria-labelledby={`period-${period.id}`}>
                <div className="mb-4">
                  <h2 id={`period-${period.id}`} className="font-serif text-2xl font-semibold">
                    {period.name}
                  </h2>
                  <p className="mt-1 text-muted">{period.summary}</p>
                  <p className="mt-2 inline-flex items-start gap-1.5 rounded-xl bg-warning-soft px-3 py-1.5 text-xs text-warning">
                    <CircleAlert size={14} className="mt-0.5 shrink-0" aria-hidden />
                    <span>
                      <strong>{period.dating}.</strong> {period.datingNote}
                    </span>
                  </p>
                </div>
                {events.length === 0 ? (
                  <p className="text-sm text-muted">Nenhum acontecimento cadastrado neste período ainda.</p>
                ) : (
                  <ol className="relative space-y-3 border-l-2 border-line pl-6">
                    {events.map((event) => (
                      <li key={event.id} className="relative">
                        <span className={cx('absolute top-5 -left-[1.95rem] size-3.5 rounded-full border-2 border-bg', event.id === eventId ? 'bg-accent' : 'bg-line-strong')} aria-hidden />
                        <button
                          type="button"
                          onClick={() => select('evento', event.id)}
                          aria-current={event.id === eventId}
                          className={cx('w-full rounded-2xl border bg-surface p-4 text-left transition hover:border-line-strong', event.id === eventId ? 'border-accent shadow-[var(--shadow-lift)]' : 'border-line')}
                        >
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold">{event.title}</span>
                            {event.dating !== undefined && <Badge>{event.dating}</Badge>}
                          </span>
                          <span className="mt-1 line-clamp-2 block text-sm text-muted">{event.summary}</span>
                        </button>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            )
          })}
        </div>
        {desktop && (
          <aside className="sticky top-8 h-fit">
            <Card>{selected === undefined ? <p className="text-sm text-muted">Selecione um acontecimento para ver resumo, personagens, contexto, localização e referências.</p> : <EventDetail event={selected} catalog={catalog} onSelect={(id) => select('evento', id)} />}</Card>
          </aside>
        )}
      </div>
      {!desktop && (
        <Modal open={selected !== undefined} onClose={() => select('evento', '')} title="Acontecimento">
          {selected !== undefined && <EventDetail event={selected} catalog={catalog} onSelect={(id) => select('evento', id)} />}
        </Modal>
      )}
    </div>
  )
}
