import { useEffect, useState } from 'react'
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronLeft, ChevronRight, Columns2, Copy, Heart, NotebookPen, X } from 'lucide-react'
import { Button, IconButton } from '@/components/ui/Button'
import { SelectField } from '@/components/ui/Field'
import { Segmented } from '@/components/ui/Segmented'
import { ErrorState, LoadingBlock, Skeleton } from '@/components/ui/States'
import { useToast } from '@/components/ui/Toast'
import { noteLink } from '@/components/explore/EntityActions'
import { useAsync } from '@/hooks/useAsync'
import { useHotkeys } from '@/hooks/useHotkeys'
import { favoriteId } from '@/hooks/useProgress'
import { books } from '@/data/books/books'
import { db } from '@/services/database/db'
import { loadChapter } from '@/services/bible/bibleService'
import { translationById, translations, type TranslationId } from '@/services/bible/translations'
import { isBookId, getBook, formatRef } from '@/utils/references'
import { loadReaderPosition, loadReaderTranslation, saveReaderPosition, saveReaderTranslation } from '@/features/reader/readerState'
import { paths } from '@/routes/paths'
import { cx } from '@/utils/cx'
import type { BookId } from '@/types/content'

export const ReaderRedirect = () => {
  const state = useAsync(loadReaderPosition, [])
  if (state.status === 'loading') return <LoadingBlock />
  const position = state.status === 'ready' ? state.value : { book: 'gen' as const, chapter: 1 }
  return <Navigate to={paths.reader(position.book, position.chapter)} replace />
}

const neighborChapter = (book: BookId, chapter: number, delta: 1 | -1): { book: BookId; chapter: number } | null => {
  const current = getBook(book)
  const target = chapter + delta
  if (target >= 1 && target <= current.chapters) return { book, chapter: target }
  const index = books.findIndex((item) => item.id === book)
  const other = books[index + delta]
  if (other === undefined) return null
  return { book: other.id, chapter: delta === 1 ? 1 : other.chapters }
}

const VerseActions = ({ book, chapter, verse, text, translation, onClose }: { book: BookId; chapter: number; verse: number; text: string; translation: TranslationId; onClose: () => void }) => {
  const ref = `${book}.${chapter}.${verse}`
  const label = formatRef(ref)
  const navigate = useNavigate()
  const { notify } = useToast()
  const favorite = useLiveQuery(() => db.favorites.get(favoriteId('verse', ref)), [ref])
  const toggleFavorite = async () => {
    if (favorite !== undefined) {
      await db.favorites.delete(favorite.id)
      notify({ tone: 'info', title: 'Removido dos favoritos' })
      return
    }
    await db.favorites.put({ id: favoriteId('verse', ref), type: 'verse', targetId: ref, label, createdAt: Date.now() })
    notify({ tone: 'success', title: 'Versículo favoritado', description: label })
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`“${text}” (${label}, ${translationById.get(translation)?.shortName ?? ''})`)
      notify({ tone: 'success', title: 'Versículo copiado' })
    } catch {
      notify({ tone: 'error', title: 'Não foi possível copiar', description: 'O navegador bloqueou o acesso à área de transferência.' })
    }
  }
  return (
    <div className="sticky bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-30 mt-4 lg:bottom-4" role="toolbar" aria-label={`Ações para ${label}`}>
      <div className="mx-auto flex max-w-xl flex-wrap items-center gap-1.5 rounded-2xl border border-line bg-surface p-2 shadow-[var(--shadow-lift)]">
        <span className="px-2 font-serif font-semibold">{label}</span>
        <div className="ml-auto flex flex-wrap gap-1">
          <Button size="sm" variant="ghost" icon={Heart} onClick={() => void toggleFavorite()} className={favorite !== undefined ? 'text-danger' : undefined} aria-pressed={favorite !== undefined}>
            {favorite !== undefined ? 'Favorito' : 'Favoritar'}
          </Button>
          <Button size="sm" variant="ghost" icon={NotebookPen} onClick={() => navigate(noteLink('verse', ref, label))}>
            Anotar
          </Button>
          <Button size="sm" variant="ghost" icon={Columns2} onClick={() => navigate(`${paths.compare}?ref=${ref}`)}>
            Comparar
          </Button>
          <Button size="sm" variant="ghost" icon={Copy} onClick={() => void copy()}>
            Copiar
          </Button>
          <IconButton icon={X} label="Fechar ações" size="sm" onClick={onClose} />
        </div>
      </div>
    </div>
  )
}

