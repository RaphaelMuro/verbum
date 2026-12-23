import type { BookId, RefString } from '@/types/content'
import { parseRef } from '@/utils/references'
import type { TranslationId } from '@/services/bible/translations'

type BookText = string[][]

const cache = new Map<string, Promise<BookText>>()

export class BibleLoadError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BibleLoadError'
  }
}

export const loadBook = (translation: TranslationId, book: BookId): Promise<BookText> => {
  const key = `${translation}:${book}`
  const cached = cache.get(key)
  if (cached !== undefined) return cached
  const request = fetch(`${import.meta.env.BASE_URL}bible/${translation}/${book}.json`)
    .then(async (response) => {
      if (!response.ok) throw new BibleLoadError('Não foi possível carregar o texto bíblico. Conecte-se uma vez para baixá-lo.')
      return (await response.json()) as BookText
    })
    .catch((error: unknown) => {
      cache.delete(key)
      throw error instanceof BibleLoadError ? error : new BibleLoadError('Texto indisponível offline. Abra este livro uma vez com internet ou baixe a Bíblia nas configurações.')
    })
  cache.set(key, request)
  return request
}

export const loadChapter = async (translation: TranslationId, book: BookId, chapter: number): Promise<string[]> => {
  const text = await loadBook(translation, book)
  const verses = text[chapter - 1]
  if (verses === undefined) throw new BibleLoadError('Capítulo inexistente.')
  return verses
}

export interface PassageVerse {
  chapter: number
  verse: number
  text: string
}

export const loadPassage = async (translation: TranslationId, ref: RefString): Promise<PassageVerse[]> => {
  const parsed = parseRef(ref)
  const text = await loadBook(translation, parsed.book)
  const firstChapter = parsed.chapter ?? 1
  const lastChapter = parsed.chapterEnd ?? (parsed.verseEnd !== undefined ? firstChapter : parsed.chapter === undefined ? text.length : firstChapter)
  const verses: PassageVerse[] = []
  for (let chapter = firstChapter; chapter <= lastChapter; chapter += 1) {
    const chapterVerses = text[chapter - 1] ?? []
    const start = chapter === firstChapter ? (parsed.verse ?? 1) : 1
    const end = chapter === lastChapter && parsed.verseEnd !== undefined ? parsed.verseEnd : chapter === firstChapter && parsed.verse !== undefined && parsed.verseEnd === undefined && parsed.chapterEnd === undefined ? parsed.verse : chapterVerses.length
    for (let verse = start; verse <= end; verse += 1) {
      const value = chapterVerses[verse - 1]
      if (value !== undefined) verses.push({ chapter, verse, text: value })
    }
  }
  return verses
}

export const downloadTranslation = async (translation: TranslationId, books: BookId[], onProgress: (done: number) => void): Promise<void> => {
  let done = 0
  for (const book of books) {
    await loadBook(translation, book)
    done += 1
    onProgress(done)
  }
}
