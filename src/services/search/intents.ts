import type { ContentCatalog } from '@/data/catalog'
import { kingdomLabels, reigns, type Kingdom } from '@/data/characters/kingdoms'
import { lineages } from '@/data/genealogies/genealogies'
import { shortName } from '@/utils/text'
import { paths } from '@/routes/paths'
import type { Certainty, Character, RefString } from '@/types/content'
import { formatRef, parseHumanRef, toRefString } from '@/utils/references'
import { normalizeText } from '@/utils/text'
import { nameScore, significantTokens, stem, stemmedTokens, tokenMatches } from '@/services/search/textMatch'

export interface IntentItem {
  label: string
  detail?: string
  ref?: RefString
  path?: string
  certainty?: Certainty
}

export interface IntentAnswer {
  kind: string
  title: string
  description?: string
  items: IntentItem[]
  note?: string
}

export const findCharacter = (catalog: ContentCatalog, name: string): Character | null => {
  const cleaned = name.replace(/[?!.]+$/, '').trim()
  if (cleaned.length < 2) return null
  let best: { character: Character; score: number } | null = null
  catalog.characters.forEach((character) => {
    const names = [character.name, shortName(character.name), ...(character.alternateNames ?? []).map((alias) => alias.text)]
    const score = Math.max(...names.map((candidate) => nameScore(cleaned, candidate))) + (character.fame === 'well-known' ? 5 : 0)
    if (score > 50 && (best === null || score > best.score)) best = { character, score }
  })
  return (best as { character: Character; score: number } | null)?.character ?? null
}

const characterItem = (character: Character, detail?: string, ref?: RefString, certainty?: Certainty): IntentItem => ({
  label: shortName(character.name),
  detail: detail ?? character.summary,
  ref,
  path: paths.character(character.id),
  certainty,
})

type RelationWord = 'pai' | 'mae' | 'filhos' | 'conjuge' | 'irmaos' | 'avo'

const relationWords: Array<[RegExp, RelationWord]> = [
  [/^pai$/, 'pai'],
  [/^mae$/, 'mae'],
  [/^(filho|filhos|filha|filhas)$/, 'filhos'],
  [/^(esposa|esposo|marido|mulher|conjuge)$/, 'conjuge'],
  [/^(irmao|irmaos|irma|irmas)$/, 'irmaos'],
  [/^(avo|avos)$/, 'avo'],
]

const relationTitles: Record<RelationWord, string> = {
  pai: 'Pai',
  mae: 'Mãe',
  filhos: 'Filhos',
  conjuge: 'Cônjuge',
  irmaos: 'Irmãos',
  avo: 'Avós',
}

