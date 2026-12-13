import type { TaskPriority } from '../api/types'
import Dropdown from './Dropdown'
import { PRIORITIES, PRIORITY_LABELS } from './labels'

const COLORS: Record<TaskPriority, string> = {
  low: 'border-transparent bg-gray-100 text-gray-600',
  medium: 'border-transparent bg-amber-50 text-amber-700',
  high: 'border-transparent bg-orange-100 text-orange-800',
}

export default function PriorityChip({
  value,
  onChange,
}: {
  value: TaskPriority
  onChange: (value: TaskPriority) => void
}) {
  return (
    <Dropdown
      label="Priority"
      value={value}
      onChange={onChange}
      options={PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABELS[p] }))}
      className={COLORS[value]}
    />
  )
}
