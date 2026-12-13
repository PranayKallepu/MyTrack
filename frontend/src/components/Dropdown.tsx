interface Option<T extends string> {
  value: T
  label: string
}

interface Props<T extends string> {
  value: T
  options: Option<T>[]
  onChange: (value: T) => void
  label: string
  className?: string
}

/** A native select styled as a small chip; native keeps it accessible and phone friendly. */
export default function Dropdown<T extends string>({
  value,
  options,
  onChange,
  label,
  className = '',
}: Props<T>) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value as T)}
      className={`cursor-pointer rounded-full border-0 py-0.5 pr-6 pl-2 text-xs font-medium focus:ring-2 focus:ring-primary-500 max-md:min-h-11 max-md:pl-3 ${className}`}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  )
}
