import { Link, useLocation } from 'react-router'
import { Search } from 'lucide-react'
import { cx } from '@/utils/cx'
import { isNavItemActive, primaryNav } from '@/components/navigation/navItems'
import { Logo } from '@/components/ui/Logo'
import { paths } from '@/routes/paths'

export const Sidebar = ({ onOpenSearch }: { onOpenSearch: () => void }) => {
  const { pathname } = useLocation()
  return (
    <aside className="no-print sticky top-0 hidden h-dvh w-56 shrink-0 flex-col border-r border-line bg-surface/70 px-3 py-5 lg:flex">
      <Link to={paths.home} className="mb-6 px-2" aria-label="Verbum, início">
        <Logo />
      </Link>
      <nav aria-label="Navegação principal">
        <ul className="space-y-1">
          {primaryNav.map((item) => {
            const active = isNavItemActive(item, pathname)
            return (
              <li key={item.to}>
                <Link to={item.to} aria-current={active ? 'page' : undefined} className={cx('flex min-h-11 items-center gap-3 rounded-xl px-3', active ? 'bg-surface-2 font-semibold text-ink' : 'text-muted hover:text-ink')}>
                  <item.icon size={19} aria-hidden />
                  {item.label}
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
      <button type="button" onClick={onOpenSearch} className="mt-1 flex min-h-11 items-center gap-3 rounded-xl px-3 text-muted hover:text-ink">
        <Search size={19} aria-hidden />
        Buscar
      </button>
    </aside>
  )
}
