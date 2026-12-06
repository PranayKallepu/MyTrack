import { useCallback, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import Dropdown from '../../components/Dropdown'
import ErrorState from '../../components/ErrorState'
import { PRIORITIES, PRIORITY_LABELS, STATUSES, STATUS_LABELS } from '../../components/labels'
import NameModal from '../../components/NameModal'
import ProgressBar from '../../components/ProgressBar'
import Skeleton from '../../components/Skeleton'
import SortableList, { DragHandle } from '../../components/SortableList'
import { NO_FILTERS, type TaskFilters } from '../tasks/filters'
import TaskPanel from '../tasks/TaskPanel'
import CategoryView from './CategoryView'
import { parentKey } from './parentKey'
import { useReorder, useStructureMutations, useTree } from './useWorkspace'

/** True when a key press is meant for a form field or an open dialog, not a shortcut. */
function isTyping(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null
  if (!target) return false
  const tag = target.tagName
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable ||
    document.querySelector('[role="dialog"]') !== null
  )
}

/** S3: category tabs, the selected category's tasks, phases and sections. */
export default function WorkspacePage() {
  const { projectId = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const tree = useTree(projectId)
  const reorder = useReorder(projectId)
  const structure = useStructureMutations(projectId)
  const [filters, setFilters] = useState<TaskFilters>(NO_FILTERS)
  const [addingTo, setAddingTo] = useState<string | null>(null)
  const [newCategory, setNewCategory] = useState(false)

  const categories = tree.data?.categories ?? []
  const requested = params.get('category')
  const category = categories.find((c) => c.id === requested) ?? categories[0]
  const taskId = params.get('task')

  const setParam = useCallback(
    (key: string, value: string | null) =>
      setParams(
        (current) => {
          const next = new URLSearchParams(current)
          if (value) next.set(key, value)
          else next.delete(key)
          return next
        },
        { replace: key === 'category' },
      ),
    [setParams],
  )
  const closePanel = useCallback(() => setParam('task', null), [setParam])

  // Shortcut N: add a task to the category's own list (document 2, principle 5).
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'n' || event.ctrlKey || event.metaKey || event.altKey) return
      if (isTyping(event) || !category) return
      event.preventDefault()
      setAddingTo(parentKey({ categoryId: category.id, sectionId: null }))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [category])

  if (tree.isPending) return <Skeleton rows={8} />
  if (tree.isError) return <ErrorState error={tree.error} what="project" />
  const project = tree.data

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-semibold">{project.name}</h1>
          {project.description && <p className="text-sm text-gray-600">{project.description}</p>}
          {project.status === 'archived' && (
            <p className="mt-1 text-xs font-medium text-amber-700">Archived project</p>
          )}
        </div>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500">Overall</span>
          <ProgressBar progress={project.progress} />
          <Link
            to={`/projects/${project.id}/settings`}
            className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
          >
            Settings
          </Link>
        </div>
      </header>

      <div className="mb-4 flex items-center gap-2 overflow-x-auto border-b border-gray-200 pb-2">
        <SortableList
          direction="horizontal"
          className="flex gap-1"
          items={categories}
          onReorder={(ids) => reorder.mutate({ kind: 'categories', ids })}
          renderItem={(c, handle) => (
            <div className="group flex items-center">
              <DragHandle handle={handle} label={`Reorder category ${c.name}`} />
              <button
                type="button"
                role="tab"
                aria-selected={c.id === category?.id}
                onClick={() => setParam('category', c.id)}
                className={`rounded-md px-3 py-1.5 text-sm whitespace-nowrap ${
                  c.id === category?.id
                    ? 'bg-indigo-600 font-medium text-white'
                    : 'bg-white text-gray-700 hover:bg-gray-100'
                }`}
              >
                {c.name} {c.progress.total ? `${c.progress.percent}%` : ''}
              </button>
            </div>
          )}
        />
        <button
          type="button"
          onClick={() => setNewCategory(true)}
          className="rounded-md px-3 py-1.5 text-sm whitespace-nowrap text-indigo-600 hover:bg-indigo-50"
        >
          + Category
        </button>
      </div>

      <FilterBar filters={filters} onChange={setFilters} />

      {category ? (
        <CategoryView
          key={category.id}
          projectId={project.id}
          category={category}
          filters={filters}
          addingTo={addingTo}
          setAddingTo={setAddingTo}
          onOpenTask={(id) => setParam('task', id)}
        />
      ) : (
        <p className="text-sm text-gray-500">This project has no categories. Add one to start.</p>
      )}

      {newCategory && (
        <NameModal
          title="New category"
          maxLength={80}
          onSubmit={async (name) => {
            const created = await structure.createCategory.mutateAsync(name)
            setParam('category', created.id)
          }}
          onClose={() => setNewCategory(false)}
        />
      )}
      {taskId && <TaskPanel taskId={taskId} tree={project} onClose={closePanel} />}
    </div>
  )
}

function FilterBar({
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
      <label className="flex items-center gap-1.5">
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
