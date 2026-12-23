import { Link } from 'react-router'
import { BookCheck, ChevronRight } from 'lucide-react'
import { useSettings } from '@/app/SettingsProvider'
import { ButtonLink } from '@/components/ui/Button'
import { paths } from '@/routes/paths'
import { cx } from '@/utils/cx'

export const ReadBooksBanner = ({ className }: { className?: string }) => {
  const { settings } = useSettings()
  const count = settings.readBooks.length
  if (count === 0)
    return (
      <section className={cx('flex flex-col gap-3 rounded-2xl border border-accent/40 bg-accent-soft/50 p-4 sm:flex-row sm:items-center sm:justify-between', className)}>
        <div className="flex min-w-0 items-start gap-3">
          <BookCheck size={22} className="mt-0.5 shrink-0 text-accent" aria-hidden />
          <div className="min-w-0">
            <p className="font-semibold">Quais livros da Bíblia você já leu?</p>
            <p className="text-sm text-muted">Marque-os e as perguntas novas virão só desses livros.</p>
          </div>
        </div>
        <ButtonLink to={paths.readBooks} icon={BookCheck}>
          Marcar livros lidos
        </ButtonLink>
      </section>
    )
  return (
    <Link to={paths.readBooks} className={cx('flex min-h-12 items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-2.5 text-sm hover:border-line-strong', className)}>
      <BookCheck size={18} className="shrink-0 text-accent" aria-hidden />
      <span className="min-w-0 flex-1">
        <span className="font-medium">
          {count} {count === 1 ? 'livro lido' : 'livros lidos'}
        </span>
        <span className="text-muted"> · {settings.onlyReadBooks ? 'perguntas novas só desses livros' : 'filtro desligado'}</span>
      </span>
      <span className="shrink-0 text-accent">Alterar</span>
      <ChevronRight size={16} className="shrink-0 text-muted" aria-hidden />
    </Link>
  )
}
