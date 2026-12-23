import type { CustomCard, Deck, Lesson, Note, ReviewState } from '@/types/progress'
import type { Flashcard } from '@/types/content'
import { formatRef } from '@/utils/references'
import { masteryLabels, masteryOf, retentionOf } from '@/services/scheduler/scheduler'
import { categoryLabels } from '@/services/content/cardFilter'

const escapeCsv = (value: string | number): string => {
  const text = String(value)
  return /[",\n;]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export const toCsv = (rows: Array<Array<string | number>>): string => `\uFEFF${rows.map((row) => row.map(escapeCsv).join(';')).join('\n')}`

export const progressCsv = (reviews: ReviewState[], cardById: Map<string, Flashcard>): string =>
  toCsv([
    ['Cartão', 'Pergunta', 'Resposta', 'Categoria', 'Referência', 'Status', 'Revisões', 'Acertos', 'Erros', 'Retenção', 'Intervalo (dias)', 'Última revisão', 'Próxima revisão'],
    ...reviews.map((review) => {
      const card = cardById.get(review.cardId)
      return [
        review.cardId,
        card?.front ?? '',
        card?.answer ?? '',
        categoryLabels[review.category],
        card === undefined ? '' : formatRef(card.ref),
        masteryLabels[masteryOf(review)],
        review.reps,
        review.correct,
        review.wrong,
        `${Math.round(retentionOf(review) * 100)}%`,
        review.interval,
        review.lastReviewed === 0 ? '' : new Date(review.lastReviewed).toLocaleString('pt-BR'),
        new Date(review.due).toLocaleString('pt-BR'),
      ]
    }),
  ])

export const notesMarkdown = (notes: Note[]): string =>
  notes
    .map((note) => {
      const header = `## ${note.title || 'Sem título'}`
      const meta = [
        `Data: ${new Date(note.updatedAt).toLocaleString('pt-BR')}`,
        note.category === '' ? null : `Categoria: ${note.category}`,
        note.target === undefined ? null : `Vinculada a: ${note.target.label}`,
        note.tags.length === 0 ? null : `Tags: ${note.tags.map((tag) => `#${tag}`).join(' ')}`,
      ].filter((line): line is string => line !== null)
      return `${header}\n\n${meta.join('  \n')}\n\n${note.body}`
    })
    .join('\n\n---\n\n')

export interface CardsExport {
  app: 'verbum'
  kind: 'cards'
  exportedAt: string
  decks: Deck[]
  customCards: CustomCard[]
}

export const cardsExport = (decks: Deck[], customCards: CustomCard[]): CardsExport => ({ app: 'verbum', kind: 'cards', exportedAt: new Date().toISOString(), decks, customCards })

export interface LessonsExport {
  app: 'verbum'
  kind: 'lessons'
  exportedAt: string
  lessons: Lesson[]
}

export const lessonsExport = (lessons: Lesson[]): LessonsExport => ({ app: 'verbum', kind: 'lessons', exportedAt: new Date().toISOString(), lessons })

export const notesExport = (notes: Note[]) => ({ app: 'verbum' as const, kind: 'notes' as const, exportedAt: new Date().toISOString(), notes })
