import { useMemo } from 'react'
import { Link, useParams } from 'react-router'
import { BookOpen } from 'lucide-react'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card, SectionTitle } from '@/components/ui/Card'
import { Badge } from '@/components/ui/Badge'
import { EmptyState } from '@/components/ui/States'
import { ProgressBar } from '@/components/ui/Progress'
import { EntityActions } from '@/components/explore/EntityActions'
import { ReadBookToggle } from '@/components/study/ReadBookToggle'
import { RefLink } from '@/components/explore/RefLink'
import { sourceLabels } from '@/components/flashcards/cardMeta'
import { useAllCards, useCatalog } from '@/hooks/useCatalog'
import { useReviewMap } from '@/hooks/useProgress'
import { bookGroupLabels, testamentLabels } from '@/data/books/books'
import { shortName } from '@/utils/text'
import { connectionKindLabels } from '@/data/flashcards/worldCards'
import { entitySession } from '@/services/session/sessionPresets'
import { bookMastery } from '@/services/statistics/statistics'
import { categoryLabels } from '@/services/content/cardFilter'
import { paths } from '@/routes/paths'
import { formatRef, isBookId, parseRef } from '@/utils/references'
import type { CategoryId } from '@/types/content'

export const BookPage = () => {
  const { bookId = '' } = useParams()
  const catalog = useCatalog()
  const { cards } = useAllCards()
  const reviews = useReviewMap()
  const book = isBookId(bookId) ? catalog.bookById.get(bookId) : undefined
  const bookCards = useMemo(() => (book === undefined ? [] : cards.filter((card) => card.books.includes(book.id))), [cards, book])
  const mastery = useMemo(() => (book === undefined ? null : bookMastery([book], cards, reviews ?? new Map())[0]), [book, cards, reviews])
  const categories = useMemo(() => {
    const counts = new Map<CategoryId, number>()
    bookCards.forEach((card) => counts.set(card.category, (counts.get(card.category) ?? 0) + 1))
    return [...counts.entries()].sort((a, b) => b[1] - a[1])
  }, [bookCards])
  if (book === undefined) return <EmptyState icon={BookOpen} title="Livro não encontrado" />
  const previous = catalog.books.find((item) => item.order === book.order - 1)
  const next = catalog.books.find((item) => item.order === book.order + 1)
  const connections = catalog.connections.filter((connection) => parseRef(connection.oldRef).book === book.id || parseRef(connection.newRef).book === book.id)
  const characters = catalog.characters.filter((character) => character.books.includes(book.id))
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${book.order}º livro · ${testamentLabels[book.testament]}`}
        title={book.name}
        description={book.theme}
        back={{ to: paths.books, label: 'Livros' }}
        actions={<EntityActions favorite={{ type: 'book', id: book.id, label: book.name }} session={entitySession('book', book.id, book.name)} cardCount={bookCards.length} note={{ type: 'book', id: book.id, label: book.name }} lesson={{ type: 'book', id: book.id }} />}
      />
      <ReadBookToggle bookId={book.id} />
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="space-y-4 lg:col-span-2">
          <p className="text-[1.02rem] leading-relaxed text-pretty">{book.summary}</p>
          <div className="flex flex-wrap gap-2">
            <Badge tone="accent">{bookGroupLabels[book.group]}</Badge>
            <Badge>{book.chapters} capítulos</Badge>
            <Badge>Abreviação: {book.abbreviation}</Badge>
          </div>
          <div className="rounded-2xl bg-surface-2 p-4 text-sm">
            <p className="flex flex-wrap items-center gap-2 font-semibold">
              Autoria
              <Badge tone={book.authorship.kind === 'biblical' ? 'success' : 'warning'}>{sourceLabels[book.authorship.kind ?? 'tradition']}</Badge>
            </p>
            <p className="mt-1">
              {book.authorship.text}
              {book.authorship.ref !== undefined && (
                <>
                  {' '}
                  (<RefLink refString={book.authorship.ref} short />)
                </>
              )}
            </p>
            {book.authorshipNote !== undefined && <p className="mt-1 text-muted">{book.authorshipNote}</p>}
          </div>
        </Card>
        <Card className="space-y-3">
          <p className="text-sm font-medium text-muted">Domínio dos cartões</p>
          <p className="font-serif text-3xl font-semibold">{Math.round((mastery?.mastery ?? 0) * 100)}%</p>
          <ProgressBar value={mastery?.mastery ?? 0} label="Domínio" tone="accent" />
          <p className="text-sm text-muted">
            {mastery?.studied ?? 0} de {bookCards.length} cartões estudados
          </p>
          <ul className="space-y-1 text-sm">
            {categories.slice(0, 6).map(([category, count]) => (
              <li key={category} className="flex justify-between">
                <span>{categoryLabels[category]}</span>
                <span className="text-muted tabular-nums">{count}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <section>
        <SectionTitle title="Capítulos" description="Abra o leitor no capítulo desejado." />
        <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-10 lg:grid-cols-15">
          {Array.from({ length: book.chapters }, (_, index) => index + 1).map((chapter) => (
            <Link key={chapter} to={paths.reader(book.id, chapter)} className="grid min-h-11 place-items-center rounded-xl border border-line bg-surface text-sm tabular-nums hover:border-accent">
              {chapter}
            </Link>
          ))}
        </div>
      </section>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <SectionTitle title="Acontecimentos principais" as="h3" />
          <ul className="space-y-2.5">
            {book.keyEvents.map((event) => (
              <li key={event.text} className="flex items-baseline justify-between gap-3 text-[0.95rem]">
                <span>{event.text}</span>
                {event.ref !== undefined && <RefLink refString={event.ref} short className="text-sm" />}
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <SectionTitle title="Passagens-chave" as="h3" />
          <ul className="flex flex-wrap gap-2">
            {book.keyPassages.map((ref) => (
              <li key={ref}>
                <RefLink refString={ref} className="inline-flex min-h-10 items-center rounded-xl bg-surface-2 px-3 text-sm no-underline" />
              </li>
            ))}
          </ul>
        </Card>
      </div>
      {characters.length > 0 && (
        <section>
          <SectionTitle title="Personagens neste livro" description={`${characters.length} no banco do Verbum`} />
          <div className="flex flex-wrap gap-2">
            {characters.map((character) => (
              <Link key={character.id} to={paths.character(character.id)} className="inline-flex min-h-10 items-center rounded-full border border-line bg-surface px-3.5 text-sm hover:border-line-strong">
                {shortName(character.name)}
              </Link>
            ))}
          </div>
        </section>
      )}
      {connections.length > 0 && (
        <section>
          <SectionTitle title="Conexões entre os Testamentos" />
          <div className="grid gap-3 md:grid-cols-2">
            {connections.map((connection) => (
              <Link key={connection.id} to={paths.connection(connection.id)} className="rounded-2xl border border-line bg-surface p-4 hover:border-line-strong">
                <p className="font-medium">{connection.title}</p>
                <p className="mt-1 font-serif text-sm text-muted">
                  {formatRef(connection.oldRef)} → {formatRef(connection.newRef)}
                </p>
                <Badge tone={connection.explicitness === 'stated' ? 'success' : 'warning'} className="mt-2">
                  {connectionKindLabels[connection.kind]}
                </Badge>
              </Link>
            ))}
          </div>
        </section>
      )}
      <nav className="flex justify-between gap-3 border-t border-line pt-4 text-sm" aria-label="Livros vizinhos">
        {previous !== undefined ? <Link to={paths.book(previous.id)} className="min-h-10 text-muted hover:text-ink">← {previous.name}</Link> : <span />}
        {next !== undefined && <Link to={paths.book(next.id)} className="min-h-10 text-muted hover:text-ink">{next.name} →</Link>}
      </nav>
    </div>
  )
}
