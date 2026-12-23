import type { ContentCatalog } from '@/data/catalog'
import { shortName } from '@/utils/text'
import { lineages } from '@/data/genealogies/genealogies'
import { occupationFamily } from '@/data/flashcards/occupationFamily'
import { connectionKindLabels } from '@/data/flashcards/worldCards'
import { difficultyOrder } from '@/services/content/cardFilter'
import { shuffle, type RandomSource } from '@/services/session/sessionBuilder'
import type { ChoiceQuestion, MatchQuestion, OrderQuestion, QuizFeedback, QuizKind, QuizQuestion, TrueFalseQuestion, TypingQuestion } from '@/services/quiz/quizTypes'
import type { Character, Difficulty, Flashcard } from '@/types/content'
import { formatRef, parseRef } from '@/utils/references'
import { normalizeText } from '@/utils/text'

export interface QuizContext {
  catalog: ContentCatalog
  cards: Flashcard[]
  level: Difficulty
  random: RandomSource
  used: Set<string>
}

const pick = <T>(items: T[], random: RandomSource): T | undefined => items[Math.floor(random() * items.length)]

const nearLevel = (level: Difficulty, candidate: Difficulty): boolean => Math.abs(difficultyOrder.indexOf(level) - difficultyOrder.indexOf(candidate)) <= 1

export const choicePool = new Set(['character', 'book', 'place', 'profession', 'number', 'testament', 'book-group', 'event', 'period', 'reference'])

const curiosityFor = (context: QuizContext, card: Pick<Flashcard, 'books' | 'entity' | 'id'>): QuizFeedback['curiosity'] => {
  const candidates = context.catalog.cards.filter(
    (candidate) =>
      (candidate.category === 'curiosities' || candidate.category === 'treasures') &&
      candidate.id !== card.id &&
      ((card.entity !== undefined && candidate.entity?.id === card.entity.id) || candidate.books.some((book) => card.books.includes(book))),
  )
  const chosen = pick(candidates, context.random)
  return chosen === undefined ? undefined : { front: chosen.front, answer: chosen.answer, ref: chosen.ref }
}

const contextFor = (context: QuizContext, card: Flashcard): string | undefined => {
  if (card.entity?.type === 'character') return context.catalog.characterById.get(card.entity.id)?.summary
  if (card.entity?.type === 'book') return context.catalog.bookById.get(card.entity.id as never)?.summary
  if (card.entity?.type === 'event') return context.catalog.eventById.get(card.entity.id)?.context?.text
  if (card.entity?.type === 'place') return context.catalog.placeById.get(card.entity.id)?.summary
  return undefined
}

const cardFeedback = (context: QuizContext, card: Flashcard): QuizFeedback => ({
  answer: card.answer,
  explanation: card.detail ?? `${card.front} ${card.answer}.`,
  ref: card.ref,
  context: contextFor(context, card),
  curiosity: curiosityFor(context, card),
})

const leadingNumber = (value: string): { value: number; suffix: string } | null => {
  const match = /^(\d+)(º)?(.*)$/.exec(value.trim())
  if (match === null) return null
  return { value: Number(match[1]), suffix: `${match[2] ?? ''}${match[3] ?? ''}` }
}

