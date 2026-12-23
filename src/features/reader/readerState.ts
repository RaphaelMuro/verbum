import { readValue, writeValue } from '@/services/database/db'
import type { TranslationId } from '@/services/bible/translations'
import type { BookId } from '@/types/content'

export interface ReaderPosition {
  book: BookId
  chapter: number
}

export const READER_POSITION_KEY = 'reader:last'
export const READER_TRANSLATION_KEY = 'reader:translation'

export const loadReaderPosition = (): Promise<ReaderPosition> => readValue<ReaderPosition>(READER_POSITION_KEY, { book: 'gen', chapter: 1 })

export const saveReaderPosition = (position: ReaderPosition): Promise<void> => writeValue(READER_POSITION_KEY, position)

export const loadReaderTranslation = (): Promise<TranslationId> => readValue<TranslationId>(READER_TRANSLATION_KEY, 'blivre')

export const saveReaderTranslation = (translation: TranslationId): Promise<void> => writeValue(READER_TRANSLATION_KEY, translation)
