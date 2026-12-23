import 'fake-indexeddb/auto'
import { afterEach, describe, expect, it } from 'vitest'
import { BackupValidationError, clearAllData, createBackup, parseBackup, restoreBackup } from '@/services/backup/backup'
import { VerbumDatabase } from '@/services/database/db'

let counter = 0
const databases: VerbumDatabase[] = []
const freshDatabase = (): VerbumDatabase => {
  counter += 1
  const database = new VerbumDatabase(`verbum-test-${counter}`)
  databases.push(database)
  return database
}

afterEach(async () => {
  await Promise.all(databases.map((database) => database.delete()))
  databases.length = 0
})

describe('backup', () => {
  it('round-trips data between devices', async () => {
    const source = freshDatabase()
    await source.notes.put({ id: 'n1', kind: 'note', title: 'Rute', body: 'Lealdade', tags: ['rute'], category: 'Personagens', favorite: false, createdAt: 1, updatedAt: 1 })
    await source.activity.put({ day: '2026-01-01', cards: 5, correct: 4, wrong: 1, timeMs: 1000, xp: 40, quizQuestions: 0, sessions: 1, goalReached: false })
    await source.reviewLogs.add({ cardId: 'c1', grade: 'good', correct: true, reviewedAt: 10, day: '2026-01-01', elapsedMs: 1, mode: 'flashcard', category: 'books', books: ['gen'], difficulty: 'beginner', intervalBefore: 0, intervalAfter: 1 })
    const file = JSON.stringify(await createBackup(source))
    const target = freshDatabase()
    await restoreBackup(parseBackup(file), 'replace', target)
    expect(await target.notes.get('n1')).toMatchObject({ title: 'Rute' })
    expect(await target.activity.count()).toBe(1)
    expect(await target.reviewLogs.count()).toBe(1)
  })

  it('merges without duplicating review logs', async () => {
    const database = freshDatabase()
    await database.reviewLogs.add({ cardId: 'c1', grade: 'good', correct: true, reviewedAt: 10, day: '2026-01-01', elapsedMs: 1, mode: 'flashcard', category: 'books', books: ['gen'], difficulty: 'beginner', intervalBefore: 0, intervalAfter: 1 })
    const backup = await createBackup(database)
    await restoreBackup(backup, 'merge', database)
    expect(await database.reviewLogs.count()).toBe(1)
  })

  it('rejects invalid files', () => {
    expect(() => parseBackup('nada')).toThrow(BackupValidationError)
    expect(() => parseBackup(JSON.stringify({ app: 'outro' }))).toThrow(BackupValidationError)
    expect(() => parseBackup(JSON.stringify({ app: 'verbum', format: 99, tables: {} }))).toThrow(BackupValidationError)
    expect(() => parseBackup(JSON.stringify({ app: 'verbum', format: 1, tables: { notes: [{ title: 'sem id' }] } }))).toThrow(BackupValidationError)
  })

  it('clears every table', async () => {
    const database = freshDatabase()
    await database.kv.put({ key: 'settings', value: {} })
    await clearAllData(database)
    expect(await database.kv.count()).toBe(0)
  })
})