export const distractorsFor = (context: QuizContext, card: Flashcard, count = 3): string[] => {
  const answerKey = normalizeText(card.answer)
  const numeric = card.pool === 'number' ? leadingNumber(card.answer) : null
  if (numeric !== null) {
    const offsets = shuffle([-3, -2, -1, 1, 2, 3, 4, 5, -4, 6], context.random)
    const values = offsets.map((offset) => numeric.value + offset).filter((value) => value > 0 && value !== numeric.value)
    return [...new Set(values)].slice(0, count).map((value) => {
      const suffix = value === 1 ? numeric.suffix.replace(/capítulos$/, 'capítulo').replace(/livros$/, 'livro') : numeric.suffix.replace(/capítulo$/, 'capítulos')
      return `${value}${suffix}`
    })
  }
  const lineageTag = card.tags.find((tag) => tag.startsWith('linhagem:'))
  const lineage = lineageTag === undefined ? undefined : lineages.find((item) => `linhagem:${item.id}` === lineageTag)
  if (lineage !== undefined) {
    const female = lineage.entries.some((entry) => entry.female === true && normalizeText(entry.name) === answerKey)
    const names = [...new Set(lineage.entries.filter((entry) => (entry.female === true) === female).map((entry) => entry.name))].filter((name) => normalizeText(name) !== answerKey)
    if (names.length >= count) return shuffle(names, context.random).slice(0, count)
  }
  const alsoTrue = new Set(
    context.catalog.cards
      .filter((candidate) => card.entity !== undefined && candidate.entity?.id === card.entity.id && candidate.category === card.category && (candidate.subcategory === card.subcategory || card.category === 'professions'))
      .map((candidate) => normalizeText(candidate.answer)),
  )
  const blockedFamilies = card.category === 'professions' ? new Set(context.catalog.cards.filter((candidate) => candidate.category === 'professions' && candidate.entity?.id === card.entity?.id).map((candidate) => occupationFamily(candidate.answer))) : new Set<string>()
  const sameType = context.catalog.cards.filter(
    (candidate) =>
      candidate.pool === card.pool &&
      normalizeText(candidate.answer) !== answerKey &&
      !alsoTrue.has(normalizeText(candidate.answer)) &&
      !blockedFamilies.has(occupationFamily(candidate.answer)) &&
      candidate.answer.length < 80,
  )
  const rank = (candidate: Flashcard): number => (candidate.category === card.category ? 2 : 0) + (candidate.subcategory === card.subcategory ? 1 : 0) + (candidate.testament === card.testament ? 1 : 0)
  const ordered = shuffle(sameType, context.random).sort((a, b) => rank(b) - rank(a))
  const answers: string[] = []
  const seen = new Set([answerKey])
  for (const candidate of ordered) {
    const key = normalizeText(candidate.answer)
    if (seen.has(key)) continue
    seen.add(key)
    answers.push(candidate.answer)
    if (answers.length >= count) break
  }
  return answers
}

const chooseCard = (context: QuizContext, predicate: (card: Flashcard) => boolean): Flashcard | undefined => {
  const available = context.cards.filter((card) => !context.used.has(card.id) && predicate(card))
  const leveled = available.filter((card) => card.difficulty === context.level)
  const near = available.filter((card) => nearLevel(context.level, card.difficulty))
  return pick(leveled.length > 0 ? leveled : near.length > 0 ? near : available, context.random)
}

const assembleChoice = (context: QuizContext, correct: string, wrong: string[]): { options: string[]; answerIndex: number } => {
  const options = shuffle([correct, ...wrong], context.random)
  return { options, answerIndex: options.indexOf(correct) }
}

const questionId = (kind: QuizKind, key: string): string => `${kind}:${key}`

const multipleChoice = (context: QuizContext): ChoiceQuestion | null => {
  for (;;) {
    const card = chooseCard(context, (candidate) => choicePool.has(candidate.pool))
    if (card === undefined) return null
    context.used.add(card.id)
    const wrong = distractorsFor(context, card)
    if (wrong.length < 3) continue
    return { id: questionId('multiple-choice', card.id), format: 'choice', kind: 'multiple-choice', topic: card.category, level: card.difficulty, prompt: card.front, card, feedback: cardFeedback(context, card), ...assembleChoice(context, card.answer, wrong) }
  }
}

