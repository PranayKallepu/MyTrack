import { useEffect, useSyncExternalStore } from 'react'
import {
  applyTheme,
  getPreference,
  setPreference,
  subscribe,
  watchSystemTheme,
  type ThemePreference,
} from './theme'

export function useTheme(): [ThemePreference, (preference: ThemePreference) => void] {
  const preference = useSyncExternalStore(subscribe, getPreference, () => 'system' as const)

  useEffect(() => {
    applyTheme(getPreference())
    return watchSystemTheme()
  }, [])

  return [preference, setPreference]
}
