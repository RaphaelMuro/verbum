import { BookCheck, BookOpen } from 'lucide-react'
import { useSettings } from '@/app/SettingsProvider'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'
import { books } from '@/data/books/books'
import type { BookId } from '@/types/content'

export const ReadBookToggle = ({ bookId }: { bookId: BookId }) => {
  const { settings, updateSettings } = useSettings()
  const { notify } = useToast()
  const read = settings.readBooks.includes(bookId)
  const toggle = () => {
    const next = new Set(settings.readBooks)
    if (read) next.delete(bookId)
    else next.add(bookId)
    void updateSettings({ readBooks: books.filter((book) => next.has(book.id)).map((book) => book.id) }).then(() => notify({ tone: 'success', title: read ? 'Desmarcado como lido' : 'Marcado como lido' }))
  }
  return (
    <Button variant={read ? 'primary' : 'secondary'} icon={read ? BookCheck : BookOpen} aria-pressed={read} onClick={toggle}>
      {read ? 'Já li este livro' : 'Marcar como lido'}
    </Button>
  )
}
