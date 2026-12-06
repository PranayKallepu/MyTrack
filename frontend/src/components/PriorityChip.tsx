import type { TaskPriority } from '../api/types'
import Dropdown from './Dropdown'
import { PRIORITIES, PRIORITY_LABELS } from './labels'

const COLORS: Record<TaskPriority, string> = {
  low: 'bg-gray-100 text-gray-600',
  medium: 'bg-amber-50 text-amber-700',
  high: 'bg-orange-100 text-orange-800',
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
