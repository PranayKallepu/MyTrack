import type { TaskPriority, TaskStatus, TaskSummary } from '../../api/types'

export interface TaskFilters {
  status: TaskStatus | 'all'
  priority: TaskPriority | 'all'
  hideDone: boolean
}

export const NO_FILTERS: TaskFilters = { status: 'all', priority: 'all', hideDone: false }

export const isFiltering = (filters: TaskFilters) =>
  filters.status !== 'all' || filters.priority !== 'all' || filters.hideDone

/** Filters only hide rows; progress numbers keep counting every task (document 2). */
export function applyFilters(tasks: TaskSummary[], filters: TaskFilters): TaskSummary[] {
  return tasks.filter(
    (task) =>
      (filters.status === 'all' || task.status === filters.status) &&
      (filters.priority === 'all' || task.priority === filters.priority) &&
      !(filters.hideDone && task.status === 'done'),
  )
}
