import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/services/database/db'
import { applyAppearance, defaultSettings, loadAppearance, normalizeSettings, saveAppearance, saveSettings, settingsKey } from '@/services/settings/settings'
import type { Appearance, Settings } from '@/types/progress'

interface SettingsContextValue {
  settings: Settings
  ready: boolean
  updateSettings: (patch: Partial<Settings>) => Promise<void>
  appearance: Appearance
  updateAppearance: (patch: Partial<Appearance>) => void
}

const SettingsContext = createContext<SettingsContextValue | null>(null)

export const SettingsProvider = ({ children }: { children: ReactNode }) => {
  const stored = useLiveQuery(async () => (await db.kv.get(settingsKey))?.value as Partial<Settings> | undefined ?? null, [])
  const settings = useMemo(() => (stored === undefined || stored === null ? defaultSettings : normalizeSettings(stored)), [stored])
  const [appearance, setAppearance] = useState<Appearance>(loadAppearance)

  useEffect(() => {
    applyAppearance(appearance)
    if (appearance.theme !== 'system') return
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => applyAppearance(appearance)
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [appearance])

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    document.documentElement.classList.toggle('reduce-motion', settings.reduceMotion || prefersReduced)
  }, [settings.reduceMotion])

  const updateSettings = useCallback(async (patch: Partial<Settings>) => {
    await saveSettings(patch)
  }, [])

  const updateAppearance = useCallback((patch: Partial<Appearance>) => {
    setAppearance((current) => {
      const next = { ...current, ...patch }
      saveAppearance(next)
      return next
    })
  }, [])

  const value = useMemo(() => ({ settings, ready: stored !== undefined, updateSettings, appearance, updateAppearance }), [settings, stored, updateSettings, appearance, updateAppearance])
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export const useSettings = (): SettingsContextValue => {
  const context = useContext(SettingsContext)
  if (context === null) throw new Error('SettingsProvider ausente')
  return context
}
