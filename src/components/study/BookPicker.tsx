import { useState } from 'react'
import { books, bookGroupLabels, testamentLabels } from '@/data/books/books'
import type { BookGroup, BookId } from '@/types/content'
import { cx } from '@/utils/cx'
import { Button } from '@/components/ui/Button'

const groupsOf = (testament: 'old' | 'new'): BookGroup[] => [...new Set(books.filter((book) => book.testament === testament).map((book) => book.group))]

export const BookPicker = ({ value, onChange }: { value: BookId[]; onChange: (value: BookId[]) => void }) => {
  const [expanded, setExpanded] = useState(false)
  const selected = new Set(value)
  const toggle = (id: BookId) => onChange(selected.has(id) ? value.filter((item) => item !== id) : [...value, id])
  const toggleGroup = (group: BookGroup) => {
    const ids = books.filter((book) => book.group === group).map((book) => book.id)
    const all = ids.every((id) => selected.has(id))
    onChange(all ? value.filter((id) => !ids.includes(id)) : [...new Set([...value, ...ids])])
  }
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted">{value.length === 0 ? 'Todos os livros' : `${value.length} ${value.length === 1 ? 'livro selecionado' : 'livros selecionados'}`}</span>
        <Button size="sm" variant="ghost" onClick={() => setExpanded((current) => !current)} aria-expanded={expanded}>
          {expanded ? 'Ocultar livros' : 'Escolher livros'}
        </Button>
        {value.length > 0 && (
          <Button size="sm" variant="ghost" onClick={() => onChange([])}>
            Limpar
          </Button>
        )}
      </div>
      {expanded && (
        <div className="mt-3 space-y-4">
          {(['old', 'new'] as const).map((testament) => (
            <div key={testament}>
              <p className="mb-2 text-sm font-semibold text-muted">{testamentLabels[testament]}</p>
              <div className="space-y-3">
                {groupsOf(testament).map((group) => (
                  <div key={group}>
                    <button type="button" onClick={() => toggleGroup(group)} className="mb-1.5 min-h-8 text-sm font-medium text-accent hover:underline">
                      {bookGroupLabels[group]}
                    </button>
                    <div className="flex flex-wrap gap-1.5">
                      {books
                        .filter((book) => book.group === group)
                        .map((book) => (
                          <button
                            key={book.id}
                            type="button"
                            aria-pressed={selected.has(book.id)}
                            onClick={() => toggle(book.id)}
                            className={cx('min-h-9 rounded-lg border px-2.5 text-sm transition-colors', selected.has(book.id) ? 'border-primary bg-primary text-on-primary' : 'border-line bg-surface hover:border-line-strong')}
                          >
                            {book.name}
                          </button>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
