import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { api } from '../../api/endpoints'
import { queryKeys } from '../../api/queryKeys'
import type {
  CategoryNode,
  CategoryTree,
  ProjectTree,
  TaskFields,
  TaskParent,
  TaskSummary,
} from '../../api/types'

export function useTree(projectId: string) {
  return useQuery({ queryKey: queryKeys.tree(projectId), queryFn: () => api.getTree(projectId) })
}

/** A standalone category shown as a one-category workspace, so the project-tree code
 * (hooks, task panel, breadcrumbs) works unchanged. Cached under the category's own id,
 * which cannot clash with a project id. */
function asWorkspace(tree: CategoryTree): ProjectTree {
  const node: CategoryNode = {
    id: tree.id,
    name: tree.name,
    position: tree.position,
    progress: tree.progress,
    tasks: tree.tasks,
    phases: tree.phases,
  }
  return {
    id: tree.id,
    name: tree.name,
    description: null,
    color: null,
    status: 'active',
    position: tree.position,
    createdAt: '',
    updatedAt: '',
    progress: tree.progress,
    categories: [node],
  }
}

export function useStandaloneTree(categoryId: string) {
  return useQuery({
    queryKey: queryKeys.tree(categoryId),
    queryFn: async () => asWorkspace(await api.getCategoryTree(categoryId)),
  })
}

/** After any change, refetch everything that shows server-calculated progress. */
export function invalidateProgress(client: QueryClient, projectId: string) {
  void client.invalidateQueries({ queryKey: queryKeys.tree(projectId) })
  void client.invalidateQueries({ queryKey: queryKeys.allProjects })
  void client.invalidateQueries({ queryKey: queryKeys.dashboard })
  void client.invalidateQueries({ queryKey: queryKeys.standalone })
  void client.invalidateQueries({ queryKey: queryKeys.categories(projectId) })
}

/** Optimistically edits the cached tree; returns a function that restores it. */
function editTree(client: QueryClient, projectId: string, edit: (tree: ProjectTree) => void) {
  const key = queryKeys.tree(projectId)
  const previous = client.getQueryData<ProjectTree>(key)
  if (previous) {
    const next = structuredClone(previous)
    edit(next)
    client.setQueryData(key, next)
  }
  return () => client.setQueryData(key, previous)
}

function sortByIds<T extends { id: string; position: number }>(items: T[], ids: string[]): T[] {
  const byId = new Map(items.map((item) => [item.id, item]))
  return ids.flatMap((id, position) => {
    const item = byId.get(id)
    return item ? [{ ...item, position }] : []
  })
}

export function findTaskList(tree: ProjectTree, parent: TaskParent): TaskSummary[] | undefined {
  const category = tree.categories.find((c) => c.id === parent.categoryId)
  if (!category) return undefined
  if (!parent.sectionId) return category.tasks
  for (const phase of category.phases) {
    const section = phase.sections.find((s) => s.id === parent.sectionId)
    if (section) return section.tasks
  }
  return undefined
}

function forEachTask(tree: ProjectTree, visit: (task: TaskSummary) => void) {
  for (const category of tree.categories) {
    category.tasks.forEach(visit)
    for (const phase of category.phases)
      for (const section of phase.sections) section.tasks.forEach(visit)
  }
}

type Reorder =
  | { kind: 'categories'; ids: string[] }
  | { kind: 'phases'; categoryId: string; ids: string[] }
  | { kind: 'sections'; phaseId: string; ids: string[] }
  | { kind: 'tasks'; parent: TaskParent; ids: string[] }

