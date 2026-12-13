import { Plus } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { Link, useOutletContext } from 'react-router'
import { api } from '../../api/endpoints'
import { queryKeys } from '../../api/queryKeys'
import type { DashboardTask } from '../../api/types'
import type { LayoutContext } from '../../app/AppLayout'
import Button from '../../components/Button'
import { shortDate } from '../../components/dates'
import ErrorState from '../../components/ErrorState'
import { PRIORITY_LABELS, STATUS_LABELS } from '../../components/labels'
import ProgressBar from '../../components/ProgressBar'
import Skeleton from '../../components/Skeleton'
import { ColorDot } from '../projects/ColorPicker'

/** S2 and flow F5: project cards, then overdue and due-in-7-days lists. */
export default function DashboardPage() {
  const { openNewProject, openNewCategory } = useOutletContext<LayoutContext>()
  const dashboard = useQuery({ queryKey: queryKeys.dashboard, queryFn: () => api.dashboard(7) })

  if (dashboard.isPending) return <Skeleton rows={6} />
  if (dashboard.isError) return <ErrorState error={dashboard.error} what="page" />
  // An older backend (during a deploy) may not send standaloneCategories yet.
  const { projects, standaloneCategories = [], overdue, dueSoon } = dashboard.data

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <div className="flex gap-2">
          <Button aria-label="+ New category" onClick={openNewCategory}>
            <Plus size={14} aria-hidden="true" className="mr-1 inline" />
            New category
          </Button>
          <Button variant="primary" aria-label="+ New project" onClick={openNewProject}>
            <Plus size={14} aria-hidden="true" className="mr-1 inline" />
            New project
          </Button>
        </div>
      </div>

      {projects.length === 0 ? (
        <div className="rounded-lg border border-gray-200 bg-white p-8 text-center">
          <p className="text-gray-700">No projects yet</p>
          <Button variant="primary" className="mt-3" onClick={openNewProject}>
            Create your first project
          </Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <Link
              key={project.id}
              to={`/projects/${project.id}`}
              className="block rounded-lg border border-gray-200 bg-white p-4 hover:border-primary-300 hover:shadow-sm"
            >
              <div className="flex items-center gap-2">
                <ColorDot color={project.color} />
                <h2 className="truncate font-medium">{project.name}</h2>
              </div>
              {project.description && (
                <p className="mt-1 line-clamp-2 text-sm text-gray-500">{project.description}</p>
              )}
              <ProgressBar progress={project.progress} className="mt-3" />
            </Link>
          ))}
        </div>
      )}

      <section aria-label="Standalone categories">
        <h2 className="mb-2 text-sm font-semibold tracking-wide text-gray-500 uppercase">
          Standalone categories
        </h2>
        {standaloneCategories.length === 0 ? (
          <p className="rounded-lg border border-dashed border-gray-300 p-4 text-sm text-gray-500">
            No standalone categories yet.{' '}
            <button
              type="button"
              className="text-primary-600 hover:underline"
              onClick={openNewCategory}
            >
              + New category
            </button>
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {standaloneCategories.map((category) => (
              <Link
                key={category.id}
                to={`/categories/${category.id}`}
                className="block rounded-lg border border-dashed border-gray-400 bg-gray-50 p-4 hover:border-primary-300 hover:shadow-sm"
              >
                <div className="flex items-center gap-2">
                  <span className="rounded bg-gray-200 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-gray-600 uppercase">
                    Category
                  </span>
                  <h3 className="truncate font-medium">{category.name}</h3>
                </div>
                <ProgressBar progress={category.progress} className="mt-3" />
              </Link>
            ))}
          </div>
        )}
      </section>

      <TaskSection title="Overdue" tasks={overdue} empty="Nothing overdue." tone="red" />
      <TaskSection
        title="Due in 7 days"
        tasks={dueSoon}
        empty="Nothing due in the next 7 days."
        tone="amber"
      />
    </div>
  )
}

function TaskSection({
  title,
  tasks,
  empty,
  tone,
}: {
  title: string
  tasks: DashboardTask[]
  empty: string
  tone: 'red' | 'amber'
}) {
  return (
    <section>
      <h2 className="mb-2 text-sm font-semibold tracking-wide text-gray-500 uppercase">
        {title} <span className="font-normal">({tasks.length})</span>
      </h2>
      <div className="rounded-lg border border-gray-200 bg-white">
        {tasks.length === 0 ? (
          <p className="p-4 text-sm text-gray-400">{empty}</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {tasks.map((task) => (
              <li key={task.id}>
                <Link
                  to={
                    task.projectId
                      ? `/projects/${task.projectId}?category=${task.categoryId}&task=${task.id}`
                      : `/categories/${task.categoryId}?task=${task.id}`
                  }
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 hover:bg-gray-50"
                >
                  <span className="min-w-0 flex-1 truncate text-sm text-gray-900">
                    {task.title}
                  </span>
                  <span className="flex items-center gap-1.5 text-xs text-gray-500">
                    {task.projectId ? <ColorDot color={task.projectColor} /> : null}
                    {task.projectId ? task.projectName : 'Standalone'} › {task.categoryName}
                  </span>
                  <span className="text-xs text-gray-500">
                    {STATUS_LABELS[task.status]} · {PRIORITY_LABELS[task.priority]}
                  </span>
                  <span
                    className={`w-14 text-right text-xs font-medium tabular-nums ${tone === 'red' ? 'text-red-600' : 'text-amber-600'}`}
                  >
                    {shortDate(task.dueDate)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
