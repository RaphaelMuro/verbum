import { describe, expect, it } from 'vitest'
import { notesMarkdown, toCsv } from '@/services/export/exporters'

describe('exporters', () => {
  it('escapes csv values', () => {
    expect(toCsv([['a;b', 'c"d', 'ok']])).toBe('\uFEFF"a;b";"c""d";ok')
  })

  it('renders notes as markdown', () => {
    const markdown = notesMarkdown([{ id: '1', kind: 'note', title: 'Rute', body: 'Lealdade', tags: ['fidelidade'], category: 'Personagens', favorite: false, createdAt: 0, updatedAt: 0 }])
    expect(markdown).toContain('## Rute')
    expect(markdown).toContain('#fidelidade')
  })
})
