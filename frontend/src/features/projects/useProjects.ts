import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../api/endpoints'
import { queryKeys } from '../../api/queryKeys'
import type { Project, ProjectStatus, ProjectWithProgress } from '../../api/types'

export function useProjects(status?: ProjectStatus) {
  return useQuery({ queryKey: queryKeys.projects(status), queryFn: () => api.listProjects(status) })
}

export function useProject(projectId: string) {
  return useQuery({
    queryKey: queryKeys.project(projectId),
    queryFn: () => api.getProject(projectId),
  })
}

function useInvalidateProjects() {
  const client = useQueryClient()
  return () => {
    void client.invalidateQueries({ queryKey: queryKeys.allProjects })
    void client.invalidateQueries({ queryKey: queryKeys.dashboard })
  }
}

export function useCreateProject() {
  const invalidate = useInvalidateProjects()
  return useMutation({ mutationFn: api.createProject, onSuccess: invalidate })
}

export function useUpdateProject() {
  const client = useQueryClient()
  const invalidate = useInvalidateProjects()
  return useMutation({
    mutationFn: ({
      id,
      ...body
    }: { id: string } & Partial<Pick<Project, 'name' | 'description' | 'color' | 'status'>>) =>
      api.updateProject(id, body),
    onSuccess: (project) => {
      client.setQueryData(queryKeys.project(project.id), project)
      void client.invalidateQueries({ queryKey: queryKeys.tree(project.id) })
      invalidate()
    },
  })
}

export function useDeleteProject() {
  const client = useQueryClient()
  const invalidate = useInvalidateProjects()
  return useMutation({
    mutationFn: api.deleteProject,
    onSuccess: (_, id) => {
      client.removeQueries({ queryKey: queryKeys.tree(id) })
      client.removeQueries({ queryKey: queryKeys.project(id) })
      invalidate()
    },
  })
}

export function useReorderProjects() {
  const client = useQueryClient()
  const key = queryKeys.projects('active')
  return useMutation({
    mutationFn: api.reorderProjects,
    onMutate: async (ids) => {
      await client.cancelQueries({ queryKey: key })
      const previous = client.getQueryData<ProjectWithProgress[]>(key)
      if (previous) {
        const byId = new Map(previous.map((p) => [p.id, p]))
        client.setQueryData(
          key,
          ids.flatMap((id) => byId.get(id) ?? []),
        )
      }
      return { previous }
    },
    onError: (_error, _ids, context) => client.setQueryData(key, context?.previous),
    onSettled: () => client.invalidateQueries({ queryKey: queryKeys.allProjects }),
  })
}
