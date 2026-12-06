import type { TaskPriority, TaskStatus } from '../api/types'

export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'To do',
  in_progress: 'In progress',
  blocked: 'Blocked',
  done: 'Done',
}

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
}

export const STATUSES = Object.keys(STATUS_LABELS) as TaskStatus[]
export const PRIORITIES = Object.keys(PRIORITY_LABELS) as TaskPriority[]

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong.'
}
