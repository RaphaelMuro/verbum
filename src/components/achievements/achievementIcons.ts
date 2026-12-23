import { BookOpen, Cross, Flame, Layers, Library, List, Map, Megaphone, Network, PenLine, Presentation, Quote, RotateCcw, ScrollText, Sparkles, Target, Trophy, Users, type LucideIcon } from 'lucide-react'
import type { AchievementIcon, AchievementTier } from '@/services/achievements/achievements'

export const achievementIcons: Record<AchievementIcon, LucideIcon> = {
  sparkles: Sparkles,
  layers: Layers,
  library: Library,
  flame: Flame,
  'book-open': BookOpen,
  scroll: ScrollText,
  cross: Cross,
  network: Network,
  megaphone: Megaphone,
  users: Users,
  quote: Quote,
  rotate: RotateCcw,
  target: Target,
  map: Map,
  pen: PenLine,
  presentation: Presentation,
  trophy: Trophy,
  list: List,
}

export const tierRing: Record<AchievementTier, string> = {
  bronze: 'ring-[#B0814F]',
  silver: 'ring-[#9AA4AD]',
  gold: 'ring-accent',
}
