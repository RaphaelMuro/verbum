import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { ListChecks } from 'lucide-react'
import { Link } from 'react-router'
import { useSettings } from '@/app/SettingsProvider'
import { Button, ButtonLink } from '@/components/ui/Button'
import { PageSkeleton } from '@/components/ui/States'
import { ProgressBar } from '@/components/ui/Progress'
import { useAllCards } from '@/hooks/useCatalog'
import { useActivity, useFavoriteCardIds, useReviewMap, useStreak } from '@/hooks/useProgress'
import { useStartSession } from '@/hooks/useStartSession'
import { db } from '@/services/database/db'
import { buildSessionQueue } from '@/services/session/sessionBuilder'
import { dailySession, starterSession } from '@/services/session/sessionPresets'
import { readBooksScope } from '@/services/content/cardFilter'
import { isDue } from '@/services/scheduler/scheduler'
import { paths } from '@/routes/paths'
import { toDayKey } from '@/utils/date'
import { getBook } from '@/utils/references'
import { pluralize } from '@/utils/text'
import { cx } from '@/utils/cx'

export const DashboardPage = () => {
  const { settings } = useSettings()
  const { cards, cardById } = useAllCards()
  const reviews = useReviewMap()
  const favorites = useFavoriteCardIds()
  const activity = useActivity()
  const streak = useStreak()
  const start = useStartSession()
  const paused = useLiveQuery(async () => (await db.sessions.get('active')) ?? null, [])

  const firstVisit = reviews !== undefined && reviews.size === 0
  const config = useMemo(() => (firstVisit ? starterSession() : dailySession(settings.sessionSize)), [firstVisit, settings.sessionSize])
  const queue = useMemo(() => {
    if (reviews === undefined) return []
    return buildSessionQueue({
      cards,
      reviews,
      favorites,
      config,
      now: Date.now(),
      bookOrder: (card) => (card.books[0] === undefined ? 0 : getBook(card.books[0]).order),
      newLimit: firstVisit ? undefined : settings.newCardsPerDay,
      readBooks: readBooksScope(settings.readBooks, settings.onlyReadBooks),
    })
  }, [cards, reviews, favorites, config, firstVisit, settings.newCardsPerDay, settings.readBooks, settings.onlyReadBooks])

  if (reviews === undefined || activity === undefined || streak === undefined || paused === undefined) return <PageSkeleton />

  const now = Date.now()
  const due = [...reviews.values()].filter((review) => isDue(review, now)).length
  const today = activity.find((entry) => entry.day === toDayKey())
  const done = (today?.cards ?? 0) + (today?.quizQuestions ?? 0)
  const card = cardById.get(queue[0] ?? '')

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <div>
        <div className="flex justify-between gap-3 text-sm text-muted">
          <span>
            Hoje: {done} de {settings.dailyGoal}
          </span>
          {streak.current > 0 && <span>{pluralize(streak.current, 'dia seguido', 'dias seguidos')}</span>}
        </div>
        <ProgressBar value={done / settings.dailyGoal} label="Meta diária" size="sm" tone="accent" className="mt-2" />
      </div>

      <h1 className="sr-only">Estudo de hoje</h1>
      <section className="flex min-h-[max(18rem,calc(100dvh-25rem))] flex-col rounded-[1.75rem] bg-primary p-6 text-on-primary sm:min-h-[22rem]">
        {paused !== null ? (
          <>
            <p className="text-sm opacity-80">Sessão pausada</p>
            <p className="flex flex-1 items-center font-serif text-3xl leading-tight font-semibold">Faltam {pluralize(paused.queue.length - paused.index, 'cartão', 'cartões')}.</p>
            <ButtonLink to={paths.session} variant="inverse" size="lg" fullWidth>
              Continuar
            </ButtonLink>
          </>
        ) : card !== undefined ? (
          <>
            <p className="text-sm opacity-80">{due > 0 ? pluralize(due, 'revisão esperando', 'revisões esperando') : 'Cartão novo'}</p>
            <p className={cx('flex flex-1 items-center py-5 font-serif leading-snug font-semibold text-balance', card.front.length > 140 ? 'text-lg' : card.front.length > 70 ? 'text-2xl' : 'text-3xl')}>{card.front}</p>
            <Button variant="inverse" size="lg" fullWidth onClick={() => start({ config, queue, reveal: true })}>
              Ver resposta
            </Button>
          </>
        ) : (
          <p className="flex flex-1 items-center font-serif text-3xl leading-tight font-semibold">Tudo em dia por hoje.</p>
        )}
      </section>

      <ButtonLink to={`${paths.quiz}?tipos=multiple-choice&n=10`} variant="secondary" size="lg" icon={ListChecks} fullWidth>
        Responder marcando X
      </ButtonLink>

      {settings.readBooks.length === 0 && (
        <Link to={paths.readBooks} className="flex min-h-11 items-center justify-center text-center text-sm text-muted underline underline-offset-4">
          Marcar os livros que já li
        </Link>
      )}
    </div>
  )
}
