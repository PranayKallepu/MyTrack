import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { api } from '../../api/endpoints'
import { queryKeys } from '../../api/queryKeys'
import type { CategoryWithProgress } from '../../api/types'

export function useStandaloneCategories() {
  return useQuery({ queryKey: queryKeys.standalone, queryFn: api.listStandalone })
}

/** Anything that changes a standalone category or moves it also changes totals and trees. */
function invalidateAll(client: QueryClient) {
  void client.invalidateQueries({ queryKey: queryKeys.standalone })
  void client.invalidateQueries({ queryKey: queryKeys.allTrees })
  void client.invalidateQueries({ queryKey: queryKeys.allProjects })
  void client.invalidateQueries({ queryKey: queryKeys.dashboard })
}

export function useCreateStandalone() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: api.createStandalone,
    onSuccess: () => invalidateAll(client),
  })
}

export function useRenameCategory() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, name }: { id: string; name: string }) => api.renameCategory(id, name),
    onSuccess: () => invalidateAll(client),
  })
}

export function useDeleteCategory() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: api.deleteCategory,
    onSuccess: (_, id) => {
      client.removeQueries({ queryKey: queryKeys.tree(id) })
      invalidateAll(client)
    },
  })
}

/** projectId null makes the category standalone. */
export function useMoveCategory() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ id, projectId }: { id: string; projectId: string | null }) =>
      api.moveCategory(id, projectId),
    onSuccess: () => invalidateAll(client),
  })
}

export function useReorderStandalone() {
  const client = useQueryClient()
  const key = queryKeys.standalone
  return useMutation({
    mutationFn: api.reorderStandalone,
    onMutate: async (ids) => {
      await client.cancelQueries({ queryKey: key })
      const previous = client.getQueryData<CategoryWithProgress[]>(key)
      if (previous) {
        const byId = new Map(previous.map((c) => [c.id, c]))
        client.setQueryData(
          key,
          ids.flatMap((id) => byId.get(id) ?? []),
        )
      }
      return { previous }
    },
    onError: (_error, _ids, context) => client.setQueryData(key, context?.previous),
    onSettled: () => client.invalidateQueries({ queryKey: key }),
  })
}
