import { db } from '@/services/database/db'
import { checkAchievements } from '@/services/achievements/achievementService'
import { recordSessionCompleted, refreshStreak, awardXp } from '@/services/progress/reviewService'
import { setActivityDone } from '@/services/plans/planEngine'
import { xpRewards } from '@/services/progress/levels'
import type { Flashcard } from '@/types/content'
import type { SessionConfig } from '@/types/progress'
import type { AchievementDefinition } from '@/services/achievements/achievements'

export const completeSession = async (config: SessionConfig, completed: boolean, cards: Flashcard[]): Promise<AchievementDefinition[]> => {
  const now = Date.now()
  await db.sessions.delete('active')
  if (completed) await recordSessionCompleted(now)
  if (config.deckId !== undefined) await db.decks.update(config.deckId, { lastStudiedAt: now })
  if (completed && config.planActivity !== undefined) {
    const { planId, dayId, activityId } = config.planActivity
    const plan = await db.plans.get(planId)
    if (plan !== undefined) {
      const updated = setActivityDone(plan, dayId, activityId, true, now)
      await db.plans.put(updated)
      const day = updated.days.find((item) => item.id === dayId)
      const wasComplete = plan.days.find((item) => item.id === dayId)?.completedAt !== undefined
      if (day?.completedAt !== undefined && !wasComplete) await awardXp(xpRewards.planDay, now)
      if (updated.status === 'completed' && plan.status !== 'completed') await awardXp(xpRewards.planCompleted, now)
    }
  }
  await refreshStreak(now)
  return checkAchievements(cards, now)
}
