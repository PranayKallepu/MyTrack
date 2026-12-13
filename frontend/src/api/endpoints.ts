import { request } from './client'
import type {
  CategoryWithProgress,
  Category,
  CategoryTree,
  Dashboard,
  Phase,
  Project,
  ProjectCreated,
  ProjectStatus,
  ProjectTree,
  ProjectWithProgress,
  Section,
  Task,
  TaskFields,
  TaskParent,
  TaskPatchResult,
  User,
} from './types'

export interface Health {
  status: string
}

export const api = {
  health: () => request<Health>('GET', '/health'),

  login: (email: string, password: string) =>
    request<User>('POST', '/auth/login', { email, password }),
  logout: () => request<undefined>('POST', '/auth/logout'),
  me: () => request<User>('GET', '/auth/me'),

  listProjects: (status?: ProjectStatus) =>
    request<ProjectWithProgress[]>('GET', status ? `/projects?status=${status}` : '/projects'),
  createProject: (body: { name: string; description: string | null; color: string | null }) =>
    request<ProjectCreated>('POST', '/projects', body),
  getProject: (id: string) => request<Project>('GET', `/projects/${id}`),
  updateProject: (
    id: string,
    body: Partial<Pick<Project, 'name' | 'description' | 'color' | 'status'>>,
  ) => request<Project>('PATCH', `/projects/${id}`, body),
  deleteProject: (id: string) => request<undefined>('DELETE', `/projects/${id}`),
  reorderProjects: (ids: string[]) => request<undefined>('PUT', '/projects/order', { ids }),
  getTree: (id: string) => request<ProjectTree>('GET', `/projects/${id}/tree`),

  listCategories: (projectId: string) =>
    request<CategoryWithProgress[]>('GET', `/projects/${projectId}/categories`),
  createCategory: (projectId: string, name: string) =>
    request<Category>('POST', `/projects/${projectId}/categories`, { name }),
  renameCategory: (id: string, name: string) =>
    request<Category>('PATCH', `/categories/${id}`, { name }),
  deleteCategory: (id: string) => request<undefined>('DELETE', `/categories/${id}`),
  reorderCategories: (projectId: string, ids: string[]) =>
    request<undefined>('PUT', `/projects/${projectId}/categories/order`, { ids }),

  listStandalone: () => request<CategoryWithProgress[]>('GET', '/categories'),
  createStandalone: (name: string) => request<Category>('POST', '/categories', { name }),
  reorderStandalone: (ids: string[]) => request<undefined>('PUT', '/categories/order', { ids }),
  getCategoryTree: (id: string) => request<CategoryTree>('GET', `/categories/${id}/tree`),
  moveCategory: (id: string, projectId: string | null) =>
    request<Category>('POST', `/categories/${id}/move`, { projectId }),

  createPhase: (categoryId: string, name: string) =>
    request<Phase>('POST', `/categories/${categoryId}/phases`, { name }),
  renamePhase: (id: string, name: string) => request<Phase>('PATCH', `/phases/${id}`, { name }),
  deletePhase: (id: string) => request<undefined>('DELETE', `/phases/${id}`),
  reorderPhases: (categoryId: string, ids: string[]) =>
    request<undefined>('PUT', `/categories/${categoryId}/phases/order`, { ids }),

  createSection: (phaseId: string, name: string) =>
    request<Section>('POST', `/phases/${phaseId}/sections`, { name }),
  renameSection: (id: string, name: string) =>
    request<Section>('PATCH', `/sections/${id}`, { name }),
  deleteSection: (id: string) => request<undefined>('DELETE', `/sections/${id}`),
  reorderSections: (phaseId: string, ids: string[]) =>
    request<undefined>('PUT', `/phases/${phaseId}/sections/order`, { ids }),

  createTask: (parent: TaskParent, body: Partial<TaskFields> & { title: string }) =>
    request<Task>(
      'POST',
      parent.sectionId
        ? `/sections/${parent.sectionId}/tasks`
        : `/categories/${parent.categoryId}/tasks`,
      body,
    ),
  getTask: (id: string) => request<Task>('GET', `/tasks/${id}`),
  updateTask: (id: string, body: Partial<TaskFields>) =>
    request<TaskPatchResult>('PATCH', `/tasks/${id}`, body),
  deleteTask: (id: string) => request<undefined>('DELETE', `/tasks/${id}`),
  moveTask: (id: string, target: TaskParent & { position?: number }) =>
    request<Task>('POST', `/tasks/${id}/move`, target),
  reorderTasks: (parent: TaskParent, ids: string[]) =>
    request<undefined>('PUT', '/tasks/order', { ...parent, ids }),

  dashboard: (dueWithinDays = 7) =>
    request<Dashboard>('GET', `/dashboard?due_within_days=${dueWithinDays}`),
}
