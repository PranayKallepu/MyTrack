import { Plus } from 'lucide-react'
import { useState, type KeyboardEvent } from 'react'
import type { TaskFields, TaskParent, TaskSummary } from '../../api/types'
import { errorMessage } from '../../components/labels'
import SortableList from '../../components/SortableList'
import { applyFilters, isFiltering, type TaskFilters } from './filters'
import TaskRow from './TaskRow'

interface Props {
  tasks: TaskSummary[]
  parent: TaskParent
  filters: TaskFilters
  adding: boolean
  onStartAdding: () => void
  onStopAdding: () => void
  onCreate: (parent: TaskParent, title: string) => Promise<unknown>
  onOpen: (taskId: string) => void
  onChange: (taskId: string, changes: Partial<TaskFields>) => void
  onReorder: (parent: TaskParent, ids: string[]) => void
}

export default function TaskList(props: Props) {
  const { tasks, parent, filters, adding } = props
  const visible = applyFilters(tasks, filters)
  // Dragging inside a filtered list would hide where the task lands, so only unfiltered.
  const sortable = !isFiltering(filters)

  return (
    <div>
      {tasks.length === 0 && !adding && (
        <p className="px-2 py-1 text-sm text-gray-400">No tasks yet. Press N to add one.</p>
      )}
      {tasks.length > 0 && visible.length === 0 && (
        <p className="px-2 py-1 text-sm text-gray-400">No tasks match the filters.</p>
      )}
      {sortable ? (
        <SortableList
          items={visible}
          onReorder={(ids) => props.onReorder(parent, ids)}
          renderItem={(task, handle) => (
            <TaskRow task={task} onOpen={props.onOpen} onChange={props.onChange} handle={handle} />
          )}
        />
      ) : (
        visible.map((task) => (
          <TaskRow key={task.id} task={task} onOpen={props.onOpen} onChange={props.onChange} />
        ))
      )}
      {adding ? (
        <AddTaskRow
          onCreate={(title) => props.onCreate(parent, title)}
          onDone={props.onStopAdding}
        />
      ) : (
        <button
          type="button"
          aria-label="+ Task"
          onClick={props.onStartAdding}
          className="mt-1 ml-2 inline-flex items-center gap-1 rounded px-2 py-1 text-sm text-primary-600 hover:bg-primary-50 max-md:py-3"
        >
          <Plus size={14} aria-hidden="true" />
          Task
        </button>
      )}
    </div>
  )
}

/** Flow F2 step 3: type a title, Enter saves, and the cursor stays for the next task. */
export function AddTaskRow({
  onCreate,
  onDone,
}: {
  onCreate: (title: string) => Promise<unknown>
  onDone: () => void
}) {
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const onKeyDown = async (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation()
      onDone()
      return
    }
    if (event.key !== 'Enter' || busy) return
    event.preventDefault()
    if (!title.trim()) {
      onDone()
      return
    }
    setBusy(true)
    try {
      await onCreate(title.trim())
      setTitle('')
      setError(null)
    } catch (err) {
      setError(`Not saved, retry: ${errorMessage(err)}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="px-2 py-1">
      <input
        autoFocus
        aria-label="New task title"
        placeholder="Task title, then Enter (Esc to stop)"
        maxLength={200}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={onKeyDown}
        onBlur={() => !title.trim() && onDone()}
        className="w-full rounded-md border border-primary-300 px-2 py-1 text-sm focus:border-primary-500 focus:outline-none max-md:py-3"
      />
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  )
}
