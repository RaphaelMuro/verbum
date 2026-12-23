import { db, dataTables, type DataTableName, VerbumDatabase } from '@/services/database/db'

export const BACKUP_FORMAT = 1

export interface BackupFile {
  app: 'verbum'
  format: number
  exportedAt: string
  tables: Partial<Record<DataTableName, unknown[]>>
}

export interface BackupSummary {
  exportedAt: string
  counts: Partial<Record<DataTableName, number>>
}

const primaryKeys: Record<DataTableName, string | null> = {
  reviews: 'cardId',
  reviewLogs: null,
  activity: 'day',
  favorites: 'id',
  notes: 'id',
  decks: 'id',
  customCards: 'id',
  plans: 'id',
  achievements: 'id',
  lessons: 'id',
  sessions: 'id',
  topics: 'topic',
  reports: 'id',
  kv: 'key',
}

export class BackupValidationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'BackupValidationError'
  }
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

export const createBackup = async (database: VerbumDatabase = db, now = new Date()): Promise<BackupFile> => {
  const entries = await Promise.all(dataTables.map(async (name) => [name, await database.table(name).toArray()] as const))
  return { app: 'verbum', format: BACKUP_FORMAT, exportedAt: now.toISOString(), tables: Object.fromEntries(entries) }
}

export const parseBackup = (raw: string): BackupFile => {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new BackupValidationError('O arquivo não é um JSON válido.')
  }
  if (!isRecord(parsed) || parsed.app !== 'verbum') throw new BackupValidationError('Este arquivo não é um backup do Verbum.')
  if (typeof parsed.format !== 'number' || parsed.format > BACKUP_FORMAT) throw new BackupValidationError('Este backup foi criado por uma versão mais nova do Verbum.')
  if (!isRecord(parsed.tables)) throw new BackupValidationError('O backup não contém dados.')
  const tables: Partial<Record<DataTableName, unknown[]>> = {}
  for (const name of dataTables) {
    const rows = parsed.tables[name]
    if (rows === undefined) continue
    if (!Array.isArray(rows)) throw new BackupValidationError(`A tabela "${name}" está corrompida.`)
    const key = primaryKeys[name]
    rows.forEach((row, index) => {
      if (!isRecord(row)) throw new BackupValidationError(`Registro ${index + 1} da tabela "${name}" é inválido.`)
      if (key !== null && (typeof row[key] !== 'string' || row[key] === '')) throw new BackupValidationError(`Registro ${index + 1} da tabela "${name}" não possui identificador.`)
    })
    tables[name] = rows
  }
  return { app: 'verbum', format: parsed.format, exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : '', tables }
}

export const summarizeBackup = (backup: BackupFile): BackupSummary => ({
  exportedAt: backup.exportedAt,
  counts: Object.fromEntries(Object.entries(backup.tables).map(([name, rows]) => [name, rows.length])),
})

export type RestoreMode = 'replace' | 'merge'

export const restoreBackup = async (backup: BackupFile, mode: RestoreMode, database: VerbumDatabase = db): Promise<void> => {
  await database.transaction('rw', dataTables.map((name) => database.table(name)), async () => {
    for (const name of dataTables) {
      const table = database.table(name)
      const rows = backup.tables[name]
      if (mode === 'replace') await table.clear()
      if (rows === undefined || rows.length === 0) continue
      if (name === 'reviewLogs' && mode === 'merge') {
        const existing = new Set((await table.toArray()).map((row: { cardId: string; reviewedAt: number }) => `${row.cardId}:${row.reviewedAt}`))
        const fresh = (rows as Array<{ cardId: string; reviewedAt: number; id?: number }>).filter((row) => !existing.has(`${row.cardId}:${row.reviewedAt}`)).map(({ id: _id, ...rest }) => rest)
        await table.bulkAdd(fresh)
        continue
      }
      await table.bulkPut(rows)
    }
  })
}

export const clearAllData = async (database: VerbumDatabase = db): Promise<void> => {
  await database.transaction('rw', dataTables.map((name) => database.table(name)), async () => {
    for (const name of dataTables) await database.table(name).clear()
  })
}

export const backupFileName = (now = new Date()): string => `verbum-backup-${now.toISOString().slice(0, 10)}.json`
