import { Plus } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import type { CategoryNode } from '../../api/types'
import Button from '../../components/Button'
import ConfirmDelete from '../../components/ConfirmDelete'
import { describeCounts } from '../../components/counts'
import ErrorState from '../../components/ErrorState'
import InlineEdit from '../../components/InlineEdit'
import NameModal from '../../components/NameModal'
import ProgressBar from '../../components/ProgressBar'
import Skeleton from '../../components/Skeleton'
import SortableList, { DragHandle } from '../../components/SortableList'
import SaveLabel from '../tasks/SaveLabel'
import { useAutosave } from '../tasks/useAutosave'
import MoveCategoryModal from '../categories/MoveCategoryModal'
import { useMoveCategory } from '../categories/useStandaloneCategories'
import { useReorder, useStructureMutations, useTree } from '../workspace/useWorkspace'
import ColorPicker from './ColorPicker'
import { useDeleteProject, useProject, useUpdateProject } from './useProjects'

/** S5 and flow F4: project fields, categories (rename, reorder, add, delete), archive. */
export default function ProjectSettingsPage() {
  const { projectId = '' } = useParams()
  const project = useProject(projectId)
  const tree = useTree(projectId)

  if (project.isPending || tree.isPending) return <Skeleton rows={6} />
  if (project.isError) return <ErrorState error={project.error} what="project" />
  if (tree.isError) return <ErrorState error={tree.error} what="project" />

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div>
        <Link to={`/projects/${projectId}`} className="text-sm text-primary-600 hover:underline">
          ← Back to workspace
        </Link>
        <h1 className="mt-1 text-2xl font-semibold">Project settings</h1>
      </div>
      <ProjectFields
        key={project.data.id}
        id={project.data.id}
        name={project.data.name}
        description={project.data.description}
        color={project.data.color}
      />
      <CategoryManager projectId={projectId} categories={tree.data.categories} />
      <DangerZone
        projectId={projectId}
        name={project.data.name}
        archived={project.data.status === 'archived'}
        taskCount={tree.data.progress.total}
      />
    </div>
  )
}

function ProjectFields(props: {
  id: string
  name: string
  description: string | null
  color: string | null
}) {
  const update = useUpdateProject()
  const name = useAutosave(props.name, (value: string) =>
    update.mutateAsync({ id: props.id, name: value }),
  )
  const description = useAutosave(props.description ?? '', (value: string) =>
    update.mutateAsync({ id: props.id, description: value.trim() || null }),
  )
  const color = useAutosave(props.color, (value: string | null) =>
    update.mutateAsync({ id: props.id, color: value }),
  )
  const field =
    'mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none'

  return (
    <section className="space-y-4 rounded-lg border border-gray-200 bg-white p-4">
      <div>
        <div className="flex justify-between">
          <label htmlFor="project-name" className="text-sm font-medium text-gray-700">
            Name
          </label>
          {name.value.trim() ? (
            <SaveLabel state={name.state} onRetry={name.retry} />
          ) : (
            <span className="text-xs text-red-600">Name is required.</span>
          )}
        </div>
        <input
          id="project-name"
          maxLength={120}
          value={name.value}
          onChange={(event) =>
            event.target.value.trim()
              ? name.change(event.target.value)
              : name.hold(event.target.value)
          }
          className={field}
        />
      </div>
      <div>
        <div className="flex justify-between">
          <label htmlFor="project-description" className="text-sm font-medium text-gray-700">
            Description
          </label>
          <SaveLabel state={description.state} onRetry={description.retry} />
        </div>
        <textarea
          id="project-description"
          rows={2}
          value={description.value}
          onChange={(event) => description.change(event.target.value)}
          className={field}
        />
      </div>
      <div>
        <div className="mb-1 flex justify-between">
          <span className="text-sm font-medium text-gray-700">Colour</span>
          <SaveLabel state={color.state} onRetry={color.retry} />
        </div>
        <ColorPicker value={color.value} onChange={(value) => color.change(value, true)} />
      </div>
    </section>
  )
}

