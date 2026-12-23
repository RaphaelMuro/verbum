import type { LucideIcon } from 'lucide-react'
import { Compass, GraduationCap, House, UserRound } from 'lucide-react'
import { paths } from '@/routes/paths'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  sections: string[]
}

export const primaryNav: NavItem[] = [
  { to: paths.home, label: 'Hoje', icon: House, sections: [] },
  { to: paths.study, label: 'Estudar', icon: GraduationCap, sections: [paths.study, paths.plans, paths.decks] },
  { to: paths.explore, label: 'Explorar', icon: Compass, sections: [paths.explore, '/leitor', paths.timeline, paths.graph, paths.connections, paths.compare] },
  { to: paths.more, label: 'Você', icon: UserRound, sections: [paths.more, paths.progress, paths.achievements, paths.favorites, paths.readBooks, paths.notes, paths.journal, paths.lessons, paths.cards, paths.settings, paths.backup, paths.about] },
]

export const isNavItemActive = (item: NavItem, pathname: string): boolean =>
  (item.to === paths.home && pathname === paths.home) || item.sections.some((section) => pathname === section || pathname.startsWith(`${section}/`))
