import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { PageHeader } from '@/components/ui/PageHeader'
import { SearchInput } from '@/components/ui/Field'
import { Segmented } from '@/components/ui/Segmented'
import { useAllCards, useCatalog } from '@/hooks/useCatalog'
import { useReviewMap } from '@/hooks/useProgress'
import { bookGroupLabels, testamentLabels } from '@/data/books/books'
import { bookMastery } from '@/services/statistics/statistics'
import { paths } from '@/routes/paths'
import { normalizeText } from '@/utils/text'
import type { Book, BookGroup } from '@/types/content'
import { PracticePanel } from '@/components/practice/PracticePanel'

type SortKey = 'order' | 'name' | 'chapters' | 'mastery'

const BookTile = ({ book }: { book: Book }) => (
  <Link to={paths.book(book.id)} className="flex min-h-14 items-center rounded-2xl border border-line bg-surface px-3.5 py-2 font-serif text-[1.05rem] font-semibold wrap-break-word hyphens-auto hover:border-line-strong">
    {book.name}
  </Link>
)

export const BooksPage = () => {
  const catalog = useCatalog()
  const { cards } = useAllCards()
  const reviews = useReviewMap()
  const [query, setQuery] = useState('')
  const [testament, setTestament] = useState<'both' | 'old' | 'new'>('both')
  const [sort, setSort] = useState<SortKey>('order')
  const mastery = useMemo(() => new Map(bookMastery(catalog.books, cards, reviews ?? new Map()).map((item) => [item.book.id, item])), [catalog.books, cards, reviews])
  const filtered = useMemo(() => {
    const term = normalizeText(query)
    const list = catalog.books.filter((book) => (testament === 'both' || book.testament === testament) && (term === '' || normalizeText(`${book.name} ${book.abbreviation} ${book.theme}`).includes(term)))
    const sorted = [...list]
    if (sort === 'name') sorted.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    if (sort === 'chapters') sorted.sort((a, b) => b.chapters - a.chapters)
    if (sort === 'mastery') sorted.sort((a, b) => (mastery.get(b.id)?.mastery ?? 0) - (mastery.get(a.id)?.mastery ?? 0))
    return sorted
  }, [catalog.books, query, testament, sort, mastery])
  const grouped = sort === 'order' && query === ''
  const groups = grouped ? [...new Set(filtered.map((book) => book.group))] : []

  return (
    <div>
      <PageHeader title="Os 66 livros" back={{ to: paths.explore, label: 'Explorar' }} />
      <PracticePanel title="Livros" filter={{ categories: ['books'] }} description="Autores, temas, ordem e conteúdo dos livros, em flashcards ou quiz de marcar." />
      <div className="mb-5 grid gap-3 md:grid-cols-[minmax(0,1fr)_auto_auto]">
        <SearchInput value={query} onChange={setQuery} placeholder="Buscar livro ou tema" label="Buscar livro" />
        <Segmented label="Testamento" value={testament} onChange={setTestament} options={[{ value: 'both', label: 'Todos' }, { value: 'old', label: 'AT' }, { value: 'new', label: 'NT' }]} />
        <Segmented label="Ordenar" value={sort} onChange={setSort} options={[{ value: 'order', label: 'Ordem' }, { value: 'name', label: 'A–Z' }, { value: 'chapters', label: 'Capítulos' }, { value: 'mastery', label: 'Domínio' }]} />
      </div>
      {grouped ? (
        <div className="space-y-8">
          {(['old', 'new'] as const)
            .filter((item) => testament === 'both' || testament === item)
            .map((item) => (
              <section key={item}>
                <h2 className="mb-4 font-serif text-xl font-semibold">{testamentLabels[item]}</h2>
                <div className="space-y-6">
                  {groups
                    .filter((group: BookGroup) => filtered.some((book) => book.group === group && book.testament === item))
                    .map((group) => (
                      <div key={group}>
                        <h3 className="mb-2 text-sm font-semibold text-muted">{bookGroupLabels[group]}</h3>
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
                          {filtered
                            .filter((book) => book.group === group && book.testament === item)
                            .map((book) => (
                              <BookTile key={book.id} book={book} />
                            ))}
                        </div>
                      </div>
                    ))}
                </div>
              </section>
            ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {filtered.map((book) => (
            <BookTile key={book.id} book={book} />
          ))}
        </div>
      )}
      {filtered.length === 0 && <p className="py-10 text-center text-muted">Nenhum livro encontrado.</p>}
    </div>
  )
}
