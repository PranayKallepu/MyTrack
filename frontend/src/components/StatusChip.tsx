import type { TaskStatus } from '../api/types'
import Dropdown from './Dropdown'
import { STATUSES, STATUS_LABELS } from './labels'

const COLORS: Record<TaskStatus, string> = {
  todo: 'border-transparent bg-gray-100 text-gray-700',
  in_progress: 'border-transparent bg-primary-100 text-primary-700',
  blocked: 'border-transparent bg-red-100 text-red-700',
  done: 'border-transparent bg-green-100 text-green-700',
}

export default function StatusChip({
  value,
  onChange,
}: {
  value: TaskStatus
  onChange: (value: TaskStatus) => void
}) {
  return (
    <Dropdown
      label="Status"
      value={value}
      onChange={onChange}
      options={STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))}
      className={COLORS[value]}
    />
  )
}
