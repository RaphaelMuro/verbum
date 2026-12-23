import type { SessionConfig } from '@/types/progress'
import { emptyFilter } from '@/services/content/cardFilter'

export const starterSession = (size = 10): SessionConfig => ({
  filter: { ...emptyFilter(), categories: ['books', 'characters', 'verses'], difficulties: ['beginner'] },
  kind: 'new',
  order: 'random',
  size,
  reverse: false,
  title: 'Primeiros passos',
})

export const dailySession = (size: number): SessionConfig => ({ filter: emptyFilter(), kind: 'mixed', order: 'priority', size, reverse: false, title: 'Estudo do dia' })

export const reviewSession = (size: number): SessionConfig => ({ filter: emptyFilter(), kind: 'review', order: 'priority', size, reverse: false, title: 'Revisões pendentes' })

export const mistakesSession = (size: number): SessionConfig => ({ filter: emptyFilter(), kind: 'mistakes', order: 'priority', size, reverse: false, title: 'Revisão de erros' })

export const favoritesSession = (size: number): SessionConfig => ({ filter: emptyFilter(), kind: 'favorites', order: 'random', size, reverse: false, title: 'Revisão de favoritos' })

export const randomSession = (size: number): SessionConfig => ({ filter: emptyFilter(), kind: 'random', order: 'random', size, reverse: false, title: 'Estudo aleatório' })

export const entitySession = (type: 'character' | 'book' | 'place' | 'event' | 'theme', id: string, title: string, size = 20): SessionConfig => ({
  filter: { ...emptyFilter(), ...(type === 'book' ? { books: [id as never] } : { entity: { type, id } }) },
  kind: 'random',
  order: 'priority',
  size,
  reverse: false,
  title,
})