function CategoryManager({
  projectId,
  categories,
}: {
  projectId: string
  categories: CategoryNode[]
}) {
  const structure = useStructureMutations(projectId)
  const reorder = useReorder(projectId)
  const [adding, setAdding] = useState(false)
  const [deleting, setDeleting] = useState<CategoryNode | null>(null)
  const [moving, setMoving] = useState<CategoryNode | null>(null)
  const move = useMoveCategory()

  return (
    <section className="rounded-lg border border-gray-200 bg-white p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold">Categories</h2>
        <Button aria-label="+ Category" onClick={() => setAdding(true)}>
          <Plus size={14} aria-hidden="true" className="mr-1 inline" />
          Category
        </Button>
      </div>
      {categories.length === 0 && <p className="text-sm text-gray-500">No categories.</p>}
      <SortableList
        className="divide-y divide-gray-100"
        items={categories}
        onReorder={(ids) => reorder.mutate({ kind: 'categories', ids })}
        renderItem={(category, handle) => (
          <div className="group flex items-center gap-2 py-2">
            <DragHandle handle={handle} label={`Reorder ${category.name}`} />
            <div className="min-w-0 flex-1 text-sm">
              <InlineEdit
                value={category.name}
                maxLength={80}
                label={`Rename ${category.name}`}
                onSave={(name) => structure.renameCategory.mutateAsync({ id: category.id, name })}
              />
            </div>
            <ProgressBar progress={category.progress} />
            <Button variant="ghost" onClick={() => setMoving(category)}>
              Move…
            </Button>
            <Button variant="ghost" className="text-red-600" onClick={() => setDeleting(category)}>
              Delete
            </Button>
          </div>
        )}
      />
      {adding && (
        <NameModal
          title="New category"
          maxLength={80}
          onSubmit={(name) => structure.createCategory.mutateAsync(name)}
          onClose={() => setAdding(false)}
        />
      )}
      {moving && (
        <MoveCategoryModal
          categoryName={moving.name}
          currentProjectId={projectId}
          onMove={(target) => move.mutateAsync({ id: moving.id, projectId: target })}
          onClose={() => setMoving(null)}
        />
      )}
      {deleting && (
        <ConfirmDelete
          title={`Delete ${deleting.name}?`}
          message={`This deletes ${describeCounts({
            phases: deleting.phases.length,
            sections: deleting.phases.reduce((n, p) => n + p.sections.length, 0),
            tasks: deleting.progress.total,
          })}.`}
          onConfirm={() => structure.deleteCategory.mutateAsync(deleting.id)}
          onClose={() => setDeleting(null)}
        />
      )}
    </section>
  )
}

function DangerZone({
  projectId,
  name,
  archived,
  taskCount,
}: {
  projectId: string
  name: string
  archived: boolean
  taskCount: number
}) {
  const update = useUpdateProject()
  const remove = useDeleteProject()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)

  return (
    <section className="rounded-lg border border-red-200 bg-white p-4">
      <h2 className="mb-3 font-semibold">Archive or delete</h2>
      <div className="flex flex-wrap gap-2">
        <Button
          disabled={update.isPending}
          onClick={() =>
            update.mutate(
              { id: projectId, status: archived ? 'active' : 'archived' },
              { onSuccess: () => !archived && navigate('/archived') },
            )
          }
        >
          {archived ? 'Restore project' : 'Archive project'}
        </Button>
        <Button variant="danger" onClick={() => setConfirming(true)}>
          Delete project
        </Button>
      </div>
      {confirming && (
        <ConfirmDelete
          title={`Delete ${name}?`}
          message={`This permanently deletes the project, its categories and ${describeCounts({ tasks: taskCount })}. Archive it instead if you may need it again.`}
          confirmLabel="Delete permanently"
          onConfirm={async () => {
            await remove.mutateAsync(projectId)
            navigate('/')
          }}
          onClose={() => setConfirming(false)}
        />
      )}
    </section>
  )
}
