import { Link, useLocation } from 'react-router'
import { cx } from '@/utils/cx'
import { isNavItemActive, primaryNav } from '@/components/navigation/navItems'

export const BottomNav = () => {
  const { pathname } = useLocation()
  return (
    <nav aria-label="Navegação principal" className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface lg:hidden">
      <ul className="safe-bottom mx-auto grid max-w-lg grid-cols-4">
        {primaryNav.map((item) => {
          const active = isNavItemActive(item, pathname)
          return (
            <li key={item.to}>
              <Link to={item.to} aria-current={active ? 'page' : undefined} className={cx('flex min-h-16 flex-col items-center justify-center gap-1 text-[0.8125rem] font-medium', active ? 'text-ink' : 'text-muted')}>
                <span className={cx('grid h-8 w-14 place-items-center rounded-full', active && 'bg-accent-soft')}>
                  <item.icon size={22} strokeWidth={active ? 2.3 : 1.9} aria-hidden />
                </span>
                {item.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
