import type { BookId, CategoryId, Difficulty, Flashcard, RefString, Testament } from '@/types/content'

export type Grade = 'again' | 'hard' | 'good' | 'easy'

export type ReviewPhase = 'learning' | 'review' | 'relearning'

export type MasteryStatus = 'new' | 'learning' | 'review' | 'mastered' | 'attention'

export interface ReviewState {
  cardId: string
  phase: ReviewPhase
  ease: number
  interval: number
  step: number
  due: number
  reps: number
  lapses: number
  correct: number
  wrong: number
  streak: number
  lastGrade: Grade
  lastReviewed: number
  firstReviewed: number
  category: CategoryId
  books: BookId[]
}

export type StudyMode = 'flashcard' | 'quiz'

export interface ReviewLog {
  id?: number
  cardId: string
  grade: Grade
  correct: boolean
  reviewedAt: number
  day: string
  elapsedMs: number
  mode: StudyMode
  category: CategoryId
  books: BookId[]
  difficulty: Difficulty
  intervalBefore: number
  intervalAfter: number
}

export interface DailyActivity {
  day: string
  cards: number
  correct: number
  wrong: number
  timeMs: number
  xp: number
  quizQuestions: number
  sessions: number
  goalReached: boolean
}

export type FavoriteType = 'card' | 'character' | 'book' | 'place' | 'event' | 'theme' | 'verse' | 'deck' | 'lesson' | 'connection'

export interface Favorite {
  id: string
  type: FavoriteType
  targetId: string
  label: string
  createdAt: number
}

export type NoteTargetType = 'book' | 'chapter' | 'verse' | 'character' | 'card' | 'lesson' | 'theme' | 'place' | 'event' | 'free'

export interface NoteTarget {
  type: NoteTargetType
  id: string
  label: string
}

export type NoteKind = 'note' | 'journal'

export type JournalMood = 'reflection' | 'learning' | 'question' | 'insight'

export interface Note {
  id: string
  kind: NoteKind
  title: string
  body: string
  tags: string[]
  category: string
  journalMood?: JournalMood
  target?: NoteTarget
  favorite: boolean
  createdAt: number
  updatedAt: number
}

export interface CardFilter {
  testament: Testament | 'both'
  books: BookId[]
  categories: CategoryId[]
  difficulties: Difficulty[]
  tags?: string[]
  cardIds?: string[]
  entity?: Flashcard['entity']
}

export type SessionKind = 'new' | 'review' | 'mixed' | 'mistakes' | 'favorites' | 'random'

export type SessionOrder = 'random' | 'sequential' | 'book' | 'difficulty' | 'priority'

export interface SessionConfig {
  filter: CardFilter
  kind: SessionKind
  order: SessionOrder
  size: number
  reverse: boolean
  title?: string
  deckId?: string
  planActivity?: { planId: string; dayId: string; activityId: string }
}

export interface SessionResult {
  cardId: string
  grade: Grade
  elapsedMs: number
}

export interface SessionSnapshot {
  id: string
  config: SessionConfig
  queue: string[]
  index: number
  results: SessionResult[]
  skipped: string[]
  startedAt: number
  updatedAt: number
  elapsedMs: number
}

export interface Deck {
  id: string
  name: string
  description: string
  color: string
  icon: string
  cardIds: string[]
  filter?: CardFilter
  favorite: boolean
  createdAt: number
  updatedAt: number
  lastStudiedAt?: number
}

export interface CustomCard extends Flashcard {
  custom: true
  createdAt: number
  updatedAt: number
}

export type PlanActivityKind = 'read' | 'new-cards' | 'review' | 'quiz'

export interface PlanActivity {
  id: string
  kind: PlanActivityKind
  label: string
  refs?: RefString[]
  filter?: CardFilter
  count?: number
  done: boolean
  doneAt?: number
}

export interface PlanDay {
  id: string
  index: number
  date: string
  title: string
  activities: PlanActivity[]
  completedAt?: number
}

export type PlanStatus = 'active' | 'paused' | 'completed'

export interface StudyPlan {
  id: string
  name: string
  goal: string
  templateId?: string
  weekdays: number[]
  minutesPerDay: number
  cardsPerDay: number
  startDate: string
  days: PlanDay[]
  status: PlanStatus
  pausedAt?: string
  completedAt?: number
  createdAt: number
  updatedAt: number
}

export interface UnlockedAchievement {
  id: string
  unlockedAt: number
}

export type LessonDuration = 30 | 45 | 50 | 60

export type LessonSourceType = 'book' | 'chapter' | 'passage' | 'character' | 'theme' | 'free'

export interface Lesson {
  id: string
  title: string
  baseText: RefString
  objective: string
  historicalContext: string
  culturalContext: string
  summary: string
  mainCharacters: string
  secondaryCharacters: string
  keyVerses: string
  keywords: string
  thematicDivision: string
  crossReferences: string
  spiritualInsights: string
  practicalApplications: string
  reflectionQuestions: string
  groupQuestions: string
  introduction: string
  development: string
  conclusion: string
  duration: LessonDuration
  sourceType: LessonSourceType
  sourceId: string
  createdAt: number
  updatedAt: number
}

export interface TopicStat {
  topic: string
  attempts: number
  correct: number
  level: Difficulty
  streak: number
  updatedAt: number
}

export interface ContentReport {
  id: string
  cardId: string
  reason: string
  message: string
  createdAt: number
}

export interface StreakState {
  freezes: number
  frozenDays: string[]
  awardedMilestones: string[]
}

export type ThemePreference = 'system' | 'light' | 'dark'

export interface Settings {
  dailyGoal: number
  sessionSize: number
  defaultDifficulty: Difficulty | 'mixed'
  favoriteBooks: BookId[]
  favoriteThemes: string[]
  reduceMotion: boolean
  enableSwipe: boolean
  showIntervals: boolean
  newCardsPerDay: number
  onboarded: boolean
  displayName: string
  readBooks: BookId[]
  onlyReadBooks: boolean
}

export interface Appearance {
  theme: ThemePreference
  fontScale: number
}

export interface KeyValue {
  key: string
  value: unknown
}
