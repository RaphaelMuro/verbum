import { describe, expect, it } from 'vitest'
import { buildCatalog } from '@/data/catalog'
import { buildLessonDraft, lessonDurations, timeDistribution } from '@/services/lessons/lessonBuilder'

const catalog = buildCatalog()

describe('lesson builder', () => {
  it('distributes the whole lesson time', () => {
    lessonDurations.forEach((duration) => {
      expect(timeDistribution(duration).reduce((total, slot) => total + slot.minutes, 0)).toBe(duration)
    })
  })

  it('prefills only from registered content', () => {
    const lesson = buildLessonDraft(catalog, { type: 'character', id: 'davi' }, 45, 'l1', 0)
    expect(lesson.title).toContain('Davi')
    expect(lesson.summary).toBe(catalog.characterById.get('davi')?.summary)
    expect(lesson.spiritualInsights).toBe('')
    expect(lesson.practicalApplications).toBe('')
  })

  it('builds drafts for books, themes and passages', () => {
    expect(buildLessonDraft(catalog, { type: 'book', id: 'rut' }, 30, 'l2', 0).summary.length).toBeGreaterThan(0)
    expect(buildLessonDraft(catalog, { type: 'theme', id: 'fe' }, 50, 'l3', 0).keyVerses.length).toBeGreaterThan(0)
    expect(buildLessonDraft(catalog, { type: 'passage', id: 'gen.12.1-3' }, 60, 'l4', 0).baseText).toBe('gen.12.1-3')
  })
})
