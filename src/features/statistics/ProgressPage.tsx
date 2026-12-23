import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { CalendarClock, Clock, Flame, Layers, Target, Trophy } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, SectionTitle } from '@/components/ui/Card'
import { ButtonLink } from '@/components/ui/Button'
import { Disclosure } from '@/components/ui/Disclosure'
import { Segmented } from '@/components/ui/Segmented'
import { StatTile } from '@/components/ui/StatTile'
import { ProgressBar } from '@/components/ui/Progress'
import { EmptyState, PageSkeleton } from '@/components/ui/States'
import { ActivityChart, type ActivityDatum } from '@/components/charts/ActivityChart'
import { AccuracyChart } from '@/components/charts/AccuracyChart'
import { ActivityHeatmap } from '@/components/charts/ActivityHeatmap'
import { MeterList } from '@/components/charts/MeterList'
import { useAllCards, useCatalog } from '@/hooks/useCatalog'
import { useActivity, useLevel, useReviewMap, useStreak } from '@/hooks/useProgress'
import { useStartSession } from '@/hooks/useStartSession'
import { db } from '@/services/database/db'
import { masteryLabels } from '@/services/scheduler/scheduler'
import { categoryLabels } from '@/services/content/cardFilter'
import {
  bookMastery,
  dailySeries,
  hardestCards,
  heatmap,
  masteryDistribution,
  monthlySeries,
  overviewStats,
  performanceByBook,
  performanceByCategory,
  strengthsAndWeaknesses,
  studiedBooks,
  upcomingReviews,
} from '@/services/statistics/statistics'
import { mistakesSession, reviewSession } from '@/services/session/sessionPresets'
import { formatDay, formatDuration } from '@/utils/date'
import { formatNumber, formatPercent, pluralize } from '@/utils/text'
import { paths } from '@/routes/paths'
import type { MasteryStatus } from '@/types/progress'

type Range = '7' | '30' | '90' | 'months'

const masteryOrder: MasteryStatus[] = ['mastered', 'review', 'learning', 'attention', 'new']

const masteryColor: Record<MasteryStatus, string> = {
  mastered: 'bg-success',
  review: 'bg-primary',
  learning: 'bg-info',
  attention: 'bg-warning',
  new: 'bg-surface-3',
}