export const ReaderPage = () => {
  const params = useParams()
  const [search] = useSearchParams()
  const navigate = useNavigate()
  const bookParam = params.bookId ?? 'gen'
  const book: BookId = isBookId(bookParam) ? bookParam : 'gen'
  const info = getBook(book)
  const chapter = Math.min(Math.max(1, Number(params.chapter) || 1), info.chapters)
  const highlight = Number(search.get('v')) || null
  const [translation, setTranslation] = useState<TranslationId>('blivre')
  const [selected, setSelected] = useState<number | null>(highlight)
  const state = useAsync(() => loadChapter(translation, book, chapter), [translation, book, chapter])
  const notes = useLiveQuery(() => db.notes.filter((note) => note.target !== undefined && (note.target.id === `${book}.${chapter}` || note.target.id.startsWith(`${book}.${chapter}.`))).count(), [book, chapter], 0)

  useEffect(() => {
    void loadReaderTranslation().then(setTranslation)
  }, [])

  useEffect(() => {
    void saveReaderPosition({ book, chapter })
    setSelected(highlight)
  }, [book, chapter, highlight])

  useEffect(() => {
    if (highlight === null || state.status !== 'ready') return
    document.getElementById(`v${highlight}`)?.scrollIntoView({ block: 'center' })
  }, [highlight, state.status])

  const go = (delta: 1 | -1) => {
    const target = neighborChapter(book, chapter, delta)
    if (target !== null) navigate(paths.reader(target.book, target.chapter))
  }
  const previous = neighborChapter(book, chapter, -1)
  const next = neighborChapter(book, chapter, 1)

  useHotkeys({ ArrowLeft: () => go(-1), ArrowRight: () => go(1), Escape: () => setSelected(null) })

  const changeTranslation = (value: TranslationId) => {
    setTranslation(value)
    void saveReaderTranslation(value)
  }

  const verses = state.status === 'ready' ? state.value : []
  const selectedText = selected === null ? undefined : verses[selected - 1]

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-5 grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:grid-cols-[minmax(0,1fr)_8rem_auto]">
        <SelectField label="Livro" hideLabel value={book} onChange={(event) => {
            if (isBookId(event.target.value)) navigate(paths.reader(event.target.value, 1))
          }} options={books.map((item) => ({ value: item.id, label: item.name }))} />
        <SelectField
          label="Capítulo"
          hideLabel
          className="max-sm:order-3 max-sm:col-span-2"
          value={String(chapter)}
          onChange={(event) => navigate(paths.reader(book, Number(event.target.value)))}
          options={Array.from({ length: info.chapters }, (_, index) => ({ value: String(index + 1), label: `Capítulo ${index + 1}` }))}
        />
        <Segmented label="Tradução" value={translation} onChange={changeTranslation} options={translations.map((item) => ({ value: item.id, label: item.shortName }))} />
      </div>
      <header className="mb-6 text-center">
        <p className="text-sm font-semibold text-accent">{translationById.get(translation)?.name}</p>
        <h1 className="mt-1 font-serif text-3xl font-semibold">
          {info.name} {chapter}
        </h1>
        {notes > 0 && (
          <button type="button" onClick={() => navigate(`${paths.notes}?q=${encodeURIComponent(`${info.name} ${chapter}`)}`)} className="mt-1 text-sm text-muted hover:underline">
            {notes === 1 ? '1 anotação neste capítulo' : `${notes} anotações neste capítulo`}
          </button>
        )}
      </header>
      {state.status === 'loading' && (
        <div className="space-y-3">
          {Array.from({ length: 8 }, (_, index) => (
            <Skeleton key={index} className="h-5 w-full" />
          ))}
        </div>
      )}
      {state.status === 'error' && <ErrorState message={state.error.message} />}
      {state.status === 'ready' && (
        <div className="font-serif text-[1.12rem] leading-[1.9]" lang={translationById.get(translation)?.language === 'en' ? 'en' : 'pt-BR'}>
          {verses.map((text, index) => {
            const verse = index + 1
            return (
              <span
                key={verse}
                id={`v${verse}`}
                role="button"
                tabIndex={0}
                aria-pressed={selected === verse}
                onClick={() => setSelected(selected === verse ? null : verse)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    setSelected(selected === verse ? null : verse)
                  }
                }}
                className={cx('cursor-pointer rounded-md px-0.5 transition-colors', selected === verse ? 'bg-accent-soft' : 'hover:bg-surface-2', highlight === verse && selected !== verse && 'underline decoration-accent decoration-2 underline-offset-4')}
              >
                <sup className="mr-1 font-sans text-[0.68rem] font-semibold text-accent">{verse}</sup>
                {text}{' '}
              </span>
            )
          })}
        </div>
      )}
      <p className="mt-6 text-xs text-muted">{translationById.get(translation)?.license}. {translationById.get(translation)?.attribution}</p>
      <div className="mt-8 flex justify-between gap-2">
        <Button variant="secondary" icon={ChevronLeft} disabled={previous === null} onClick={() => go(-1)}>
          {previous === null ? 'Início' : `${getBook(previous.book).abbreviation} ${previous.chapter}`}
        </Button>
        <Button variant="secondary" iconRight={ChevronRight} disabled={next === null} onClick={() => go(1)}>
          {next === null ? 'Fim' : `${getBook(next.book).abbreviation} ${next.chapter}`}
        </Button>
      </div>
      {selected !== null && selectedText !== undefined && <VerseActions book={book} chapter={chapter} verse={selected} text={selectedText} translation={translation} onClose={() => setSelected(null)} />}
    </div>
  )
}
