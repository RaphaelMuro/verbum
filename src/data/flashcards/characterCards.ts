import type { Character, CategoryId, FamilyRelation, Flashcard } from '@/types/content'
import { tribeReferences } from '@/data/characters/index'
import { difficultyByFame, lowerFirst, makeCard, slug, stripTrailingDot } from '@/data/flashcards/helpers'
import { normalizeText, shortName } from '@/utils/text'
import { formatRef } from '@/utils/references'
import { occupationFamily } from '@/data/flashcards/occupationFamily'

const occupationQuestion: Record<string, string> = {
  profession: 'Qual era a profissão ou ocupação de',
  office: 'Qual cargo ou função exercia',
  religious: 'Qual função religiosa exercia',
  social: 'Qual era a condição social de',
}

const categoryForCharacter = (character: Character): CategoryId => {
  if (character.roles.includes('king') || character.roles.includes('queen')) return 'kings'
  if (character.roles.includes('prophet') || character.roles.includes('prophetess')) return 'prophets'
  return 'characters'
}

const cleanAlias = (text: string): string => stripTrailingDot(text.split(',')[0] ?? text)

const distinctiveOccupations = new Set(['medico', 'curtidor', 'latoeiro', 'boieiro', 'cultivador de sicomoros', 'flecheiro', 'copeiro do rei', 'vendedora de purpura', 'tesoureiro da cidade', 'ourives', 'escriba'])

const isDistinctiveOccupation = (label: string): boolean => {
  const key = normalizeText(label)
  if (distinctiveOccupations.has(key)) return true
  const words = label.split(' ')
  return words.slice(1).some((word) => /^\p{Lu}/u.test(word)) || words.length >= 5
}

