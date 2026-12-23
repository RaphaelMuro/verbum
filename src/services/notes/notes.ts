import { db } from '@/services/database/db'
import { createId } from '@/utils/text'
import { isBookId, parseRef } from '@/utils/references'
import { paths } from '@/routes/paths'
import type { JournalMood, Note, NoteKind, NoteTarget } from '@/types/progress'

export const noteCategories = ['Estudo pessoal', 'Aula', 'Pregação', 'Dúvida', 'Pesquisa', 'Devocional'] as const

export const journalMoodLabels: Record<JournalMood, string> = {
  reflection: 'Reflexão',
  learning: 'Aprendizado',
  question: 'Dúvida',
  insight: 'Insight',
}

export const noteTargetLabels: Record<NoteTarget['type'], string> = {
  book: 'Livro',
  chapter: 'Capítulo',
  verse: 'Versículo',
  character: 'Personagem',
  card: 'Cartão',
  lesson: 'Estudo',
  theme: 'Tema',
  place: 'Lugar',
  event: 'Acontecimento',
  free: 'Livre',
}

export interface NoteDraft {
  kind: NoteKind
  title: string
  body: string
  tags: string[]
  category: string
  journalMood?: JournalMood
  target?: NoteTarget
}

export const validateNote = (draft: NoteDraft): string | null => {
  if (draft.title.trim().length === 0 && draft.body.trim().length === 0) return 'Escreva um título ou um texto.'
  return null
}

export const saveNote = async (draft: NoteDraft, existing?: Note): Promise<Note> => {
  const now = Date.now()
  const title = draft.title.trim().length > 0 ? draft.title.trim() : draft.body.trim().split('\n')[0]?.slice(0, 80) ?? 'Sem título'
  const note: Note = {
    id: existing?.id ?? createId(draft.kind === 'journal' ? 'journal' : 'note'),
    kind: draft.kind,
    title,
    body: draft.body.trim(),
    tags: draft.tags,
    category: draft.category,
    favorite: existing?.favorite ?? false,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  }
  if (draft.journalMood !== undefined && draft.kind === 'journal') note.journalMood = draft.journalMood
  if (draft.target !== undefined && draft.target.type !== 'free') note.target = draft.target
  await db.notes.put(note)
  return note
}

export const toggleNoteFavorite = async (note: Note): Promise<void> => {
  await db.notes.update(note.id, { favorite: !note.favorite })
}

export const deleteNote = async (id: string): Promise<void> => {
  await db.notes.delete(id)
}

export const noteTargetPath = (target: NoteTarget): string | null => {
  switch (target.type) {
    case 'book':
      return isBookId(target.id) ? paths.book(target.id) : null
    case 'chapter':
    case 'verse': {
      try {
        const parsed = parseRef(target.id)
        return parsed.chapter === undefined ? paths.book(parsed.book) : paths.reader(parsed.book, parsed.chapter, parsed.verse)
      } catch {
        return null
      }
    }
    case 'character':
      return paths.character(target.id)
    case 'card':
      return paths.card(target.id)
    case 'lesson':
      return paths.lesson(target.id)
    case 'theme':
      return paths.theme(target.id)
    case 'place':
      return paths.place(target.id)
    case 'event':
      return paths.event(target.id)
    case 'free':
      return null
  }
}
