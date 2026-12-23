import Dexie, { type EntityTable } from 'dexie'
import type {
  ContentReport,
  CustomCard,
  DailyActivity,
  Deck,
  Favorite,
  KeyValue,
  Lesson,
  Note,
  ReviewLog,
  ReviewState,
  SessionSnapshot,
  StudyPlan,
  TopicStat,
  UnlockedAchievement,
} from '@/types/progress'

export class VerbumDatabase extends Dexie {
  reviews!: EntityTable<ReviewState, 'cardId'>
  reviewLogs!: EntityTable<ReviewLog, 'id'>
  activity!: EntityTable<DailyActivity, 'day'>
  favorites!: EntityTable<Favorite, 'id'>
  notes!: EntityTable<Note, 'id'>
  decks!: EntityTable<Deck, 'id'>
  customCards!: EntityTable<CustomCard, 'id'>
  plans!: EntityTable<StudyPlan, 'id'>
  achievements!: EntityTable<UnlockedAchievement, 'id'>
  lessons!: EntityTable<Lesson, 'id'>
  sessions!: EntityTable<SessionSnapshot, 'id'>
  topics!: EntityTable<TopicStat, 'topic'>
  reports!: EntityTable<ContentReport, 'id'>
  kv!: EntityTable<KeyValue, 'key'>

  constructor(name = 'verbum') {
    super(name)
    this.version(1).stores({
      reviews: 'cardId, due, phase, category, lastReviewed, *books',
      reviewLogs: '++id, cardId, day, reviewedAt, category, mode',
      activity: 'day',
      favorites: 'id, type, targetId, createdAt',
      notes: 'id, kind, category, updatedAt, favorite, *tags, target.type, target.id',
      decks: 'id, updatedAt, favorite',
      customCards: 'id, category, updatedAt',
      plans: 'id, status, updatedAt',
      achievements: 'id, unlockedAt',
      lessons: 'id, updatedAt',
      sessions: 'id, updatedAt',
      topics: 'topic, updatedAt',
      reports: 'id, cardId, createdAt',
      kv: 'key',
    })
  }
}

export const db = new VerbumDatabase()

export const dataTables = [
  'reviews',
  'reviewLogs',
  'activity',
  'favorites',
  'notes',
  'decks',
  'customCards',
  'plans',
  'achievements',
  'lessons',
  'sessions',
  'topics',
  'reports',
  'kv',
] as const

export type DataTableName = (typeof dataTables)[number]

export class StorageError extends Error {
  readonly original: unknown

  constructor(message: string, original?: unknown) {
    super(message)
    this.name = 'StorageError'
    this.original = original
  }
}

export const describeStorageError = (error: unknown): string => {
  if (error instanceof Dexie.QuotaExceededError) return 'O armazenamento do navegador está cheio. Libere espaço ou exporte um backup.'
  if (error instanceof Dexie.DatabaseClosedError) return 'O banco local foi fechado. Recarregue a página.'
  if (error instanceof Dexie.OpenFailedError) return 'Não foi possível abrir o armazenamento local. Verifique se o navegador permite IndexedDB.'
  if (error instanceof StorageError) return error.message
  if (error instanceof Error) return error.message
  return 'Erro desconhecido no armazenamento local.'
}

export const readValue = async <T>(key: string, fallback: T): Promise<T> => {
  const entry = await db.kv.get(key)
  return entry === undefined ? fallback : (entry.value as T)
}

export const writeValue = async <T>(key: string, value: T): Promise<void> => {
  await db.kv.put({ key, value })
}

export const requestPersistentStorage = async (): Promise<boolean> => {
  if (typeof navigator === 'undefined' || navigator.storage?.persist === undefined) return false
  try {
    if (await navigator.storage.persisted()) return true
    return await navigator.storage.persist()
  } catch {
    return false
  }
}
