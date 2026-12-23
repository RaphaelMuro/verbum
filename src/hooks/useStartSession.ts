import { useCallback } from 'react'
import { useNavigate } from 'react-router'
import { paths } from '@/routes/paths'
import type { SessionConfig } from '@/types/progress'

export interface SessionLaunch {
  config: SessionConfig
  newLimit?: number
  cardIds?: string[]
  queue?: string[]
  reveal?: boolean
}

export const useStartSession = (): ((launch: SessionLaunch) => void) => {
  const navigate = useNavigate()
  return useCallback((launch: SessionLaunch) => navigate(paths.session, { state: { launch } }), [navigate])
}
