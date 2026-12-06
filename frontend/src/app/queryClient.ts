import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { ApiError, NetworkError } from '../api/client'
import { queryKeys } from '../api/queryKeys'
import { setServerUnreachable } from './serverStatus'

function onError(error: Error, client: () => QueryClient) {
  if (error instanceof NetworkError) {
    setServerUnreachable(true)
    return
  }
  setServerUnreachable(false)
  // An expired session anywhere sends the user back to the login screen.
  if (error instanceof ApiError && error.status === 401) {
    client().setQueryData(queryKeys.me, null)
  }
}

export function createQueryClient() {
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({
      onError: (error) => onError(error, () => client),
      onSuccess: () => setServerUnreachable(false),
    }),
    mutationCache: new MutationCache({
      onError: (error) => onError(error, () => client),
      onSuccess: () => setServerUnreachable(false),
    }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // Retry only when the server could not be reached; 4xx answers are final.
        retry: (count, error) => error instanceof NetworkError && count < 2,
        refetchOnWindowFocus: true,
      },
    },
  })
  return client
}
