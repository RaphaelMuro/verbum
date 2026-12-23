import { normalizeText } from '@/utils/text'

const families: Array<[string, RegExp]> = [
  ['pastoreio', /ovelh|rebanho|gado|pastor|pastora|apascent|cabra|boieiro|bois/],
  ['lavoura', /lavrador|cultiv|vinha|cevada|respig|campo/],
  ['pesca', /pesc/],
  ['realeza', /\brei\b|rainha|tetrarca/],
  ['sacerdocio', /sacerdote|levita/],
  ['profecia', /profet|vidente|atalaia/],
  ['juizes', /\bjuiz|juiza/],
  ['militar', /exercito|comandante|capitao|centuriao|guarda|soldado|flecheiro|cacador/],
  ['escrita', /escrib|escrevente/],
  ['governo', /governador|mordomo|superintendente|tesoureiro|encarregado|copeiro|conselheiro|membro do conselho/],
  ['impostos', /imposto/],
  ['servico', /\bserv|serva\b/],
  ['oficio', /artes|artifice|ourives|latoeiro|curtidor|carpinteiro|tenda|purpura/],
  ['religiosos', /fariseu|doutor da lei|sinagoga/],
]

export const occupationFamily = (label: string): string => {
  const key = normalizeText(label)
  return families.find(([, pattern]) => pattern.test(key))?.[0] ?? key
}
