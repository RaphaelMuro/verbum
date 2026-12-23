import type { BookId, CategoryId, Difficulty, Flashcard } from '@/types/content'
import type { CardFilter } from '@/types/progress'

export const emptyFilter = (): CardFilter => ({ testament: 'both', books: [], categories: [], difficulties: [] })

export const matchesFilter = (card: Flashcard, filter: CardFilter): boolean => {
  if (filter.cardIds !== undefined && filter.cardIds.length > 0 && !filter.cardIds.includes(card.id)) return false
  if (filter.testament !== 'both' && card.testament !== filter.testament) return false
  if (filter.books.length > 0 && !card.books.some((book) => filter.books.includes(book))) return false
  if (filter.categories.length > 0 && !filter.categories.includes(card.category)) return false
  if (filter.difficulties.length > 0 && !filter.difficulties.includes(card.difficulty)) return false
  if (filter.tags !== undefined && filter.tags.length > 0 && !filter.tags.some((tag) => card.tags.includes(tag))) return false
  if (filter.entity !== undefined && (card.entity?.type !== filter.entity.type || card.entity.id !== filter.entity.id)) return false
  return true
}

export const filterCards = (cards: Flashcard[], filter: CardFilter): Flashcard[] => cards.filter((card) => matchesFilter(card, filter))

export const categoryLabels: Record<CategoryId, string> = {
  books: 'Livros e ordem',
  characters: 'Personagens',
  genealogies: 'Genealogias',
  professions: 'Profissões',
  verses: 'Versículos',
  context: 'Contextos',
  curiosities: 'Curiosidades',
  chronology: 'Cronologia',
  geography: 'Geografia',
  kings: 'Reis',
  prophets: 'Profetas',
  miracles: 'Milagres',
  parables: 'Parábolas',
  treasures: 'Tesouros escondidos',
  connections: 'Antigo e Novo Testamento',
}

export const categoryOrder: CategoryId[] = [
  'books',
  'characters',
  'genealogies',
  'professions',
  'verses',
  'context',
  'curiosities',
  'chronology',
  'geography',
  'kings',
  'prophets',
  'miracles',
  'parables',
  'treasures',
  'connections',
]

export const difficultyLabels: Record<Difficulty, string> = {
  beginner: 'Iniciante',
  intermediate: 'Intermediário',
  advanced: 'Avançado',
  expert: 'Especialista',
}

export const difficultyOrder: Difficulty[] = ['beginner', 'intermediate', 'advanced', 'expert']

export const describeFilter = (filter: CardFilter, bookName: (id: BookId) => string): string => {
  const parts: string[] = []
  if (filter.testament === 'old') parts.push('Antigo Testamento')
  if (filter.testament === 'new') parts.push('Novo Testamento')
  if (filter.books.length > 0) parts.push(filter.books.length <= 3 ? filter.books.map(bookName).join(', ') : `${filter.books.length} livros`)
  if (filter.categories.length > 0) parts.push(filter.categories.length <= 2 ? filter.categories.map((id) => categoryLabels[id]).join(', ') : `${filter.categories.length} categorias`)
  if (filter.difficulties.length > 0) parts.push(filter.difficulties.map((id) => difficultyLabels[id]).join(', '))
  return parts.length === 0 ? 'Todos os conteúdos' : parts.join(' · ')
}

export const isTargetedFilter = (filter: CardFilter): boolean => filter.books.length > 0 || (filter.cardIds?.length ?? 0) > 0 || filter.entity !== undefined

export const readBooksScope = (readBooks: readonly string[], enabled: boolean): Set<string> | undefined => (enabled && readBooks.length > 0 ? new Set(readBooks) : undefined)

export const cardInReadBooks = (card: Flashcard, readBooks: Set<string> | undefined): boolean => readBooks === undefined || card.books.every((book) => readBooks.has(book))
