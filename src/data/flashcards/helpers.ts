import type { BookId, Difficulty, Flashcard, RefString, Testament } from '@/types/content'
import { getBook, parseRef } from '@/utils/references'
import { normalizeText } from '@/utils/text'

export const slug = (value: string): string => normalizeText(value).replace(/\s+/g, '-').slice(0, 48)

export const booksOfRef = (ref: RefString): BookId[] => [parseRef(ref).book]

export const testamentOfRef = (ref: RefString): Testament => getBook(parseRef(ref).book).testament

type CardInput = Omit<Flashcard, 'books' | 'testament' | 'source'> & { source?: Flashcard['source'] }

export const makeCard = (input: CardInput): Flashcard => ({
  ...input,
  source: input.source ?? 'biblical',
  books: booksOfRef(input.ref),
  testament: testamentOfRef(input.ref),
})

export const difficultyByFame = (fame: 'well-known' | 'lesser-known', step = 0): Difficulty => {
  const scale: Difficulty[] = fame === 'well-known' ? ['beginner', 'intermediate', 'advanced', 'expert'] : ['advanced', 'expert', 'expert', 'expert']
  return scale[Math.min(step, scale.length - 1)] ?? 'expert'
}

export const lowerFirst = (value: string): string => (value.length === 0 ? value : value.charAt(0).toLowerCase() + value.slice(1))

export const stripTrailingDot = (value: string): string => value.replace(/[.\s]+$/, '')

export const ordinal = (value: number): string => `${value}º`
