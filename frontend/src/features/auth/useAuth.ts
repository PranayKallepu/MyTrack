import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '../../api/client'
import { api } from '../../api/endpoints'
import { queryKeys } from '../../api/queryKeys'
import type { User } from '../../api/types'

/** The logged-in user, or null when there is no valid session. */
export function useMe() {
  return useQuery<User | null>({
    queryKey: queryKeys.me,
    queryFn: async () => {
      try {
        return await api.me()
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null
        throw error
      }
    },
    staleTime: Infinity,
  })
}

export function useLogin() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: ({ email, password }: { email: string; password: string }) =>
      api.login(email, password),
    onSuccess: (user) => client.setQueryData(queryKeys.me, user),
  })
}

export function useLogout() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      try {
        await api.logout()
      } catch (error) {
        // An already expired session is as good as logged out.
        if (!(error instanceof ApiError && error.status === 401)) throw error
      }
    },
    onSuccess: () => {
      // Update the session query in place (RequireAuth is watching it), then drop the
      // previous user's data. clear() would orphan that watcher.
      client.setQueryData(queryKeys.me, null)
      client.removeQueries({ predicate: (query) => query.queryKey[0] !== queryKeys.me[0] })
    },
  })
}
