import type { RefString, SourceKind } from '@/types/content'

export interface GenealogyTree {
  id: string
  title: string
  description: string
  rootId: string
  ref: RefString
  depth: number
}

export interface LineageEntry {
  name: string
  characterId?: string
  ref: RefString
  female?: boolean
  note?: string
}

export interface LineageNote {
  text: string
  ref?: RefString
  kind: SourceKind
}

export interface Lineage {
  id: string
  title: string
  description: string
  ref: RefString
  entries: LineageEntry[]
  notes: LineageNote[]
}

export const genealogyTrees: GenealogyTree[] = [
  { id: 'adao', title: 'Descendência de Adão', description: 'De Adão e Eva até os filhos de Noé, pelas linhagens registradas.', rootId: 'adao', ref: 'gen.5.1-32', depth: 12 },
  { id: 'noe', title: 'Família de Noé', description: 'Noé e seus filhos Sem, Cam e Jafé, de quem se espalharam as nações.', rootId: 'noe', ref: 'gen.10.1', depth: 4 },
  { id: 'abraao', title: 'Família de Abraão', description: 'Abraão, Sara, Agar e a linhagem da promessa.', rootId: 'abraao', ref: 'gen.25.19', depth: 4 },
  { id: 'isaque', title: 'Família de Isaque', description: 'Isaque e Rebeca, pais de Esaú e Jacó.', rootId: 'isaque', ref: 'gen.25.21-26', depth: 3 },
  { id: 'jaco', title: 'Jacó e as doze tribos', description: 'Os filhos de Jacó, que deram nome às tribos de Israel.', rootId: 'jaco', ref: 'gen.35.22-26', depth: 3 },
  { id: 'davi', title: 'Família de Davi', description: 'De Jessé a Davi e seus descendentes no trono.', rootId: 'jesse', ref: 'rut.4.22', depth: 5 },
  { id: 'arao', title: 'Linhagem sacerdotal de Arão', description: 'Arão e seus filhos, consagrados ao sacerdócio.', rootId: 'anrao', ref: 'exo.6.20-23', depth: 4 },
  { id: 'eli', title: 'Casa de Eli', description: 'O sacerdote Eli, seus filhos Hofni e Fineias e o neto Icabode.', rootId: 'eli', ref: '1sa.4.19-21', depth: 3 },
]