const relationIntent = (catalog: ContentCatalog, normalized: string): IntentAnswer | null => {
  const match = /\b(pai|mae|filhos?|filhas?|esposa|esposo|marido|mulher|conjuge|irmaos?|irmas?|avos?)\s+d[aeo]s?\s+(.+)$/.exec(normalized)
  if (match === null) return null
  const word = relationWords.find(([pattern]) => pattern.test(match[1] ?? ''))?.[1]
  const character = findCharacter(catalog, match[2] ?? '')
  if (word === undefined || character === null) return null
  const parents = catalog.relations.filter((relation) => relation.to === character.id && (relation.type === 'parent' || relation.type === 'adoptive-parent'))
  const pick = (ids: Array<{ id: string; ref: RefString; certainty: Certainty; note?: string }>, filter?: (person: Character) => boolean): IntentItem[] =>
    ids.flatMap(({ id, ref, certainty, note }) => {
      const person = catalog.characterById.get(id)
      if (person === undefined || (filter !== undefined && !filter(person))) return []
      return [characterItem(person, note ?? person.summary, ref, certainty)]
    })
  let items: IntentItem[] = []
  if (word === 'pai' || word === 'mae') {
    const gender = word === 'pai' ? 'male' : 'female'
    items = pick(parents.map((relation) => ({ id: relation.from, ref: relation.ref, certainty: relation.certainty, note: relation.type === 'adoptive-parent' ? 'Relação adotiva ou de criação' : relation.note })), (person) => person.gender === gender)
  }
  if (word === 'filhos') items = pick(catalog.relations.filter((relation) => relation.from === character.id && relation.type === 'parent').map((relation) => ({ id: relation.to, ref: relation.ref, certainty: relation.certainty, note: relation.note })))
  if (word === 'conjuge') {
    items = pick(
      catalog.relations
        .filter((relation) => relation.type === 'spouse' && (relation.from === character.id || relation.to === character.id))
        .map((relation) => ({ id: relation.from === character.id ? relation.to : relation.from, ref: relation.ref, certainty: relation.certainty, note: relation.note })),
    )
  }
  if (word === 'irmaos') {
    const viaParents = new Map<string, { id: string; ref: RefString; certainty: Certainty }>()
    parents.forEach((parent) =>
      catalog.relations
        .filter((relation) => relation.type === 'parent' && relation.from === parent.from && relation.to !== character.id)
        .forEach((relation) => viaParents.set(relation.to, { id: relation.to, ref: relation.ref, certainty: relation.certainty })),
    )
    catalog.relations
      .filter((relation) => relation.type === 'sibling' && (relation.from === character.id || relation.to === character.id))
      .forEach((relation) => {
        const id = relation.from === character.id ? relation.to : relation.from
        viaParents.set(id, { id, ref: relation.ref, certainty: relation.certainty })
      })
    items = pick([...viaParents.values()])
  }
  if (word === 'avo') {
    items = parents.flatMap((parent) =>
      pick(catalog.relations.filter((relation) => relation.type === 'parent' && relation.to === parent.from).map((relation) => ({ id: relation.from, ref: relation.ref, certainty: relation.certainty }))),
    )
  }
  return {
    kind: 'relation',
    title: `${relationTitles[word]} de ${shortName(character.name)}`,
    items,
    description: items.length === 0 ? 'Não informado nas Escrituras ou ainda não cadastrado no Verbum.' : undefined,
    note: items.some((item) => item.certainty !== 'explicit') ? 'Itens marcados como inferidos ou discutidos não são declarados explicitamente no texto.' : undefined,
  }
}

const kingsIntent = (catalog: ContentCatalog, normalized: string): IntentAnswer | null => {
  if (!/\b(reis|rei|reinaram|monarcas)\b/.test(normalized) || /\breinado\b/.test(normalized)) return null
  const tokens = normalized.split(' ')
  const kingdoms: Kingdom[] = tokens.includes('juda') || tokens.includes('sul')
    ? ['judah']
    : tokens.includes('israel') || tokens.includes('norte')
      ? ['united', 'israel']
      : ['united', 'israel', 'judah']
  const items = kingdoms.flatMap((kingdom) =>
    Object.entries(reigns)
      .filter(([, reign]) => reign.kingdom === kingdom)
      .flatMap(([id, reign]) => {
        const king = catalog.characterById.get(id)
        return king === undefined ? [] : [characterItem(king, `${kingdomLabels[kingdom]} · ${king.summary}`, reign.ref)]
      }),
  )
  const foreign = kingdoms.length === 3
    ? catalog.characters.filter((character) => character.roles.includes('king') && reigns[character.id] === undefined).map((character) => characterItem(character, `Outro reino · ${character.summary}`, character.introducedIn))
    : []
  return {
    kind: 'kings',
    title: kingdoms.length === 1 ? 'Reis de Judá cadastrados' : kingdoms.length === 2 ? 'Reis de Israel cadastrados' : 'Reis cadastrados',
    description: 'Lista dos reis presentes no banco do Verbum, não a lista completa de todos os reis bíblicos.',
    items: [...items, ...foreign],
    note: kingdoms.length === 2 ? 'Inclui o Reino Unido (Saul, Davi, Salomão) e o Reino do Norte, que manteve o nome Israel após a divisão (1 Reis 12:19-20).' : undefined,
  }
}

