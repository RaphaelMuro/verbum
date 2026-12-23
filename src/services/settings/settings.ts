import { readValue, writeValue } from '@/services/database/db'
import type { Appearance, Settings } from '@/types/progress'

export const defaultSettings: Settings = {
  dailyGoal: 20,
  sessionSize: 20,
  defaultDifficulty: 'mixed',
  favoriteBooks: [],
  favoriteThemes: [],
  reduceMotion: false,
  enableSwipe: true,
  showIntervals: true,
  newCardsPerDay: 20,
  onboarded: false,
  displayName: '',
  readBooks: [],
  onlyReadBooks: true,
}

const SETTINGS_KEY = 'settings'
export const APPEARANCE_KEY = 'verbum:appearance'

export const normalizeSettings = (value: Partial<Settings> | undefined): Settings => {
  const merged = { ...defaultSettings, ...(value ?? {}) }
  return {
    ...merged,
    dailyGoal: Math.min(500, Math.max(5, Math.round(merged.dailyGoal))),
    sessionSize: Math.min(200, Math.max(1, Math.round(merged.sessionSize))),
    newCardsPerDay: Math.min(500, Math.max(0, Math.round(merged.newCardsPerDay))),
  }
}

export const loadSettings = async (): Promise<Settings> => normalizeSettings(await readValue<Partial<Settings>>(SETTINGS_KEY, {}))

export const saveSettings = async (patch: Partial<Settings>): Promise<Settings> => {
  const next = normalizeSettings({ ...(await loadSettings()), ...patch })
  await writeValue(SETTINGS_KEY, next)
  return next
}

export const settingsKey = SETTINGS_KEY

export const defaultAppearance: Appearance = { theme: 'system', fontScale: 1 }

export const loadAppearance = (): Appearance => {
  try {
    const raw = localStorage.getItem(APPEARANCE_KEY)
    if (raw === null) return defaultAppearance
    const parsed = JSON.parse(raw) as Partial<Appearance>
    const theme = parsed.theme === 'light' || parsed.theme === 'dark' ? parsed.theme : 'system'
    const fontScale = typeof parsed.fontScale === 'number' ? Math.min(1.3, Math.max(0.85, parsed.fontScale)) : 1
    return { theme, fontScale }
  } catch {
    return defaultAppearance
  }
}

export const prefersDark = (): boolean => typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches

export const applyAppearance = (appearance: Appearance): void => {
  const dark = appearance.theme === 'dark' || (appearance.theme === 'system' && prefersDark())
  const root = document.documentElement
  root.classList.toggle('dark', dark)
  root.style.setProperty('--font-scale', String(appearance.fontScale))
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.setAttribute('content', dark ? '#101923' : '#F7F6F2'))
}

export const saveAppearance = (appearance: Appearance): void => {
  try {
    localStorage.setItem(APPEARANCE_KEY, JSON.stringify(appearance))
  } catch {
    return
  }
  applyAppearance(appearance)
}
