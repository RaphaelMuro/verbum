import type { Character, Flashcard } from '@/types/content'
import type { Lineage, LineageEntry } from '@/data/genealogies/genealogies'
import { lowerFirst, makeCard } from '@/data/flashcards/helpers'

const motherPattern = /^Mãe de (.+)$/

const entryDifficulty = (entry: LineageEntry, byId: Map<string, Character>): Flashcard['difficulty'] => {
  const character = entry.characterId === undefined ? undefined : byId.get(entry.characterId)
  if (character === undefined) return 'expert'
  return character.fame === 'well-known' ? 'intermediate' : 'advanced'
}

const entityOf = (entry: LineageEntry): Flashcard['entity'] => (entry.characterId === undefined ? undefined : { type: 'character', id: entry.characterId })

const listNames = (names: string[]): string => (names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} e ${names[names.length - 1] ?? ''}`)

export const buildLineageCards = (lineages: Lineage[], characters: Character[]): Flashcard[] => {
  const byId = new Map(characters.map((character) => [character.id, character]))
  const cards: Flashcard[] = []
  lineages.forEach((lineage) => {
    const where = `Na ${lowerFirst(lineage.title)}`
    const tags = [lineage.title, `linhagem:${lineage.id}`, 'genealogia']
    const line = lineage.entries.filter((entry) => entry.female !== true)
    line.slice(0, -1).forEach((current, index) => {
      const following = line[index + 1]
      if (following === undefined) return
      const forward = index % 2 === 0
      const answerEntry = forward ? following : current
      cards.push(
        makeCard({
          id: `lin-${lineage.id}-${index}`,
          front: forward ? `${where}, quem aparece logo depois de ${current.name} na lista?` : `${where}, quem aparece logo antes de ${following.name} na lista?`,
          answer: answerEntry.name,
          detail: `${current.name} → ${following.name}${following.note === undefined ? '' : `. ${following.note}`}`,
          ref: following.ref,
          category: 'genealogies',
          subcategory: 'linhagens',
          difficulty: entryDifficulty(answerEntry, byId),
          tags,
          pool: 'character',
          entity: entityOf(answerEntry),
        }),
      )
    })
    const women = lineage.entries.filter((entry) => entry.female === true)
    women.forEach((entry, index) => {
      const match = entry.note === undefined ? null : motherPattern.exec(entry.note)
      if (match === null || match[1] === undefined) return
      cards.push(
        makeCard({
          id: `lin-${lineage.id}-mae-${index}`,
          front: `${where}, quem é citada como mãe de ${match[1]}?`,
          answer: entry.name,
          detail: entry.note,
          ref: entry.ref,
          category: 'genealogies',
          subcategory: 'linhagens',
          difficulty: entryDifficulty(entry, byId),
          tags,
          pool: 'character',
          entity: entityOf(entry),
        }),
      )
    })
    if (women.length >= 2) {
      cards.push(
        makeCard({
          id: `lin-${lineage.id}-mulheres`,
          front: `${where}, quais mulheres são citadas?`,
          answer: listNames(women.map((entry) => entry.name)),
          ref: lineage.ref,
          category: 'genealogies',
          subcategory: 'linhagens',
          difficulty: 'advanced',
          tags,
          pool: 'free',
        }),
      )
    }
  })
  return cards
}
