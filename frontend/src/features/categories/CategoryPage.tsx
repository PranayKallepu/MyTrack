import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import ActionsMenu from '../../components/ActionsMenu'
import ConfirmDelete from '../../components/ConfirmDelete'
import { describeCounts } from '../../components/counts'
import ErrorState from '../../components/ErrorState'
import InlineEdit from '../../components/InlineEdit'
import ProgressBar from '../../components/ProgressBar'
import Skeleton from '../../components/Skeleton'
import { NO_FILTERS, type TaskFilters } from '../tasks/filters'
import TaskPanel from '../tasks/TaskPanel'
import CategoryView from '../workspace/CategoryView'
import { parentKey } from '../workspace/parentKey'
import { useStandaloneTree } from '../workspace/useWorkspace'
import FilterBar from '../workspace/FilterBar'
import { isTyping } from '../workspace/isTyping'
import MoveCategoryModal from './MoveCategoryModal'
import { useDeleteCategory, useMoveCategory, useRenameCategory } from './useStandaloneCategories'

/** S7: one standalone category (version 1.2), worked on like a project category. */
export default function CategoryPage() {
  const { categoryId = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  const tree = useStandaloneTree(categoryId)
  const rename = useRenameCategory()
  const remove = useDeleteCategory()
  const move = useMoveCategory()
  const [filters, setFilters] = useState<TaskFilters>(NO_FILTERS)
  const [addingTo, setAddingTo] = useState<string | null>(null)
  const [moving, setMoving] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const category = tree.data?.categories[0]
  const taskId = params.get('task')
  const setTask = useCallback(
    (id: string | null) =>
      setParams((current) => {
        const next = new URLSearchParams(current)
        if (id) next.set('task', id)
        else next.delete('task')
        return next
      }),
    [setParams],
  )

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
  if (tree.isError || !category) return <ErrorState error={tree.error} what="category" />
  const workspace = tree.data

  return (
    <div className="mx-auto max-w-5xl">
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium tracking-wide text-gray-500 uppercase">
            Standalone category
          </p>
          <h1 className="truncate text-2xl font-semibold">
            <InlineEdit
              value={category.name}
              maxLength={80}
              label="Rename category"
              onSave={(name) => rename.mutateAsync({ id: category.id, name })}
            />
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <ProgressBar progress={category.progress} />
          <ActionsMenu
            label={`category actions for ${category.name}`}
            actions={[
              { label: 'Move to project…', onSelect: () => setMoving(true) },
              { label: 'Delete', onSelect: () => setDeleting(true), danger: true },
            ]}
          />
        </div>
      </header>

      <FilterBar filters={filters} onChange={setFilters} />

      <CategoryView
        key={category.id}
        projectId={workspace.id}
        category={category}
        filters={filters}
        addingTo={addingTo}
        setAddingTo={setAddingTo}
        onOpenTask={setTask}
      />

      {moving && (
        <MoveCategoryModal
          categoryName={category.name}
          currentProjectId={null}
          onMove={async (projectId) => {
            await move.mutateAsync({ id: category.id, projectId })
            if (projectId) navigate(`/projects/${projectId}?category=${category.id}`)
          }}
          onClose={() => setMoving(false)}
        />
      )}
      {deleting && (
        <ConfirmDelete
          title={`Delete ${category.name}?`}
          message={`This deletes ${describeCounts({
            phases: category.phases.length,
            sections: category.phases.reduce((n, p) => n + p.sections.length, 0),
            tasks: category.progress.total,
          })}.`}
          onConfirm={async () => {
            await remove.mutateAsync(category.id)
            navigate('/')
          }}
          onClose={() => setDeleting(false)}
        />
      )}
      {taskId && <TaskPanel taskId={taskId} tree={workspace} onClose={() => setTask(null)} />}
      <Link to="/" className="mt-6 inline-block text-sm text-primary-600 hover:underline">
        ← Dashboard
      </Link>
    </div>
  )
}
