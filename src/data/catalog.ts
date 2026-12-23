import { books } from '@/data/books/books'
import { characters } from '@/data/characters/index'
import { familyRelations } from '@/data/characters/relations'
import { characterLinks } from '@/data/characters/links'
import { places } from '@/data/places/places'
import { events } from '@/data/events/events'
import { periods } from '@/data/events/periods'
import { themes } from '@/data/themes/themes'
import { testamentConnections } from '@/data/connections/connections'
import { curiosityCards } from '@/data/curiosities/curiosities'
import { keyVerses, keyVerseText } from '@/data/passages/index'
import { buildBookCards } from '@/data/flashcards/bookCards'
import { buildCharacterCards, buildFamilyCards } from '@/data/flashcards/characterCards'
import { lineages } from '@/data/genealogies/genealogies'
import { disambiguateCards } from '@/data/flashcards/disambiguate'
import { buildLineageCards } from '@/data/flashcards/lineageCards'
import { buildVerseCards } from '@/data/flashcards/verseCards'
import { buildConnectionCards, buildEventCards, buildPlaceCards } from '@/data/flashcards/worldCards'
import { makeCard } from '@/data/flashcards/helpers'
import type { BiblicalEvent, Book, BookId, Character, CharacterLink, FamilyRelation, Flashcard, KeyVerse, Period, Place, TestamentConnection, Theme } from '@/types/content'

export interface ContentCatalog {
  books: Book[]
  bookById: Map<BookId, Book>
  characters: Character[]
  characterById: Map<string, Character>
  relations: FamilyRelation[]
  links: CharacterLink[]
  places: Place[]
  placeById: Map<string, Place>
  events: BiblicalEvent[]
  eventById: Map<string, BiblicalEvent>
  periods: Period[]
  themes: Theme[]
  themeById: Map<string, Theme>
  connections: TestamentConnection[]
  keyVerses: Array<KeyVerse & { text: string }>
  cards: Flashcard[]
  cardById: Map<string, Flashcard>
}

export const buildCatalog = (): ContentCatalog => {
  const curated = curiosityCards.map((card) => makeCard({ ...card }))
  const cards = disambiguateCards([
    ...buildBookCards(),
    ...buildCharacterCards(characters),
    ...buildFamilyCards(characters, familyRelations),
    ...buildLineageCards(lineages, characters),
    ...buildVerseCards(),
    ...buildPlaceCards(places),
    ...buildEventCards(events, periods),
    ...buildConnectionCards(testamentConnections),
    ...curated,
  ])
  const cardById = new Map<string, Flashcard>()
  cards.forEach((card) => {
    if (!cardById.has(card.id)) cardById.set(card.id, card)
  })
  return {
    books,
    bookById: new Map(books.map((book) => [book.id, book])),
    characters,
    characterById: new Map(characters.map((character) => [character.id, character])),
    relations: familyRelations,
    links: characterLinks,
    places,
    placeById: new Map(places.map((place) => [place.id, place])),
    events: [...events].sort((a, b) => a.order - b.order),
    eventById: new Map(events.map((event) => [event.id, event])),
    periods: [...periods].sort((a, b) => a.order - b.order),
    themes,
    themeById: new Map(themes.map((theme) => [theme.id, theme])),
    connections: testamentConnections,
    keyVerses: keyVerses.map((verse) => ({ ...verse, text: keyVerseText(verse.ref) })),
    cards: [...cardById.values()],
    cardById,
  }
}
