import { db } from '@/services/database/db'
import { achievementDefinitions, evaluateAchievements, type AchievementContext, type AchievementDefinition } from '@/services/achievements/achievements'
import { isQualifyingDay, loadStreakState } from '@/services/progress/reviewService'
import { computeStreak } from '@/services/streak/streak'
import type { Flashcard } from '@/types/content'
import { toDayKey } from '@/utils/date'

export const buildAchievementContext = async (cards: Flashcard[]): Promise<AchievementContext> => {
  const [reviews, logs, activity, plans, notes, lessons, streakState, topics] = await Promise.all([
    db.reviews.toArray(),
    db.reviewLogs.toArray(),
    db.activity.toArray(),
    db.plans.where('status').equals('completed').count(),
    db.notes.count(),
    db.lessons.count(),
    loadStreakState(),
    db.topics.toArray(),
  ])
  const streak = computeStreak(activity.filter(isQualifyingDay).map((entry) => entry.day), streakState.frozenDays, toDayKey())
  return {
    cards,
    reviews: new Map(reviews.map((review) => [review.cardId, review])),
    logs,
    sessions: activity.reduce((total, entry) => total + entry.sessions, 0),
    bestStreak: streak.best,
    goalDays: activity.filter((entry) => entry.goalReached).length,
    quizCorrect: topics.reduce((total, topic) => total + topic.correct, 0),
    completedPlans: plans,
    notes,
    lessons,
  }
}

export const checkAchievements = async (cards: Flashcard[], now = Date.now()): Promise<AchievementDefinition[]> => {
  const context = await buildAchievementContext(cards)
  const unlocked = new Set((await db.achievements.toArray()).map((entry) => entry.id))
  const fresh = evaluateAchievements(context, unlocked)
  if (fresh.length > 0) await db.achievements.bulkPut(fresh.map((definition) => ({ id: definition.id, unlockedAt: now })))
  return fresh
}

export const achievementById = new Map(achievementDefinitions.map((definition) => [definition.id, definition]))