const prophetsDuringIntent = (catalog: ContentCatalog, normalized: string): IntentAnswer | null => {
  const match = /profet\w*.*\b(?:reinado|tempo|epoca|governo|dias|contemporaneos?)\s+d[aeo]s?\s+(?:rei\s+)?(.+)$/.exec(normalized)
  if (match === null) return null
  const king = findCharacter(catalog, match[1] ?? '')
  if (king === null) return null
  const prophets = new Map<string, IntentItem>()
  catalog.links
    .filter((link) => link.from === king.id || link.to === king.id)
    .forEach((link) => {
      const otherId = link.from === king.id ? link.to : link.from
      const other = catalog.characterById.get(otherId)
      if (other === undefined || !other.roles.some((role) => role === 'prophet' || role === 'prophetess')) return
      prophets.set(other.id, characterItem(other, `${link.label} ${link.from === king.id ? shortName(other.name) : shortName(king.name)}`, link.ref))
    })
  const kingName = normalizeText(shortName(king.name))
  catalog.characters
    .filter((character) => character.roles.some((role) => role === 'prophet' || role === 'prophetess'))
    .forEach((prophet) => {
      const texts = [prophet.summary, ...(prophet.events ?? []).map((event) => event.text)]
      const mention = texts.find((text) => normalizeText(text).split(' ').includes(kingName))
      if (mention !== undefined && !prophets.has(prophet.id)) prophets.set(prophet.id, characterItem(prophet, mention, prophet.events?.find((event) => event.text === mention)?.ref ?? prophet.introducedIn))
    })
  const kingTokens = normalizeText(king.summary).split(' ')
  catalog.characters
    .filter((character) => character.roles.includes('prophet') && !prophets.has(character.id))
    .forEach((prophet) => {
      if (kingTokens.includes(normalizeText(shortName(prophet.name)))) prophets.set(prophet.id, characterItem(prophet, king.summary, king.introducedIn))
    })
  return {
    kind: 'prophets-during',
    title: `Profetas no tempo de ${shortName(king.name)}`,
    items: [...prophets.values()],
    description: prophets.size === 0 ? 'Nenhum profeta associado a este rei no banco atual.' : 'Conexões registradas no banco do Verbum, cada uma com sua referência.',
  }
}

const womenGenealogyIntent = (normalized: string): IntentAnswer | null => {
  if (!/mulher/.test(normalized) || !/genealogia/.test(normalized) || !/jesus|cristo/.test(normalized)) return null
  const lineage = lineages.find((item) => item.id === 'jesus-mateus')
  if (lineage === undefined) return null
  return {
    kind: 'genealogy-women',
    title: 'Mulheres na genealogia de Jesus (Mateus 1)',
    items: lineage.entries.filter((item) => item.female === true).map((item) => ({ label: item.name, detail: item.note, ref: item.ref, path: item.characterId === undefined ? paths.genealogy(lineage.id) : paths.character(item.characterId) })),
    note: 'A genealogia de Lucas 3 não menciona mulheres.',
  }
}

const contactIntent = (catalog: ContentCatalog, normalized: string): IntentAnswer | null => {
  const match = /(?:contato|conviveram|convivio|relacionados?|ligados?|conexoes|conhecidos|encontraram|relacionaram)\s+(?:com|a|de|ao)\s+(.+)$/.exec(normalized)
  if (match === null) return null
  const person = findCharacter(catalog, match[1] ?? '')
  if (person === null) return null
  const items = new Map<string, IntentItem>()
  catalog.links
    .filter((link) => link.from === person.id || link.to === person.id)
    .forEach((link) => {
      const other = catalog.characterById.get(link.from === person.id ? link.to : link.from)
      if (other !== undefined) items.set(other.id, characterItem(other, link.from === person.id ? `${shortName(person.name)}: ${link.label.toLowerCase()} ${shortName(other.name)}` : `${link.label} ${shortName(person.name)}`, link.ref))
    })
  catalog.relations
    .filter((relation) => relation.from === person.id || relation.to === person.id)
    .forEach((relation) => {
      const other = catalog.characterById.get(relation.from === person.id ? relation.to : relation.from)
      if (other !== undefined && !items.has(other.id)) items.set(other.id, characterItem(other, 'Relação familiar', relation.ref, relation.certainty))
    })
  return { kind: 'contacts', title: `Personagens ligados a ${shortName(person.name)}`, items: [...items.values()] }
}

