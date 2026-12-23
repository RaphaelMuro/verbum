import type { BookId, CategoryId, Flashcard } from '@/types/content'
import type { ReviewLog, ReviewState } from '@/types/progress'

export type AchievementTier = 'bronze' | 'silver' | 'gold'

export type AchievementIcon =
  | 'sparkles'
  | 'layers'
  | 'library'
  | 'flame'
  | 'book-open'
  | 'scroll'
  | 'cross'
  | 'network'
  | 'megaphone'
  | 'users'
  | 'quote'
  | 'rotate'
  | 'target'
  | 'map'
  | 'pen'
  | 'presentation'
  | 'trophy'
  | 'list'

export interface AchievementContext {
  cards: Flashcard[]
  reviews: Map<string, ReviewState>
  logs: ReviewLog[]
  sessions: number
  bestStreak: number
  goalDays: number
  quizCorrect: number
  completedPlans: number
  notes: number
  lessons: number
}

export interface AchievementProgress {
  current: number
  target: number
}

export interface AchievementDefinition {
  id: string
  title: string
  description: string
  icon: AchievementIcon
  tier: AchievementTier
  progress: (context: AchievementContext) => AchievementProgress
}

const graduated = (state: ReviewState | undefined): boolean => state !== undefined && state.phase === 'review'

const answeredCorrectly = (state: ReviewState | undefined): boolean => state !== undefined && state.correct > 0

const countWhere = (cards: Flashcard[], predicate: (card: Flashcard) => boolean): number => cards.reduce((total, card) => total + (predicate(card) ? 1 : 0), 0)

const bookCompletion = (context: AchievementContext, books: BookId[]): AchievementProgress => {
  const completed = books.filter((book) => {
    const bookCards = context.cards.filter((card) => card.books.includes(book))
    return bookCards.length > 0 && bookCards.every((card) => answeredCorrectly(context.reviews.get(card.id)))
  })
  return { current: completed.length, target: books.length }
}

const categoryCoverage = (context: AchievementContext, category: CategoryId, ratio: number): AchievementProgress => {
  const categoryCards = context.cards.filter((card) => card.category === category)
  const target = Math.max(1, Math.ceil(categoryCards.length * ratio))
  return { current: Math.min(target, countWhere(categoryCards, (card) => graduated(context.reviews.get(card.id)))), target }
}

const allBookIds = (cards: Flashcard[]): BookId[] => [...new Set(cards.flatMap((card) => card.books))]

const mistakesRecovered = (logs: ReviewLog[]): number => {
  const failed = new Set<string>()
  let recovered = 0
  ;[...logs].sort((a, b) => a.reviewedAt - b.reviewedAt).forEach((log) => {
    if (!log.correct) failed.add(log.cardId)
    else if (failed.has(log.cardId)) {
      recovered += 1
      failed.delete(log.cardId)
    }
  })
  return recovered
}

const flashcardLogs = (logs: ReviewLog[]): ReviewLog[] => logs.filter((log) => log.mode === 'flashcard')