export const buildCharacterCards = (characters: Character[]): Flashcard[] => {
  const cards: Flashcard[] = []
  const occupationCounts = new Map<string, number>()
  const aliasCounts = new Map<string, number>()
  const primaryNames = new Set(characters.map((character) => normalizeText(shortName(character.name)).split(' ')[0] ?? ''))
  characters.forEach((character) => {
    character.occupations?.forEach((occupation) => {
      const key = occupationFamily(occupation.label)
      occupationCounts.set(key, (occupationCounts.get(key) ?? 0) + 1)
    })
    character.alternateNames?.forEach((alias) => {
      const key = normalizeText(cleanAlias(alias.text))
      aliasCounts.set(key, (aliasCounts.get(key) ?? 0) + 1)
    })
  })

  characters.forEach((character) => {
    const entity = { type: 'character' as const, id: character.id }
    const tags = [character.name]
    const category = categoryForCharacter(character)
    const nameKey = normalizeText(character.name)

    cards.push(
      makeCard({
        id: `char-who-${character.id}`,
        front: character.unnamed ? `Quem foi a pessoa conhecida como “${character.name}”?` : `Quem foi ${character.name}?`,
        answer: character.summary,
        ref: character.introducedIn,
        category,
        subcategory: character.fame === 'well-known' ? 'famosos' : 'pouco-conhecidos',
        difficulty: difficultyByFame(character.fame, 0),
        tags,
        pool: 'summary',
        entity,
      }),
    )

    character.occupations?.forEach((occupation) => {
      const labelKey = normalizeText(occupation.label)
      const familyKey = occupationFamily(occupation.label)
      cards.push(
        makeCard({
          id: `char-occ-${character.id}-${slug(occupation.label)}`,
          front: `${occupationQuestion[occupation.kind] ?? 'Qual era a ocupação de'} ${character.name}?`,
          answer: occupation.label,
          ref: occupation.ref,
          category: 'professions',
          subcategory: occupation.kind,
          difficulty: difficultyByFame(character.fame, 1),
          tags: [...tags, 'profissões'],
          pool: 'profession',
          entity,
          reversible: (occupationCounts.get(familyKey) ?? 0) === 1 && isDistinctiveOccupation(occupation.label),
        }),
      )
      if (isDistinctiveOccupation(occupation.label) && !labelKey.includes(nameKey)) {
        cards.push(
          makeCard({
            id: `char-occ-rev-${character.id}-${slug(occupation.label)}`,
            front: `Segundo ${formatRef(occupation.ref)}, qual personagem é descrito como: ${lowerFirst(occupation.label)}?`,
            answer: character.name,
            ref: occupation.ref,
            category: 'professions',
            subcategory: 'reverso',
            difficulty: difficultyByFame(character.fame, 2),
            tags: [...tags, 'profissões'],
            pool: 'character',
            entity,
          }),
        )
      }
    })

    character.alternateNames?.forEach((alias) => {
      if (!alias.ref) return
      const aliasName = cleanAlias(alias.text)
      cards.push(
        makeCard({
          id: `char-alias-${character.id}-${slug(aliasName)}`,
          front: `Por qual outro nome ${character.name} é conhecido nas Escrituras?`,
          answer: alias.text,
          ref: alias.ref,
          category: 'treasures',
          subcategory: 'nomes',
          difficulty: difficultyByFame(character.fame, 1),
          tags: [...tags, 'nomes'],
          pool: 'free',
          entity,
          source: alias.kind ?? 'biblical',
        }),
      )
      if ((aliasCounts.get(normalizeText(aliasName)) ?? 0) === 1 && alias.kind !== 'interpretation' && !primaryNames.has(normalizeText(aliasName).split(' ')[0] ?? '')) {
        cards.push(
          makeCard({
            id: `char-alias-rev-${character.id}-${slug(aliasName)}`,
            front: `Qual personagem também foi chamado ${aliasName}?`,
            answer: character.name,
            ref: alias.ref,
            category: 'treasures',
            subcategory: 'nomes',
            difficulty: difficultyByFame(character.fame, 2),
            tags: [...tags, 'nomes'],
            pool: 'character',
            entity,
          }),
        )
      }
    })

    if (character.nameMeaning?.ref) {
      cards.push(
        makeCard({
          id: `char-meaning-${character.id}`,
          front: `O que o texto bíblico diz sobre o nome de ${character.name}?`,
          answer: character.nameMeaning.text,
          ref: character.nameMeaning.ref,
          category: 'treasures',
          subcategory: 'significados',
          difficulty: difficultyByFame(character.fame, 1),
          tags: [...tags, 'nomes'],
          pool: 'free',
          entity,
        }),
      )
    }

    if (character.origin?.ref) {
      cards.push(
        makeCard({
          id: `char-origin-${character.id}`,
          front: `De onde era ${character.name}?`,
          answer: character.origin.text,
          ref: character.origin.ref,
          category: 'geography',
          subcategory: 'origem',
          difficulty: difficultyByFame(character.fame, 1),
          tags,
          pool: 'place',
          entity,
        }),
      )
    }

    const tribeRef = tribeReferences[character.id]
    if (character.tribe && tribeRef) {
      cards.push(
        makeCard({
          id: `char-tribe-${character.id}`,
          front: `De qual tribo de Israel era ${character.name}?`,
          answer: character.tribe,
          ref: tribeRef,
          category: 'characters',
          subcategory: 'tribos',
          difficulty: difficultyByFame(character.fame, 2),
          tags: [...tags, 'tribos'],
          pool: 'free',
          entity,
        }),
      )
    }

    character.events?.forEach((event) => {
      if (!event.ref || normalizeText(event.text).includes(nameKey.split(' ')[0] ?? nameKey)) return
      cards.push(
        makeCard({
          id: `char-event-${character.id}-${slug(event.text)}`,
          front: `Qual personagem está associado a este acontecimento: “${stripTrailingDot(event.text)}”?`,
          answer: character.name,
          ref: event.ref,
          category: category === 'characters' ? 'characters' : category,
          subcategory: 'acontecimentos',
          difficulty: difficultyByFame(character.fame, 1),
          tags,
          pool: 'character',
          entity,
        }),
      )
    })

    character.curiosities?.forEach((curiosity) => {
      if (!curiosity.ref || (curiosity.kind && curiosity.kind !== 'biblical')) return
      cards.push(
        makeCard({
          id: `char-cur-${character.id}-${slug(curiosity.text)}`,
          front: `A qual personagem se refere esta informação: “${stripTrailingDot(curiosity.text)}”?`,
          answer: character.name,
          ref: curiosity.ref,
          category: curiosity.kind && curiosity.kind !== 'biblical' ? 'context' : 'curiosities',
          subcategory: 'personagens',
          difficulty: difficultyByFame(character.fame, 2),
          tags,
          pool: 'character',
          entity,
          source: curiosity.kind ?? 'biblical',
        }),
      )
    })
  })
  return cards
}

const variant = (key: string, options: string[]): string => options[[...key].reduce((total, char) => total + char.charCodeAt(0), 0) % options.length] ?? options[0] ?? ''

const parentPrompt = (gender: 'male' | 'female', child: Character): string => {
  const childWord = child.gender === 'female' ? 'filha' : 'filho'
  return gender === 'male'
    ? variant(child.id, [`Quem era o pai de ${child.name}?`, `Como se chamava o pai de ${child.name}?`, `${child.name} era ${childWord} de qual homem?`])
    : variant(child.id, [`Quem era a mãe de ${child.name}?`, `Como se chamava a mãe de ${child.name}?`, `Qual mulher deu à luz ${child.name}?`])
}

