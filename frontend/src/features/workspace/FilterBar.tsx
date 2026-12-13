import Dropdown from '../../components/Dropdown'
import { PRIORITIES, PRIORITY_LABELS, STATUSES, STATUS_LABELS } from '../../components/labels'
import type { TaskFilters } from '../tasks/filters'

export default function FilterBar({
  filters,
  onChange,
}: {
  filters: TaskFilters
  onChange: (filters: TaskFilters) => void
}) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3 text-sm text-gray-600">
      <span>Filter:</span>
      <Dropdown
        label="Filter by status"
        value={filters.status}
        onChange={(status) => onChange({ ...filters, status })}
        options={[
          { value: 'all', label: 'Any status' },
          ...STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] })),
        ]}
        className="bg-white ring-1 ring-gray-300"
      />
      <Dropdown
        label="Filter by priority"
        value={filters.priority}
        onChange={(priority) => onChange({ ...filters, priority })}
        options={[
          { value: 'all', label: 'Any priority' },
          ...PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABELS[p] })),
        ]}
        className="bg-white ring-1 ring-gray-300"
      />
      <label className="flex items-center gap-1.5 max-md:min-h-11">
        <input
          type="checkbox"
          checked={filters.hideDone}
          onChange={(event) => onChange({ ...filters, hideDone: event.target.checked })}
          className="rounded border-gray-300"
        />
        Hide done
      </label>
    </div>
  )
}
