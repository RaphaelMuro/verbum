import { describe, expect, it } from 'vitest'
import { buildCatalog } from '@/data/catalog'
import { detectIntent } from '@/services/search/intents'
import { buildContentIndex } from '@/services/search/searchIndex'
import { searchEntries } from '@/services/search/search'

const catalog = buildCatalog()
const index = buildContentIndex(catalog)

const labels = (query: string): string[] => detectIntent(catalog, query)?.items.map((item) => item.label) ?? []

describe('smart search', () => {
  it('answers family questions', () => {
    expect(labels('Quem era o pai de Samuel?')).toContain('Elcana')
  })

  it('lists kings of Israel and Judah', () => {
    expect(labels('Todos os reis de Israel')).toEqual(expect.arrayContaining(['Saul', 'Davi', 'Acabe', 'Jeroboão']))
    expect(labels('Todos os reis de Israel')).not.toContain('Josias')
    expect(labels('reis de Judá')).toContain('Josias')
  })

  it('finds prophets during a reign', () => {
    expect(labels('Profetas que viveram durante o reinado de Acabe')).toContain('Elias')
  })

  it('finds people by occupation', () => {
    expect(labels('Pessoas que eram pescadoras')).toEqual(expect.arrayContaining(['Pedro']))
  })

  it('lists women in the genealogy of Jesus', () => {
    expect(labels('Mulheres mencionadas na genealogia de Jesus')).toEqual(expect.arrayContaining(['Tamar', 'Raabe', 'Rute', 'Maria']))
  })

  it('finds characters connected to Paul', () => {
    expect(labels('Personagens que tiveram contato com Paulo').length).toBeGreaterThan(5)
  })

  it('finds passages by theme', () => {
    expect(detectIntent(catalog, 'Versículos sobre autoridade')?.items.map((item) => item.ref)).toContain('rom.13.1')
    expect(detectIntent(catalog, 'Passagens sobre sabedoria')?.items.map((item) => item.ref)).toContain('pro.1.7')
  })

  it('explains who a character was', () => {
    expect(detectIntent(catalog, 'Quem era Aitofel?')?.title).toBe('Aitofel')
  })

  it('opens references', () => {
    expect(detectIntent(catalog, 'João 3:16')?.items[0]?.path).toBe('/leitor/jhn/3?v=16')
  })

  it('ranks text results with accent and typo tolerance', () => {
    expect(searchEntries(index, 'genesis')[0]?.entry.title).toBe('Gênesis')
    expect(searchEntries(index, 'nabucodonozor')[0]?.entry.key).toBe('character:nabucodonosor')
    expect(searchEntries(index, 'davi')[0]?.entry.key).toBe('character:davi')
  })
})
