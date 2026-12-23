import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, ChevronRight, Flag, Layers, Pause, SkipForward, X } from 'lucide-react'
import { useSettings } from '@/app/SettingsProvider'
import { Flashcard } from '@/components/flashcards/Flashcard'
import { GradeBar } from '@/components/flashcards/GradeBar'
import { ReportModal } from '@/components/flashcards/ReportModal'
import { ContextModal } from '@/components/flashcards/ContextModal'
import { PassageModal } from '@/components/bible/PassageModal'
import { Button, ButtonLink, IconButton } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { ProgressBar } from '@/components/ui/Progress'
import { EmptyState, LoadingBlock } from '@/components/ui/States'
import { useToast } from '@/components/ui/Toast'
import { Badge } from '@/components/ui/Badge'
import { useAllCards } from '@/hooks/useCatalog'
import { useFavoriteToggle } from '@/hooks/useProgress'
import { useHotkeys } from '@/hooks/useHotkeys'
import type { SessionLaunch } from '@/hooks/useStartSession'
import { db, describeStorageError } from '@/services/database/db'
import { recordReview } from '@/services/progress/reviewService'
import { buildSessionQueue } from '@/services/session/sessionBuilder'
import { readBooksScope } from '@/services/content/cardFilter'
import { createReviewState, gradeLabels, previewIntervals } from '@/services/scheduler/scheduler'
import { completeSession } from '@/features/study/sessionCompletion'
import { checkAchievements } from '@/services/achievements/achievementService'
import { SessionSummary } from '@/features/study/SessionSummary'
import { paths } from '@/routes/paths'
import { getBook } from '@/utils/references'
import type { Flashcard as FlashcardData } from '@/types/content'
import type { Grade, SessionSnapshot } from '@/types/progress'

const ACTIVE_ID = 'active'
const MAX_REQUEUES = 2

const buildSnapshot = async (launch: SessionLaunch, cards: FlashcardData[], readBooks: Set<string> | undefined): Promise<SessionSnapshot> => {
  const [reviews, favorites] = await Promise.all([db.reviews.toArray(), db.favorites.where('type').equals('card').toArray()])
  const config = launch.cardIds === undefined ? launch.config : { ...launch.config, filter: { ...launch.config.filter, cardIds: launch.cardIds } }
  const queue = launch.queue ?? buildSessionQueue({
    cards,
    reviews: new Map(reviews.map((review) => [review.cardId, review])),
    favorites: new Set(favorites.map((favorite) => favorite.targetId)),
    config,
    now: Date.now(),
    bookOrder: (card) => (card.books[0] === undefined ? 0 : getBook(card.books[0]).order),
    newLimit: launch.newLimit,
    readBooks,
  })
  const now = Date.now()
  return { id: ACTIVE_ID, config, queue, index: 0, results: [], skipped: [], startedAt: now, updatedAt: now, elapsedMs: 0 }
}

const CardFavorite = ({ card, children }: { card: FlashcardData; children: (favorite: boolean, toggle: () => void) => ReactNode }) => {
  const { isFavorite, toggle } = useFavoriteToggle('card', card.id, card.front)
  return <>{children(isFavorite, () => void toggle())}</>
}

