import { BookOpen, CalendarDays, MapPin, Sparkles, UserRound, type LucideIcon } from 'lucide-react'
import type { GraphEdgeGroup, GraphNode, GraphNodeType } from '@/services/graph/knowledgeGraph'
import { paths } from '@/routes/paths'
import type { BookId } from '@/types/content'

export const nodeColors: Record<GraphNodeType, string> = {
  character: 'var(--color-primary)',
  book: 'var(--color-accent)',
  event: 'var(--color-info)',
  place: 'var(--color-success)',
  theme: 'var(--color-warning)',
}

export const nodeIcons: Record<GraphNodeType, LucideIcon> = {
  character: UserRound,
  book: BookOpen,
  event: CalendarDays,
  place: MapPin,
  theme: Sparkles,
}

export const edgeDash: Record<GraphEdgeGroup, string | undefined> = {
  family: undefined,
  relationship: '6 4',
  appears: '2 4',
  event: '8 3 2 3',
  location: '3 3',
  theme: '1 5',
  testaments: '10 4',
}

export const edgeColors: Record<GraphEdgeGroup, string> = {
  family: 'var(--color-primary)',
  relationship: 'var(--color-danger)',
  appears: 'var(--color-line-strong)',
  event: 'var(--color-info)',
  location: 'var(--color-success)',
  theme: 'var(--color-warning)',
  testaments: 'var(--color-accent)',
}

export const nodePath = (node: GraphNode): string => {
  switch (node.type) {
    case 'character':
      return paths.character(node.entityId)
    case 'book':
      return paths.book(node.entityId as BookId)
    case 'event':
      return paths.event(node.entityId)
    case 'place':
      return paths.place(node.entityId)
    case 'theme':
      return paths.theme(node.entityId)
  }
}
