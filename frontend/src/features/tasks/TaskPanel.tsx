import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import Markdown from 'react-markdown'
import { api } from '../../api/endpoints'
import { queryKeys } from '../../api/queryKeys'
import type { ProjectTree, Task, TaskFields } from '../../api/types'
import Button from '../../components/Button'
import ConfirmDelete from '../../components/ConfirmDelete'
import { shortDateTime } from '../../components/dates'
import {
  errorMessage,
  PRIORITIES,
  PRIORITY_LABELS,
  STATUSES,
  STATUS_LABELS,
} from '../../components/labels'
import Skeleton from '../../components/Skeleton'
import { useDeleteTask, useMoveTask, useUpdateTask } from '../workspace/useWorkspace'
import { breadcrumbFor } from './breadcrumb'
import MoveTaskModal from './MoveTaskModal'
import { selectBorder, selectClass } from '../../components/selectStyle'
import SaveLabel from './SaveLabel'
import { useAutosave } from './useAutosave'

interface Props {
  taskId: string
  tree: ProjectTree
  onClose: () => void
}

/** S4: slide-over with every task field. Esc closes it. */
export default function TaskPanel({ taskId, tree, onClose }: Props) {
  const task = useQuery({ queryKey: queryKeys.task(taskId), queryFn: () => api.getTask(taskId) })

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="fixed inset-0 z-40 flex justify-end" role="presentation">
      <div className="absolute inset-0 bg-gray-900/20" aria-hidden="true" onClick={onClose} />
      <aside
        role="dialog"
        aria-label="Task details"
        className="relative flex h-full w-full flex-col overflow-y-auto bg-white shadow-2xl md:w-[60%] lg:w-[480px]"
      >
        {task.isPending && (
          <div className="p-5">
            <Skeleton rows={6} />
          </div>
        )}
        {task.isError && (
          <div className="p-5">
            <PanelHeader breadcrumb="" onClose={onClose} />
            <p className="text-sm text-gray-700">{errorMessage(task.error)}</p>
          </div>
        )}
        {task.data && (
          <TaskForm key={task.data.id} task={task.data} tree={tree} onClose={onClose} />
        )}
      </aside>
    </div>
  )
}

function PanelHeader({ breadcrumb, onClose }: { breadcrumb: string; onClose: () => void }) {
  return (
    <div className="mb-3 flex items-start justify-between gap-3">
      <p className="text-xs text-gray-500">{breadcrumb}</p>
      <button
        type="button"
        aria-label="Close task panel"
        onClick={onClose}
        className="rounded px-1 text-gray-500 hover:bg-gray-100"
      >
        ✕
      </button>
    </div>
  )
}

const inputClass =
  'mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none'