export const SessionPage = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { notify } = useToast()
  const { settings } = useSettings()
  const { cards, cardById } = useAllCards()
  const launch = (location.state as { launch?: SessionLaunch } | null)?.launch
  const [snapshot, setSnapshot] = useState<SessionSnapshot | null | undefined>(undefined)
  const [revealed, setRevealed] = useState(false)
  const [viewing, setViewing] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const [finished, setFinished] = useState<{ completed: boolean } | null>(null)
  const [exitOpen, setExitOpen] = useState(false)
  const [reportCard, setReportCard] = useState<string | null>(null)
  const [passageRef, setPassageRef] = useState<string | null>(null)
  const [contextCard, setContextCard] = useState<FlashcardData | null>(null)
  const cardStart = useRef(Date.now())
  const initialized = useRef(false)

  useEffect(() => {
    if (initialized.current) return
    initialized.current = true
    const init = async () => {
      try {
        if (launch !== undefined) {
          const built = await buildSnapshot(launch, cards, readBooksScope(settings.readBooks, settings.onlyReadBooks))
          if (built.queue.length > 0) await db.sessions.put(built)
          setSnapshot(built)
          setRevealed(launch.reveal === true && built.queue.length > 0)
          navigate(location.pathname, { replace: true, state: null })
        } else {
          setSnapshot((await db.sessions.get(ACTIVE_ID)) ?? null)
        }
        cardStart.current = Date.now()
      } catch (error) {
        notify({ tone: 'error', title: 'Não foi possível iniciar a sessão', description: describeStorageError(error) })
        setSnapshot(null)
      }
    }
    void init()
  }, [launch, cards, navigate, location.pathname, notify])

  const currentId = snapshot?.queue[viewing ?? snapshot.index]
  const card = currentId === undefined ? undefined : cardById.get(currentId)
  const reviewState = useLiveQuery(async () => (currentId === undefined ? null : ((await db.reviews.get(currentId)) ?? null)), [currentId])
  const intervals = useMemo(() => {
    if (card === undefined || reviewState === undefined || !settings.showIntervals) return undefined
    const now = Date.now()
    return previewIntervals(reviewState ?? createReviewState(card, now), now)
  }, [card, reviewState, settings.showIntervals])

  const persist = useCallback(async (next: SessionSnapshot) => {
    setSnapshot(next)
    await db.sessions.put({ ...next, updatedAt: Date.now() })
  }, [])

  const finish = useCallback(
    async (state: SessionSnapshot, completed: boolean) => {
      setFinished({ completed })
      try {
        const unlocked = await completeSession(state.config, completed, cards)
        unlocked.forEach((achievement) => notify({ tone: 'achievement', title: `Conquista: ${achievement.title}`, description: achievement.description }))
      } catch (error) {
        notify({ tone: 'error', title: 'Erro ao salvar a sessão', description: describeStorageError(error) })
      }
    },
    [cards, notify],
  )

  const advance = useCallback(
    async (state: SessionSnapshot) => {
      setRevealed(false)
      cardStart.current = Date.now()
      if (state.index >= state.queue.length) {
        setSnapshot(state)
        await finish(state, true)
        return
      }
      await persist(state)
    },
    [finish, persist],
  )

  const grade = useCallback(
    async (value: Grade) => {
      if (snapshot === undefined || snapshot === null || card === undefined || busy || viewing !== null || !revealed) return
      setBusy(true)
      try {
        const elapsed = Date.now() - cardStart.current
        await recordReview(card, value, elapsed)
        if (snapshot.results.length % 10 === 0) {
          void checkAchievements(cards).then((unlocked) => unlocked.forEach((achievement) => notify({ tone: 'achievement', title: `Conquista: ${achievement.title}`, description: achievement.description })))
        }
        const queue = [...snapshot.queue]
        const remaining = queue.slice(snapshot.index + 1)
        const requeued = queue.filter((id) => id === card.id).length - 1
        if (value === 'again' && !remaining.includes(card.id) && requeued < MAX_REQUEUES) queue.splice(Math.min(queue.length, snapshot.index + 4), 0, card.id)
        await advance({ ...snapshot, queue, index: snapshot.index + 1, results: [...snapshot.results, { cardId: card.id, grade: value, elapsedMs: elapsed }], elapsedMs: snapshot.elapsedMs + elapsed })
      } catch (error) {
        notify({ tone: 'error', title: 'Não foi possível salvar a resposta', description: describeStorageError(error) })
      } finally {
        setBusy(false)
      }
    },
    [snapshot, card, busy, viewing, revealed, advance, notify, cards],
  )

  const skip = useCallback(async () => {
    if (snapshot === undefined || snapshot === null || card === undefined || viewing !== null) return
    const queue = [...snapshot.queue]
    const alreadySkipped = snapshot.skipped.includes(card.id)
    if (!alreadySkipped) queue.push(card.id)
    await advance({ ...snapshot, queue, index: snapshot.index + 1, skipped: alreadySkipped ? snapshot.skipped : [...snapshot.skipped, card.id] })
  }, [snapshot, card, viewing, advance])

  const pause = useCallback(async () => {
    if (snapshot === undefined || snapshot === null) return
    await db.sessions.put({ ...snapshot, updatedAt: Date.now() })
    notify({ tone: 'info', title: 'Sessão pausada', description: 'Retome quando quiser pela tela inicial.' })
    navigate(paths.home)
  }, [snapshot, navigate, notify])

  const endNow = useCallback(async () => {
    if (snapshot === undefined || snapshot === null) return
    setExitOpen(false)
    await finish(snapshot, false)
  }, [snapshot, finish])

  const answeredCount = snapshot?.results.length ?? 0
  const goPrevious = useCallback(() => {
    if (snapshot === undefined || snapshot === null) return
    const base = viewing ?? snapshot.index
    if (base > 0) setViewing(base - 1)
  }, [snapshot, viewing])
  const goNext = useCallback(() => {
    if (snapshot === undefined || snapshot === null) return
    if (viewing === null) {
      if (!revealed) void skip()
      return
    }
    setViewing(viewing + 1 >= snapshot.index ? null : viewing + 1)
  }, [snapshot, viewing, revealed, skip])

  const favoriteToggleRef = useRef<() => void>(() => undefined)

  useHotkeys(
    {
      Space: () => {
        if (viewing === null && !revealed) setRevealed(true)
      },
      Enter: () => {
        if (viewing === null && !revealed) setRevealed(true)
      },
      '1': () => void grade('again'),
      '2': () => void grade('hard'),
      '3': () => void grade('good'),
      '4': () => void grade('easy'),
      f: () => favoriteToggleRef.current(),
      ArrowRight: goNext,
      ArrowLeft: goPrevious,
      Escape: () => setExitOpen(true),
    },
    snapshot !== undefined && snapshot !== null && finished === null,
  )

  if (snapshot === undefined) return <LoadingBlock label="Preparando a sessão…" />

  if (snapshot === null || (snapshot.queue.length === 0 && finished === null))
    return (
      <div className="py-10">
        <EmptyState
          icon={Layers}
          title={snapshot === null ? 'Nenhuma sessão em andamento' : 'Nenhum cartão encontrado'}
          description={snapshot === null ? 'Escolha o que estudar e comece uma nova sessão.' : 'Esta combinação de filtros não tem cartões disponíveis agora. Experimente ampliar os filtros ou escolher outro tipo de sessão.'}
          action={
            <>
              <ButtonLink to={paths.study}>Escolher estudo</ButtonLink>
              <ButtonLink to={paths.home} variant="secondary">
                Início
              </ButtonLink>
            </>
          }
        />
      </div>
    )

  if (finished !== null)
    return (
      <SessionSummary
        results={snapshot.results}
        cardById={cardById}
        completed={finished.completed}
        elapsedMs={snapshot.elapsedMs}
        onReviewMistakes={(cardIds) => {
          initialized.current = false
          setFinished(null)
          setSnapshot(undefined)
          navigate(paths.session, { replace: true, state: { launch: { config: { ...snapshot.config, kind: 'random', order: 'random', size: cardIds.length, title: 'Revisão de erros', planActivity: undefined }, cardIds } } })
        }}
      />
    )

  const total = snapshot.queue.length
  const position = (viewing ?? snapshot.index) + 1
  const viewedResult = viewing === null ? undefined : snapshot.results[viewing]

  return (
    <div className="flex min-h-[calc(100dvh-2rem)] flex-col">
      <div className="safe-top sticky top-0 z-20 -mx-4 bg-bg/95 px-4 pt-2 pb-3 backdrop-blur-md sm:-mx-6 sm:px-6">
        <div className="flex items-center gap-3">
          <IconButton icon={X} label="Sair da sessão" onClick={() => setExitOpen(true)} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between text-sm">
              <span className="truncate font-medium">{snapshot.config.title ?? 'Sessão de estudo'}</span>
              <span className="text-muted tabular-nums">
                {Math.min(position, total)} / {total}
              </span>
            </div>
            <ProgressBar value={answeredCount / Math.max(1, total)} label="Progresso da sessão" size="sm" tone="accent" className="mt-1.5" />
          </div>
          <IconButton icon={Pause} label="Pausar sessão" onClick={() => void pause()} />
        </div>
      </div>

      {card === undefined ? (
        <EmptyState icon={Layers} title="Cartão indisponível" description="Este cartão foi removido. Pule para continuar." action={<Button onClick={() => void skip()}>Pular</Button>} />
      ) : (
        <CardFavorite card={card}>
          {(favorite, toggle) => {
            favoriteToggleRef.current = toggle
            return (
              <div className="flex flex-1 flex-col gap-4">
                {viewedResult !== undefined && (
                  <div className="flex items-center justify-between rounded-xl bg-surface-2 px-3 py-2 text-sm">
                    <span>
                      Cartão anterior · sua avaliação: <Badge tone="accent">{gradeLabels[viewedResult.grade]}</Badge>
                    </span>
                    <button type="button" className="min-h-9 font-medium text-accent" onClick={() => setViewing(null)}>
                      Voltar ao atual
                    </button>
                  </div>
                )}
                <Flashcard
                  key={`${card.id}-${viewing ?? snapshot.index}`}
                  card={card}
                  revealed={viewing !== null || revealed}
                  onReveal={() => setRevealed(true)}
                  favorite={favorite}
                  onToggleFavorite={toggle}
                  onOpenReference={() => setPassageRef(card.ref)}
                  onOpenContext={() => setContextCard(card)}
                  reduceMotion={settings.reduceMotion}
                  swipeEnabled={settings.enableSwipe && viewing === null}
                  onSwipe={(direction) => void grade(direction === 'right' ? 'good' : 'again')}
                />
                <div className="flex items-center justify-between gap-2 text-sm">
                  <Button variant="ghost" size="sm" icon={ChevronLeft} onClick={goPrevious} disabled={(viewing ?? snapshot.index) === 0}>
                    Anterior
                  </Button>
                  <Button variant="ghost" size="sm" icon={Flag} onClick={() => setReportCard(card.id)}>
                    Reportar
                  </Button>
                  {viewing === null ? (
                    <Button variant="ghost" size="sm" iconRight={SkipForward} onClick={() => void skip()} disabled={revealed}>
                      Pular
                    </Button>
                  ) : (
                    <Button variant="ghost" size="sm" iconRight={ChevronRight} onClick={goNext}>
                      Próximo
                    </Button>
                  )}
                </div>
              </div>
            )
          }}
        </CardFavorite>
      )}

      <div className="safe-bottom sticky bottom-0 z-20 -mx-4 mt-4 bg-gradient-to-t from-bg via-bg to-bg/0 px-4 pt-6 pb-3 sm:-mx-6 sm:px-6">
        {viewing !== null ? (
          <Button fullWidth size="lg" variant="secondary" onClick={() => setViewing(null)}>
            Voltar ao cartão atual
          </Button>
        ) : revealed ? (
          <GradeBar onGrade={(value) => void grade(value)} intervals={intervals} disabled={busy} />
        ) : (
          <Button fullWidth size="lg" onClick={() => setRevealed(true)} disabled={card === undefined}>
            Mostrar resposta
          </Button>
        )}
        <p className="mt-2 hidden text-center text-xs text-muted lg:block">Espaço revela · 1 a 4 avaliam · F favorita · ← → navegam · Esc sai</p>
      </div>

      <Modal
        open={exitOpen}
        onClose={() => setExitOpen(false)}
        title="Sair da sessão?"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setExitOpen(false)}>
              Continuar estudando
            </Button>
            <Button variant="secondary" icon={Pause} onClick={() => void pause()}>
              Pausar
            </Button>
            <Button variant="danger" onClick={() => void endNow()}>
              Encerrar
            </Button>
          </>
        }
      >
        <p className="text-sm text-muted">Pausar guarda a sessão para retomar depois. Encerrar finaliza agora; as respostas já dadas continuam salvas.</p>
      </Modal>
      <ReportModal cardId={reportCard} onClose={() => setReportCard(null)} />
      <PassageModal refString={passageRef} onClose={() => setPassageRef(null)} />
      <ContextModal card={contextCard} onClose={() => setContextCard(null)} />
    </div>
  )
}
