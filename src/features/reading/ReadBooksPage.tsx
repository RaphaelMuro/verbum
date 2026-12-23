import { useMemo } from 'react'
import { Check } from 'lucide-react'
import { useSettings } from '@/app/SettingsProvider'
import { PageHeader } from '@/components/ui/PageHeader'
import { Card } from '@/components/ui/Card'
import { Button } from '@/components/ui/Button'
import { Switch } from '@/components/ui/Field'
import { ProgressBar } from '@/components/ui/Progress'
import { useToast } from '@/components/ui/Toast'
import { bookGroupLabels, books, testamentLabels } from '@/data/books/books'
import { describeStorageError } from '@/services/database/db'
import { paths } from '@/routes/paths'
import { cx } from '@/utils/cx'
import type { Book, BookId, Testament } from '@/types/content'

const testaments: Testament[] = ['old', 'new']

const groupsOf = (testament: Testament): Array<{ group: Book['group']; items: Book[] }> => {
  const groups: Array<{ group: Book['group']; items: Book[] }> = []
  books
    .filter((book) => book.testament === testament)
    .forEach((book) => {
      const last = groups[groups.length - 1]
      if (last !== undefined && last.group === book.group) last.items.push(book)
      else groups.push({ group: book.group, items: [book] })
    })
  return groups
}

export const ReadBooksPage = () => {
  const { settings, updateSettings } = useSettings()
  const { notify } = useToast()
  const read = useMemo(() => new Set<BookId>(settings.readBooks), [settings.readBooks])
  const save = (next: Set<BookId>) => {
    const ordered = books.filter((book) => next.has(book.id)).map((book) => book.id)
    void updateSettings({ readBooks: ordered }).catch((error: unknown) => notify({ tone: 'error', title: 'Não foi possível salvar', description: describeStorageError(error) }))
  }
  const toggle = (id: BookId) => {
    const next = new Set(read)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    save(next)
  }
  const setMany = (ids: BookId[], value: boolean) => {
    const next = new Set(read)
    ids.forEach((id) => (value ? next.add(id) : next.delete(id)))
    save(next)
  }

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Livros que já li"
        back={{ to: paths.study, label: 'Estudar' }}
      />
      <Card className="mb-6 space-y-4">
        <div>
          <p className="flex items-baseline justify-between gap-2 text-sm">
            <span className="font-semibold">
              {read.size} de {books.length} livros marcados
            </span>
            <span className="text-muted">{Math.round((read.size / books.length) * 100)}%</span>
          </p>
          <ProgressBar value={read.size / books.length} label="Livros marcados como lidos" className="mt-2" tone="accent" />
        </div>
        <Switch
          checked={settings.onlyReadBooks}
          onChange={(value) => void updateSettings({ onlyReadBooks: value })}
          label="Perguntas novas só dos livros lidos"
          description={read.size === 0 ? 'Marque ao menos um livro para ativar o filtro.' : 'Cartões que você já revisou continuam aparecendo, de qualquer livro. Escolher um livro, personagem ou cartão específico ignora este filtro.'}
        />
        <div className="flex flex-wrap gap-2">
          {testaments.map((testament) => {
            const ids = books.filter((book) => book.testament === testament).map((book) => book.id)
            const all = ids.every((id) => read.has(id))
            return (
              <Button key={testament} variant="secondary" size="sm" onClick={() => setMany(ids, !all)}>
                {all ? 'Desmarcar' : 'Marcar'} {testamentLabels[testament]}
              </Button>
            )
          })}
          {read.size > 0 && (
            <Button variant="ghost" size="sm" onClick={() => save(new Set())}>
              Limpar tudo
            </Button>
          )}
        </div>
      </Card>
      <div className="space-y-8">
        {testaments.map((testament) => (
          <section key={testament} aria-labelledby={`lidos-${testament}`}>
            <h2 id={`lidos-${testament}`} className="mb-3 font-serif text-xl font-semibold">
              {testamentLabels[testament]}
            </h2>
            <div className="space-y-5">
              {groupsOf(testament).map(({ group, items }) => {
                const ids = items.map((book) => book.id)
                const all = ids.every((id) => read.has(id))
                return (
                  <div key={group}>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <h3 className="text-sm font-semibold text-muted">{bookGroupLabels[group]}</h3>
                      <button type="button" onClick={() => setMany(ids, !all)} className="min-h-9 rounded-lg px-2 text-xs font-medium text-accent hover:bg-surface-2">
                        {all ? 'Desmarcar grupo' : 'Marcar grupo'}
                      </button>
                    </div>
                    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                      {items.map((book) => {
                        const checked = read.has(book.id)
                        return (
                          <li key={book.id}>
                            <button
                              type="button"
                              aria-pressed={checked}
                              onClick={() => toggle(book.id)}
                              className={cx(
                                'flex min-h-12 w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-sm font-medium transition-colors',
                                checked ? 'border-primary bg-primary text-on-primary' : 'border-line bg-surface hover:border-line-strong',
                              )}
                            >
                              <span className={cx('grid size-5 shrink-0 place-items-center rounded-md border', checked ? 'border-on-primary/60 bg-on-primary/15' : 'border-line-strong')} aria-hidden>
                                {checked && <Check size={14} strokeWidth={3} />}
                              </span>
                              <span className="min-w-0 [overflow-wrap:anywhere]">{book.name}</span>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                )
              })}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