export function useReorder(projectId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (change: Reorder) => {
      switch (change.kind) {
        case 'categories':
          return api.reorderCategories(projectId, change.ids)
        case 'phases':
          return api.reorderPhases(change.categoryId, change.ids)
        case 'sections':
          return api.reorderSections(change.phaseId, change.ids)
        case 'tasks':
          return api.reorderTasks(change.parent, change.ids)
      }
    },
    onMutate: async (change) => {
      await client.cancelQueries({ queryKey: queryKeys.tree(projectId) })
      const restore = editTree(client, projectId, (tree) => {
        if (change.kind === 'categories') {
          tree.categories = sortByIds(tree.categories, change.ids)
        } else if (change.kind === 'phases') {
          const category = tree.categories.find((c) => c.id === change.categoryId)
          if (category) category.phases = sortByIds(category.phases, change.ids)
        } else if (change.kind === 'sections') {
          for (const category of tree.categories) {
            const phase = category.phases.find((p) => p.id === change.phaseId)
            if (phase) phase.sections = sortByIds(phase.sections, change.ids)
          }
        } else {
          const list = findTaskList(tree, change.parent)
          if (list) list.splice(0, list.length, ...sortByIds(list, change.ids))
        }
      })
      return { restore }
    },
    onError: (_error, _change, context) => context?.restore(),
    onSettled: () => invalidateProgress(client, projectId),
  })
}

export function useStructureMutations(projectId: string) {
  const client = useQueryClient()
  const done = () => invalidateProgress(client, projectId)
  const options = { onSuccess: done }
  return {
    createCategory: useMutation({
      mutationFn: (name: string) => api.createCategory(projectId, name),
      ...options,
    }),
    renameCategory: useMutation({
      mutationFn: ({ id, name }: { id: string; name: string }) => api.renameCategory(id, name),
      ...options,
    }),
    deleteCategory: useMutation({ mutationFn: api.deleteCategory, ...options }),
    createPhase: useMutation({
      mutationFn: ({ categoryId, name }: { categoryId: string; name: string }) =>
        api.createPhase(categoryId, name),
      ...options,
    }),
    renamePhase: useMutation({
      mutationFn: ({ id, name }: { id: string; name: string }) => api.renamePhase(id, name),
      ...options,
    }),
    deletePhase: useMutation({ mutationFn: api.deletePhase, ...options }),
    createSection: useMutation({
      mutationFn: ({ phaseId, name }: { phaseId: string; name: string }) =>
        api.createSection(phaseId, name),
      ...options,
    }),
    renameSection: useMutation({
      mutationFn: ({ id, name }: { id: string; name: string }) => api.renameSection(id, name),
      ...options,
    }),
    deleteSection: useMutation({ mutationFn: api.deleteSection, ...options }),
  }
}

export function useCreateTask(projectId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ parent, title }: { parent: TaskParent; title: string }) =>
      api.createTask(parent, { title }),
    onSuccess: () => invalidateProgress(client, projectId),
  })
}

/** PATCH one task. The status shows the new value at once; progress bars come from the
 * server (document 5: the frontend never calculates progress). */
export function useUpdateTask(projectId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, changes }: { id: string; changes: Partial<TaskFields> }) =>
      api.updateTask(id, changes),
    onMutate: async ({ id, changes }) => {
      await client.cancelQueries({ queryKey: queryKeys.tree(projectId) })
      const restore = editTree(client, projectId, (tree) =>
        forEachTask(tree, (task) => {
          if (task.id !== id) return
          if (changes.status) task.status = changes.status
          if (changes.priority) task.priority = changes.priority
          if (changes.title) task.title = changes.title
          if (changes.dueDate !== undefined) task.dueDate = changes.dueDate
        }),
      )
      return { restore }
    },
    onError: (_error, _vars, context) => context?.restore(),
    onSuccess: (result) => {
      client.setQueryData(queryKeys.task(result.task.id), result.task)
      invalidateProgress(client, projectId)
    },
  })
}

export function useDeleteTask(projectId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: api.deleteTask,
    onSuccess: (_, id) => {
      client.removeQueries({ queryKey: queryKeys.task(id) })
      invalidateProgress(client, projectId)
    },
  })
}

export function useMoveTask(projectId: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, target }: { id: string; target: TaskParent }) => api.moveTask(id, target),
    onSuccess: (task) => {
      client.setQueryData(queryKeys.task(task.id), task)
      invalidateProgress(client, projectId)
    },
  })
}