export const achievementDefinitions: AchievementDefinition[] = [
  { id: 'first-study', title: 'Primeiro estudo', description: 'Responda ao seu primeiro cartão.', icon: 'sparkles', tier: 'bronze', progress: (context) => ({ current: Math.min(1, flashcardLogs(context.logs).length), target: 1 }) },
  { id: 'first-session', title: 'Primeira sessão concluída', description: 'Conclua uma sessão de estudo do início ao fim.', icon: 'target', tier: 'bronze', progress: (context) => ({ current: Math.min(1, context.sessions), target: 1 }) },
  { id: 'cards-100', title: 'Primeiros 100 cartões', description: 'Estude 100 cartões diferentes.', icon: 'layers', tier: 'bronze', progress: (context) => ({ current: Math.min(100, context.reviews.size), target: 100 }) },
  { id: 'reviews-1000', title: 'Mil revisões', description: 'Registre 1.000 revisões de cartões.', icon: 'library', tier: 'gold', progress: (context) => ({ current: Math.min(1000, flashcardLogs(context.logs).length), target: 1000 }) },
  { id: 'streak-7', title: 'Sete dias consecutivos', description: 'Alcance uma ofensiva de 7 dias.', icon: 'flame', tier: 'bronze', progress: (context) => ({ current: Math.min(7, context.bestStreak), target: 7 }) },
  { id: 'streak-30', title: 'Trinta dias consecutivos', description: 'Alcance uma ofensiva de 30 dias.', icon: 'flame', tier: 'silver', progress: (context) => ({ current: Math.min(30, context.bestStreak), target: 30 }) },
  { id: 'streak-100', title: 'Cem dias consecutivos', description: 'Alcance uma ofensiva de 100 dias.', icon: 'flame', tier: 'gold', progress: (context) => ({ current: Math.min(100, context.bestStreak), target: 100 }) },
  { id: 'goal-7', title: 'Constância', description: 'Cumpra a meta diária em 7 dias.', icon: 'target', tier: 'bronze', progress: (context) => ({ current: Math.min(7, context.goalDays), target: 7 }) },
  {
    id: 'first-book',
    title: 'Primeiro livro concluído',
    description: 'Acerte ao menos uma vez todos os cartões de um livro.',
    icon: 'book-open',
    tier: 'silver',
    progress: (context) => ({ current: Math.min(1, bookCompletion(context, allBookIds(context.cards)).current), target: 1 }),
  },
  { id: 'pentateuch', title: 'Pentateuco concluído', description: 'Conclua os cartões de Gênesis a Deuteronômio.', icon: 'scroll', tier: 'gold', progress: (context) => bookCompletion(context, ['gen', 'exo', 'lev', 'num', 'deu']) },
  { id: 'gospels', title: 'Evangelhos concluídos', description: 'Conclua os cartões de Mateus, Marcos, Lucas e João.', icon: 'cross', tier: 'gold', progress: (context) => bookCompletion(context, ['mat', 'mrk', 'luk', 'jhn']) },
  {
    id: 'books-66',
    title: 'Domínio dos 66 livros',
    description: 'Gradue os 66 cartões da ordem dos livros.',
    icon: 'list',
    tier: 'gold',
    progress: (context) => {
      const orderCards = context.cards.filter((card) => card.id.startsWith('book-order-'))
      return { current: countWhere(orderCards, (card) => graduated(context.reviews.get(card.id))), target: Math.max(1, orderCards.length) }
    },
  },
  { id: 'genealogies', title: 'Mestre das genealogias', description: 'Gradue 75% dos cartões de genealogias.', icon: 'network', tier: 'gold', progress: (context) => categoryCoverage(context, 'genealogies', 0.75) },
  { id: 'prophets', title: 'Conhecedor dos profetas', description: 'Gradue 75% dos cartões de profetas.', icon: 'megaphone', tier: 'silver', progress: (context) => categoryCoverage(context, 'prophets', 0.75) },
  { id: 'characters', title: 'Especialista em personagens', description: 'Gradue 75% dos cartões de personagens.', icon: 'users', tier: 'gold', progress: (context) => categoryCoverage(context, 'characters', 0.75) },
  {
    id: 'references',
    title: 'Mestre das referências',
    description: 'Gradue 75% dos cartões que pedem a referência de um versículo.',
    icon: 'quote',
    tier: 'gold',
    progress: (context) => {
      const referenceCards = context.cards.filter((card) => card.pool === 'reference')
      const target = Math.max(1, Math.ceil(referenceCards.length * 0.75))
      return { current: Math.min(target, countWhere(referenceCards, (card) => graduated(context.reviews.get(card.id)))), target }
    },
  },
  {
    id: 'verses-100',
    title: 'Cem versículos memorizados',
    description: 'Gradue 100 cartões de versículos.',
    icon: 'quote',
    tier: 'silver',
    progress: (context) => ({ current: Math.min(100, countWhere(context.cards, (card) => card.category === 'verses' && graduated(context.reviews.get(card.id)))), target: 100 }),
  },
  { id: 'mistakes-100', title: 'Revisão de 100 erros', description: 'Acerte 100 cartões que você havia errado.', icon: 'rotate', tier: 'silver', progress: (context) => ({ current: Math.min(100, mistakesRecovered(flashcardLogs(context.logs))), target: 100 }) },
  { id: 'quiz-50', title: 'Desafiante', description: 'Acerte 50 perguntas no quiz.', icon: 'trophy', tier: 'bronze', progress: (context) => ({ current: Math.min(50, context.quizCorrect), target: 50 }) },
  { id: 'plan-completed', title: 'Plano concluído', description: 'Conclua um plano de estudo.', icon: 'map', tier: 'silver', progress: (context) => ({ current: Math.min(1, context.completedPlans), target: 1 }) },
  { id: 'notes-10', title: 'Estudioso atento', description: 'Registre 10 anotações ou entradas no diário.', icon: 'pen', tier: 'bronze', progress: (context) => ({ current: Math.min(10, context.notes), target: 10 }) },
  { id: 'first-lesson', title: 'Primeira aula preparada', description: 'Salve um estudo no modo preparação de aulas.', icon: 'presentation', tier: 'bronze', progress: (context) => ({ current: Math.min(1, context.lessons), target: 1 }) },
]

export const isAchievementComplete = (progress: AchievementProgress): boolean => progress.current >= progress.target

export const evaluateAchievements = (context: AchievementContext, unlocked: Set<string>): AchievementDefinition[] =>
  achievementDefinitions.filter((definition) => !unlocked.has(definition.id) && isAchievementComplete(definition.progress(context)))

export const tierLabels: Record<AchievementTier, string> = { bronze: 'Bronze', silver: 'Prata', gold: 'Ouro' }
