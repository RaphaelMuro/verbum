import type { ContentCatalog } from '@/data/catalog'
import { shortName } from '@/utils/text'
import type { BookId, RefString } from '@/types/content'
import type { Lesson, LessonDuration, LessonSourceType } from '@/types/progress'
import { formatRef, parseRef } from '@/utils/references'

export type LessonField = Exclude<keyof Lesson, 'id' | 'duration' | 'sourceType' | 'sourceId' | 'createdAt' | 'updatedAt' | 'baseText'>

export const lessonFields: Array<{ key: LessonField; label: string; multiline: boolean }> = [
  { key: 'title', label: 'Título', multiline: false },
  { key: 'objective', label: 'Objetivo', multiline: true },
  { key: 'historicalContext', label: 'Contexto histórico', multiline: true },
  { key: 'culturalContext', label: 'Contexto cultural', multiline: true },
  { key: 'summary', label: 'Resumo', multiline: true },
  { key: 'mainCharacters', label: 'Personagens principais', multiline: true },
  { key: 'secondaryCharacters', label: 'Personagens secundários', multiline: true },
  { key: 'keyVerses', label: 'Versículos fundamentais', multiline: true },
  { key: 'keywords', label: 'Palavras-chave', multiline: false },
  { key: 'thematicDivision', label: 'Divisão temática', multiline: true },
  { key: 'crossReferences', label: 'Referências cruzadas', multiline: true },
  { key: 'spiritualInsights', label: 'Insights espirituais', multiline: true },
  { key: 'practicalApplications', label: 'Aplicações práticas', multiline: true },
  { key: 'reflectionQuestions', label: 'Perguntas para reflexão', multiline: true },
  { key: 'groupQuestions', label: 'Perguntas para discussão em grupo', multiline: true },
  { key: 'introduction', label: 'Sugestão de introdução', multiline: true },
  { key: 'development', label: 'Desenvolvimento', multiline: true },
  { key: 'conclusion', label: 'Conclusão', multiline: true },
]

export const lessonDurations: LessonDuration[] = [30, 45, 50, 60]

export interface TimeSlot {
  label: string
  minutes: number
}

export const timeDistribution = (duration: LessonDuration): TimeSlot[] => {
  const shares: Array<[string, number]> = [
    ['Acolhida e introdução', 0.1],
    ['Leitura do texto-base', 0.1],
    ['Contexto histórico e cultural', 0.15],
    ['Desenvolvimento', 0.35],
    ['Aplicações e discussão em grupo', 0.2],
    ['Conclusão e oração', 0.1],
  ]
  const slots = shares.map(([label, share]) => ({ label, minutes: Math.round(duration * share) }))
  const difference = duration - slots.reduce((total, slot) => total + slot.minutes, 0)
  const development = slots[3]
  if (development !== undefined) development.minutes += difference
  return slots
}

const emptyFields = (): Record<LessonField, string> =>
  Object.fromEntries(lessonFields.map((field) => [field.key, ''])) as Record<LessonField, string>

const list = (items: string[]): string => items.map((item) => `• ${item}`).join('\n')

const refLine = (text: string, ref?: RefString): string => (ref === undefined ? text : `${text} (${formatRef(ref)})`)

export interface LessonSource {
  type: LessonSourceType
  id: string
}

