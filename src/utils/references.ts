import { books } from '@/data/books/books'
import type { Book, BookId, RefString, ScriptureRef } from '@/types/content'
import { normalizeText } from '@/utils/text'

const bookById = new Map<BookId, Book>(books.map((book) => [book.id, book]))

export const getBook = (id: BookId): Book => {
  const book = bookById.get(id)
  if (!book) throw new Error(`Livro desconhecido: ${id}`)
  return book
}

export const isBookId = (value: string): value is BookId => bookById.has(value as BookId)

export const parseRef = (ref: RefString): ScriptureRef => {
  const [start, end] = ref.split('-')
  const [bookPart, chapterPart, versePart] = (start ?? '').split('.')
  if (!bookPart || !isBookId(bookPart)) throw new Error(`Referência inválida: ${ref}`)
  const result: ScriptureRef = { book: bookPart }
  if (chapterPart) result.chapter = Number(chapterPart)
  if (versePart) result.verse = Number(versePart)
  if (end) {
    const endParts = end.split('.')
    if (endParts.length === 2) {
      result.chapterEnd = Number(endParts[0])
      result.verseEnd = Number(endParts[1])
    } else if (result.verse !== undefined) {
      result.verseEnd = Number(endParts[0])
    } else {
      result.chapterEnd = Number(endParts[0])
    }
  }
  return result
}

export const formatParsedRef = (parsed: ScriptureRef, style: 'full' | 'short' = 'full'): string => {
  const book = getBook(parsed.book)
  const name = style === 'full' ? book.name : book.abbreviation
  if (parsed.chapter === undefined) return name
  const singleChapter = book.chapters === 1
  const head = singleChapter && parsed.verse !== undefined ? `${name} 1:${parsed.verse}` : parsed.verse !== undefined ? `${name} ${parsed.chapter}:${parsed.verse}` : `${name} ${parsed.chapter}`
  if (parsed.chapterEnd !== undefined && parsed.verseEnd !== undefined) return `${head}–${parsed.chapterEnd}:${parsed.verseEnd}`
  if (parsed.verseEnd !== undefined) return `${head}-${parsed.verseEnd}`
  if (parsed.chapterEnd !== undefined) return `${head}–${parsed.chapterEnd}`
  return head
}

export const formatRef = (ref: RefString, style: 'full' | 'short' = 'full'): string => {
  try {
    return formatParsedRef(parseRef(ref), style)
  } catch {
    return ref
  }
}

export const refBook = (ref: RefString): BookId => parseRef(ref).book

export const refToReaderPath = (ref: RefString): string => {
  const parsed = parseRef(ref)
  const chapter = parsed.chapter ?? 1
  const verse = parsed.verse ? `?v=${parsed.verse}` : ''
  return `/leitor/${parsed.book}/${chapter}${verse}`
}

const bookAliases = (): Array<{ alias: string; id: BookId }> =>
  books.flatMap((book) => {
    const aliases = new Set([normalizeText(book.name), normalizeText(book.abbreviation), book.id])
    if (book.id === 'psa') aliases.add('salmo')
    if (book.id === 'sng') ['cantico dos canticos', 'canticos', 'ct'].forEach((alias) => aliases.add(alias))
    if (book.id === 'act') ['atos dos apostolos', 'at'].forEach((alias) => aliases.add(alias))
    if (book.id === 'hos') aliases.add('oseias')
    if (book.id === 'job') aliases.delete('jo')
    return [...aliases].map((alias) => ({ alias, id: book.id }))
  })

const aliasList = bookAliases().sort((a, b) => b.alias.length - a.alias.length)

export const parseHumanRef = (input: string): ScriptureRef | null => {
  const raw = input.trim().toLowerCase()
  const normalized = normalizeText(input.replace(/[:.]/g, ' : '))
  const candidates = raw.startsWith('jó') ? [{ alias: 'jo', id: 'job' as BookId }, ...aliasList] : aliasList
  for (const { alias, id } of candidates) {
    if (normalized === alias || normalized.startsWith(`${alias} `)) {
      const rest = normalized.slice(alias.length).trim()
      if (rest.length === 0) return { book: id }
      const match = rest.match(/^(\d+)(?:\s*(\d+))?(?:\s*(\d+))?$/)
      if (!match) continue
      const chapter = Number(match[1])
      const book = getBook(id)
      if (chapter < 1 || chapter > book.chapters) continue
      const result: ScriptureRef = { book: id, chapter }
      if (match[2]) result.verse = Number(match[2])
      if (match[3]) result.verseEnd = Number(match[3])
      return result
    }
  }
  return null
}

export const toRefString = (parsed: ScriptureRef): RefString => {
  let ref: string = parsed.book
  if (parsed.chapter !== undefined) ref += `.${parsed.chapter}`
  if (parsed.verse !== undefined) ref += `.${parsed.verse}`
  if (parsed.verseEnd !== undefined) ref += `-${parsed.verseEnd}`
  return ref
}