const trueFalse = (context: QuizContext): TrueFalseQuestion | null => {
  const card = chooseCard(context, (candidate) => choicePool.has(candidate.pool))
  if (card === undefined) return null
  const wrong = distractorsFor(context, card, 1)[0]
  const value = wrong === undefined || context.random() < 0.5
  context.used.add(card.id)
  const shown = value ? card.answer : (wrong ?? card.answer)
  const feedback = cardFeedback(context, card)
  return {
    id: questionId('true-false', card.id),
    format: 'true-false',
    kind: 'true-false',
    topic: card.category,
    level: card.difficulty,
    prompt: card.front,
    statement: shown,
    value,
    card,
    feedback: value ? feedback : { ...feedback, explanation: `Falso. A resposta correta é “${card.answer}”, e não “${shown}”. ${card.detail ?? ''}`.trim() },
  }
}

const typing = (context: QuizContext): TypingQuestion | null => {
  const card = chooseCard(context, (candidate) => ['character', 'book', 'place', 'number'].includes(candidate.pool) && candidate.answer.split(' ').length <= 3)
  if (card === undefined) return null
  context.used.add(card.id)
  return { id: questionId('typing', card.id), format: 'typing', kind: 'typing', topic: card.category, level: card.difficulty, prompt: card.front, answer: card.answer, card, feedback: cardFeedback(context, card) }
}

const verseFeedback = (context: QuizContext, verse: ContentCatalog['keyVerses'][number], explanation: string): QuizFeedback => ({
  answer: formatRef(verse.ref),
  explanation,
  ref: verse.ref,
  context: verse.context,
  curiosity: curiosityFor(context, { id: verse.ref, books: [parseRef(verse.ref).book] }),
})

const chooseVerse = (context: QuizContext, kind: QuizKind, predicate: (verse: ContentCatalog['keyVerses'][number]) => boolean = () => true) => {
  const allowed = new Set(context.cards.flatMap((card) => card.books))
  const available = context.catalog.keyVerses.filter((verse) => !context.used.has(`${kind}:${verse.ref}`) && verse.text.length > 0 && allowed.has(parseRef(verse.ref).book) && predicate(verse))
  const leveled = available.filter((verse) => nearLevel(context.level, verse.difficulty))
  const verse = pick(leveled.length > 0 ? leveled : available, context.random)
  if (verse !== undefined) context.used.add(`${kind}:${verse.ref}`)
  return verse
}

const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const completeVerse = (context: QuizContext): ChoiceQuestion | null => {
  const verse = chooseVerse(context, 'complete-verse', (candidate) => candidate.cloze.length > 0 && new RegExp(`(^|[^\\p{L}])${escapeRegExp(candidate.cloze)}(?=[^\\p{L}]|$)`, 'u').test(candidate.text))
  if (verse === undefined) return null
  const pattern = new RegExp(`(^|[^\\p{L}])${escapeRegExp(verse.cloze)}(?=[^\\p{L}]|$)`, 'u')
  const quote = verse.text.replace(pattern, (_, prefix: string) => `${prefix}_____`)
  const pool = [...new Set(context.catalog.keyVerses.map((item) => item.cloze).filter((word) => normalizeText(word) !== normalizeText(verse.cloze)))]
  const similar = shuffle(pool, context.random).sort((a, b) => Math.abs(a.length - verse.cloze.length) - Math.abs(b.length - verse.cloze.length)).slice(0, 3)
  return {
    id: questionId('complete-verse', verse.ref),
    format: 'choice',
    kind: 'complete-verse',
    topic: 'verses',
    level: verse.difficulty,
    prompt: `Complete ${formatRef(verse.ref)}`,
    quote,
    feedback: { ...verseFeedback(context, verse, verse.text), answer: verse.cloze },
    ...assembleChoice(context, verse.cloze, similar),
  }
}