export const buildLessonDraft = (catalog: ContentCatalog, source: LessonSource, duration: LessonDuration, id: string, now: number): Lesson => {
  const fields = emptyFields()
  let baseText: RefString = 'gen.1'
  if (source.type === 'character') {
    const character = catalog.characterById.get(source.id)
    if (character !== undefined) {
      const name = shortName(character.name)
      baseText = character.introducedIn
      fields.title = `${name}: estudo de personagem`
      fields.summary = character.summary
      const period = catalog.periods.find((item) => item.id === character.period)
      if (period !== undefined) fields.historicalContext = `${period.name}. ${period.summary} Datação: ${period.dating} (${period.datingNote})`
      const family = catalog.relations.filter((relation) => relation.from === character.id || relation.to === character.id)
      fields.mainCharacters = list([name, ...family.slice(0, 6).flatMap((relation) => {
        const other = catalog.characterById.get(relation.from === character.id ? relation.to : relation.from)
        return other === undefined ? [] : [refLine(shortName(other.name), relation.ref)]
      })])
      fields.secondaryCharacters = list(catalog.links.filter((link) => link.from === character.id || link.to === character.id).slice(0, 8).flatMap((link) => {
        const other = catalog.characterById.get(link.from === character.id ? link.to : link.from)
        return other === undefined ? [] : [refLine(`${shortName(other.name)}: ${link.label.toLowerCase()}`, link.ref)]
      }))
      fields.keyVerses = list((character.events ?? []).map((event) => refLine(event.text, event.ref)))
      fields.keywords = [...(character.occupations ?? []).map((occupation) => occupation.label), ...(character.traits ?? [])].join(', ')
      fields.thematicDivision = list((character.events ?? []).map((event, index) => `${index + 1}. ${event.text}`))
      fields.crossReferences = list(character.books.map((book) => catalog.bookById.get(book)?.name ?? book))
    }
  }
  if (source.type === 'book') {
    const book = catalog.bookById.get(source.id as BookId)
    if (book !== undefined) {
      baseText = book.keyPassages[0] ?? `${book.id}.1`
      fields.title = `${book.name}: visão geral`
      fields.objective = `Compreender o tema central de ${book.name}: ${book.theme.toLowerCase()}.`
      fields.summary = book.summary
      fields.historicalContext = refLine(`Autoria: ${book.authorship.text}${book.authorshipNote === undefined ? '' : `. ${book.authorshipNote}`}`, book.authorship.ref)
      fields.mainCharacters = list(book.keyCharacters.flatMap((characterId) => {
        const character = catalog.characterById.get(characterId)
        return character === undefined ? [] : [shortName(character.name)]
      }))
      fields.keyVerses = list(book.keyPassages.map((ref) => formatRef(ref)))
      fields.thematicDivision = list(book.keyEvents.map((event, index) => refLine(`${index + 1}. ${event.text}`, event.ref)))
      fields.crossReferences = list(catalog.connections.filter((connection) => parseRef(connection.oldRef).book === book.id || parseRef(connection.newRef).book === book.id).map((connection) => `${connection.title}: ${formatRef(connection.oldRef)} → ${formatRef(connection.newRef)}`))
      fields.keywords = book.theme
    }
  }
  if (source.type === 'theme') {
    const theme = catalog.themeById.get(source.id)
    if (theme !== undefined) {
      baseText = theme.refs[0] ?? 'gen.1'
      fields.title = `${theme.name} nas Escrituras`
      fields.objective = theme.description
      fields.keywords = theme.keywords.join(', ')
      fields.keyVerses = list(theme.refs.map((ref) => {
        const verse = catalog.keyVerses.find((item) => item.ref === ref)
        return verse === undefined ? formatRef(ref) : `${formatRef(ref)}: “${verse.text}”`
      }))
      fields.crossReferences = list(catalog.keyVerses.filter((verse) => verse.theme === theme.id && !theme.refs.includes(verse.ref)).map((verse) => formatRef(verse.ref)))
    }
  }
  if (source.type === 'chapter' || source.type === 'passage') {
    baseText = source.id
    const parsed = parseRef(source.id)
    const book = catalog.bookById.get(parsed.book)
    fields.title = formatRef(source.id)
    if (book !== undefined) fields.historicalContext = `${book.name}: ${book.summary}`
    const related = catalog.events.filter((event) => event.refs.some((ref) => {
      const eventRef = parseRef(ref)
      return eventRef.book === parsed.book && (parsed.chapter === undefined || eventRef.chapter === parsed.chapter || (eventRef.chapter !== undefined && parsed.chapterEnd !== undefined && eventRef.chapter >= parsed.chapter && eventRef.chapter <= parsed.chapterEnd))
    }))
    fields.summary = related.map((event) => refLine(event.summary, event.refs[0])).join('\n')
    fields.mainCharacters = list([...new Set(related.flatMap((event) => event.characters))].flatMap((characterId) => {
      const character = catalog.characterById.get(characterId)
      return character === undefined ? [] : [shortName(character.name)]
    }))
    fields.crossReferences = list(catalog.connections.filter((connection) => [connection.oldRef, connection.newRef].some((ref) => {
      const value = parseRef(ref)
      return value.book === parsed.book && (parsed.chapter === undefined || value.chapter === parsed.chapter)
    })).map((connection) => `${connection.title}: ${formatRef(connection.oldRef)} → ${formatRef(connection.newRef)}`))
  }
  if (source.type === 'free') fields.title = 'Novo estudo'
  return { id, ...fields, baseText, duration, sourceType: source.type, sourceId: source.id, createdAt: now, updatedAt: now }
}
