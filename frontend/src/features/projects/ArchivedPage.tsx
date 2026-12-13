import { useState } from 'react'
import { Link } from 'react-router'
import type { ProjectWithProgress } from '../../api/types'
import Button from '../../components/Button'
import ConfirmDelete from '../../components/ConfirmDelete'
import { describeCounts } from '../../components/counts'
import ErrorState from '../../components/ErrorState'
import ProgressBar from '../../components/ProgressBar'
import Skeleton from '../../components/Skeleton'
import { ColorDot } from './ColorPicker'
import { useDeleteProject, useProjects, useUpdateProject } from './useProjects'

/** S6: restore or permanently delete archived projects. */
export default function ArchivedPage() {
  const projects = useProjects('archived')
  const update = useUpdateProject()
  const remove = useDeleteProject()
  const [deleting, setDeleting] = useState<ProjectWithProgress | null>(null)

  if (projects.isPending) return <Skeleton rows={4} />
  if (projects.isError) return <ErrorState error={projects.error} what="page" />

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-4 text-2xl font-semibold">Archived projects</h1>
      {projects.data.length === 0 ? (
        <p className="rounded-lg border border-gray-200 bg-white p-6 text-sm text-gray-500">
          No archived projects.
        </p>
      ) : (
        <ul className="divide-y divide-gray-100 rounded-lg border border-gray-200 bg-white">
          {projects.data.map((project) => (
            <li key={project.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <ColorDot color={project.color} />
              <Link
                to={`/projects/${project.id}`}
                className="min-w-0 flex-1 truncate font-medium hover:text-primary-700"
              >
                {project.name}
              </Link>
              <ProgressBar progress={project.progress} />
              <Button
                disabled={update.isPending}
                onClick={() => update.mutate({ id: project.id, status: 'active' })}
              >
                Restore
              </Button>
              <Button variant="danger" onClick={() => setDeleting(project)}>
                Delete permanently
              </Button>
            </li>
          ))}
        </ul>
      )}
      {deleting && (
        <ConfirmDelete
          title={`Delete ${deleting.name}?`}
          message={`This permanently deletes the project and ${describeCounts({ tasks: deleting.progress.total })}.`}
          confirmLabel="Delete permanently"
          onConfirm={() => remove.mutateAsync(deleting.id)}
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  )
}