const identifyBook = (context: QuizContext): ChoiceQuestion | null => {
  const verse = chooseVerse(context, 'identify-book')
  if (verse === undefined) return null
  const book = context.catalog.bookById.get(parseRef(verse.ref).book)
  if (book === undefined) return null
  const candidates = context.catalog.books.filter((item) => item.id !== book.id && item.testament === book.testament)
  const closeness = suitsLevel('identify-book', context.level) ? 1 : -1
  const wrong = shuffle(candidates, context.random)
    .sort((a, b) => closeness * (Number(b.group === book.group) - Number(a.group === book.group)))
    .slice(0, 3)
    .map((item) => item.name)
  return {
    id: questionId('identify-book', verse.ref),
    format: 'choice',
    kind: 'identify-book',
    topic: 'books',
    level: verse.difficulty,
    prompt: 'Em qual livro está este versículo?',
    quote: verse.text,
    feedback: { ...verseFeedback(context, verse, `${formatRef(verse.ref)}. ${verse.context ?? ''}`.trim()), answer: book.name },
    ...assembleChoice(context, book.name, wrong),
  }
}

const identifyChapter = (context: QuizContext): ChoiceQuestion | null => {
  const verse = chooseVerse(context, 'identify-chapter', (candidate) => (context.catalog.bookById.get(parseRef(candidate.ref).book)?.chapters ?? 0) >= 4)
  if (verse === undefined) return null
  const parsed = parseRef(verse.ref)
  const book = context.catalog.bookById.get(parsed.book)
  if (book === undefined || parsed.chapter === undefined) return null
  const chapter = parsed.chapter
  const others = shuffle(Array.from({ length: book.chapters }, (_, index) => index + 1).filter((value) => value !== chapter), context.random)
    .sort((a, b) => Math.abs(a - chapter) - Math.abs(b - chapter))
    .slice(0, context.level === 'expert' || context.level === 'advanced' ? 3 : 12)
  const wrong = shuffle(others, context.random).slice(0, 3).map((value) => `${book.name} ${value}`)
  const correct = `${book.name} ${chapter}`
  return {
    id: questionId('identify-chapter', verse.ref),
    format: 'choice',
    kind: 'identify-chapter',
    topic: 'verses',
    level: verse.difficulty,
    prompt: `Em qual capítulo de ${book.name} está este versículo?`,
    quote: verse.text,
    feedback: { ...verseFeedback(context, verse, formatRef(verse.ref)), answer: correct },
    ...assembleChoice(context, correct, wrong),
  }
}

const maskName = (text: string, character: Character): string => {
  const names = [shortName(character.name), ...(character.alternateNames ?? []).map((alias) => shortName(alias.text))].filter((name) => name.length > 2)
  return names.reduce((result, name) => result.replace(new RegExp(`(^|[^\\p{L}])${escapeRegExp(name)}(?=[^\\p{L}]|$)`, 'gu'), (_, prefix: string) => `${prefix}___`), text)
}

const characterClues = (character: Character): string[] => {
  const clues = [
    ...(character.occupations ?? []).map((occupation) => `Ocupação: ${occupation.label}.`),
    ...(character.events ?? []).map((event) => `${event.text}.`),
    character.origin === undefined ? null : `Origem: ${character.origin.text}.`,
    `Apareço em ${character.books.length} ${character.books.length === 1 ? 'livro' : 'livros'} da Bíblia.`,
    character.summary,
  ].filter((clue): clue is string => clue !== null)
  return clues.map((clue) => maskName(clue, character).replace(/\.\.$/, '.'))
}

