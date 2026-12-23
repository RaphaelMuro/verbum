import { levenshtein, normalizeText, tokenize } from '@/utils/text'

const stopwords = new Set([
  'a', 'o', 'as', 'os', 'de', 'do', 'da', 'dos', 'das', 'e', 'em', 'no', 'na', 'nos', 'nas', 'um', 'uma', 'que', 'quem', 'qual', 'quais',
  'era', 'foi', 'eram', 'foram', 'é', 'e', 'sobre', 'com', 'para', 'por', 'ao', 'aos', 'todos', 'todas', 'mostre', 'liste', 'me',
])

export const stem = (token: string): string => {
  if (token.length <= 3) return token
  const withoutPlural = token.length > 4 ? token.replace(/(oes|aes)$/, 'ao').replace(/(ais)$/, 'al').replace(/(eis)$/, 'el').replace(/(as|os|es|s)$/, '') : token
  return withoutPlural.length > 4 ? withoutPlural.replace(/[aoe]$/, '') : withoutPlural
}

export const significantTokens = (query: string): string[] => tokenize(query).filter((token) => !stopwords.has(token))

export const stemmedTokens = (value: string): string[] => tokenize(value).map(stem)

export const tokenMatches = (queryStem: string, candidates: string[]): 'exact' | 'prefix' | 'fuzzy' | null => {
  if (candidates.includes(queryStem)) return 'exact'
  if (candidates.some((candidate) => candidate.startsWith(queryStem) && queryStem.length >= 2)) return 'prefix'
  if (queryStem.length >= 5 && candidates.some((candidate) => Math.abs(candidate.length - queryStem.length) <= 1 && levenshtein(candidate, queryStem) <= 1)) return 'fuzzy'
  return null
}

export const nameScore = (query: string, name: string): number => {
  const normalizedQuery = normalizeText(query)
  const normalizedName = normalizeText(name)
  if (normalizedQuery === normalizedName) return 100
  if (normalizedName.startsWith(normalizedQuery)) return 80
  const nameTokens = normalizedName.split(' ')
  if (nameTokens.includes(normalizedQuery)) return 70
  if (normalizedQuery.length >= 4 && levenshtein(normalizedQuery, nameTokens[0] ?? '') <= (normalizedQuery.length > 6 ? 2 : 1)) return 50
  return 0
}

export const synonyms: Record<string, string[]> = {
  autoridade: ['governo', 'poder', 'submissao', 'autoridades'],
  sabedoria: ['sabio', 'prudencia', 'entendimento', 'discernimento'],
  fe: ['crer', 'confianca', 'creu'],
  amor: ['amar', 'caridade', 'amou'],
  perdao: ['perdoar', 'perdoou'],
  oracao: ['orar', 'orou', 'prece'],
  salvacao: ['salvar', 'salvo', 'redencao'],
  rei: ['reis', 'monarca', 'reinou'],
  rainha: ['rainhas'],
  profeta: ['profetas', 'profetisa', 'vidente'],
  apostolo: ['apostolos'],
  pescador: ['pesca', 'pescadores'],
  sacerdote: ['sacerdotes', 'levita'],
  mulher: ['mulheres', 'esposa'],
  esperanca: ['esperar'],
  medo: ['temor', 'coragem'],
  ansiedade: ['preocupacao', 'cuidado'],
}

export const expandToken = (token: string): string[] => {
  const direct = synonyms[token] ?? []
  const reverse = Object.entries(synonyms).filter(([, values]) => values.includes(token)).map(([key]) => key)
  return [...new Set([token, ...direct, ...reverse])]
}
