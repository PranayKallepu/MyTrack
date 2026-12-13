import { useTheme } from './useTheme'
import type { ThemePreference } from './theme'

const OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'System' },
]

export default function ThemeToggle() {
  const [preference, setPreference] = useTheme()
  return (
    <select
      aria-label="Theme"
      value={preference}
      onChange={(event) => setPreference(event.target.value as ThemePreference)}
      className="rounded-md border border-gray-300 bg-white px-2 py-1 text-sm text-gray-700 focus:border-primary-500 focus:outline-none"
    >
      {OPTIONS.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}
