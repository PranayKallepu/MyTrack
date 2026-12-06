import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import Skeleton from '../components/Skeleton'
import { useMe } from '../features/auth/useAuth'

/** Sends visitors without a session to /login, remembering where they wanted to go. */
export default function RequireAuth({ children }: { children: ReactNode }) {
  const me = useMe()
  const location = useLocation()
  if (me.isPending) {
    return (
      <div className="mx-auto max-w-md p-10">
        <Skeleton rows={3} />
      </div>
    )
  }
  if (me.isError) {
    return (
      <p role="alert" className="p-10 text-center text-red-600">
        Can't reach the server. Is the backend running?
      </p>
    )
  }
  if (!me.data) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />
  }
  return children
}