const occupationIntent = (catalog: ContentCatalog, normalized: string): IntentAnswer | null => {
  const match = /(?:pessoas|personagens|quem|homens|mulheres)\s+(?:que\s+)?(?:eram|era|foram|foi|trabalhavam como|atuavam como|exerciam)?\s*(?:o\s+oficio\s+de\s+)?(.+)$/.exec(normalized)
  const term = match?.[1] ?? (significantTokens(normalized).length === 1 ? normalized : null)
  if (term === null || term === undefined) return null
  const termStems = stemmedTokens(term)
  if (termStems.length === 0 || termStems.length > 3) return null
  const items: IntentItem[] = []
  catalog.characters.forEach((character) =>
    (character.occupations ?? []).forEach((occupation) => {
      const labelStems = stemmedTokens(occupation.label)
      if (termStems.every((termStem) => tokenMatches(termStem, labelStems) !== null)) items.push(characterItem(character, occupation.label, occupation.ref))
    }),
  )
  if (items.length === 0) return null
  return { kind: 'occupation', title: `Personagens: ${term}`, items }
}

const themeIntent = (catalog: ContentCatalog, normalized: string): IntentAnswer | null => {
  const match = /(?:versiculos?|passagens?|textos?|referencias?|o que a biblia diz|biblia)\s+(?:sobre|de|acerca de|a respeito de|que falam de|que falam sobre)\s+(.+)$/.exec(normalized)
  if (match === null) return null
  const termStems = stemmedTokens(match[1] ?? '').map(stem)
  const theme = catalog.themes.find((candidate) => {
    const candidateStems = stemmedTokens(`${candidate.name} ${candidate.keywords.join(' ')}`)
    return termStems.some((termStem) => tokenMatches(termStem, candidateStems) === 'exact' || tokenMatches(termStem, candidateStems) === 'prefix')
  })
  if (theme === undefined) return { kind: 'theme', title: `Passagens sobre ${match[1] ?? ''}`, items: [], description: 'Nenhum tema correspondente no banco atual. Os resultados abaixo usam busca por palavra.' }
  const fromVerses = catalog.keyVerses.filter((verse) => verse.theme === theme.id).map((verse) => verse.ref)
  const refs = [...new Set([...theme.refs, ...fromVerses])]
  return {
    kind: 'theme',
    title: `Passagens sobre ${theme.name.toLowerCase()}`,
    description: theme.description,
    items: refs.map((ref) => {
      const verse = catalog.keyVerses.find((item) => item.ref === ref)
      return { label: formatRef(ref), detail: verse?.text, ref }
    }),
  }
}

const whoIntent = (catalog: ContentCatalog, normalized: string): IntentAnswer | null => {
  const match = /^(?:quem\s+(?:era|foi|e|sao|foram)|o\s+que\s+fez|fale\s+sobre)\s+(.+)$/.exec(normalized)
  if (match === null) return null
  const character = findCharacter(catalog, match[1] ?? '')
  if (character === null) return null
  return {
    kind: 'who',
    title: shortName(character.name),
    description: character.summary,
    items: [
      { label: 'Abrir ficha completa', path: paths.character(character.id), ref: character.introducedIn, detail: `Apresentado em ${formatRef(character.introducedIn)}` },
      ...(character.events ?? []).slice(0, 3).map((event) => ({ label: event.text, ref: event.ref })),
    ],
  }
}

const referenceIntent = (input: string): IntentAnswer | null => {
  const parsed = parseHumanRef(input)
  if (parsed === null) return null
  const ref = toRefString(parsed)
  return {
    kind: 'reference',
    title: formatRef(ref),
    items: [{ label: parsed.chapter === undefined ? 'Abrir livro' : 'Abrir no leitor', ref, path: parsed.chapter === undefined ? paths.book(parsed.book) : paths.reader(parsed.book, parsed.chapter, parsed.verse) }],
  }
}

export const detectIntent = (catalog: ContentCatalog, query: string): IntentAnswer | null => {
  const normalized = normalizeText(query).replace(/[?!.]/g, '').trim()
  if (normalized.length < 2) return null
  return (
    referenceIntent(query) ??
    womenGenealogyIntent(normalized) ??
    relationIntent(catalog, normalized) ??
    prophetsDuringIntent(catalog, normalized) ??
    kingsIntent(catalog, normalized) ??
    contactIntent(catalog, normalized) ??
    themeIntent(catalog, normalized) ??
    whoIntent(catalog, normalized) ??
    occupationIntent(catalog, normalized)
  )
}