const characterQuestion = (context: QuizContext, kind: 'who-am-i' | 'clues' | 'secondary-characters'): ChoiceQuestion | null => {
  const allowedBooks = new Set(context.cards.flatMap((card) => card.books))
  const wantsWellKnown = kind !== 'secondary-characters' && (context.level === 'beginner' || context.level === 'intermediate')
  const available = context.catalog.characters.filter(
    (character) =>
      !context.used.has(`character:${character.id}`) &&
      character.unnamed !== true &&
      character.books.some((book) => allowedBooks.has(book)) &&
      (kind === 'secondary-characters' ? character.fame === 'lesser-known' : wantsWellKnown ? character.fame === 'well-known' : true) &&
      characterClues(character).length >= (kind === 'clues' ? 3 : 1),
  )
  const character = pick(available, context.random)
  if (character === undefined) return null
  context.used.add(`character:${character.id}`)
  const clues = characterClues(character)
  const sameGender = context.catalog.characters.filter((candidate) => candidate.id !== character.id && candidate.gender === character.gender && candidate.unnamed !== true)
  const wrong = shuffle(sameGender, context.random)
    .sort((a, b) => Number(b.testament.some((item) => character.testament.includes(item))) - Number(a.testament.some((item) => character.testament.includes(item))))
    .slice(0, 3)
    .map((candidate) => shortName(candidate.name))
  const name = shortName(character.name)
  const progressive = kind === 'clues' ? clues : [maskName(character.summary, character)]
  return {
    id: questionId(kind, character.id),
    format: 'choice',
    kind,
    topic: 'characters',
    level: character.fame === 'well-known' ? 'intermediate' : 'advanced',
    prompt: kind === 'clues' ? 'Descubra o personagem pelas pistas' : kind === 'secondary-characters' ? 'Quem é este personagem secundário?' : 'Quem sou eu?',
    clues: progressive,
    feedback: {
      answer: name,
      explanation: character.summary,
      ref: character.introducedIn,
      context: (character.events ?? []).map((event) => event.text).join('; ') || undefined,
      curiosity: curiosityFor(context, { id: character.id, books: character.books, entity: { type: 'character', id: character.id } }),
    },
    ...assembleChoice(context, name, wrong),
  }
}

const orderEvents = (context: QuizContext): OrderQuestion | null => {
  const events = context.catalog.events.filter((event) => !context.used.has(`event:${event.id}`))
  if (events.length < 4) return null
  const chosen = shuffle(events, context.random).slice(0, 4).sort((a, b) => a.order - b.order)
  chosen.forEach((event) => context.used.add(`event:${event.id}`))
  const items = chosen.map((event) => event.title)
  return {
    id: questionId('order-events', chosen.map((event) => event.id).join('|')),
    format: 'order',
    kind: 'order-events',
    topic: 'chronology',
    level: context.level,
    prompt: 'Organize os acontecimentos em ordem cronológica',
    items,
    shuffled: shuffle(items, context.random),
    feedback: {
      answer: items.join(' → '),
      explanation: chosen.map((event) => `${event.title}: ${formatRef(event.refs[0] ?? '')}`).join(' · '),
      ref: chosen[0]?.refs[0] ?? 'gen',
      context: 'A ordem segue a sequência narrativa; datas absolutas são estimativas.',
    },
  }
}

const orderBooks = (context: QuizContext): OrderQuestion | null => {
  const narrow = context.level === 'advanced' || context.level === 'expert'
  const groups = ['minor-prophets', 'pauline', 'general', 'history', 'major-prophets']
  const pool = narrow ? context.catalog.books.filter((book) => book.group === pick(groups, context.random)) : context.catalog.books
  if (pool.length < 4) return null
  const chosen = shuffle(pool, context.random).slice(0, 4).sort((a, b) => a.order - b.order)
  const key = chosen.map((book) => book.id).join('|')
  if (context.used.has(`books:${key}`)) return null
  context.used.add(`books:${key}`)
  const items = chosen.map((book) => book.name)
  return {
    id: questionId('order-books', key),
    format: 'order',
    kind: 'order-books',
    topic: 'books',
    level: narrow ? 'advanced' : 'beginner',
    prompt: 'Coloque os livros na ordem bíblica',
    items,
    shuffled: shuffle(items, context.random),
    feedback: { answer: items.join(' → '), explanation: chosen.map((book) => `${book.name}: ${book.order}º livro`).join(' · '), ref: chosen[0]?.id ?? 'gen' },
  }
}

