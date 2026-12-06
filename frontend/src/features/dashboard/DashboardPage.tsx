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
  const { openNewProject } = useOutletContext<LayoutContext>()
  const dashboard = useQuery({ queryKey: queryKeys.dashboard, queryFn: () => api.dashboard(7) })

  if (dashboard.isPending) return <Skeleton rows={6} />
  if (dashboard.isError) return <ErrorState error={dashboard.error} what="page" />
  const { projects, overdue, dueSoon } = dashboard.data

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <Button variant="primary" onClick={openNewProject}>
          + New project
        </Button>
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
              className="block rounded-lg border border-gray-200 bg-white p-4 hover:border-indigo-300 hover:shadow-sm"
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
                  to={`/projects/${task.projectId}?category=${task.categoryId}&task=${task.id}`}
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 hover:bg-gray-50"
                >
                  <span className="min-w-0 flex-1 truncate text-sm text-gray-900">
                    {task.title}
                  </span>
                  <span className="flex items-center gap-1.5 text-xs text-gray-500">
                    <ColorDot color={task.projectColor} />
                    {task.projectName} › {task.categoryName}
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