function TaskForm({ task, tree, onClose }: { task: Task; tree: ProjectTree; onClose: () => void }) {
  const update = useUpdateTask(tree.id)
  const remove = useDeleteTask(tree.id)
  const move = useMoveTask(tree.id)
  const [confirming, setConfirming] = useState(false)
  const [moving, setMoving] = useState(false)
  const [notesMode, setNotesMode] = useState<'edit' | 'preview'>(task.notes ? 'preview' : 'edit')

  const saver =
    <K extends keyof TaskFields>(field: K) =>
    (value: TaskFields[K]) =>
      update.mutateAsync({ id: task.id, changes: { [field]: value } })

  const title = useAutosave(task.title, saver('title'))
  const status = useAutosave(task.status, saver('status'))
  const priority = useAutosave(task.priority, saver('priority'))
  const dueDate = useAutosave(task.dueDate, saver('dueDate'))
  const description = useAutosave(task.description ?? '', (v: string) =>
    saver('description')(v === '' ? null : v),
  )
  const notes = useAutosave(task.notes ?? '', (v: string) => saver('notes')(v === '' ? null : v))
  const titleBlank = title.value.trim() === ''

  return (
    <div className="flex flex-1 flex-col p-5">
      <PanelHeader breadcrumb={breadcrumbFor(tree, task)} onClose={onClose} />

      <div>
        <input
          aria-label="Title"
          value={title.value}
          maxLength={200}
          onChange={(event) => {
            const next = event.target.value
            // A blank title is not valid (1–200 characters); keep it local until fixed.
            if (next.trim() === '') title.hold(next)
            else title.change(next)
          }}
          onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
          className="w-full rounded-md border border-transparent px-1 py-1 text-xl font-semibold text-gray-900 hover:border-gray-200 focus:border-primary-500 focus:outline-none"
        />
        <div className="h-4 px-1">
          {titleBlank ? (
            <span className="text-xs text-red-600">Title is required.</span>
          ) : (
            <SaveLabel state={title.state} onRetry={title.retry} />
          )}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-[5rem_1fr_6rem] items-center gap-x-3 gap-y-3 text-sm">
        <label htmlFor="task-status" className="text-gray-600">
          Status
        </label>
        <select
          id="task-status"
          value={status.value}
          onChange={(event) => status.change(event.target.value as Task['status'], true)}
          className={`${selectClass} ${selectBorder}`}
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <span className="w-24">
          <SaveLabel state={status.state} onRetry={status.retry} />
        </span>

        <label htmlFor="task-priority" className="text-gray-600">
          Priority
        </label>
        <select
          id="task-priority"
          value={priority.value}
          onChange={(event) => priority.change(event.target.value as Task['priority'], true)}
          className={`${selectClass} ${selectBorder}`}
        >
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {PRIORITY_LABELS[p]}
            </option>
          ))}
        </select>
        <span className="w-24">
          <SaveLabel state={priority.state} onRetry={priority.retry} />
        </span>

        <label htmlFor="task-due" className="text-gray-600">
          Due date
        </label>
        <input
          id="task-due"
          type="date"
          value={dueDate.value ?? ''}
          onChange={(event) => dueDate.change(event.target.value || null, true)}
          className="rounded-md border border-gray-300 px-3 py-1.5 text-sm max-md:min-h-11"
        />
        <span className="w-24">
          <SaveLabel state={dueDate.state} onRetry={dueDate.retry} />
        </span>
      </div>

      <div className="mt-5">
        <div className="flex items-center justify-between">
          <label htmlFor="task-description" className="text-sm font-medium text-gray-700">
            Description
          </label>
          <SaveLabel state={description.state} onRetry={description.retry} />
        </div>
        <textarea
          id="task-description"
          rows={3}
          maxLength={2000}
          value={description.value}
          onChange={(event) => description.change(event.target.value)}
          placeholder='Short summary of what "done" means'
          className={inputClass}
        />
      </div>

      <div className="mt-5 flex flex-1 flex-col">
        <div className="flex items-center justify-between">
          <span id="notes-label" className="text-sm font-medium text-gray-700">
            Notes <span className="font-normal text-gray-400">(Markdown)</span>
          </span>
          <div className="flex items-center gap-3">
            <SaveLabel state={notes.state} onRetry={notes.retry} />
            <div className="flex rounded-md border border-gray-300 text-xs" role="group">
              {(['edit', 'preview'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={notesMode === mode}
                  onClick={() => setNotesMode(mode)}
                  className={`px-2 py-0.5 capitalize ${notesMode === mode ? 'bg-primary-600 text-white' : 'text-gray-600'}`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>
        </div>
        {notesMode === 'edit' ? (
          <textarea
            aria-labelledby="notes-label"
            rows={10}
            maxLength={50000}
            value={notes.value}
            onChange={(event) => notes.change(event.target.value)}
            className={`${inputClass} flex-1 font-mono`}
          />
        ) : (
          <div
            className="markdown mt-1 min-h-32 flex-1 rounded-md border border-gray-200 px-3 py-2 text-sm"
            onDoubleClick={() => setNotesMode('edit')}
          >
            {notes.value ? (
              // Raw HTML in notes is never rendered (AGENTS.md, security).
              <Markdown skipHtml>{notes.value}</Markdown>
            ) : (
              <p className="text-gray-400">No notes yet.</p>
            )}
          </div>
        )}
      </div>

      <p className="mt-4 text-xs text-gray-500">
        Created {shortDateTime(task.createdAt)} | Updated {shortDateTime(task.updatedAt)}
      </p>
      <div className="mt-3 flex justify-between">
        <Button onClick={() => setMoving(true)}>Move to…</Button>
        <Button variant="danger" onClick={() => setConfirming(true)}>
          Delete
        </Button>
      </div>

      {moving && (
        <MoveTaskModal
          tree={tree}
          current={{ categoryId: task.categoryId, sectionId: task.sectionId }}
          onMove={(target) => move.mutateAsync({ id: task.id, target })}
          onClose={() => setMoving(false)}
        />
      )}
      {confirming && (
        <ConfirmDelete
          title="Delete task"
          message={`Delete "${task.title}" and its notes? This cannot be undone.`}
          onConfirm={async () => {
            await remove.mutateAsync(task.id)
            onClose()
          }}
          onClose={() => setConfirming(false)}
        />
      )}
    </div>
  )
}
