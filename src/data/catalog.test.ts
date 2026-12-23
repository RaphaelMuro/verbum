import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildCatalog } from '@/data/catalog'
import { parseRef } from '@/utils/references'
import { normalizeText } from '@/utils/text'
import type { RefString } from '@/types/content'
import { reigns } from '@/data/characters/kingdoms'
import { genealogyTrees, lineages } from '@/data/genealogies/genealogies'
import { planTemplates } from '@/data/plans/templates'

const catalog = buildCatalog()
const bibleCache = new Map<string, string[][]>()
const loadBook = (book: string): string[][] => {
  const cached = bibleCache.get(book)
  if (cached) return cached
  const data = JSON.parse(readFileSync(join(process.cwd(), 'public/bible/blivre', `${book}.json`), 'utf8')) as string[][]
  bibleCache.set(book, data)
  return data
}

const assertRefExists = (ref: RefString, context: string): void => {
  const parsed = parseRef(ref)
  const chapters = loadBook(parsed.book)
  const book = catalog.bookById.get(parsed.book)
  expect(book, context).toBeDefined()
  expect(chapters.length, `${context}: capítulos de ${parsed.book}`).toBe(book?.chapters)
  if (parsed.chapter === undefined) return
  const chapter = chapters[parsed.chapter - 1]
  expect(chapter, `${context}: capítulo ${ref}`).toBeDefined()
  if (parsed.verse !== undefined) expect(chapter?.[parsed.verse - 1], `${context}: versículo ${ref}`).toBeDefined()
  if (parsed.chapterEnd !== undefined) {
    const endChapter = chapters[parsed.chapterEnd - 1]
    expect(endChapter, `${context}: capítulo final ${ref}`).toBeDefined()
    if (parsed.verseEnd !== undefined) expect(endChapter?.[parsed.verseEnd - 1], `${context}: versículo final ${ref}`).toBeDefined()
  } else if (parsed.verseEnd !== undefined) {
    expect(chapter?.[parsed.verseEnd - 1], `${context}: versículo final ${ref}`).toBeDefined()
  }
}

