export type ThemePreference = 'light' | 'dark' | 'system'

export const THEME_STORAGE_KEY = 'mytrack-theme'

const listeners = new Set<() => void>()

function isPreference(value: unknown): value is ThemePreference {
  return value === 'light' || value === 'dark' || value === 'system'
}

export function getPreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY)
    return isPreference(stored) ? stored : 'system'
  } catch {
    // Storage can be blocked (private mode); fall back to following the OS.
    return 'system'
  }
}

export function prefersDark(): boolean {
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

export function resolveDark(preference: ThemePreference): boolean {
  return preference === 'dark' || (preference === 'system' && prefersDark())
}

/** Sets or clears the `dark` class on <html>; Tailwind's `dark:` variant keys off it. */
export function applyTheme(preference: ThemePreference): void {
  document.documentElement.classList.toggle('dark', resolveDark(preference))
}

export function setPreference(preference: ThemePreference): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, preference)
  } catch {
    // The theme still applies for this session even if it cannot be saved.
  }
  applyTheme(preference)
  listeners.forEach((listener) => listener())
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Keeps "system" in step with the OS while the app is open. Returns a cleanup function. */
export function watchSystemTheme(): () => void {
  const query = window.matchMedia('(prefers-color-scheme: dark)')
  const onChange = () => {
    if (getPreference() === 'system') applyTheme('system')
  }
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}
