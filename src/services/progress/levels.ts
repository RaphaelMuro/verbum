export interface Level {
  index: number
  title: string
  minXp: number
}

export const levels: Level[] = [
  { index: 1, title: 'Aprendiz', minXp: 0 },
  { index: 2, title: 'Leitor', minXp: 150 },
  { index: 3, title: 'Estudante', minXp: 450 },
  { index: 4, title: 'Explorador', minXp: 1_000 },
  { index: 5, title: 'Discípulo', minXp: 1_900 },
  { index: 6, title: 'Pesquisador', minXp: 3_200 },
  { index: 7, title: 'Guardião da Memória', minXp: 5_200 },
  { index: 8, title: 'Conhecedor das Escrituras', minXp: 8_000 },
  { index: 9, title: 'Mestre dos Estudos', minXp: 12_000 },
  { index: 10, title: 'Especialista Bíblico', minXp: 18_000 },
]

export interface LevelProgress {
  level: Level
  next: Level | null
  progress: number
  xpIntoLevel: number
  xpForNext: number
}

export const levelForXp = (xp: number): LevelProgress => {
  const level = [...levels].reverse().find((candidate) => xp >= candidate.minXp) ?? levels[0]!
  const next = levels.find((candidate) => candidate.index === level.index + 1) ?? null
  const xpIntoLevel = xp - level.minXp
  const xpForNext = next === null ? 0 : next.minXp - level.minXp
  return { level, next, xpIntoLevel, xpForNext, progress: next === null ? 1 : xpIntoLevel / xpForNext }
}

export const xpRewards = {
  again: 2,
  hard: 6,
  good: 10,
  easy: 10,
  quizCorrect: 12,
  quizWrong: 3,
  sessionCompleted: 15,
  dailyGoal: 25,
  streakMilestone: 50,
  planDay: 20,
  planCompleted: 100,
  challengeCompleted: 40,
} as const
