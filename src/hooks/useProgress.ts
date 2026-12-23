import { useCallback, useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/services/database/db'
import { isQualifyingDay, STREAK_KEY } from '@/services/progress/reviewService'
import { computeStreak, emptyStreakState, type StreakSummary } from '@/services/streak/streak'
import { levelForXp, type LevelProgress } from '@/services/progress/levels'
import type { DailyActivity, Favorite, FavoriteType, ReviewState, StreakState } from '@/types/progress'
import { toDayKey } from '@/utils/date'

export const useActivity = (): DailyActivity[] | undefined => useLiveQuery(() => db.activity.toArray(), [])

export const useReviewMap = (): Map<string, ReviewState> | undefined => {
  const reviews = useLiveQuery(() => db.reviews.toArray(), [])
  return useMemo(() => (reviews === undefined ? undefined : new Map(reviews.map((review) => [review.cardId, review]))), [reviews])
}

export interface StreakInfo extends StreakSummary {
  freezes: number
  frozenDays: string[]
}

export const useStreak = (): StreakInfo | undefined => {
  const activity = useActivity()
  const state = useLiveQuery(async () => ((await db.kv.get(STREAK_KEY))?.value as StreakState | undefined) ?? emptyStreakState, [])
  return useMemo(() => {
    if (activity === undefined || state === undefined) return undefined
    const summary = computeStreak(activity.filter(isQualifyingDay).map((entry) => entry.day), state.frozenDays, toDayKey())
    return { ...summary, freezes: state.freezes, frozenDays: state.frozenDays }
  }, [activity, state])
}

export const useLevel = (): (LevelProgress & { xp: number }) | undefined => {
  const activity = useActivity()
  return useMemo(() => {
    if (activity === undefined) return undefined
    const xp = activity.reduce((total, entry) => total + entry.xp, 0)
    return { ...levelForXp(xp), xp }
  }, [activity])
}

export const useToday = (): DailyActivity | undefined => {
  const day = toDayKey()
  return useLiveQuery(async () => (await db.activity.get(day)) ?? null, [day]) ?? undefined
}

export const favoriteId = (type: FavoriteType, targetId: string): string => `${type}:${targetId}`

export const useFavorites = (type?: FavoriteType): Favorite[] | undefined =>
  useLiveQuery(() => (type === undefined ? db.favorites.orderBy('createdAt').reverse().toArray() : db.favorites.where('type').equals(type).toArray()), [type])

export const useFavoriteToggle = (type: FavoriteType, targetId: string, label: string): { isFavorite: boolean; toggle: () => Promise<boolean> } => {
  const id = favoriteId(type, targetId)
  const existing = useLiveQuery(() => db.favorites.get(id), [id])
  const toggle = useCallback(async () => {
    const current = await db.favorites.get(id)
    if (current !== undefined) {
      await db.favorites.delete(id)
      return false
    }
    await db.favorites.put({ id, type, targetId, label, createdAt: Date.now() })
    return true
  }, [id, type, targetId, label])
  return { isFavorite: existing !== undefined, toggle }
}

export const useFavoriteCardIds = (): Set<string> => {
  const favorites = useLiveQuery(() => db.favorites.where('type').equals('card').toArray(), [], [])
  return useMemo(() => new Set(favorites.map((favorite) => favorite.targetId)), [favorites])
}
