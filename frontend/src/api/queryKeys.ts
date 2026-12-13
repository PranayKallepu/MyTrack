import type { ProjectStatus } from './types'

export const queryKeys = {
  me: ['me'] as const,
  projects: (status?: ProjectStatus) => ['projects', status ?? 'all'] as const,
  allProjects: ['projects'] as const,
  project: (projectId: string) => ['project', projectId] as const,
  tree: (projectId: string) => ['tree', projectId] as const,
  allTrees: ['tree'] as const,
  categories: (projectId: string) => ['categories', projectId] as const,
  task: (taskId: string) => ['task', taskId] as const,
  dashboard: ['dashboard'] as const,
  standalone: ['standalone-categories'] as const,
}
