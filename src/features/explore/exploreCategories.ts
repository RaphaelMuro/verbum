import type { LucideIcon } from 'lucide-react'
import { BookOpen, Crown, GitBranch, Hammer, History, Landmark, Lightbulb, MapPin, Megaphone, Quote, Route, Sparkles, Users, Waypoints, UserRoundCheck } from 'lucide-react'
import { paths } from '@/routes/paths'
import type { ContentCatalog } from '@/data/catalog'
import { genealogyTrees, lineages } from '@/data/genealogies/genealogies'

export interface ExploreCategory {
  id: string
  title: string
  description: string
  icon: LucideIcon
  to: string
  tint: string
  count: (catalog: ContentCatalog) => number
}

export const exploreCategories: ExploreCategory[] = [
  { id: 'books', title: 'Livros', description: 'Os 66 livros, por grupo e testamento', icon: BookOpen, to: paths.books, tint: 'bg-[#e7efe9] text-[#213a36] dark:bg-[#1d3330] dark:text-[#9fd1bf]', count: (catalog) => catalog.books.length },
  { id: 'characters', title: 'Personagens', description: 'Famosos e pouco conhecidos', icon: Users, to: paths.characters, tint: 'bg-[#f3ecdd] text-[#7a5f2c] dark:bg-[#352d1f] dark:text-[#e0c288]', count: (catalog) => catalog.characters.length },
  { id: 'genealogies', title: 'Genealogias', description: 'Árvores e linhagens navegáveis', icon: GitBranch, to: paths.genealogies, tint: 'bg-[#e8ecf5] text-[#3b4f7a] dark:bg-[#1f2a40] dark:text-[#a9bde6]', count: () => genealogyTrees.length + lineages.length },
  { id: 'professions', title: 'Profissões e cargos', description: 'Pescadores, reis, escribas…', icon: Hammer, to: paths.professions, tint: 'bg-[#f1e9e4] text-[#7b4b36] dark:bg-[#38281f] dark:text-[#e3b39b]', count: (catalog) => new Set(catalog.characters.flatMap((character) => (character.occupations ?? []).map((occupation) => occupation.label))).size },
  { id: 'curiosities', title: 'Curiosidades', description: 'Detalhes verificáveis do texto', icon: Lightbulb, to: paths.curiosities, tint: 'bg-[#f5f0d9] text-[#7a6a1f] dark:bg-[#36321c] dark:text-[#e6d58a]', count: (catalog) => catalog.cards.filter((card) => card.category === 'curiosities' || card.category === 'treasures').length },
  { id: 'events', title: 'Acontecimentos', description: 'Da criação à igreja primitiva', icon: Landmark, to: paths.events, tint: 'bg-[#eae7f3] text-[#54457e] dark:bg-[#29243d] dark:text-[#c1b5ea]', count: (catalog) => catalog.events.length },
  { id: 'places', title: 'Lugares', description: 'Cidades, montes, rios e regiões', icon: MapPin, to: paths.places, tint: 'bg-[#e4f0ef] text-[#2c6a66] dark:bg-[#1b3433] dark:text-[#93d3cd]', count: (catalog) => catalog.places.length },
  { id: 'verses', title: 'Versículos', description: 'Textos-chave por tema', icon: Quote, to: paths.verses, tint: 'bg-[#f3e6ea] text-[#7c3a4f] dark:bg-[#3a2230] dark:text-[#e7a9bd]', count: (catalog) => catalog.keyVerses.length },
  { id: 'themes', title: 'Temas', description: 'Fé, graça, sabedoria, autoridade…', icon: Sparkles, to: paths.themes, tint: 'bg-[#eef0e3] text-[#56622a] dark:bg-[#2c321c] dark:text-[#c9d68f]', count: (catalog) => catalog.themes.length },
  { id: 'kings', title: 'Reis', description: 'Reino unido, Israel e Judá', icon: Crown, to: `${paths.characters}?papel=king`, tint: 'bg-[#f3ecdd] text-[#7a5f2c] dark:bg-[#352d1f] dark:text-[#e0c288]', count: (catalog) => catalog.characters.filter((character) => character.roles.includes('king')).length },
  { id: 'prophets', title: 'Profetas', description: 'Mensageiros do Antigo e do Novo', icon: Megaphone, to: `${paths.characters}?papel=prophet`, tint: 'bg-[#e8ecf5] text-[#3b4f7a] dark:bg-[#1f2a40] dark:text-[#a9bde6]', count: (catalog) => catalog.characters.filter((character) => character.roles.includes('prophet') || character.roles.includes('prophetess')).length },
  { id: 'apostles', title: 'Apóstolos', description: 'Os Doze, Matias e Paulo', icon: UserRoundCheck, to: `${paths.characters}?papel=apostle`, tint: 'bg-[#e7efe9] text-[#213a36] dark:bg-[#1d3330] dark:text-[#9fd1bf]', count: (catalog) => catalog.characters.filter((character) => character.roles.includes('apostle')).length },
]

export const deepDives = [
  { title: 'Linha do tempo', description: 'Estude a Bíblia em ordem cronológica, com estimativas sinalizadas.', icon: History, to: paths.timeline },
  { title: 'Mapa de conhecimento', description: 'Conexões entre personagens, livros e acontecimentos, cada uma com referência.', icon: Waypoints, to: paths.graph },
  { title: 'Antigo e Novo Testamento', description: 'Citações, profecias, tipologias e paralelos, nos dois sentidos.', icon: Route, to: paths.connections },
]