export const ProgressPage = () => {
  const catalog = useCatalog()
  const { cards, cardById } = useAllCards()
  const activity = useActivity()
  const reviewMap = useReviewMap()
  const streak = useStreak()
  const level = useLevel()
  const logs = useLiveQuery(() => db.reviewLogs.toArray(), [])
  const plans = useLiveQuery(() => db.plans.toArray(), [], [])
  const start = useStartSession()
  const [range, setRange] = useState<Range>('30')

  const data = useMemo(() => {
    if (activity === undefined || reviewMap === undefined || logs === undefined) return null
    const reviews = [...reviewMap.values()]
    const overview = overviewStats(activity, reviews)
    const categories = performanceByCategory(logs)
    const booksPerformance = performanceByBook(logs)
    const chapters = new Set(plans.flatMap((plan) => plan.days.flatMap((day) => day.activities.filter((item) => item.kind === 'read' && item.done).flatMap((item) => item.refs ?? []))))
    const mastery = bookMastery(catalog.books, cards, reviewMap)
    const themes = catalog.themes.map((theme) => {
      const ids = new Set(catalog.keyVerses.filter((verse) => verse.theme === theme.id).map((verse) => verse.ref))
      const themeCards = cards.filter((card) => card.category === 'verses' && ids.has(card.ref))
      const mastered = themeCards.filter((card) => {
        const state = reviewMap.get(card.id)
        return state !== undefined && state.interval >= 21
      }).length
      return { theme, total: themeCards.length, mastered }
    })
    return {
      overview,
      reviews,
      categoryInsights: strengthsAndWeaknesses(categories),
      bookInsights: strengthsAndWeaknesses(booksPerformance),
      studied: studiedBooks(logs),
      chapters: chapters.size,
      mastery,
      distribution: masteryDistribution(cards, reviewMap),
      themesMastered: themes.filter((entry) => entry.total > 0 && entry.mastered === entry.total).length,
      upcoming: upcomingReviews(reviews, 14),
      hardest: hardestCards(reviews, 6),
      heat: heatmap(activity, 26),
    }
  }, [activity, reviewMap, logs, plans, catalog, cards])

  const series = useMemo(() => {
    if (activity === undefined) return { bars: [] as ActivityDatum[], accuracy: [] }
    if (range === 'months') {
      const months = monthlySeries(activity, 12)
      return {
        bars: months.map((point) => ({ key: point.month, label: point.label, value: point.cards, detail: `${point.cards} cartões em ${point.days} dias de estudo` })),
        accuracy: months.map((point) => ({ key: point.month, label: point.label, accuracy: point.accuracy === null ? null : point.accuracy * 100, answered: point.cards })),
      }
    }
    const days = dailySeries(activity, Number(range))
    return {
      bars: days.map((point) => ({ key: point.day, label: formatDay(point.day), value: point.cards, detail: `${point.cards} cartões · ${point.minutes} min · ${point.xp} XP` })),
      accuracy: days.map((point) => ({ key: point.day, label: formatDay(point.day), accuracy: point.accuracy === null ? null : point.accuracy * 100, answered: point.correct + point.wrong })),
    }
  }, [activity, range])

  if (data === null || streak === undefined || level === undefined) return <PageSkeleton />

  const { overview } = data
  const hasProgress = overview.totalReviews + overview.quizQuestions > 0

  if (!hasProgress)
    return (
      <div>
        <PageHeader title="Progresso" />
        <EmptyState
          icon={Target}
          title="Ainda não há dados de estudo"
          description="Revise alguns cartões ou responda a um quiz. Estatísticas, gráficos e calendário serão calculados a partir do seu histórico real."
          action={<ButtonLink to={paths.study}>Começar a estudar</ButtonLink>}
        />
      </div>
    )

  const dueToday = data.upcoming[0]?.count ?? 0
  const totalCards = cards.length
  const studiedBooksList = data.mastery.filter((entry) => entry.studied > 0).sort((a, b) => b.mastery - a.mastery)

  return (
    <div className="space-y-6">
      <PageHeader
        title="Progresso"
        description={`Nível ${level.level.index} · ${level.level.title} · ${formatNumber(level.xp)} XP`}
        actions={
          <ButtonLink to={paths.achievements} variant="secondary" icon={Trophy}>
            Conquistas
          </ButtonLink>
        }
      />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile icon={Layers} label="Cartões estudados" value={formatNumber(overview.studiedCards)} hint={`de ${formatNumber(totalCards)} disponíveis`} />
        <StatTile icon={Target} label="Aproveitamento" value={formatPercent(overview.accuracy)} tone="accent" />
        <StatTile icon={Flame} label="Sequência atual" value={pluralize(streak.current, 'dia', 'dias')} hint={`Recorde: ${pluralize(streak.best, 'dia', 'dias')}`} />
        <StatTile icon={Clock} label="Tempo de estudo" value={formatDuration(overview.timeMs)} hint={pluralize(overview.studyDays, 'dia de estudo', 'dias de estudo')} />
      </div>

      <Card>
        <SectionTitle title="Evolução" />
        <Segmented
          label="Período"
          className="mb-4"
          value={range}
          onChange={setRange}
          options={[
            { value: '7', label: '7 dias' },
            { value: '30', label: '30 dias' },
            { value: '90', label: '90 dias' },
            { value: 'months', label: '12 meses' },
          ]}
        />
        <p className="mb-1 text-sm font-medium">Cartões revisados</p>
        <ActivityChart data={series.bars} label={`Cartões revisados por ${range === 'months' ? 'mês' : 'dia'}`} />
        <p className="mt-4 mb-1 text-sm font-medium">Taxa de acertos</p>
        <AccuracyChart data={series.accuracy} label="Taxa de acertos ao longo do tempo" />
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer text-muted">Ver dados em tabela</summary>
          <div className="mt-2 max-h-64 overflow-auto">
            <table className="w-full text-left tabular-nums">
              <thead className="text-muted">
                <tr>
                  <th className="py-1 font-medium">Período</th>
                  <th className="py-1 font-medium">Cartões</th>
                  <th className="py-1 font-medium">Acertos</th>
                </tr>
              </thead>
              <tbody>
                {series.bars.map((bar, index) => {
                  const accuracy = series.accuracy[index]?.accuracy
                  return (
                    <tr key={bar.key} className="border-t border-line">
                      <td className="py-1">{bar.label}</td>
                      <td className="py-1">{bar.value}</td>
                      <td className="py-1">{accuracy === null || accuracy === undefined ? '—' : `${Math.round(accuracy)}%`}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </details>
      </Card>

      <div className="border-t border-line">
        <Disclosure title="Ver detalhes">
          <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <SectionTitle title="Calendário de atividade" description="Últimos seis meses. Cada quadrado é um dia." />
          <ActivityHeatmap weeks={data.heat} />
        </Card>
        <Card>
          <SectionTitle
            title="Próximas revisões"
            action={
              dueToday > 0 ? (
                <button type="button" className="text-sm font-medium text-accent hover:underline" onClick={() => start({ config: reviewSession(dueToday) })}>
                  Revisar {dueToday} agora
                </button>
              ) : undefined
            }
          />
          <ActivityChart
            data={data.upcoming.map((entry, index) => ({ key: entry.day, label: index === 0 ? 'Hoje' : formatDay(entry.day, { weekday: 'short', day: '2-digit' }), value: entry.count, detail: `${entry.count} revisões previstas` }))}
            label="Revisões previstas para as próximas duas semanas"
            color="var(--color-accent)"
          />
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <SectionTitle title="Domínio do conteúdo" description={`${formatNumber(totalCards)} cartões no total`} />
          <div className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full" aria-hidden>
            {masteryOrder.map((status) =>
              data.distribution[status] === 0 ? null : <div key={status} className={masteryColor[status]} style={{ flexGrow: data.distribution[status] }} />,
            )}
          </div>
          <ul className="mt-3 grid grid-cols-2 gap-2 text-sm">
            {masteryOrder.map((status) => (
              <li key={status} className="flex items-center gap-2">
                <span className={`size-2.5 rounded-full ${masteryColor[status]}`} aria-hidden />
                <span className="flex-1">{masteryLabels[status]}</span>
                <span className="text-muted tabular-nums">{formatNumber(data.distribution[status])}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <SectionTitle title="Pontos fortes e a reforçar" description="Calculado com pelo menos 5 respostas por assunto." />
          {data.categoryInsights.strengths.length + data.categoryInsights.weaknesses.length === 0 ? (
            <p className="text-sm text-muted">Responda mais cartões para identificar seus pontos fortes e fracos.</p>
          ) : (
            <div className="space-y-4">
              {data.categoryInsights.strengths.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-semibold text-success">Domina bem</p>
                  <MeterList tone="success" items={data.categoryInsights.strengths.map((item) => ({ key: item.key, label: categoryLabels[item.key], value: item.accuracy, caption: `${item.attempts} respostas` }))} />
                </div>
              )}
              {data.categoryInsights.weaknesses.length > 0 && (
                <div>
                  <p className="mb-2 text-xs font-semibold text-danger">Maior dificuldade</p>
                  <MeterList tone="danger" items={data.categoryInsights.weaknesses.map((item) => ({ key: item.key, label: categoryLabels[item.key], value: item.accuracy, caption: `${item.attempts} respostas` }))} />
                </div>
              )}
              {data.bookInsights.weaknesses.length > 0 && (
                <p className="text-sm text-muted">
                  Livros a reforçar: {data.bookInsights.weaknesses.map((item) => catalog.bookById.get(item.key)?.name).filter(Boolean).join(', ')}
                </p>
              )}
            </div>
          )}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <SectionTitle title="Domínio por livro" description="Média de domínio dos cartões de cada livro estudado." />
          {studiedBooksList.length === 0 ? (
            <p className="text-sm text-muted">Nenhum livro estudado ainda.</p>
          ) : (
            <ul className="max-h-96 space-y-3 overflow-y-auto pr-1">
              {studiedBooksList.map((entry) => (
                <li key={entry.book.id}>
                  <Link to={paths.book(entry.book.id)} className="block rounded-lg hover:bg-surface-2">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium">{entry.book.name}</span>
                      <span className="text-muted tabular-nums">
                        {entry.studied}/{entry.total} · {formatPercent(entry.mastery)}
                      </span>
                    </div>
                    <ProgressBar value={entry.mastery} label={`Domínio de ${entry.book.name}`} size="sm" className="mt-1" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <SectionTitle
            title="Cartões mais difíceis"
            action={
              data.hardest.length > 0 ? (
                <button type="button" className="text-sm font-medium text-accent hover:underline" onClick={() => start({ config: mistakesSession(20) })}>
                  Treinar erros
                </button>
              ) : undefined
            }
          />
          {data.hardest.length === 0 ? (
            <p className="text-sm text-muted">Nenhum erro registrado até agora.</p>
          ) : (
            <ul className="divide-y divide-line">
              {data.hardest.map((review) => {
                const card = cardById.get(review.cardId)
                if (card === undefined) return null
                return (
                  <li key={review.cardId} className="py-2.5">
                    <Link to={paths.card(card.id)} className="block hover:underline">
                      <p className="line-clamp-2 text-sm font-medium">{card.front}</p>
                    </Link>
                    <p className="text-xs text-muted">
                      {review.wrong} erros · {review.correct} acertos · {categoryLabels[card.category]}
                    </p>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </div>
          </div>
        </Disclosure>
      </div>
      <p className="flex items-center gap-2 text-xs text-muted">
        <CalendarClock className="size-4" aria-hidden />
        Todos os números vêm do histórico salvo neste dispositivo.
      </p>
    </div>
  )
}
