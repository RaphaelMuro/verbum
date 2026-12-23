import { Link } from 'react-router'
import { Search } from 'lucide-react'
import { LogoMark } from '@/components/ui/Logo'
import { paths } from '@/routes/paths'

export const MobileTopBar = ({ onOpenSearch }: { onOpenSearch: () => void }) => {
  return (
    <header className="no-print safe-top sticky top-0 z-30 border-b border-line/70 bg-bg/90 backdrop-blur-md lg:hidden">
      <div className="flex h-14 items-center justify-between px-4">
        <Link to={paths.home} className="flex items-center gap-2" aria-label="Verbum, início">
          <LogoMark size={28} />
          <span className="font-serif text-lg font-semibold">Verbum</span>
        </Link>
        <div className="flex items-center gap-1">
          <button type="button" onClick={onOpenSearch} className="grid size-11 place-items-center rounded-xl text-ink hover:bg-surface-2" aria-label="Buscar">
            <Search size={20} aria-hidden />
          </button>
        </div>
      </div>
    </header>
  )
}