const relationKinship = (context: QuizContext): ChoiceQuestion | null => {
  const relations = context.catalog.relations.filter((relation) => relation.certainty === 'explicit' && ['parent', 'spouse', 'sibling'].includes(relation.type) && !context.used.has(`relation:${relation.from}:${relation.to}`))
  const relation = pick(relations, context.random)
  if (relation === undefined) return null
  const from = context.catalog.characterById.get(relation.from)
  const to = context.catalog.characterById.get(relation.to)
  if (from === undefined || to === undefined) return null
  context.used.add(`relation:${relation.from}:${relation.to}`)
  const female = from.gender === 'female'
  const labels = {
    parent: female ? 'Mãe' : 'Pai',
    child: female ? 'Filha' : 'Filho',
    spouse: female ? 'Esposa' : 'Marido',
    sibling: female ? 'Irmã' : 'Irmão',
  }
  const correct = relation.type === 'parent' ? labels.parent : relation.type === 'spouse' ? labels.spouse : labels.sibling
  const options = [labels.parent, labels.child, labels.spouse, labels.sibling]
  const shuffled = shuffle(options, context.random)
  return {
    id: questionId('kinship', `${relation.from}:${relation.to}`),
    format: 'choice',
    kind: 'kinship',
    topic: 'genealogies',
    level: from.fame === 'well-known' && to.fame === 'well-known' ? 'beginner' : 'advanced',
    prompt: `Qual é a relação de ${shortName(from.name)} com ${shortName(to.name)}?`,
    options: shuffled,
    answerIndex: shuffled.indexOf(correct),
    feedback: {
      answer: `${correct} de ${shortName(to.name)}`,
      explanation: relation.note ?? `${shortName(from.name)}: ${correct.toLowerCase()} de ${shortName(to.name)}.`,
      ref: relation.ref,
      context: from.summary,
    },
  }
}

const childChoice = (context: QuizContext): ChoiceQuestion | null => {
  const parents = context.catalog.relations.filter((relation) => relation.type === 'parent' && relation.certainty === 'explicit' && !context.used.has(`child:${relation.from}:${relation.to}`))
  const relation = pick(parents, context.random)
  if (relation === undefined) return null
  const parent = context.catalog.characterById.get(relation.from)
  const child = context.catalog.characterById.get(relation.to)
  if (parent === undefined || child === undefined) return null
  const family = new Set(context.catalog.relations.filter((item) => item.from === parent.id || item.to === parent.id).flatMap((item) => [item.from, item.to]))
  const wrong = shuffle(
    context.catalog.characters.filter((candidate) => !family.has(candidate.id) && candidate.gender === child.gender && candidate.unnamed !== true && candidate.testament.some((testament) => child.testament.includes(testament))),
    context.random,
  )
    .slice(0, 3)
    .map((candidate) => shortName(candidate.name))
  if (wrong.length < 3) return null
  context.used.add(`child:${relation.from}:${relation.to}`)
  const childWord = child.gender === 'female' ? 'filha' : 'filho'
  return {
    id: questionId('kinship', `child:${relation.from}:${relation.to}`),
    format: 'choice',
    kind: 'kinship',
    topic: 'genealogies',
    level: parent.fame === 'well-known' && child.fame === 'well-known' ? 'intermediate' : 'advanced',
    prompt: `Qual destes foi ${childWord} de ${shortName(parent.name)}?`,
    ...assembleChoice(context, shortName(child.name), wrong),
    feedback: { answer: shortName(child.name), explanation: `${shortName(child.name)} era ${childWord} de ${shortName(parent.name)}.`, ref: relation.ref, context: child.summary },
  }
}