const listNames = (names: string[]): string => (names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} ou ${names[names.length - 1] ?? ''}`)

const relationIsUsable = (relation: FamilyRelation): boolean => relation.certainty === 'explicit'

export const buildFamilyCards = (characters: Character[], relations: FamilyRelation[]): Flashcard[] => {
  const byId = new Map(characters.map((character) => [character.id, character]))
  const cards: Flashcard[] = []
  const parentsOf = new Map<string, FamilyRelation[]>()
  relations
    .filter((relation) => relation.type === 'parent' && relationIsUsable(relation))
    .forEach((relation) => parentsOf.set(relation.to, [...(parentsOf.get(relation.to) ?? []), relation]))

  parentsOf.forEach((parentRelations, childId) => {
    const child = byId.get(childId)
    if (!child) return
    ;(['male', 'female'] as const).forEach((gender) => {
      const matches = parentRelations.filter((relation) => byId.get(relation.from)?.gender === gender)
      const relation = matches[0]
      if (matches.length !== 1 || !relation) return
      const parent = byId.get(relation.from)
      if (!parent) return
      const label = gender === 'male' ? 'pai' : 'mãe'
      cards.push(
        makeCard({
          id: `fam-${label === 'pai' ? 'father' : 'mother'}-${childId}`,
          front: parentPrompt(gender, child),
          answer: shortName(parent.name),
          ref: relation.ref,
          category: 'genealogies',
          subcategory: 'pais-e-filhos',
          difficulty: difficultyByFame(child.fame === 'well-known' && parent.fame === 'well-known' ? 'well-known' : 'lesser-known', 0),
          tags: [child.name, parent.name, 'família'],
          pool: 'character',
          entity: { type: 'character', id: childId },
        }),
      )
      const grandparents = (parentsOf.get(parent.id) ?? []).filter((grand) => byId.get(grand.from)?.gender === 'male')
      const grand = grandparents[0]
      const grandCharacter = grand ? byId.get(grand.from) : undefined
      if (grandparents.length === 1 && grand && grandCharacter && gender === 'male') {
        cards.push(
          makeCard({
            id: `fam-grandfather-${childId}`,
            front: variant(childId, [`Quem era o avô paterno de ${child.name}?`, `Quem era o pai do pai de ${child.name}?`]),
            answer: shortName(grandCharacter.name),
            detail: `${child.name} era filho de ${parent.name}, filho de ${grandCharacter.name}.`,
            ref: grand.ref,
            category: 'genealogies',
            subcategory: 'avos-e-netos',
            difficulty: 'advanced',
            tags: [child.name, grandCharacter.name, 'família'],
            pool: 'character',
            entity: { type: 'character', id: childId },
          }),
        )
      }
    })
  })

  const childrenOf = new Map<string, FamilyRelation[]>()
  parentsOf.forEach((parentRelations) => parentRelations.forEach((relation) => childrenOf.set(relation.from, [...(childrenOf.get(relation.from) ?? []), relation])))
  childrenOf.forEach((childRelations, parentId) => {
    const parent = byId.get(parentId)
    const children = childRelations.map((relation) => byId.get(relation.to)).filter((child): child is Character => child !== undefined)
    const firstRelation = childRelations[0]
    if (parent === undefined || children.length < 2 || firstRelation === undefined) return
    cards.push(
      makeCard({
        id: `fam-children-${parentId}`,
        front: `Cite um filho ou filha de ${parent.name}.`,
        answer: listNames(children.map((child) => shortName(child.name))),
        detail: `Filhos de ${shortName(parent.name)} registrados no Verbum, cada um com referência. A Bíblia pode citar outros.`,
        ref: firstRelation.ref,
        category: 'genealogies',
        subcategory: 'pais-e-filhos',
        difficulty: difficultyByFame(parent.fame, 1),
        tags: [parent.name, ...children.map((child) => child.name), 'família'],
        pool: 'free',
        entity: { type: 'character', id: parentId },
      }),
    )
  })

  relations.filter(relationIsUsable).forEach((relation) => {
    const from = byId.get(relation.from)
    const to = byId.get(relation.to)
    if (!from || !to) return
    if (relation.type === 'spouse') {
      cards.push(
        makeCard({
          id: `fam-spouse-${relation.from}-${relation.to}`,
          front: `Qual era a relação entre ${from.name} e ${to.name}?`,
          answer: 'Eram marido e mulher',
          detail: relation.note,
          ref: relation.ref,
          category: 'genealogies',
          subcategory: 'casamentos',
          difficulty: difficultyByFame(from.fame === 'well-known' && to.fame === 'well-known' ? 'well-known' : 'lesser-known', 1),
          tags: [from.name, to.name, 'família'],
          pool: 'free',
          entity: { type: 'character', id: from.id },
        }),
      )
    }
    if (relation.type === 'sibling' || relation.type === 'kin' || relation.type === 'in-law') {
      const answer = relation.type === 'sibling' ? (relation.note ? `Irmãos. ${relation.note}` : 'Eram irmãos') : relation.note ?? 'Parentes'
      cards.push(
        makeCard({
          id: `fam-${relation.type}-${relation.from}-${relation.to}`,
          front: `Qual era o parentesco entre ${from.name} e ${to.name}?`,
          answer,
          ref: relation.ref,
          category: 'genealogies',
          subcategory: relation.type === 'sibling' ? 'irmaos' : 'parentes',
          difficulty: difficultyByFame(from.fame === 'well-known' && to.fame === 'well-known' ? 'well-known' : 'lesser-known', 1),
          tags: [from.name, to.name, 'família'],
          pool: 'free',
          entity: { type: 'character', id: from.id },
        }),
      )
    }
  })
  return cards
}
