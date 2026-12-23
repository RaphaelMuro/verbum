import { useEffect } from 'react'
import { db, requestPersistentStorage } from '@/services/database/db'
import { refreshStreak } from '@/services/progress/reviewService'
import { rescheduleLateDays } from '@/services/plans/planEngine'
import { preloadCatalog } from '@/services/content/catalogLoader'
import { toDayKey } from '@/utils/date'
import { useToast } from '@/components/ui/Toast'

export const useStartupTasks = (): void => {
  const { notify } = useToast()
  useEffect(() => {
    let cancelled = false
    const run = async () => {
      try {
        const { usedFreeze, awardedFreezes } = await refreshStreak()
        if (!cancelled && usedFreeze) notify({ tone: 'info', title: 'Ofensiva protegida', description: 'Um congelamento cobriu o dia em que você não estudou.' })
        if (!cancelled && awardedFreezes > 0) notify({ tone: 'achievement', title: 'Congelamento conquistado', description: 'Sua constância rendeu uma proteção para a ofensiva.' })
        const today = toDayKey()
        const plans = await db.plans.where('status').equals('active').toArray()
        const updated = plans.map((plan) => rescheduleLateDays(plan, today, Date.now())).filter((plan, index) => plan !== plans[index])
        if (updated.length > 0) await db.plans.bulkPut(updated)
        await requestPersistentStorage()
      } catch (error) {
        if (!cancelled) notify({ tone: 'error', title: 'Armazenamento local indisponível', description: error instanceof Error ? error.message : undefined })
      }
    }
    void run()
    const idle = window.setTimeout(preloadCatalog, 1200)
    return () => {
      cancelled = true
      window.clearTimeout(idle)
    }
  }, [notify])
}