const lineageNeighbor = (context: QuizContext): ChoiceQuestion | null => {
  const lineage = pick(lineages, context.random)
  if (lineage === undefined) return null
  const line = lineage.entries.filter((entry) => entry.female !== true)
  const index = Math.floor(context.random() * (line.length - 1))
  const current = line[index]
  const following = line[index + 1]
  if (current === undefined || following === undefined || context.used.has(`lineage:${lineage.id}:${index}`)) return null
  const forward = context.random() < 0.5
  const correct = forward ? following.name : current.name
  const wrong = shuffle(line.filter((entry) => entry.name !== correct && entry.name !== current.name && entry.name !== following.name), context.random)
    .slice(0, 3)
    .map((entry) => entry.name)
  if (wrong.length < 3) return null
  context.used.add(`lineage:${lineage.id}:${index}`)
  const where = lineage.title.charAt(0).toLowerCase() + lineage.title.slice(1)
  return {
    id: questionId('kinship', `lineage:${lineage.id}:${index}:${forward ? 'next' : 'previous'}`),
    format: 'choice',
    kind: 'kinship',
    topic: 'genealogies',
    level: index < 6 ? 'intermediate' : 'expert',
    prompt: forward ? `Na ${where}, quem aparece logo depois de ${current.name} na lista?` : `Na ${where}, quem aparece logo antes de ${following.name} na lista?`,
    ...assembleChoice(context, correct, wrong),
    feedback: { answer: correct, explanation: `${current.name} → ${following.name}.`, ref: following.ref, context: lineage.description },
  }
}

const lineageOrder = (context: QuizContext): OrderQuestion | null => {
  const lineage = pick(lineages, context.random)
  if (lineage === undefined) return null
  const line = lineage.entries.filter((entry) => entry.female !== true)
  if (line.length < 4) return null
  const start = Math.floor(context.random() * (line.length - 3))
  const key = `lineage-order:${lineage.id}:${start}`
  if (context.used.has(key)) return null
  const chosen = line.slice(start, start + 4)
  const items = chosen.map((entry) => entry.name)
  if (new Set(items).size < 4) return null
  context.used.add(key)
  return {
    id: questionId('kinship', key),
    format: 'order',
    kind: 'kinship',
    topic: 'genealogies',
    level: start < 6 ? 'intermediate' : 'advanced',
    prompt: `Coloque na ordem em que aparecem na ${lineage.title.charAt(0).toLowerCase()}${lineage.title.slice(1)}`,
    items,
    shuffled: shuffle(items, context.random),
    feedback: { answer: items.join(' → '), explanation: chosen.map((entry) => `${entry.name} (${formatRef(entry.ref)})`).join(' · '), ref: chosen[0]?.ref ?? lineage.ref, context: lineage.description },
  }
}

const kinship = (context: QuizContext): QuizQuestion | null => {
  const variants = shuffle([relationKinship, childChoice, lineageNeighbor, lineageOrder], context.random)
  for (const make of variants) {
    const question = make(context)
    if (question !== null) return question
  }
  return null
}

const matchProfessions = (context: QuizContext): MatchQuestion | null => {
  const candidates = shuffle(
    context.catalog.characters.flatMap((character) => (character.occupations ?? []).filter((occupation) => occupation.kind === 'profession' || occupation.kind === 'office').map((occupation) => ({ character, occupation }))),
    context.random,
  )
  const pairs: Array<{ left: string; right: string; ref: string; families: string[] }> = []
  const seenLabels = new Set<string>()
  const seenCharacters = new Set<string>()
  for (const { character, occupation } of candidates) {
    const label = occupationFamily(occupation.label)
    const otherFamilies = (character.occupations ?? []).map((item) => occupationFamily(item.label))
    if (seenLabels.has(label) || seenCharacters.has(character.id) || occupation.label.length > 60 || otherFamilies.some((family) => seenLabels.has(family))) continue
    if (pairs.some((pair) => pair.families.includes(label))) continue
    seenLabels.add(label)
    seenCharacters.add(character.id)
    pairs.push({ left: shortName(character.name), right: occupation.label, ref: occupation.ref, families: otherFamilies })
    if (pairs.length === 4) break
  }
  if (pairs.length < 4) return null
  return {
    id: questionId('match-professions', pairs.map((pair) => pair.left).join('|')),
    format: 'match',
    kind: 'match-professions',
    topic: 'professions',
    level: context.level,
    prompt: 'Associe cada personagem à sua ocupação',
    pairs: pairs.map(({ left, right }) => ({ left, right })),
    rightOptions: shuffle(pairs.map((pair) => pair.right), context.random),
    feedback: { answer: pairs.map((pair) => `${pair.left}: ${pair.right}`).join(' · '), explanation: pairs.map((pair) => `${pair.left} (${formatRef(pair.ref, 'short')})`).join(' · '), ref: pairs[0]?.ref ?? 'gen' },
  }
}

