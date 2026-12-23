export type TranslationId = 'blivre' | 'alm1911' | 'kjv' | 'web'

export interface Translation {
  id: TranslationId
  name: string
  shortName: string
  language: 'pt' | 'en'
  license: string
  attribution: string
  url: string
}

export const translations: Translation[] = [
  {
    id: 'blivre',
    name: 'Bíblia Livre',
    shortName: 'BLIVRE',
    language: 'pt',
    license: 'Creative Commons Atribuição 3.0 Brasil (CC BY 3.0 BR)',
    attribution: 'Projeto Bíblia Livre. Texto com ajustes de formatação feitos pelo Verbum.',
    url: 'https://sites.google.com/site/biblialivre',
  },
  {
    id: 'alm1911',
    name: 'Almeida 1911 (grafia antiga)',
    shortName: 'ALMEIDA',
    language: 'pt',
    license: 'Texto em domínio público; módulo digital sob licença GPL',
    attribution: 'João Ferreira de Almeida, reimpressão de 1911. Digitalização distribuída pela CrossWire.',
    url: 'https://www.crosswire.org/sword/modules/ModInfo.jsp?modName=PorAlmeida1911',
  },
  {
    id: 'kjv',
    name: 'King James Version (1769)',
    shortName: 'KJV',
    language: 'en',
    license: 'Domínio público',
    attribution: 'King James Version, edição de 1769.',
    url: 'https://en.wikipedia.org/wiki/King_James_Version',
  },
  {
    id: 'web',
    name: 'World English Bible',
    shortName: 'WEB',
    language: 'en',
    license: 'Domínio público',
    attribution: 'World English Bible, distribuída pela eBible.org.',
    url: 'https://ebible.org/web/',
  },
]

export const translationById = new Map(translations.map((translation) => [translation.id, translation]))

export const defaultTranslation: TranslationId = 'blivre'
