export const normalizeText = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

export const tokenize = (value: string): string[] => normalizeText(value).split(' ').filter((token) => token.length > 0)

export const levenshtein = (a: string, b: string): number => {
  if (a === b) return 0
  if (a.length === 0) return b.length
  if (b.length === 0) return a.length
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index)
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i]
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      current[j] = Math.min((current[j - 1] ?? 0) + 1, (previous[j] ?? 0) + 1, (previous[j - 1] ?? 0) + cost)
    }
    previous = current
  }
  return previous[b.length] ?? 0
}

const stopWords = new Set(['o', 'a', 'os', 'as', 'um', 'uma', 'de', 'do', 'da', 'dos', 'das', 'e', 'em', 'no', 'na', 'nos', 'nas', 'que', 'por', 'para', 'com'])

export const isTypedAnswerCorrect = (typed: string, expected: string): boolean => {
  const answer = normalizeText(typed)
  const target = normalizeText(expected)
  if (answer.length === 0) return false
  if (answer === target) return true
  const primary = normalizeText(expected.split(/[,(;]/)[0] ?? expected)
  const candidates = [target, primary]
  return candidates.some((candidate) => {
    if (candidate.length === 0) return false
    const tolerance = candidate.length <= 4 ? 0 : candidate.length <= 8 ? 1 : 2
    if (levenshtein(answer, candidate) <= tolerance) return true
    const significant = candidate.split(' ').filter((word) => !stopWords.has(word))
    const typedWords = new Set(answer.split(' '))
    return significant.length > 0 && significant.length <= 3 && significant.every((word) => typedWords.has(word))
  })
}

export const pluralize = (count: number, singular: string, plural: string): string => `${count} ${count === 1 ? singular : plural}`

export const formatNumber = (value: number): string => new Intl.NumberFormat('pt-BR').format(value)

export const formatPercent = (value: number): string => `${Math.round(value * 100)}%`

export const createId = (prefix: string): string => {
  const random = typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`
  return `${prefix}_${random}`
}

export const shortName = (name: string): string => (name.split(/[,(]/)[0] ?? name).trim()
