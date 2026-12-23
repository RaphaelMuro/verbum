import type { ContentCatalog } from '@/data/catalog'
import { genealogyTrees, lineages } from '@/data/genealogies/genealogies'
import { bookGroupLabels } from '@/data/books/books'
import { connectionKindLabels } from '@/data/flashcards/worldCards'
import { paths } from '@/routes/paths'
import { categoryLabels } from '@/services/content/cardFilter'
import type { Flashcard } from '@/types/content'
import type { Lesson, Note } from '@/types/progress'
import { formatRef, parseRef } from '@/utils/references'
import { stemmedTokens } from '@/services/search/textMatch'

export type SearchEntryType =
  | 'character'
  | 'book'
  | 'place'
  | 'event'
  | 'theme'
  | 'profession'
  | 'genealogy'
  | 'connection'
  | 'verse'
  | 'card'
  | 'note'
  | 'lesson'
  | 'period'

export interface SearchEntry {
  key: string
  type: SearchEntryType
  title: string
  subtitle: string
  path: string
  titleTokens: string[]
  bodyTokens: string[]
  weight: number
}

export const searchTypeLabels: Record<SearchEntryType, string> = {
  character: 'Personagem',
  book: 'Livro',
  place: 'Lugar',
  event: 'Acontecimento',
  theme: 'Tema',
  profession: 'Profissão',
  genealogy: 'Genealogia',
  connection: 'Conexão AT–NT',
  verse: 'Versículo',
  card: 'Flashcard',
  note: 'Anotação',
  lesson: 'Estudo salvo',
  period: 'Período',
}

const entry = (key: string, type: SearchEntryType, title: string, subtitle: string, path: string, body: string, weight: number): SearchEntry => ({
  key,
  type,
  title,
  subtitle,
  path,
  titleTokens: stemmedTokens(title),
  bodyTokens: [...new Set(stemmedTokens(`${title} ${subtitle} ${body}`))],
  weight,
})

const readerPath = (ref: string): string => {
  const parsed = parseRef(ref)
  return paths.reader(parsed.book, parsed.chapter ?? 1, parsed.verse)
}

export const buildContentIndex = (catalog: ContentCatalog): SearchEntry[] => {
  const entries: SearchEntry[] = []
  catalog.characters.forEach((character) => {
    const aliases = (character.alternateNames ?? []).map((alias) => alias.text).join(' ')
    const occupations = (character.occupations ?? []).map((occupation) => occupation.label).join(' ')
    entries.push(entry(`character:${character.id}`, 'character', character.name, character.summary, paths.character(character.id), `${aliases} ${occupations} ${character.roles.join(' ')}`, character.fame === 'well-known' ? 1.3 : 1.1))
  })
  catalog.books.forEach((book) => {
    entries.push(entry(`book:${book.id}`, 'book', book.name, `${bookGroupLabels[book.group]} · ${book.chapters} capítulos`, paths.book(book.id), `${book.abbreviation} ${book.theme} ${book.summary}`, 1.4))
  })
  catalog.places.forEach((place) => {
    entries.push(entry(`place:${place.id}`, 'place', place.name, place.summary, paths.place(place.id), place.facts.map((fact) => fact.text).join(' '), 1.1))
  })
  catalog.events.forEach((event) => {
    entries.push(entry(`event:${event.id}`, 'event', event.title, event.summary, paths.event(event.id), event.context?.text ?? '', 1.1))
  })
  catalog.periods.forEach((period) => {
    entries.push(entry(`period:${period.id}`, 'period', period.name, period.summary, `${paths.timeline}?periodo=${period.id}`, period.dating, 1))
  })
  catalog.themes.forEach((theme) => {
    entries.push(entry(`theme:${theme.id}`, 'theme', theme.name, theme.description, paths.theme(theme.id), theme.keywords.join(' '), 1.2))
  })
  const occupationLabels = new Map<string, number>()
  catalog.characters.forEach((character) => (character.occupations ?? []).forEach((occupation) => occupationLabels.set(occupation.label, (occupationLabels.get(occupation.label) ?? 0) + 1)))
  occupationLabels.forEach((count, label) => {
    entries.push(entry(`profession:${label}`, 'profession', label, `${count} ${count === 1 ? 'personagem' : 'personagens'}`, `${paths.professions}?q=${encodeURIComponent(label)}`, '', 0.9))
  })
  genealogyTrees.forEach((tree) => entries.push(entry(`genealogy:${tree.id}`, 'genealogy', tree.title, tree.description, paths.genealogy(tree.id), 'genealogia família árvore', 1.1)))
  lineages.forEach((lineage) => entries.push(entry(`genealogy:${lineage.id}`, 'genealogy', lineage.title, lineage.description, paths.genealogy(lineage.id), `genealogia ${lineage.entries.map((item) => item.name).join(' ')}`, 1.1)))
  catalog.connections.forEach((connection) => {
    entries.push(entry(`connection:${connection.id}`, 'connection', connection.title, `${formatRef(connection.oldRef, 'short')} → ${formatRef(connection.newRef, 'short')} · ${connectionKindLabels[connection.kind]}`, paths.connection(connection.id), connection.note, 1))
  })
  catalog.keyVerses.forEach((verse) => {
    const theme = catalog.themeById.get(verse.theme)
    entries.push(entry(`verse:${verse.ref}`, 'verse', formatRef(verse.ref), verse.text, readerPath(verse.ref), `${theme?.name ?? ''} ${theme?.keywords.join(' ') ?? ''}`, 1))
  })
  return entries
}

export const cardEntries = (cards: Flashcard[]): SearchEntry[] =>
  cards.map((card) => entry(`card:${card.id}`, 'card', card.front, `${card.answer} · ${categoryLabels[card.category]}`, paths.card(card.id), card.tags.join(' '), card.custom === true ? 0.9 : 0.6))

export const noteEntries = (notes: Note[]): SearchEntry[] =>
  notes.map((note) => entry(`note:${note.id}`, 'note', note.title || 'Sem título', note.body.slice(0, 140), paths.note(note.id), `${note.body} ${note.tags.join(' ')} ${note.category} ${note.target?.label ?? ''}`, 1.2))

export const lessonEntries = (lessons: Lesson[]): SearchEntry[] =>
  lessons.map((lesson) => entry(`lesson:${lesson.id}`, 'lesson', lesson.title || 'Estudo sem título', lesson.objective || formatRef(lesson.baseText), paths.lesson(lesson.id), `${lesson.summary} ${lesson.keywords}`, 1.2))
