/** Frontend types for the API in document 4 (keys converted to camelCase by the client). */

export interface Progress {
  done: number
  total: number
  percent: number
}

export interface ProgressRef extends Progress {
  id: string
}

export interface User {
  id: string
  email: string
}

export type ProjectStatus = 'active' | 'archived'

export interface Project {
  id: string
  name: string
  description: string | null
  color: string | null
  status: ProjectStatus
  position: number
  createdAt: string
  updatedAt: string
}

export interface ProjectWithProgress extends Project {
  progress: Progress
}

export interface CategoryBrief {
  id: string
  name: string
  position: number
}

export interface ProjectCreated extends Project {
  categories: CategoryBrief[]
}

export interface Category extends CategoryBrief {
  projectId: string
  createdAt: string
  updatedAt: string
}

export interface CategoryWithProgress extends Category {
  progress: Progress
}

export interface Phase {
  id: string
  categoryId: string
  name: string
  position: number
}

export interface Section {
  id: string
  phaseId: string
  name: string
  position: number
}

export type TaskStatus = 'todo' | 'in_progress' | 'blocked' | 'done'
export type TaskPriority = 'low' | 'medium' | 'high'

export interface TaskSummary {
  id: string
  categoryId: string
  sectionId: string | null
  title: string
  status: TaskStatus
  priority: TaskPriority
  dueDate: string | null
  completedAt: string | null
  position: number
}

export interface Task extends TaskSummary {
  description: string | null
  notes: string | null
  createdAt: string
  updatedAt: string
}

export interface SectionNode {
  id: string
  name: string
  position: number
  progress: Progress
  tasks: TaskSummary[]
}

export interface PhaseNode {
  id: string
  name: string
  position: number
  progress: Progress
  sections: SectionNode[]
}

export interface CategoryNode {
  id: string
  name: string
  position: number
  progress: Progress
  tasks: TaskSummary[]
  phases: PhaseNode[]
}

export interface ProjectTree extends ProjectWithProgress {
  categories: CategoryNode[]
}

export interface TaskPatchResult {
  task: Task
  progress: {
    section: ProgressRef | null
    phase: ProgressRef | null
    category: ProgressRef
    project: ProgressRef
  }
}

export interface DashboardTask {
  id: string
  title: string
  status: TaskStatus
  priority: TaskPriority
  dueDate: string
  projectId: string
  projectName: string
  projectColor: string | null
  categoryId: string
  categoryName: string
  sectionId: string | null
}

export interface Dashboard {
  today: string
  projects: ProjectWithProgress[]
  overdue: DashboardTask[]
  dueSoon: DashboardTask[]
}

export interface TaskFields {
  title: string
  status: TaskStatus
  priority: TaskPriority
  description: string | null
  notes: string | null
  dueDate: string | null
}

/** Where a task lives: directly in a category (sectionId null) or in a section. */
export interface TaskParent {
  categoryId: string
  sectionId: string | null
}
