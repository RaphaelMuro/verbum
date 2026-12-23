import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { db } from '@/services/database/db'
import { deleteNote, noteTargetPath, saveNote, toggleNoteFavorite, validateNote } from '@/services/notes/notes'

describe('notes', () => {
  it('requires a title or body', () => {
    expect(validateNote({ kind: 'note', title: ' ', body: '', tags: [], category: '' })).not.toBeNull()
    expect(validateNote({ kind: 'note', title: '', body: 'Texto', tags: [], category: '' })).toBeNull()
  })

  it('saves, edits, favorites and deletes', async () => {
    const note = await saveNote({ kind: 'note', title: '', body: 'Primeira linha\nsegunda', tags: ['davi'], category: 'Aula', target: { type: 'character', id: 'davi', label: 'Davi' } })
    expect(note.title).toBe('Primeira linha')
    expect(note.target?.id).toBe('davi')
    const edited = await saveNote({ kind: 'note', title: 'Davi e Golias', body: 'Texto', tags: [], category: 'Aula', target: { type: 'free', id: '', label: '' } }, note)
    expect(edited.id).toBe(note.id)
    expect(edited.target).toBeUndefined()
    await toggleNoteFavorite(edited)
    expect((await db.notes.get(note.id))?.favorite).toBe(true)
    await deleteNote(note.id)
    expect(await db.notes.get(note.id)).toBeUndefined()
  })

  it('keeps journal mood only for journal entries', async () => {
    const entry = await saveNote({ kind: 'journal', title: 'Hoje', body: 'Aprendi', tags: [], category: '', journalMood: 'learning' })
    expect(entry.journalMood).toBe('learning')
    const note = await saveNote({ kind: 'note', title: 'X', body: '', tags: [], category: '', journalMood: 'learning' })
    expect(note.journalMood).toBeUndefined()
  })

  it('links targets back to their pages', () => {
    expect(noteTargetPath({ type: 'verse', id: 'jhn.3.16', label: '' })).toBe('/leitor/jhn/3?v=16')
    expect(noteTargetPath({ type: 'book', id: 'xyz', label: '' })).toBeNull()
    expect(noteTargetPath({ type: 'character', id: 'davi', label: '' })).toBe('/explorar/personagens/davi')
  })
})
