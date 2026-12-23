import { describe, expect, it } from 'vitest'
import { buildCatalog } from '@/data/catalog'
import { planTemplates } from '@/data/plans/templates'
import { blueprintFromCustom, blueprintFromTemplate, createPlanFromBlueprint } from '@/services/plans/planFactory'
import { filterCards, emptyFilter } from '@/services/content/cardFilter'

const catalog = buildCatalog()

describe('plan factory', () => {
  it('never creates card activities without matching cards', () => {
    for (const template of planTemplates) {
      const plan = createPlanFromBlueprint(blueprintFromTemplate(template, { startDate: '2026-03-01', weekdays: [] }), catalog.cards, template.id, 0)
      expect(plan.days.length).toBeGreaterThan(0)
      for (const day of plan.days) {
        expect(day.activities.length).toBeGreaterThan(0)
        for (const activity of day.activities) {
          if (activity.kind === 'new-cards' && activity.filter !== undefined) expect(filterCards(catalog.cards, activity.filter).length).toBeGreaterThan(0)
        }
      }
    }
  })

  it('drops card activities when the filter matches nothing', () => {
    const blueprint = blueprintFromCustom({ name: 'Teste', goal: '', chapters: [{ book: 'oba', chapter: 1 }], filter: { ...emptyFilter(), cardIds: ['inexistente'] }, days: 1, cardsPerDay: 5, minutesPerDay: 10, includeQuiz: true, startDate: '2026-03-01', weekdays: [] })
    const plan = createPlanFromBlueprint(blueprint, catalog.cards, 'p', 0)
    expect(plan.days[0]?.activities.map((activity) => activity.kind)).toEqual(['read'])
  })
})
