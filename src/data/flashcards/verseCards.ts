import type { Difficulty, Flashcard } from '@/types/content'
import { keyVerses, keyVerseText, translationLabel } from '@/data/passages/index'
import { makeCard } from '@/data/flashcards/helpers'
import { formatRef, getBook, parseRef } from '@/utils/references'

const harder = (difficulty: Difficulty): Difficulty => {
  const scale: Difficulty[] = ['beginner', 'intermediate', 'advanced', 'expert']
  return scale[Math.min(scale.indexOf(difficulty) + 1, scale.length - 1)] ?? 'expert'
}

const stripSuperscription = (text: string): string => text.replace(/^[^:]{3,80}:\s(?=\p{Lu})/u, (match) => (/salmo|cântico|nun|bete|para o regente/i.test(match) ? '' : match))

const excerpt = (text: string, max = 140): string => {
  const clean = stripSuperscription(text)
  if (clean.length <= max) return clean
  const cut = clean.slice(0, max)
  return `${cut.slice(0, cut.lastIndexOf(' '))}…`
}

const escapeRegex = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

export const buildVerseCards = (): Flashcard[] =>
  keyVerses.flatMap((verse) => {
    const text = keyVerseText(verse.ref)
    if (!text) return []
    const label = formatRef(verse.ref)
    const book = getBook(parseRef(verse.ref).book)
    const tags = [label, verse.theme, book.name]
    const entity = { type: 'theme' as const, id: verse.theme }
    const base = { ref: verse.ref, category: 'verses' as const, tags, entity }
    const clean = stripSuperscription(text)
    const cloze = clean.replace(new RegExp(`(^|[^\\p{L}])${escapeRegex(verse.cloze)}(?=[^\\p{L}]|$)`, 'u'), '$1_____')
    const cards: Flashcard[] = [
      makeCard({ ...base, id: `verse-text-${verse.ref}`, front: `O que está escrito em ${label}?`, answer: clean, detail: `Texto: ${translationLabel}.`, subcategory: 'referencia-para-texto', difficulty: verse.difficulty, pool: 'free' }),
      makeCard({ ...base, id: `verse-ref-${verse.ref}`, front: `Onde está escrito: “${excerpt(text)}”?`, answer: label, detail: `Texto: ${translationLabel}.`, subcategory: 'texto-para-referencia', difficulty: harder(verse.difficulty), pool: 'reference' }),
      makeCard({ ...base, id: `verse-book-${verse.ref}`, front: `Em qual livro da Bíblia está o texto: “${excerpt(text, 110)}”?`, answer: book.name, detail: label, subcategory: 'identifique-o-livro', difficulty: verse.difficulty, pool: 'book' }),
    ]
    if (cloze !== clean) {
      cards.push(makeCard({ ...base, id: `verse-cloze-${verse.ref}`, front: `Complete o versículo: “${cloze}”`, answer: verse.cloze, detail: `${label} — ${translationLabel}.`, subcategory: 'complete-o-versiculo', difficulty: verse.difficulty, pool: 'free' }))
    }
    const speakerKey = (verse.speaker ?? '').split(/[ ,]/)[0] ?? ''
    if (verse.speaker && !clean.includes(speakerKey)) {
      cards.push(makeCard({ ...base, id: `verse-speaker-${verse.ref}`, front: `Quem disse ou escreveu: “${excerpt(text, 120)}”?`, answer: verse.speaker, detail: label, subcategory: 'quem-falou', difficulty: harder(verse.difficulty), pool: 'free' }))
    }
    if (verse.audience) {
      cards.push(makeCard({ ...base, id: `verse-audience-${verse.ref}`, front: `A quem foram dirigidas as palavras de ${label}?`, answer: verse.audience, subcategory: 'destinatario', difficulty: harder(verse.difficulty), pool: 'free' }))
    }
    if (verse.context) {
      cards.push(makeCard({ ...base, id: `verse-context-${verse.ref}`, front: `Em qual contexto aparece ${label}?`, answer: verse.context, category: 'context', subcategory: 'versiculos', difficulty: harder(verse.difficulty), pool: 'free' }))
    }
    return cards
  })
