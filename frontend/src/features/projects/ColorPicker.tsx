import { PROJECT_COLORS } from './colors'

interface Props {
  value: string | null
  onChange: (value: string | null) => void
}

export default function ColorPicker({ value, onChange }: Props) {
  return (
    <div role="radiogroup" aria-label="Colour" className="flex flex-wrap gap-2">
      {PROJECT_COLORS.map((color) => (
        <button
          key={color}
          type="button"
          role="radio"
          aria-checked={value === color}
          aria-label={color}
          onClick={() => onChange(value === color ? null : color)}
          className={`h-7 w-7 rounded-full border-2 ${value === color ? 'border-gray-900' : 'border-transparent'}`}
          style={{ backgroundColor: color }}
        />
      ))}
    </div>
  )
}

export function ColorDot({ color }: { color: string | null }) {
  return (
    <span
      aria-hidden="true"
      className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
      style={{ backgroundColor: color ?? '#CBD5E1' }}
    />
  )
}