describe('catálogo de conteúdo', () => {
  it('tem 66 livros em ordem', () => {
    expect(catalog.books).toHaveLength(66)
    catalog.books.forEach((book, index) => expect(book.order).toBe(index + 1))
  })

  it('não tem IDs de cartões duplicados', () => {
    const ids = new Set<string>()
    const generated = [...catalog.cardById.keys()]
    generated.forEach((id) => {
      expect(ids.has(id), id).toBe(false)
      ids.add(id)
    })
    expect(catalog.cards.length).toBeGreaterThan(1500)
  })

  it('todas as referências dos cartões existem no texto bíblico', () => {
    catalog.cards.forEach((card) => assertRefExists(card.ref, `cartão ${card.id}`))
  })

  it('todas as referências de personagens, lugares e eventos existem', () => {
    catalog.characters.forEach((character) => {
      assertRefExists(character.introducedIn, character.id)
      if (character.firstMention) assertRefExists(character.firstMention, character.id)
      character.occupations?.forEach((item) => assertRefExists(item.ref, `${character.id} ocupação`))
      character.events?.forEach((item) => item.ref && assertRefExists(item.ref, `${character.id} evento`))
      character.curiosities?.forEach((item) => item.ref && assertRefExists(item.ref, `${character.id} curiosidade`))
      character.alternateNames?.forEach((item) => item.ref && assertRefExists(item.ref, `${character.id} nome`))
      if (character.nameMeaning?.ref) assertRefExists(character.nameMeaning.ref, `${character.id} significado`)
      if (character.origin?.ref) assertRefExists(character.origin.ref, `${character.id} origem`)
    })
    catalog.relations.forEach((relation) => assertRefExists(relation.ref, `relação ${relation.from}-${relation.to}`))
    catalog.links.forEach((link) => assertRefExists(link.ref, `ligação ${link.from}-${link.to}`))
    catalog.places.forEach((place) => place.facts.forEach((fact) => fact.ref && assertRefExists(fact.ref, place.id)))
    catalog.events.forEach((event) => event.refs.forEach((ref) => assertRefExists(ref, event.id)))
    catalog.themes.forEach((theme) => theme.refs.forEach((ref) => assertRefExists(ref, theme.id)))
    catalog.connections.forEach((connection) => {
      assertRefExists(connection.oldRef, connection.id)
      assertRefExists(connection.newRef, connection.id)
    })
    catalog.books.forEach((book) => {
      book.keyPassages.forEach((ref) => assertRefExists(ref, book.id))
      book.keyEvents.forEach((event) => event.ref && assertRefExists(event.ref, book.id))
    })
  })

  it('todas as entidades referenciadas existem', () => {
    const characterIds = new Set(catalog.characters.map((character) => character.id))
    const placeIds = new Set(catalog.places.map((place) => place.id))
    const periodIds = new Set(catalog.periods.map((period) => period.id))
    const themeIds = new Set(catalog.themes.map((theme) => theme.id))
    catalog.books.forEach((book) => book.keyCharacters.forEach((id) => expect(characterIds.has(id), `${book.id} → ${id}`).toBe(true)))
    catalog.relations.forEach((relation) => {
      expect(characterIds.has(relation.from), relation.from).toBe(true)
      expect(characterIds.has(relation.to), relation.to).toBe(true)
    })
    catalog.links.forEach((link) => {
      expect(characterIds.has(link.from), link.from).toBe(true)
      expect(characterIds.has(link.to), link.to).toBe(true)
    })
    catalog.events.forEach((event) => {
      expect(periodIds.has(event.period), event.id).toBe(true)
      event.characters.forEach((id) => expect(characterIds.has(id), `${event.id} → ${id}`).toBe(true))
      event.places.forEach((id) => expect(placeIds.has(id), `${event.id} → ${id}`).toBe(true))
    })
    catalog.characters.forEach((character) => {
      if (character.period) expect(periodIds.has(character.period), character.id).toBe(true)
    })
    catalog.keyVerses.forEach((verse) => {
      expect(themeIds.has(verse.theme), verse.ref).toBe(true)
      expect(verse.text.length).toBeGreaterThan(0)
    })
    expect(new Set(catalog.characters.map((character) => character.id)).size).toBe(catalog.characters.length)
  })

  it('reinos, genealogias e planos usam dados válidos', () => {
    Object.entries(reigns).forEach(([id, reign]) => {
      expect(catalog.characterById.has(id), id).toBe(true)
      assertRefExists(reign.ref, `reign ${id}`)
    })
    genealogyTrees.forEach((tree) => {
      expect(catalog.characterById.has(tree.rootId), tree.id).toBe(true)
      assertRefExists(tree.ref, tree.id)
    })
    lineages.forEach((lineage) => {
      assertRefExists(lineage.ref, lineage.id)
      lineage.entries.forEach((entry) => {
        assertRefExists(entry.ref, `${lineage.id} ${entry.name}`)
        if (entry.characterId !== undefined) expect(catalog.characterById.has(entry.characterId), entry.characterId).toBe(true)
      })
      lineage.notes.forEach((note) => {
        if (note.ref !== undefined) assertRefExists(note.ref, lineage.id)
      })
    })
    planTemplates.forEach((template) => {
      template.chapters().forEach((chapter) => assertRefExists(`${chapter.book}.${chapter.chapter}`, template.id))
      if (template.filter?.entity !== undefined) expect(catalog.characterById.has(template.filter.entity.id)).toBe(true)
    })
  })

  it('todas as categorias possuem cartões', () => {
    const categories = new Set(catalog.cards.map((card) => card.category))
    ;['books', 'characters', 'genealogies', 'professions', 'verses', 'context', 'curiosities', 'chronology', 'geography', 'kings', 'prophets', 'miracles', 'parables', 'treasures', 'connections'].forEach((category) =>
      expect(categories.has(category as never), category).toBe(true),
    )
  })

  it('não tem a mesma pergunta com respostas diferentes', () => {
    const answers = new Map<string, Set<string>>()
    catalog.cards.forEach((card) => {
      const key = normalizeText(card.front)
      answers.set(key, (answers.get(key) ?? new Set<string>()).add(normalizeText(card.answer)))
    })
    const ambiguous = [...answers].filter(([, values]) => values.size > 1).map(([front]) => front)
    expect(ambiguous).toEqual([])
  })

  it('ancora em um versículo as perguntas de profissão invertidas', () => {
    catalog.cards.filter((card) => card.subcategory === 'reverso').forEach((card) => expect(card.front.startsWith('Segundo '), card.front).toBe(true))
  })

  it('gera cartões de linhagem com referência', () => {
    const lineageCards = catalog.cards.filter((card) => card.tags.some((tag) => tag.startsWith('linhagem:')))
    expect(lineageCards.length).toBeGreaterThan(40)
    lineageCards.forEach((card) => expect(() => parseRef(card.ref)).not.toThrow())
  })
})
