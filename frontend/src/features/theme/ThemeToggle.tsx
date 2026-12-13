import { selectBorder, selectClass } from '../../components/selectStyle'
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
      className={`${selectClass} ${selectBorder}`}
    >
      {OPTIONS.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}
