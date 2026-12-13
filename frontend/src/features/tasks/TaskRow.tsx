import type { TaskSummary } from '../../api/types'
import { dueState, shortDate } from '../../components/dates'
import PriorityChip from '../../components/PriorityChip'
import { DragHandle, type HandleProps } from '../../components/SortableList'
import StatusChip from '../../components/StatusChip'
import type { TaskFields } from '../../api/types'

const DUE_COLORS = {
  overdue: 'text-red-600 font-medium',
  soon: 'text-amber-600 font-medium',
  normal: 'text-gray-500',
}

interface Props {
  task: TaskSummary
  onOpen: (taskId: string) => void
  onChange: (taskId: string, changes: Partial<TaskFields>) => void
  handle?: HandleProps
}

export default function TaskRow({ task, onOpen, onChange, handle }: Props) {
  const done = task.status === 'done'
  const due = dueState(task.dueDate, done)
  return (
    <div className="group flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md px-2 py-1.5 hover:bg-gray-50 sm:flex-nowrap">
      {handle ? (
        <DragHandle handle={handle} label={`Reorder ${task.title}`} />
      ) : (
        <span className="w-3" />
      )}
      {/* The label gives the small checkbox a 44px tap area on phones. */}
      <label className="flex items-center justify-center max-md:h-11 max-md:w-11">
        <input
          type="checkbox"
          checked={done}
          aria-label={done ? `Mark "${task.title}" as to do` : `Mark "${task.title}" as done`}
          onChange={() => onChange(task.id, { status: done ? 'todo' : 'done' })}
          className="h-4 w-4 cursor-pointer rounded border-gray-300 text-green-600 focus:ring-green-500"
        />
      </label>
      <button
        type="button"
        onClick={() => onOpen(task.id)}
        className={`min-w-0 flex-1 truncate text-left text-sm hover:text-primary-700 max-md:py-3 ${done ? 'text-gray-400 line-through' : 'text-gray-900'}`}
      >
        {task.title}
      </button>
      <div className="flex flex-nowrap items-center gap-2 pl-7 sm:pl-0 [&_select]:min-w-0 max-md:[&_select]:px-2 max-md:[&_select]:py-1 max-md:[&_select]:pr-6 max-md:[&_select]:text-xs">
        <StatusChip value={task.status} onChange={(status) => onChange(task.id, { status })} />
        <PriorityChip
          value={task.priority}
          onChange={(priority) => onChange(task.id, { priority })}
        />
        <span
          className={`text-xs tabular-nums sm:w-14 sm:text-right ${DUE_COLORS[due]}`}
          title={due === 'overdue' ? 'Overdue' : due === 'soon' ? 'Due soon' : undefined}
        >
          {task.dueDate ? shortDate(task.dueDate) : ''}
        </span>
      </div>
    </div>
  )
}
