import { describe, expect, it } from 'vitest'
import { changedRatio, diffWords } from '@/utils/wordDiff'

describe('diffWords', () => {
  it('marks only the differing words', () => {
    const result = diffWords('he gave his only begotten Son', 'he gave his one and only Son')
    expect(result.left.filter((segment) => segment.changed).map((segment) => segment.text)).toEqual(['begotten'])
    expect(result.right.filter((segment) => segment.changed).map((segment) => segment.text)).toEqual(['one', 'and'])
  })

  it('ignores case and punctuation and keeps spacing', () => {
    const result = diffWords('In the beginning,', 'in the Beginning')
    expect(result.left.every((segment) => !segment.changed)).toBe(true)
    expect(result.left.map((segment) => segment.text).join('')).toBe('In the beginning,')
    expect(changedRatio(result.right)).toBe(0)
  })
})
