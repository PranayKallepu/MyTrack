import { Plus, Settings } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router'
import ErrorState from '../../components/ErrorState'
import NameModal from '../../components/NameModal'
import ProgressBar from '../../components/ProgressBar'
import Skeleton from '../../components/Skeleton'
import SortableList, { DragHandle } from '../../components/SortableList'
import { NO_FILTERS, type TaskFilters } from '../tasks/filters'
import TaskPanel from '../tasks/TaskPanel'
import CategoryView from './CategoryView'
import FilterBar from './FilterBar'
import { isTyping } from './isTyping'
import { parentKey } from './parentKey'
import { useReorder, useStructureMutations, useTree } from './useWorkspace'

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
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <span className="text-sm text-gray-500">Overall</span>
          <ProgressBar progress={project.progress} />
          <Link
            to={`/projects/${project.id}/settings`}
            className="inline-flex items-center gap-1.5 rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 max-md:min-h-11"
          >
            <Settings size={14} aria-hidden="true" />
            Settings
          </Link>
        </div>
      </header>

      <div className="mb-4 flex items-center gap-2 border-b border-gray-200 pb-2">
        {/* Only the tabs scroll; + Category stays pinned at the right edge. */}
        <div className="min-w-0 flex-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
                  className={`rounded-md px-3 py-1.5 text-sm whitespace-nowrap max-md:py-3 ${
                    c.id === category?.id
                      ? 'bg-primary-600 font-medium text-white'
                      : 'bg-white text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {c.name} {c.progress.total ? `${c.progress.percent}%` : ''}
                </button>
              </div>
            )}
          />
        </div>
        <button
          type="button"
          aria-label="+ Category"
          onClick={() => setNewCategory(true)}
          className="inline-flex shrink-0 items-center gap-1 rounded-md px-3 py-1.5 text-sm whitespace-nowrap text-primary-600 hover:bg-primary-50 max-md:py-3"
        >
          <Plus size={14} aria-hidden="true" />
          Category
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
