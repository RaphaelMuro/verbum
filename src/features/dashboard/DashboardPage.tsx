import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Flame, Layers } from 'lucide-react'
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
import { games, mixedKinds, quizPath } from '@/services/quiz/games'
import { toDayKey } from '@/utils/date'
import { getBook } from '@/utils/references'
import { pluralize } from '@/utils/text'

export const DashboardPage = () => {
  const { settings } = useSettings()
  const { cards } = useAllCards()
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

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <div className="flex items-center gap-4">
        <Link to={paths.progress} aria-label={`Ofensiva: ${pluralize(streak.current, 'dia seguido', 'dias seguidos')}`} className="flex min-h-14 shrink-0 items-center gap-2 rounded-2xl border border-line bg-surface px-4">
          <Flame size={26} className={streak.current > 0 ? 'fill-accent text-accent' : 'text-muted'} aria-hidden />
          <span className="font-serif text-3xl font-semibold tabular-nums">{streak.current}</span>
        </Link>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-muted">
            Hoje: {done} de {settings.dailyGoal}
          </p>
          <ProgressBar value={done / settings.dailyGoal} label="Meta diária" size="sm" tone="accent" className="mt-2" />
        </div>
      </div>

      <h1 className="sr-only">Estudo de hoje</h1>
      <section className="rounded-[1.75rem] bg-primary p-6 text-on-primary">
        <p className="mb-5 font-serif text-3xl leading-tight font-semibold text-balance">Marque e complete.</p>
        <ButtonLink to={quizPath(mixedKinds)} variant="inverse" size="lg" fullWidth>
          Jogar
        </ButtonLink>
      </section>

      <ul className="grid grid-cols-2 gap-3">
        {games.map((game) => (
          <li key={game.label}>
            <Link to={quizPath(game.kinds)} className="flex h-full min-h-20 items-center rounded-2xl border border-line bg-surface p-4 font-serif text-lg leading-snug font-semibold hover:border-line-strong">
              {game.label}
            </Link>
          </li>
        ))}
      </ul>

      {paused !== null ? (
        <ButtonLink to={paths.session} variant="secondary" size="lg" fullWidth>
          Continuar cartões ({paused.queue.length - paused.index})
        </ButtonLink>
      ) : (
        queue.length > 0 && (
          <Button variant="secondary" size="lg" icon={Layers} fullWidth onClick={() => start({ config, queue })}>
            {due > 0 ? `Revisar cartões (${due})` : 'Flashcards'}
          </Button>
        )
      )}

      {settings.readBooks.length === 0 && (
        <Link to={paths.readBooks} className="flex min-h-11 items-center justify-center text-center text-sm text-muted underline underline-offset-4">
          Marcar os livros que já li
        </Link>
      )}
    </div>
  )
}
