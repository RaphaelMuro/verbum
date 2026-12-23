import { normalizeText } from '@/utils/text'

export interface DiffSegment {
  text: string
  changed: boolean
}

const splitWords = (value: string): string[] => value.split(/(\s+)/).filter((part) => part.length > 0)

const isSpace = (value: string): boolean => /^\s+$/.test(value)

export const diffWords = (left: string, right: string): { left: DiffSegment[]; right: DiffSegment[] } => {
  const leftParts = splitWords(left)
  const rightParts = splitWords(right)
  const leftWords = leftParts.filter((part) => !isSpace(part)).map(normalizeText)
  const rightWords = rightParts.filter((part) => !isSpace(part)).map(normalizeText)
  const rows = leftWords.length + 1
  const columns = rightWords.length + 1
  const table = new Uint16Array(rows * columns)
  for (let i = leftWords.length - 1; i >= 0; i -= 1) {
    for (let j = rightWords.length - 1; j >= 0; j -= 1) {
      table[i * columns + j] = leftWords[i] === rightWords[j] ? (table[(i + 1) * columns + j + 1] ?? 0) + 1 : Math.max(table[(i + 1) * columns + j] ?? 0, table[i * columns + j + 1] ?? 0)
    }
  }
  const leftKeep = new Set<number>()
  const rightKeep = new Set<number>()
  let i = 0
  let j = 0
  while (i < leftWords.length && j < rightWords.length) {
    if (leftWords[i] === rightWords[j]) {
      leftKeep.add(i)
      rightKeep.add(j)
      i += 1
      j += 1
    } else if ((table[(i + 1) * columns + j] ?? 0) >= (table[i * columns + j + 1] ?? 0)) i += 1
    else j += 1
  }
  const toSegments = (parts: string[], keep: Set<number>): DiffSegment[] => {
    let wordIndex = 0
    return parts.map((part) => {
      if (isSpace(part)) return { text: part, changed: false }
      const segment = { text: part, changed: !keep.has(wordIndex) }
      wordIndex += 1
      return segment
    })
  }
  return { left: toSegments(leftParts, leftKeep), right: toSegments(rightParts, rightKeep) }
}

export const changedRatio = (segments: DiffSegment[]): number => {
  const words = segments.filter((segment) => !isSpace(segment.text))
  return words.length === 0 ? 0 : words.filter((segment) => segment.changed).length / words.length
}