export const lineages: Lineage[] = [
  {
    id: 'jesus-mateus',
    title: 'Genealogia de Jesus segundo Mateus',
    description: 'A linhagem de Abraão a Jesus, organizada em três grupos de catorze gerações.',
    ref: 'mat.1.1-17',
    entries: [
      { name: 'Abraão', characterId: 'abraao', ref: 'mat.1.2' },
      { name: 'Isaque', characterId: 'isaque', ref: 'mat.1.2' },
      { name: 'Jacó', characterId: 'jaco', ref: 'mat.1.2' },
      { name: 'Judá', characterId: 'juda', ref: 'mat.1.2' },
      { name: 'Tamar', ref: 'mat.1.3', female: true, note: 'Mãe de Perez e Zerá' },
      { name: 'Perez', ref: 'mat.1.3' },
      { name: 'Esrom', ref: 'mat.1.3' },
      { name: 'Arão (Rão)', ref: 'mat.1.3', note: 'Não é o irmão de Moisés' },
      { name: 'Aminadabe', ref: 'mat.1.4' },
      { name: 'Naassom', ref: 'mat.1.4' },
      { name: 'Salmom', ref: 'mat.1.4' },
      { name: 'Raabe', characterId: 'raabe', ref: 'mat.1.5', female: true, note: 'Mãe de Boaz' },
      { name: 'Boaz', characterId: 'boaz', ref: 'mat.1.5' },
      { name: 'Rute', characterId: 'rute', ref: 'mat.1.5', female: true, note: 'Mãe de Obede' },
      { name: 'Obede', characterId: 'obede', ref: 'mat.1.5' },
      { name: 'Jessé', characterId: 'jesse', ref: 'mat.1.5' },
      { name: 'Davi', characterId: 'davi', ref: 'mat.1.6' },
      { name: 'A que fora mulher de Urias', characterId: 'bate-seba', ref: 'mat.1.6', female: true, note: 'Mateus não escreve o nome; 2 Samuel 11:3 a identifica como Bate-Seba' },
      { name: 'Salomão', characterId: 'salomao', ref: 'mat.1.6' },
      { name: 'Roboão', characterId: 'roboao', ref: 'mat.1.7' },
      { name: 'Abias', ref: 'mat.1.7' },
      { name: 'Asa', ref: 'mat.1.7' },
      { name: 'Josafá', characterId: 'josafa', ref: 'mat.1.8' },
      { name: 'Jorão', ref: 'mat.1.8' },
      { name: 'Uzias', characterId: 'uzias', ref: 'mat.1.8' },
      { name: 'Jotão', ref: 'mat.1.9' },
      { name: 'Acaz', characterId: 'acaz', ref: 'mat.1.9' },
      { name: 'Ezequias', characterId: 'ezequias', ref: 'mat.1.9' },
      { name: 'Manassés', characterId: 'manasses-rei', ref: 'mat.1.10' },
      { name: 'Amom', ref: 'mat.1.10' },
      { name: 'Josias', characterId: 'josias', ref: 'mat.1.10' },
      { name: 'Jeconias', ref: 'mat.1.11' },
      { name: 'Salatiel', ref: 'mat.1.12' },
      { name: 'Zorobabel', characterId: 'zorobabel', ref: 'mat.1.12' },
      { name: 'Abiúde', ref: 'mat.1.13' },
      { name: 'Eliaquim', ref: 'mat.1.13' },
      { name: 'Azor', ref: 'mat.1.13' },
      { name: 'Sadoque', ref: 'mat.1.14' },
      { name: 'Aquim', ref: 'mat.1.14' },
      { name: 'Eliúde', ref: 'mat.1.14' },
      { name: 'Eleazar', ref: 'mat.1.15' },
      { name: 'Matã', ref: 'mat.1.15' },
      { name: 'Jacó', ref: 'mat.1.15', note: 'Pai de José' },
      { name: 'José, marido de Maria', characterId: 'jose-de-nazare', ref: 'mat.1.16' },
      { name: 'Maria', characterId: 'maria-mae-de-jesus', ref: 'mat.1.16', female: true, note: 'Da qual nasceu Jesus' },
      { name: 'Jesus, chamado o Cristo', characterId: 'jesus', ref: 'mat.1.16' },
    ],
    notes: [
      { text: 'Mateus organiza a lista em três grupos de catorze gerações.', ref: 'mat.1.17', kind: 'biblical' },
      { text: 'Comparada a 1 Crônicas 3:11-12, a lista de Mateus passa de Jorão a Uzias sem citar Acazias, Joás e Amazias.', ref: '1ch.3.11-12', kind: 'biblical' },
      { text: 'Lucas 3:23-38 registra outra genealogia de Jesus. As explicações para as diferenças variam entre intérpretes, e nenhuma é consenso universal.', ref: 'luk.3.23-38', kind: 'interpretation' },
    ],
  },
  {
    id: 'jesus-lucas',
    title: 'Genealogia de Jesus segundo Lucas',
    description: 'Lucas percorre a linhagem no sentido inverso, de Jesus até Adão.',
    ref: 'luk.3.23-38',
    entries: [
      { name: 'Jesus', characterId: 'jesus', ref: 'luk.3.23', note: 'Começou o ministério com cerca de trinta anos' },
      { name: 'José', characterId: 'jose-de-nazare', ref: 'luk.3.23', note: '“Como se pensava”, filho de José' },
      { name: 'Eli', ref: 'luk.3.23' },
      { name: 'Natã, filho de Davi', ref: 'luk.3.31' },
      { name: 'Davi', characterId: 'davi', ref: 'luk.3.31' },
      { name: 'Jessé', characterId: 'jesse', ref: 'luk.3.32' },
      { name: 'Obede', characterId: 'obede', ref: 'luk.3.32' },
      { name: 'Boaz', characterId: 'boaz', ref: 'luk.3.32' },
      { name: 'Judá', characterId: 'juda', ref: 'luk.3.33' },
      { name: 'Jacó', characterId: 'jaco', ref: 'luk.3.34' },
      { name: 'Isaque', characterId: 'isaque', ref: 'luk.3.34' },
      { name: 'Abraão', characterId: 'abraao', ref: 'luk.3.34' },
      { name: 'Terá', characterId: 'tera', ref: 'luk.3.34' },
      { name: 'Sem', characterId: 'sem', ref: 'luk.3.36' },
      { name: 'Noé', characterId: 'noe', ref: 'luk.3.36' },
      { name: 'Lameque', characterId: 'lameque-pai-de-noe', ref: 'luk.3.36' },
      { name: 'Matusalém', characterId: 'matusalem', ref: 'luk.3.37' },
      { name: 'Enoque', characterId: 'enoque', ref: 'luk.3.37' },
      { name: 'Sete', characterId: 'sete', ref: 'luk.3.38' },
      { name: 'Adão', characterId: 'adao', ref: 'luk.3.38', note: '“E Adão, de Deus”' },
    ],
    notes: [
      { text: 'A lista aqui mostra uma seleção dos nomes; o texto completo está em Lucas 3:23-38.', ref: 'luk.3.23-38', kind: 'biblical' },
      { text: 'Lucas segue a linhagem por Natã, filho de Davi, enquanto Mateus segue por Salomão.', ref: 'luk.3.31', kind: 'biblical' },
      { text: 'Há diferentes propostas para harmonizar as duas genealogias, como a de que Lucas apresentaria a linhagem de Maria. Trata-se de interpretação, não de afirmação explícita do texto.', kind: 'interpretation' },
    ],
  },
]