const matchProphecies = (context: QuizContext): MatchQuestion | null => {
  const eligible = context.catalog.connections.filter((connection) => connection.kind === 'prophecy-fulfillment' || connection.kind === 'direct-quote' || connection.kind === 'explicit-reference')
  const chosen = shuffle(eligible, context.random).slice(0, 4)
  if (chosen.length < 4) return null
  const pairs = chosen.map((connection) => ({ left: `${connection.title} (${formatRef(connection.oldRef, 'short')})`, right: formatRef(connection.newRef, 'short') }))
  return {
    id: questionId('match-prophecies', chosen.map((connection) => connection.id).join('|')),
    format: 'match',
    kind: 'match-prophecies',
    topic: 'connections',
    level: context.level,
    prompt: 'Associe cada texto do Antigo Testamento à sua referência no Novo',
    pairs,
    rightOptions: shuffle(pairs.map((pair) => pair.right), context.random),
    feedback: {
      answer: pairs.map((pair) => `${pair.left} → ${pair.right}`).join(' · '),
      explanation: chosen.map((connection) => `${connectionKindLabels[connection.kind]}${connection.explicitness === 'interpretive' ? ' (interpretação)' : ''}: ${connection.note}`).join(' '),
      ref: chosen[0]?.newRef ?? 'mat',
    },
  }
}

const generators: Record<QuizKind, (context: QuizContext) => QuizQuestion | null> = {
  'multiple-choice': multipleChoice,
  'true-false': trueFalse,
  typing,
  'complete-verse': completeVerse,
  'identify-book': identifyBook,
  'identify-chapter': identifyChapter,
  'who-am-i': (context) => characterQuestion(context, 'who-am-i'),
  clues: (context) => characterQuestion(context, 'clues'),
  'secondary-characters': (context) => characterQuestion(context, 'secondary-characters'),
  'order-events': orderEvents,
  'order-books': orderBooks,
  kinship,
  'match-professions': matchProfessions,
  'match-prophecies': matchProphecies,
}

const minimumLevel: Partial<Record<QuizKind, Difficulty>> = { 'identify-book': 'advanced', 'identify-chapter': 'expert' }

const suitsLevel = (kind: QuizKind, level: Difficulty): boolean => difficultyOrder.indexOf(level) >= difficultyOrder.indexOf(minimumLevel[kind] ?? 'beginner')

export const generateQuestion = (context: QuizContext, kinds: QuizKind[]): QuizQuestion | null => {
  const suited = kinds.filter((kind) => suitsLevel(kind, context.level))
  const order = shuffle(suited.length > 0 ? suited : kinds, context.random)
  for (const kind of order) {
    const question = generators[kind](context)
    if (question !== null) return question
  }
  return null
}

export const generateQuiz = (context: QuizContext, kinds: QuizKind[], size: number): QuizQuestion[] => {
  const questions: QuizQuestion[] = []
  let attempts = 0
  while (questions.length < size && attempts < size * 6) {
    attempts += 1
    const question = generateQuestion(context, kinds)
    if (question !== null && !questions.some((existing) => existing.id === question.id)) questions.push(question)
  }
  return questions
}
